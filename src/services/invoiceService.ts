import { jsPDF } from 'jspdf';
import { BRAND_INFO } from '../data/catalogData';
import type { Language, OrderRecord } from '../types';
import { formatFirestoreDate } from './storeService';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function parseOrderItems(itemSummary: string, totalQty: number): { name: string; qty: string }[] {
  const parts = itemSummary
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    return [{ name: itemSummary || 'AK Ayurveda Order', qty: String(totalQty) }];
  }

  return parts.map((part) => {
    const match = part.match(/^(.*?)\s*[×xX]\s*(\d+)$/);
    if (match) {
      return { name: match[1].trim(), qty: match[2] };
    }
    return { name: part, qty: '1' };
  });
}

export async function downloadOrderPdfInvoice(
  order: OrderRecord,
  lang: Language
): Promise<void> {
  // High-DPI A4 canvas (150 DPI: 1240 x 1754) for crisp Devanagari, ₹, and logo rendering
  const W = 1240;
  const H = 1754;
  const pad = 84;
  const contentW = W - pad * 2;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Background
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(0, 0, W, H);

  // Subtle top forest bar
  ctx.fillStyle = '#1B4332';
  ctx.fillRect(0, 0, W, 24);

  // Inner white sheet frame
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(48, 56, W - 96, H - 112);
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 56, W - 96, H - 112);

  let y = 112;

  // Brand Header + Logo
  const logoImg = await loadImage(BRAND_INFO.logoUrl);
  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(pad + 44, y + 44, 44, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(logoImg, pad, y, 88, 88);
    ctx.restore();
    ctx.strokeStyle = '#D6D3D1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pad + 44, y + 44, 44, 0, Math.PI * 2);
    ctx.stroke();
  }

  const brandX = logoImg ? pad + 110 : pad;
  ctx.fillStyle = '#1B4332';
  ctx.font = '700 36px Georgia, "Noto Serif Devanagari", serif';
  ctx.fillText('AK Ayurveda', brandX, y + 36);

  ctx.fillStyle = '#57534E';
  ctx.font = '400 18px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  const addrLines = wrapText(
    ctx,
    lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn,
    500
  );
  addrLines.forEach((line, i) => {
    ctx.fillText(line, brandX, y + 66 + i * 24);
  });
  ctx.fillText(
    `${BRAND_INFO.phone}  ·  ${BRAND_INFO.email}`,
    brandX,
    y + 66 + addrLines.length * 24
  );

  // Right-side Invoice Title & Metadata
  ctx.textAlign = 'right';
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 34px Georgia, serif';
  ctx.fillText(lang === 'hi' ? 'टैक्स इनवॉइस / रसीद' : 'TAX INVOICE', W - pad, y + 34);

  ctx.fillStyle = '#1B4332';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(order.orderNumber, W - pad, y + 70);

  ctx.fillStyle = '#57534E';
  ctx.font = '400 18px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  const dateStr = formatFirestoreDate(order.createdAt, lang);
  ctx.fillText(`${lang === 'hi' ? 'तिथि' : 'Date'}: ${dateStr}`, W - pad, y + 100);
  ctx.textAlign = 'left';

  y += 164;

  // Divider
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, y);
  ctx.lineTo(W - pad, y);
  ctx.stroke();
  y += 42;

  // Two-column Billing & Order Status Block
  const colMid = pad + contentW * 0.56;

  ctx.fillStyle = '#78716C';
  ctx.font = '600 16px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(lang === 'hi' ? 'ग्राहक व डिलीवरी विवरण' : 'BILLED & SHIPPED TO', pad, y);
  ctx.fillText(lang === 'hi' ? 'भुगतान व ऑर्डर स्थिति' : 'PAYMENT & FULFILLMENT', colMid, y);

  y += 32;
  ctx.fillStyle = '#1C1917';
  ctx.font = '700 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(order.customerName, pad, y);

  const paymentLabelMap: Record<string, string> = {
    upi: 'UPI / Instant Pay',
    card: 'Credit / Debit Card',
    netbanking: 'Net Banking',
    cod: 'Cash on Delivery (COD)',
  };
  ctx.fillText(paymentLabelMap[order.paymentMethod] || order.paymentMethod.toUpperCase(), colMid, y);

  y += 30;
  ctx.fillStyle = '#44403C';
  ctx.font = '400 19px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(`${lang === 'hi' ? 'फ़ोन' : 'Phone'}: ${order.customerPhone}`, pad, y);
  const payStatusText =
    order.paymentStatus === 'paid'
      ? lang === 'hi'
        ? 'भुगतान पूर्ण (Paid)'
        : 'Paid'
      : order.paymentStatus === 'refunded'
        ? lang === 'hi'
          ? 'रिफंड (Refunded)'
          : 'Refunded'
        : lang === 'hi'
          ? 'डिलीवरी पर देय (COD Pending)'
          : 'Pending on Delivery (COD)';
  ctx.fillText(`${lang === 'hi' ? 'भुगतान स्थिति' : 'Payment Status'}: ${payStatusText}`, colMid, y);

  y += 28;
  const shipLines = wrapText(ctx, order.shippingAddress, contentW * 0.5);
  shipLines.forEach((line, idx) => {
    ctx.fillText(line, pad, y + idx * 26);
  });

  const orderStatusText = order.orderStatus.replace(/_/g, ' ').toUpperCase();
  ctx.fillText(`${lang === 'hi' ? 'ऑर्डर स्थिति' : 'Order Status'}: ${orderStatusText}`, colMid, y);

  let rightOffset = 30;
  if (order.razorpayPaymentId) {
    ctx.fillStyle = '#1B4332';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(`Razorpay ID: ${order.razorpayPaymentId}`, colMid, y + rightOffset);
    rightOffset += 26;
  }

  if (order.trackingNote) {
    const noteLines = wrapText(ctx, order.trackingNote, contentW * 0.42);
    ctx.fillStyle = '#57534E';
    ctx.font = '400 17px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    noteLines.slice(0, 2).forEach((line, idx) => {
      ctx.fillText(line, colMid, y + rightOffset + idx * 24);
    });
  }

  y += Math.max(shipLines.length * 26, rightOffset + 52) + 42;

  // Items Table Header
  ctx.fillStyle = '#1B4332';
  ctx.fillRect(pad, y, contentW, 54);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 18px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText('#', pad + 20, y + 34);
  ctx.fillText(lang === 'hi' ? 'उत्पाद विवरण' : 'ITEM DESCRIPTION', pad + 72, y + 34);
  ctx.textAlign = 'right';
  ctx.fillText(lang === 'hi' ? 'मात्रा' : 'QTY', W - pad - 24, y + 34);
  ctx.textAlign = 'left';

  y += 54;

  // Items Rows
  const parsedItems = parseOrderItems(order.itemSummary, order.itemCount);
  parsedItems.forEach((item, index) => {
    const nameLines = wrapText(ctx, item.name, contentW - 200);
    const rowH = Math.max(60, 28 + nameLines.length * 26);

    ctx.fillStyle = index % 2 === 0 ? '#FAF9F6' : '#FFFFFF';
    ctx.fillRect(pad, y, contentW, rowH);

    ctx.strokeStyle = '#E7E5E4';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, y + rowH);
    ctx.lineTo(W - pad, y + rowH);
    ctx.stroke();

    ctx.fillStyle = '#57534E';
    ctx.font = '500 18px "JetBrains Mono", monospace';
    ctx.fillText(String(index + 1).padStart(2, '0'), pad + 20, y + 36);

    ctx.fillStyle = '#1C1917';
    ctx.font = '500 20px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    nameLines.forEach((line, li) => {
      ctx.fillText(line, pad + 72, y + 36 + li * 26);
    });

    ctx.textAlign = 'right';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(item.qty, W - pad - 24, y + 36);
    ctx.textAlign = 'left';

    y += rowH;
  });

  y += 42;

  // Summary Totals Box (Right-aligned)
  const boxW = 460;
  const boxX = W - pad - boxW;
  const summaryRows: Array<{ label: string; value: string; highlight?: boolean }> = [
    {
      label: lang === 'hi' ? `उप-योग (${order.itemCount} आइटम)` : `Subtotal (${order.itemCount} items)`,
      value: `₹${order.subtotal.toFixed(2)}`,
    },
  ];

  if (order.discount > 0) {
    summaryRows.push({
      label:
        order.pointsRedeemed > 0
          ? lang === 'hi'
            ? `छूट एवं रिवॉर्ड्स (${order.pointsRedeemed} pts)`
            : `Discounts & AyurPoints (${order.pointsRedeemed} pts)`
          : lang === 'hi'
            ? 'कूपन / विशेष छूट'
            : 'Promotional Discount',
      value: `-₹${order.discount.toFixed(2)}`,
      highlight: true,
    });
  }

  summaryRows.push({
    label: lang === 'hi' ? 'डिलीवरी शुल्क' : 'Shipping & Handling',
    value: order.shippingFee === 0 ? (lang === 'hi' ? 'मुफ्त (Free)' : 'Free') : `₹${order.shippingFee.toFixed(2)}`,
  });

  summaryRows.forEach((row) => {
    ctx.fillStyle = row.highlight ? '#1B4332' : '#57534E';
    ctx.font = '500 19px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
    ctx.fillText(row.label, boxX, y);
    ctx.textAlign = 'right';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText(row.value, W - pad, y);
    ctx.textAlign = 'left';
    y += 36;
  });

  // Grand Total Bar
  y += 8;
  ctx.fillStyle = '#1B4332';
  ctx.fillRect(boxX - 20, y - 34, boxW + 20, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 22px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(lang === 'hi' ? 'कुल देय राशि' : 'GRAND TOTAL', boxX, y + 4);
  ctx.textAlign = 'right';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(`₹${order.total.toFixed(2)}`, W - pad - 12, y + 5);
  ctx.textAlign = 'left';

  // Purity & Signature Note (bottom section)
  const footerY = H - 250;
  ctx.strokeStyle = '#E7E5E4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, footerY);
  ctx.lineTo(W - pad, footerY);
  ctx.stroke();

  ctx.fillStyle = '#1B4332';
  ctx.font = '600 20px Georgia, "Noto Serif Devanagari", serif';
  ctx.fillText(
    lang === 'hi'
      ? '52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश चुनने के लिए धन्यवाद!'
      : 'Thank you for choosing 52-Herb AK Ayurveda Chyawanprash!',
    pad,
    footerY + 42
  );

  ctx.fillStyle = '#57534E';
  ctx.font = '400 17px "Plus Jakarta Sans", "Noto Sans Devanagari", sans-serif';
  ctx.fillText(
    lang === 'hi'
      ? `स्टोर समय: ${BRAND_INFO.hoursHi}  ·  ग्राहक सहायता: ${BRAND_INFO.phone}`
      : `Apothecary Hours: ${BRAND_INFO.hoursEn}  ·  Support: ${BRAND_INFO.phone}`,
    pad,
    footerY + 76
  );
  ctx.fillText(
    lang === 'hi'
      ? 'यह कंप्यूटर-जनित डिजिटल इनवॉइस है और बिना हस्ताक्षर के मान्य है।'
      : 'This is a computer-generated digital invoice from AK Ayurveda, Churu and does not require a physical signature.',
    pad,
    footerY + 106
  );

  // Convert high-DPI canvas to single-page A4 PDF via jsPDF
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });
  pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  pdf.save(`AK-Ayurveda-Invoice-${order.orderNumber}.pdf`);
}

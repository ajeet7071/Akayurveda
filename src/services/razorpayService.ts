import type { User } from 'firebase/auth';
import { BRAND_INFO } from '../data/catalogData';
import type { Language, PaymentMethod } from '../types';

export interface RazorpayGatewayConfig {
  configured: boolean;
  keyId: string | null;
  mode: 'live' | 'test' | 'unknown';
}

export interface RazorpayPaymentParams {
  user: User;
  amountInRupees: number;
  receipt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  preferredMethod: Exclude<PaymentMethod, 'cod'>;
  description: string;
  lang: Language;
}

export interface VerifiedRazorpayPayment {
  razorpayOrderId: string;
  razorpayPaymentId: string;
}

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureEvent {
  error?: {
    description?: string;
    reason?: string;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: 'payment.failed', cb: (response: RazorpayFailureEvent) => void) => void;
}

interface RazorpayConstructor {
  new (options: Record<string, unknown>): RazorpayInstance;
}

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let razorpayScriptPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment required for Razorpay Checkout.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (razorpayScriptPromise) {
    return razorpayScriptPromise;
  }

  razorpayScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      if (window.Razorpay) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          razorpayScriptPromise = null;
          reject(new Error('Failed to load Razorpay Checkout SDK.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve();
      } else {
        razorpayScriptPromise = null;
        reject(new Error('Razorpay Checkout SDK initialized unexpectedly.'));
      }
    };
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error('Could not load Razorpay Checkout SDK. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return razorpayScriptPromise;
}

export async function fetchRazorpayConfig(): Promise<RazorpayGatewayConfig> {
  try {
    const res = await fetch('/api/razorpay/config', {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) {
      return { configured: false, keyId: null, mode: 'unknown' };
    }
    const data = (await res.json()) as Partial<RazorpayGatewayConfig>;
    return {
      configured: Boolean(data.configured && data.keyId),
      keyId: typeof data.keyId === 'string' ? data.keyId : null,
      mode: data.mode === 'live' || data.mode === 'test' ? data.mode : 'unknown',
    };
  } catch {
    return { configured: false, keyId: null, mode: 'unknown' };
  }
}

export async function initiateRazorpayPayment(
  params: RazorpayPaymentParams
): Promise<VerifiedRazorpayPayment> {
  const {
    user,
    amountInRupees,
    receipt,
    customerName,
    customerEmail,
    customerPhone,
    preferredMethod,
    description,
    lang,
  } = params;

  const amountInPaise = Math.round(amountInRupees * 100);
  if (amountInPaise < 100) {
    throw new Error(
      lang === 'hi'
        ? 'ऑनलाइन भुगतान के लिए न्यूनतम राशि ₹1 होनी चाहिए।'
        : 'Minimum payable amount for online payment is ₹1.'
    );
  }

  await loadRazorpayCheckoutScript();
  if (!window.Razorpay) {
    throw new Error(
      lang === 'hi'
        ? 'Razorpay चेकआउट लोड नहीं हो सका। कृपया पेज रिफ्रेश करें।'
        : 'Razorpay Checkout could not be initialized. Please refresh and try again.'
    );
  }

  const idToken = await user.getIdToken();

  // Step 1: Create verified order on our backend server
  const createRes = await fetch('/api/razorpay/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      amountInPaise,
      receipt,
      notes: {
        customerName: customerName.slice(0, 80),
        preferredMethod,
      },
    }),
  });

  const createData = (await createRes.json()) as {
    orderId?: string;
    amount?: number;
    currency?: string;
    keyId?: string;
    error?: string;
    missingConfig?: boolean;
  };

  if (!createRes.ok || !createData.orderId || !createData.keyId) {
    if (createData.missingConfig) {
      throw new Error(
        lang === 'hi'
          ? 'Razorpay API Keys अभी सर्वर Secrets में सेट नहीं हैं। कृपया Settings → Secrets में RAZORPAY_KEY_ID और RAZORPAY_KEY_SECRET जोड़ें, या कैश ऑन डिलीवरी (COD) चुनें।'
          : 'Razorpay keys are not configured in server Secrets yet. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in Settings → Secrets, or choose Cash on Delivery (COD).'
      );
    }
    throw new Error(
      createData.error ||
        (lang === 'hi'
          ? 'Razorpay ऑर्डर शुरू करने में समस्या आई। कृपया पुनः प्रयास करें।'
          : 'Unable to initiate Razorpay payment order. Please try again.')
    );
  }

  const cleanedPhone = customerPhone.replace(/[^\d+]/g, '').slice(0, 15);

  // Step 2: Open official PCI-compliant Razorpay Checkout modal
  return new Promise<VerifiedRazorpayPayment>((resolve, reject) => {
    let settled = false;

    const options: Record<string, unknown> = {
      key: createData.keyId,
      amount: createData.amount ?? amountInPaise,
      currency: createData.currency ?? 'INR',
      name: 'AK Ayurveda Churu',
      description: description.slice(0, 200),
      image: new URL(BRAND_INFO.logoUrl, window.location.origin).href,
      order_id: createData.orderId,
      prefill: {
        name: customerName.trim().slice(0, 80),
        email: (customerEmail || user.email || '').trim().slice(0, 120),
        contact: cleanedPhone,
        method: preferredMethod,
      },
      notes: {
        store: 'AK Ayurveda Churu, Rajasthan',
        receipt,
      },
      theme: {
        color: '#1B4332',
      },
      modal: {
        ondismiss: () => {
          if (!settled) {
            settled = true;
            reject(
              new Error(
                lang === 'hi'
                  ? 'भुगतान प्रक्रिया रद्द की गई। आप दोबारा प्रयास कर सकते हैं या COD चुन सकते हैं।'
                  : 'Payment window was closed before completion. You can retry or choose Cash on Delivery.'
              )
            );
          }
        },
      },
      handler: async (response: RazorpaySuccessResponse) => {
        try {
          // Step 3: Verify HMAC-SHA256 signature on our backend before confirming the order
          const freshToken = await user.getIdToken();
          const verifyRes = await fetch('/api/razorpay/verify-payment', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${freshToken}`,
            },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          const verifyData = (await verifyRes.json()) as {
            verified?: boolean;
            razorpayOrderId?: string;
            razorpayPaymentId?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyData.verified) {
            settled = true;
            reject(
              new Error(
                verifyData.error ||
                  (lang === 'hi'
                    ? 'भुगतान सत्यापन (signature verification) असफल रहा। यदि राशि कट गई है तो चूरू सहायता डेस्क से संपर्क करें।'
                    : 'Payment signature verification failed. Please contact AK Ayurveda support if amount was debited.')
              )
            );
            return;
          }

          settled = true;
          resolve({
            razorpayOrderId: verifyData.razorpayOrderId || response.razorpay_order_id,
            razorpayPaymentId: verifyData.razorpayPaymentId || response.razorpay_payment_id,
          });
        } catch {
          settled = true;
          reject(
            new Error(
              lang === 'hi'
                ? 'भुगतान सत्यापन सर्वर से संपर्क नहीं हो सका।'
                : 'Could not reach verification server after payment.'
            )
          );
        }
      },
    };

    const RazorpayCtor = window.Razorpay!;
    const rzp = new RazorpayCtor(options);

    rzp.on('payment.failed', (failureEvent: RazorpayFailureEvent) => {
      if (!settled) {
        settled = true;
        const reason = failureEvent?.error?.description || failureEvent?.error?.reason;
        reject(
          new Error(
            reason
              ? `${lang === 'hi' ? 'भुगतान असफल' : 'Payment failed'}: ${reason}`
              : lang === 'hi'
                ? 'भुगतान असफल रहा। कृपया पुनः प्रयास करें।'
                : 'Payment failed. Please try again.'
          )
        );
      }
    });

    rzp.open();
  });
}

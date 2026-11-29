import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { BRAND_INFO } from '../data/catalogData';
import type { Language, LegalPageView } from '../types';

interface Props {
  page: LegalPageView;
  lang: Language;
  onNavigate: (page: LegalPageView) => void;
  onBackToShop: () => void;
  onOpenConsult: () => void;
}

interface PolicySection {
  headingEn: string;
  headingHi: string;
  paragraphsEn: string[];
  paragraphsHi: string[];
  bulletsEn?: string[];
  bulletsHi?: string[];
}

export const LEGAL_PAGE_META: Record<
  LegalPageView,
  {
    path: string;
    titleEn: string;
    titleHi: string;
    shortEn: string;
    shortHi: string;
    subtitleEn: string;
    subtitleHi: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  terms: {
    path: '/terms-and-conditions',
    titleEn: 'Terms & Conditions',
    titleHi: 'नियम एवं शर्तें (Terms & Conditions)',
    shortEn: 'Terms & Conditions',
    shortHi: 'नियम व शर्तें',
    subtitleEn: 'Governing use of AK Ayurveda online storefront, orders, and Razorpay payments.',
    subtitleHi: 'ए के आयुर्वेदा वेबसाइट, ऑनलाइन ऑर्डर और रोजरपे (Razorpay) भुगतान हेतु नियम व शर्तें।',
    icon: FileText,
  },
  privacy: {
    path: '/privacy-policy',
    titleEn: 'Privacy Policy',
    titleHi: 'गोपनीयता नीति (Privacy Policy)',
    shortEn: 'Privacy Policy',
    shortHi: 'गोपनीयता नीति',
    subtitleEn: 'How AK Ayurveda collects, protects, and processes your personal and payment data.',
    subtitleHi: 'ए के आयुर्वेदा आपके व्यक्तिगत विवरण और ऑनलाइन भुगतान डेटा की सुरक्षा कैसे करता है।',
    icon: Lock,
  },
  refund: {
    path: '/cancellation-and-refund-policy',
    titleEn: 'Cancellation & Refund Policy',
    titleHi: 'कैंसिलेशन एवं रिफंड नीति (Cancellation & Refund Policy)',
    shortEn: 'Cancellation & Refund',
    shortHi: 'कैंसिल व रिफंड नीति',
    subtitleEn: 'Clear cancellation windows, replacement terms, and 5–7 business day refund timelines.',
    subtitleHi: 'ऑर्डर कैंसिलेशन समय-सीमा, रिप्लेसमेंट शर्तें और 5–7 कार्यदिवस में रिफंड प्रक्रिया।',
    icon: RotateCcw,
  },
  shipping: {
    path: '/shipping-and-delivery-policy',
    titleEn: 'Shipping & Delivery Policy',
    titleHi: 'शिपिंग एवं डिलीवरी नीति (Shipping & Delivery Policy)',
    shortEn: 'Shipping & Delivery',
    shortHi: 'शिपिंग व डिलीवरी',
    subtitleEn: 'Dispatch schedules, Pan-India delivery timelines, and inclusive shipping rates.',
    subtitleHi: 'डिस्पैच समय, पैन-इंडिया डिलीवरी अवधि और मुफ्त शिपिंग विवरण।',
    icon: Truck,
  },
  contact: {
    path: '/contact-us',
    titleEn: 'Contact Us',
    titleHi: 'संपर्क करें (Contact Us)',
    shortEn: 'Contact Us',
    shortHi: 'संपर्क करें',
    subtitleEn: 'Verified Churu apothecary address, customer support phone, email, and grievance desk.',
    subtitleHi: 'चूरू औषधशाला का प्रमाणित पता, कस्टमर सपोर्ट नंबर, ईमेल और शिकायत निवारण डेस्क।',
    icon: Phone,
  },
  about: {
    path: '/about-us',
    titleEn: 'About AK Ayurveda',
    titleHi: 'ए के आयुर्वेदा के बारे में (About Us)',
    shortEn: 'About Us',
    shortHi: 'हमारे बारे में',
    subtitleEn: 'Our Churu heritage apothecary, 52-herb Chyawanprash craft, and transparent INR pricing.',
    subtitleHi: 'चूरू की हमारी पारंपरिक औषधशाला, 52 जड़ी-बूटियों का च्यवनप्राश निर्माण और पारदर्शी मूल्य।',
    icon: Building2,
  },
};

const POLICY_CONTENT: Record<Exclude<LegalPageView, 'contact' | 'about'>, PolicySection[]> = {
  terms: [
    {
      headingEn: '1. Merchant Identity & Acceptance of Terms',
      headingHi: '1. व्यापार परिचय एवं शर्तों की स्वीकृति',
      paragraphsEn: [
        `Welcome to ${BRAND_INFO.nameEn} ("we", "our", "us"), operating from ${BRAND_INFO.addressEn}. By accessing our website, browsing our Ayurvedic formulations, or placing an order, you agree to be bound by these Terms & Conditions and all applicable laws of India.`,
      ],
      paragraphsHi: [
        `${BRAND_INFO.nameHi} (${BRAND_INFO.nameEn}), पता: ${BRAND_INFO.addressHi}, की आधिकारिक वेबसाइट पर आपका स्वागत है। वेबसाइट का उपयोग करने या कोई ऑर्डर करने पर आप इन नियमों व शर्तों और भारत के लागू कानूनों से सहमत होते हैं।`,
      ],
    },
    {
      headingEn: '2. Products, Transparent INR Pricing & Taxes',
      headingHi: '2. उत्पाद, पारदर्शी मूल्य (INR) एवं कर',
      paragraphsEn: [
        'All product prices listed on AK Ayurveda are displayed in Indian Rupees (INR / ₹) and are inclusive of all applicable taxes (GST). Our flagship 52-Herb AK Ayurveda Chyawanprash is priced at ₹950 for 1 kg and ₹599 for 500 g—both inclusive of taxes and free Pan-India delivery.',
        'Because our Ayurvedic preparations are handcrafted in small fresh batches using natural seasonal herbs, slight variations in color, aroma, or texture between batches are natural indicators of purity.',
      ],
      paragraphsHi: [
        'ए के आयुर्वेदा वेबसाइट पर सभी उत्पादों की कीमतें भारतीय रुपये (₹ / INR) में हैं और सभी लागू करों (GST) सहित हैं। हमारा प्रमुख 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश 1 किलो ₹950 तथा 500 ग्राम ₹599 में उपलब्ध है — दोनों कीमतें सभी कर एवं मुफ्त पैन-इंडिया डिलीवरी सहित हैं।',
        'चूँकि हमारे आयुर्वेदिक उत्पाद ताजी प्राकृतिक जड़ी-बूटियों से छोटे बैच में तैयार किए जाते हैं, इसलिए अलग-अलग बैच में रंग या सुगंध में हल्का प्राकृतिक अंतर शुद्धता का प्रमाण है।',
      ],
    },
    {
      headingEn: '3. Payments & Razorpay Payment Gateway',
      headingHi: '3. ऑनलाइन भुगतान एवं रोजरपे (Razorpay) पेमेंट गेटवे',
      paragraphsEn: [
        'We accept secure online payments via UPI (Google Pay, PhonePe, Paytm, BHIM), Credit Cards, Debit Cards, and Net Banking processed through PCI-DSS compliant Razorpay Payment Gateway, in addition to Cash on Delivery (COD) where serviceable.',
        'Orders paid online are confirmed immediately upon successful payment authorization. If an amount is debited from your bank account during a failed transaction, Razorpay and your issuing bank automatically reverse the amount within 5–7 business days.',
      ],
      paragraphsHi: [
        'हम PCI-DSS प्रमाणित रोजरपे (Razorpay) पेमेंट गेटवे के माध्यम से UPI (GPay, PhonePe, Paytm), डेबिट/क्रेडिट कार्ड और नेट बैंकिंग द्वारा सुरक्षित ऑनलाइन भुगतान स्वीकार करते हैं। इसके अतिरिक्त पात्र पिनकोड पर कैश ऑन डिलीवरी (COD) भी उपलब्ध है।',
        'यदि किसी तकनीकी कारण से भुगतान कट जाता है और ऑर्डर कन्फर्म नहीं होता है, तो रोजरपे और संबंधित बैंक द्वारा राशि 5–7 कार्यदिवस में स्वतः आपके खाते में वापस कर दी जाती है।',
      ],
    },
    {
      headingEn: '4. Ayurvedic Wellness Disclaimer',
      headingHi: '4. आयुर्वेदिक स्वास्थ्य अस्वीकरण',
      paragraphsEn: [
        'Information on our website, herbs encyclopedia, blog, and Vaidya consultation desk is intended for traditional Ayurvedic wellness and general informational guidance. It is not a substitute for emergency medical diagnosis or prescribed allopathic treatment. Pregnant women, nursing mothers, or individuals with chronic medical conditions should consult their physician before starting any new herbal supplement.',
      ],
      paragraphsHi: [
        'हमारी वेबसाइट, जड़ी-बूटी ज्ञानकोश, ब्लॉग और वैद्य परामर्श पर दी गई जानकारी पारंपरिक आयुर्वेदिक स्वास्थ्य मार्गदर्शन के लिए है। यह किसी आपातकालीन चिकित्सीय इलाज का विकल्प नहीं है। गर्भवती महिलाएँ या गंभीर बीमारी से पीड़ित व्यक्ति किसी भी नए हर्बल उत्पाद के सेवन से पहले अपने चिकित्सक से सलाह अवश्य लें।',
      ],
    },
    {
      headingEn: '5. User Accounts, Loyalty Points & Prohibited Conduct',
      headingHi: '5. ग्राहक खाता, लॉयल्टी पॉइंट्स एवं उपयोग नियम',
      paragraphsEn: [
        'Customers are responsible for providing accurate shipping addresses and reachable mobile numbers. Loyalty Points (AyurPoints) and redeemed discount coupons are non-transferable and have no cash-out value outside purchases on AK Ayurveda.',
      ],
      paragraphsHi: [
        'सही डिलीवरी पता और चालू मोबाइल नंबर दर्ज करना ग्राहक की जिम्मेदारी है। आयुर्वेद लॉयल्टी पॉइंट्स और रिडीम किए गए डिस्काउंट कूपन केवल ए के आयुर्वेदा ऑर्डर पर छूट के लिए मान्य हैं और इन्हें नकद में नहीं बदला जा सकता।',
      ],
    },
    {
      headingEn: '6. Governing Law & Jurisdiction',
      headingHi: '6. लागू कानून एवं न्याय क्षेत्र',
      paragraphsEn: [
        'These Terms & Conditions shall be governed by and construed in accordance with the laws of India. Any disputes arising out of transactions or website usage shall be subject to the exclusive jurisdiction of the courts in Churu, Rajasthan, India.',
      ],
      paragraphsHi: [
        'ये नियम व शर्तें भारत के कानूनों के अंतर्गत शासित हैं। किसी भी विवाद की स्थिति में न्यायिक क्षेत्राधिकार केवल चूरू, राजस्थान (भारत) के न्यायालयों के अधीन होगा।',
      ],
    },
  ],
  privacy: [
    {
      headingEn: '1. Information We Collect',
      headingHi: '1. हम कौन-सी जानकारी एकत्र करते हैं',
      paragraphsEn: [
        'When you browse AK Ayurveda, sign in with Google, place an order, or consult our Vaidya desk, we collect only the details required to fulfill your order and personalize your wellness experience:',
      ],
      paragraphsHi: [
        'जब आप ए के आयुर्वेदा पर खाता बनाते हैं, ऑर्डर करते हैं या वैद्य परामर्श लेते हैं, तो हम केवल ऑर्डर डिलीवरी और ग्राहक सेवा के लिए आवश्यक जानकारी एकत्र करते हैं:',
      ],
      bulletsEn: [
        'Identity & Contact Details: Name, email address, and mobile phone number.',
        'Delivery Information: Full shipping address, city, state, and 6-digit pincode.',
        'Order & Loyalty Records: Purchased items, PDF invoices, AyurPoints balance, and redeemed coupons.',
        'Optional Preferences: Ayurvedic Prakriti (Dosha) selection, bookmarked herbs, and notification settings.',
      ],
      bulletsHi: [
        'पहचान व संपर्क विवरण: आपका नाम, ईमेल और मोबाइल नंबर।',
        'डिलीवरी विवरण: पूरा पता, शहर, राज्य और 6 अंकों का पिनकोड।',
        'ऑर्डर व लॉयल्टी रिकॉर्ड: खरीदे गए उत्पाद, PDF इनवॉइस, आयुर्वेद पॉइंट्स और कूपन।',
        'वैकल्पिक प्राथमिकताएँ: आयुर्वेदिक प्रकृति (दोष), सहेजी जड़ी-बूटियाँ और नोटिफिकेशन सेटिंग्स।',
      ],
    },
    {
      headingEn: '2. Payment Data Security (Razorpay PCI-DSS Compliance)',
      headingHi: '2. भुगतान डेटा की सुरक्षा (Razorpay PCI-DSS मानक)',
      paragraphsEn: [
        'All online payments (UPI, Credit/Debit Cards, Net Banking) are encrypted and processed securely through Razorpay Software Private Limited, which complies with PCI-DSS security standards.',
        'AK Ayurveda does NOT store your full debit/credit card number, CVV, expiry details, net banking passwords, or UPI PIN on our servers or database at any time.',
      ],
      paragraphsHi: [
        'सभी ऑनलाइन भुगतान (UPI, डेबिट/क्रेडिट कार्ड, नेट बैंकिंग) PCI-DSS सुरक्षित मानकों के अनुरूप रोजरपे (Razorpay) के माध्यम से एन्क्रिप्टेड रूप में प्रोसेस किए जाते हैं।',
        'ए के आयुर्वेदा कभी भी आपका पूरा कार्ड नंबर, CVV, नेट बैंकिंग पासवर्ड या UPI PIN अपने सर्वर या डेटाबेस में सेव नहीं करता है।',
      ],
    },
    {
      headingEn: '3. How We Use & Share Your Information',
      headingHi: '3. आपकी जानकारी का उपयोग और साझाकरण',
      paragraphsEn: [
        'We use your information strictly to process orders, dispatch shipments via trusted courier partners, issue GST/tax invoices, share delivery status notifications, and respond to customer queries.',
        'We never sell, rent, or trade your personal contact details to third-party marketers. Data is shared only with authorized logistics partners (for delivery) and Razorpay (for payment processing & refunds), or when required by Indian law.',
      ],
      paragraphsHi: [
        'आपकी जानकारी का उपयोग केवल ऑर्डर प्रोसेस करने, कूरियर द्वारा डिलीवरी करने, इनवॉइस जारी करने और ग्राहक सहायता प्रदान करने के लिए किया जाता है।',
        'हम आपका डेटा किसी भी थर्ड-पार्टी मार्केटर को नहीं बेचते हैं। विवरण केवल अधिकृत कूरियर पार्टनर और पेमेंट गेटवे (Razorpay) के साथ ऑर्डर व रिफंड पूरा करने हेतु साझा किया जाता है।',
      ],
    },
    {
      headingEn: '4. Data Storage, Offline Cache & Your Rights',
      headingHi: '4. डेटा सुरक्षा, ऑफ़लाइन कैश एवं आपके अधिकार',
      paragraphsEn: [
        'Your account data is protected via Google Authentication, optional 6-digit MFA PIN protection, and strict database ownership rules. You may update your profile, export a complete JSON backup of your account data directly from your Account Dashboard, or request deletion by emailing care@akayurvedachuru.in.',
      ],
      paragraphsHi: [
        'आपका खाता गूगल ऑथेंटिकेशन, वैकल्पिक 6-अंकीय MFA पिन सुरक्षा और कड़े डेटाबेस नियमों से सुरक्षित है। आप अपने अकाउंट डैशबोर्ड से कभी भी प्रोफाइल अपडेट कर सकते हैं, पर्सनल डेटा बैकअप डाउनलोड कर सकते हैं या डेटा हटाने हेतु care@akayurvedachuru.in पर अनुरोध भेज सकते हैं।',
      ],
    },
    {
      headingEn: '5. Grievance Officer (IT Rules & DPDP Compliance)',
      headingHi: '5. शिकायत निवारण अधिकारी (Grievance Officer)',
      paragraphsEn: [
        `For any privacy concerns or data requests, please contact our Grievance Officer at AK Ayurveda, ${BRAND_INFO.addressEn}. Phone: ${BRAND_INFO.phone} · Email: ${BRAND_INFO.email}. All privacy queries are acknowledged within 48 hours.`,
      ],
      paragraphsHi: [
        `गोपनीयता से जुड़े किसी भी प्रश्न के लिए हमारे शिकायत निवारण अधिकारी से संपर्क करें — ए के आयुर्वेदा, ${BRAND_INFO.addressHi}। फ़ोन: ${BRAND_INFO.phone} · ईमेल: ${BRAND_INFO.email}। हम 48 घंटों के भीतर उत्तर देते हैं।`,
      ],
    },
  ],
  refund: [
    {
      headingEn: '1. Order Cancellation Policy',
      headingHi: '1. ऑर्डर कैंसिलेशन नीति (Cancellation Policy)',
      paragraphsEn: [
        'You may cancel your order anytime BEFORE it is packed and dispatched from our Churu facility (typically within 12 hours of placing the order).',
        'Confirmed orders can be cancelled with one click inside Account Dashboard → Order Tracking, or by calling/WhatsApping us at +91 96725 32191 with your Order Number (e.g. AKA-XXXXXX). Once an order has been shipped/dispatched, it cannot be cancelled online.',
      ],
      paragraphsHi: [
        'आप अपना ऑर्डर चूरू औषधशाला से पैक और डिस्पैच होने से पहले (सामान्यतः ऑर्डर करने के 12 घंटों के भीतर) कभी भी रद्द कर सकते हैं।',
        'ऑर्डर रद्द करने के लिए अकाउंट डैशबोर्ड → ऑर्डर ट्रैकिंग में "रद्द करें" बटन दबाएँ या अपने ऑर्डर नंबर के साथ +91 96725 32191 पर कॉल/व्हाट्सऐप करें। एक बार ऑर्डर शिप हो जाने के बाद उसे ऑनलाइन रद्द नहीं किया जा सकता।',
      ],
    },
    {
      headingEn: '2. Return & Replacement Eligibility (Ayurvedic Consumables)',
      headingHi: '2. रिटर्न एवं रिप्लेसमेंट पात्रता',
      paragraphsEn: [
        'Because Chyawanprash, Churnas, and Herbal Elixirs are consumable health products, opened or used jars cannot be returned for hygiene and safety reasons. However, we offer a 100% free replacement or full refund in the following cases:',
      ],
      paragraphsHi: [
        'चूँकि च्यवनप्राश, चूर्ण और हर्बल रस उपभोग योग्य स्वास्थ्य उत्पाद हैं, इसलिए खुले या उपयोग किए गए जार वापस नहीं लिए जा सकते। हालाँकि, निम्नलिखित स्थितियों में हम 100% मुफ्त रिप्लेसमेंट या पूरा रिफंड प्रदान करते हैं:',
      ],
      bulletsEn: [
        'Glass jar arrived broken, cracked, or leaking during courier transit.',
        'You received an incorrect product, wrong pack size, or missing item.',
        'The tamper-evident inner seal was damaged upon delivery.',
        'Claim Window: Please share clear photos or a short unboxing video within 48 hours of delivery via WhatsApp (+91 96725 32191) or email (care@akayurvedachuru.in) with your Order ID.',
      ],
      bulletsHi: [
        'कूरियर ट्रांसिट के दौरान काँच का जार टूट गया हो या लीक हो गया हो।',
        'आपको गलत उत्पाद, गलत पैक साइज या कम मात्रा प्राप्त हुई हो।',
        'डिलीवरी के समय जार की आंतरिक सील पहले से टूटी हुई हो।',
        'दावा समय-सीमा: डिलीवरी के 48 घंटों के भीतर ऑर्डर नंबर के साथ स्पष्ट फोटो या छोटा अनबॉक्सिंग वीडियो व्हाट्सऐप (+91 96725 32191) या ईमेल (care@akayurvedachuru.in) पर भेजें।',
      ],
    },
    {
      headingEn: '3. Refund Processing Timeline (Razorpay Original Payment Mode)',
      headingHi: '3. रिफंड प्रक्रिया एवं समय-सीमा',
      paragraphsEn: [
        'Once your cancellation or damaged-item refund request is verified and approved by our Churu support desk, we initiate the refund within 2 business days.',
        'For Prepaid Orders (UPI, Credit/Debit Card, Net Banking paid via Razorpay), the approved refund amount will be credited automatically back to your original payment source within 5–7 business days depending on your bank.',
        'For Cash on Delivery (COD) Orders, approved refunds are transferred directly to your verified bank account or UPI ID within 5–7 business days.',
      ],
      paragraphsHi: [
        'कैंसिलेशन या क्षतिग्रस्त उत्पाद का रिफंड स्वीकृत होने के बाद हमारी टीम 2 कार्यदिवस के भीतर रिफंड शुरू (initiate) कर देती है।',
        'प्रीपेड ऑर्डर (Razorpay द्वारा UPI, डेबिट/क्रेडिट कार्ड या नेट बैंकिंग) की राशि आपके मूल भुगतान माध्यम में 5–7 कार्यदिवस के भीतर स्वतः क्रेडिट हो जाएगी।',
        'कैश ऑन डिलीवरी (COD) ऑर्डर का स्वीकृत रिफंड 5–7 कार्यदिवस में सीधे आपके बैंक खाते या UPI ID में ट्रांसफर किया जाएगा।',
      ],
    },
  ],
  shipping: [
    {
      headingEn: '1. Dispatch & Processing Time',
      headingHi: '1. ऑर्डर प्रोसेसिंग एवं डिस्पैच समय',
      paragraphsEn: [
        'Every jar of 52-Herb AK Ayurveda Chyawanprash is freshly inspected, tamper-sealed, and wrapped in multi-layer shock-proof protective packaging at our Churu, Rajasthan facility.',
        'Orders confirmed before 4:00 PM IST (Monday to Sunday) are dispatched on the same day or within 1–2 business days maximum.',
      ],
      paragraphsHi: [
        '52 जड़ी-बूटियों वाले ए के आयुर्वेदा च्यवनप्राश के हर काँच के जार को चूरू औषधशाला में सुरक्षित सील और मल्टी-लेयर शॉक-प्रूफ पैकिंग में पैक किया जाता है।',
        'शाम 4:00 बजे से पहले कन्फर्म हुए ऑर्डर उसी दिन या अधिकतम 1–2 कार्यदिवस के भीतर डिस्पैच कर दिए जाते हैं।',
      ],
    },
    {
      headingEn: '2. Estimated Delivery Timelines Across India',
      headingHi: '2. अनुमानित डिलीवरी समय-सीमा',
      paragraphsEn: [
        'We ship across all serviceable Indian pincodes via reliable national courier partners and local express dispatch in Churu:',
      ],
      paragraphsHi: [
        'हम विश्वसनीय कूरियर पार्टनर्स और चूरू लोकल एक्सप्रेस सेवा के माध्यम से पूरे भारत में डिलीवरी करते हैं:',
      ],
      bulletsEn: [
        'Churu City (Subash Chowk, Naya Bass & local wards): Same-day delivery or direct store pickup (10:00 AM – 10:00 PM).',
        'Rajasthan (Jaipur, Sikar, Bikaner, Jhunjhunu, Jodhpur, Udaipur): 2–3 business days.',
        'Metro & Pan-India Locations (Delhi NCR, Mumbai, Pune, Bengaluru, Kolkata & other states): 4–7 business days.',
        'Remote / North-East Pincodes: 6–8 business days depending on courier connectivity.',
      ],
      bulletsHi: [
        'चूरू शहर (सुभाष चौक, नया बास एवं स्थानीय क्षेत्र): उसी दिन डिलीवरी या स्टोर पिकअप (सुबह 10:00 – रात 10:00)।',
        'राजस्थान (जयपुर, सीकर, बीकानेर, झुंझुनूं, जोधपुर, उदयपुर): 2–3 कार्यदिवस।',
        'मेट्रो एवं पैन-इंडिया (दिल्ली NCR, मुंबई, पुणे, बेंगलुरु, कोलकाता व अन्य राज्य): 4–7 कार्यदिवस।',
        'दुर्गम / उत्तर-पूर्वी पिनकोड: कूरियर कनेक्टिविटी के अनुसार 6–8 कार्यदिवस।',
      ],
    },
    {
      headingEn: '3. Shipping Charges (Transparent & Tax-Inclusive)',
      headingHi: '3. शिपिंग शुल्क विवरण',
      paragraphsEn: [
        'Free Pan-India shipping is included on all orders of ₹599 or above. Both our 1 kg Chyawanprash (₹950) and 500 g Chyawanprash (₹599) packs qualify for free delivery and are inclusive of all taxes.',
        'For smaller herbal churna/elixir orders below ₹599, a nominal flat shipping fee of ₹60 is displayed clearly at checkout before payment.',
      ],
      paragraphsHi: [
        '₹599 या उससे अधिक के सभी ऑर्डर पर पैन-इंडिया डिलीवरी बिल्कुल मुफ्त है। हमारा 1 किलो च्यवनप्राश (₹950) और 500 ग्राम पैक (₹599) दोनों सभी कर एवं मुफ्त डिलीवरी सहित हैं।',
        '₹599 से कम के ऑर्डर पर मात्र ₹60 का फ्लैट डिलीवरी शुल्क लागू होता है, जो भुगतान से पहले चेकआउट में स्पष्ट दिखता है।',
      ],
    },
    {
      headingEn: '4. Order Tracking & Undelivered Shipments',
      headingHi: '4. लाइव ऑर्डर ट्रैकिंग एवं सहायता',
      paragraphsEn: [
        'Customers can monitor live 4-stage shipment progress (Processing → Packed → Shipped → Delivered) and download formatted PDF invoices inside Account Dashboard → Order Tracking. For urgent delivery assistance, call +91 96725 32191.',
      ],
      paragraphsHi: [
        'ग्राहक अपने अकाउंट डैशबोर्ड → ऑर्डर ट्रैकिंग में 4-चरणीय लाइव स्थिति (प्रोसेसिंग → पैक → शिप → डिलीवर) देख सकते हैं और PDF इनवॉइस डाउनलोड कर सकते हैं। किसी भी सहायता हेतु +91 96725 32191 पर संपर्क करें।',
      ],
    },
  ],
};

const PAGE_ORDER: LegalPageView[] = ['terms', 'privacy', 'refund', 'shipping', 'contact', 'about'];

export const LegalPagesSection: React.FC<Props> = ({
  page,
  lang,
  onNavigate,
  onBackToShop,
  onOpenConsult,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactOrderNo, setContactOrderNo] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  const meta = LEGAL_PAGE_META[page];
  const HeaderIcon = meta.icon;

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactMessage.trim()) return;
    setContactSubmitted(true);
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Top Bar: Back + Policy Switcher */}
      <div className="flex flex-col gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
        <button
          type="button"
          onClick={onBackToShop}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-stone-400 hover:text-[#1B4332] dark:hover:text-emerald-400 self-start cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{lang === 'hi' ? 'स्टोर पर वापस जाएँ' : 'Back to Store'}</span>
        </button>

        {/* Horizontal Quick Navigation across all Razorpay Compliance Pages */}
        <nav
          aria-label={lang === 'hi' ? 'कानूनी एवं नीति पेज' : 'Policies & Legal Pages'}
          className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-900 rounded-lg overflow-x-auto"
        >
          {PAGE_ORDER.map((id) => {
            const item = LEGAL_PAGE_META[id];
            const active = page === id;
            return (
              <a
                key={id}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  setContactSubmitted(false);
                  onNavigate(id);
                }}
                className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-[#161C18] text-stone-900 dark:text-stone-100 shadow-sm'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-200'
                }`}
              >
                {lang === 'hi' ? item.shortHi : item.shortEn}
              </a>
            );
          })}
        </nav>
      </div>

      {/* Page Heading */}
      <div className="max-w-3xl space-y-3">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
          <HeaderIcon className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'hi'
              ? 'ए के आयुर्वेदा (AK Ayurveda), चूरू · आधिकारिक नीति दस्तावेज़'
              : 'AK Ayurveda, Churu · Official Store Policy & Business Information'}
          </span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
          {lang === 'hi' ? meta.titleHi : meta.titleEn}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-stone-300">
          {lang === 'hi' ? meta.subtitleHi : meta.subtitleEn}
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400 font-mono">
          {lang === 'hi'
            ? 'अंतिम अपडेट: 29 नवंबर 2026 · लागू क्षेत्र: भारत (INR ₹)'
            : 'Last Updated: November 29, 2026 · Applicable Jurisdiction: India (INR ₹)'}
        </p>
      </div>

      {/* BODY: Standard Policy Pages (Terms / Privacy / Refund / Shipping) */}
      {(page === 'terms' || page === 'privacy' || page === 'refund' || page === 'shipping') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <article className="lg:col-span-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 sm:p-8 space-y-7">
            {POLICY_CONTENT[page].map((section) => {
              const paragraphs = lang === 'hi' ? section.paragraphsHi : section.paragraphsEn;
              const bullets = lang === 'hi' ? section.bulletsHi : section.bulletsEn;
              return (
                <div key={section.headingEn} className="space-y-3">
                  <h2 className="font-display text-lg sm:text-xl font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? section.headingHi : section.headingEn}
                  </h2>
                  {paragraphs.map((p) => (
                    <p
                      key={p}
                      className="text-sm leading-relaxed text-stone-600 dark:text-stone-300"
                    >
                      {p}
                    </p>
                  ))}
                  {bullets && bullets.length > 0 && (
                    <ul className="space-y-2 pl-4 list-disc text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                      {bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </article>

          {/* Verified Merchant Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-stone-900 dark:text-stone-100">
                <ShieldCheck className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 shrink-0" />
                <span>
                  {lang === 'hi' ? 'प्रमाणित व्यापारी विवरण' : 'Verified Merchant Details'}
                </span>
              </div>
              <div className="space-y-2.5 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                <p className="font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? `${BRAND_INFO.nameHi} (${BRAND_INFO.nameEn})` : BRAND_INFO.nameEn}
                </p>
                <p>{lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn}</p>
                <p className="font-mono tabular-nums">
                  {lang === 'hi' ? 'फ़ोन: ' : 'Phone: '}
                  <a href={`tel:+${BRAND_INFO.phoneRaw}`} className="hover:underline">
                    {BRAND_INFO.phone}
                  </a>
                </p>
                <p className="font-mono">
                  {lang === 'hi' ? 'ईमेल: ' : 'Email: '}
                  <a href={`mailto:${BRAND_INFO.email}`} className="hover:underline">
                    {BRAND_INFO.email}
                  </a>
                </p>
                <p>{lang === 'hi' ? BRAND_INFO.hoursHi : BRAND_INFO.hoursEn}</p>
              </div>
              <div className="pt-3 border-t border-stone-100 dark:border-stone-800">
                <a
                  href="/contact-us"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className="inline-flex w-full items-center justify-center rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors"
                >
                  {lang === 'hi' ? 'सपोर्ट डेस्क से संपर्क करें' : 'Contact Support Desk'}
                </a>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* BODY: CONTACT US PAGE */}
      {page === 'contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Official Merchant & Grievance Contact Card */}
          <div className="lg:col-span-5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 sm:p-7 space-y-6">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_INFO.logoUrl}
                alt="AK Ayurveda Churu"
                className="w-12 h-12 rounded-full object-cover border border-stone-200 dark:border-stone-700"
              />
              <div>
                <h2 className="font-display text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? `${BRAND_INFO.nameHi} (${BRAND_INFO.nameEn})` : BRAND_INFO.nameEn}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {lang === 'hi'
                    ? 'पंजीकृत औषधशाला एवं ग्राहक सहायता केंद्र'
                    : 'Registered Apothecary & Customer Support Desk'}
                </p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-stone-700 dark:text-stone-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'पंजीकृत पता (Operational Address)' : 'Operational Address'}
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    {lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'फ़ोन व व्हाट्सऐप हेल्पलाइन' : 'Phone & WhatsApp Helpline'}
                  </p>
                  <a
                    href={`tel:+${BRAND_INFO.phoneRaw}`}
                    className="mt-0.5 inline-block font-mono tabular-nums hover:underline"
                  >
                    {BRAND_INFO.phone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'आधिकारिक ईमेल व शिकायत निवारण' : 'Official Email & Grievances'}
                  </p>
                  <a
                    href={`mailto:${BRAND_INFO.email}`}
                    className="mt-0.5 inline-block font-mono text-xs sm:text-sm hover:underline"
                  >
                    {BRAND_INFO.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#1B4332] dark:text-emerald-400 mt-1 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-stone-900 dark:text-stone-100">
                    {lang === 'hi' ? 'कार्य समय (Support Hours)' : 'Support Hours'}
                  </p>
                  <p className="mt-0.5">{lang === 'hi' ? BRAND_INFO.hoursHi : BRAND_INFO.hoursEn}</p>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100 dark:border-stone-800 flex flex-wrap gap-2.5">
              <a
                href={`https://wa.me/${BRAND_INFO.phoneRaw}?text=${encodeURIComponent(
                  'नमस्ते AK Ayurveda Churu, मुझे ऑर्डर / उत्पाद के संबंध में सहायता चाहिए।'
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1B4332] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support</span>
              </a>
              <button
                type="button"
                onClick={onOpenConsult}
                className="flex-1 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                {lang === 'hi' ? 'लाइव वैद्य चैट' : 'Live Vaidya Chat'}
              </button>
            </div>
          </div>

          {/* Direct Support & Refund/Order Query Form */}
          <div className="lg:col-span-7 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi'
                  ? 'ऑर्डर, रिफंड या उत्पाद पूछताछ भेजें'
                  : 'Send an Order, Refund, or Product Inquiry'}
              </h2>
              <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
                {lang === 'hi'
                  ? 'हमारी चूरू सपोर्ट टीम 24 कार्य घंटों के भीतर आपको उत्तर देती है।'
                  : 'Our Churu customer care desk responds to all inquiries within 24 business hours.'}
              </p>
            </div>

            {contactSubmitted ? (
              <div className="rounded-xl border border-[#1B4332]/30 bg-[#1B4332]/5 dark:bg-emerald-950/30 p-6 space-y-3">
                <div className="flex items-center gap-2 text-[#1B4332] dark:text-emerald-400 font-semibold text-sm">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>
                    {lang === 'hi'
                      ? 'आपका संदेश प्राप्त हो गया है!'
                      : 'Your inquiry has been received!'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
                  {lang === 'hi'
                    ? `धन्यवाद ${contactName}। हमारी टीम जल्द ही आपसे संपर्क करेगी। त्वरित उत्तर के लिए आप सीधे ${BRAND_INFO.phone} पर व्हाट्सऐप या कॉल भी कर सकते हैं।`
                    : `Thank you, ${contactName}. Our Churu team will respond shortly. For urgent order or refund assistance, you may also call or WhatsApp ${BRAND_INFO.phone}.`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setContactSubmitted(false);
                    setContactMessage('');
                    setContactOrderNo('');
                  }}
                  className="text-xs font-semibold text-[#1B4332] dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {lang === 'hi' ? 'नया संदेश भेजें' : 'Send another inquiry'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      {lang === 'hi' ? 'आपका नाम *' : 'Full Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={lang === 'hi' ? 'अपना पूरा नाम लिखें' : 'Enter your full name'}
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                      {lang === 'hi' ? 'मोबाइल नंबर / ईमेल *' : 'Phone or Email *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    {lang === 'hi' ? 'ऑर्डर नंबर (वैकल्पिक)' : 'Order Number (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={contactOrderNo}
                    onChange={(e) => setContactOrderNo(e.target.value)}
                    placeholder="AKA-123456"
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm font-mono text-stone-900 dark:text-stone-100"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1.5">
                    {lang === 'hi' ? 'आपका संदेश *' : 'Message *'}
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? 'ऑर्डर, डिलीवरी, कैंसिलेशन या उत्पाद के बारे में अपना प्रश्न लिखें...'
                        : 'Write your question about an order, delivery, refund, or product...'
                    }
                    className="w-full rounded-lg border border-stone-200 dark:border-stone-700 bg-transparent px-3.5 py-2.5 text-sm text-stone-900 dark:text-stone-100"
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-lg bg-[#1B4332] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'संदेश सबमिट करें' : 'Submit Inquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* BODY: ABOUT US PAGE */}
      {page === 'about' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi'
                  ? 'चूरू (राजस्थान) की शुद्ध आयुर्वेदिक परंपरा'
                  : 'Authentic Ayurvedic Heritage Crafted in Churu, Rajasthan'}
              </h2>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {lang === 'hi'
                  ? 'ए के आयुर्वेदा (AK Ayurveda) चूरू, राजस्थान में स्थित एक समर्पित पारंपरिक आयुर्वेदिक औषधशाला और ऑनलाइन वेलनेस स्टोर है। हमारा उद्देश्य हर भारतीय परिवार तक बिना किसी मिलावट या केमिकल प्रिजर्वेटिव के शुद्ध, ताजी और शास्त्रीय विधि से तैयार आयुर्वेदिक औषधियाँ पहुँचाना है।'
                  : 'AK Ayurveda is a heritage Ayurvedic apothecary and direct-to-consumer wellness brand based in Churu, Rajasthan. Our mission is to deliver pure, small-batch classical Ayurvedic formulations—free from synthetic preservatives and shortcuts—directly from our apothecary to families across India.'}
              </p>
              <p className="text-sm leading-relaxed text-stone-600 dark:text-stone-300">
                {lang === 'hi'
                  ? 'हमारा प्रमुख उत्पाद 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश 18 घंटे की धीमी क्वाथ विधि से ताजे हरे आँवले, शुद्ध बिलोना गाय के घी, असली कश्मीरी केसर और जंगली शहद के साथ फूड-ग्रेड काँच के जार में पैक किया जाता है। इसके साथ ही हम शुगर-फ्री च्यवनप्राश, नागौरी अश्वगंधा चूर्ण, गिलोय-तुलसी रस और त्रिफला चूर्ण भी तैयार करते हैं।'
                  : 'Our flagship 52-Herb AK Ayurveda Chyawanprash is prepared through an 18-hour traditional Kwath decoction using fresh seasonal green Amla pulp, pure Bilona cow ghee, Kashmiri saffron, and raw honey sealed in food-grade glass jars. Alongside Chyawanprash, we craft Sugar-Free Chyawanprash, Nagori Ashwagandha Churna, Giloy-Tulsi Immunity Elixir, and Triphala Shuddhi Churna.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-stone-100 dark:border-stone-800">
                <div className="space-y-1">
                  <p className="font-mono text-xl font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                    ₹950 / 1 kg
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {lang === 'hi'
                      ? '52 जड़ी-बूटी च्यवनप्राश (कर व डिलीवरी सहित)'
                      : '52-Herb Chyawanprash (Incl. taxes & delivery)'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-xl font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                    ₹599 / 500 g
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {lang === 'hi'
                      ? 'स्टार्टर काँच जार (कर व डिलीवरी सहित)'
                      : 'Starter Glass Jar (Incl. taxes & delivery)'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-mono text-xl font-semibold text-[#1B4332] dark:text-emerald-400 tabular-nums">
                    100% Pure
                  </p>
                  <p className="text-xs text-stone-500 dark:text-stone-400">
                    {lang === 'hi'
                      ? 'शून्य प्रिजर्वेटिव · चूरू से सीधा डिस्पैच'
                      : 'Zero preservatives · Direct Churu dispatch'}
                  </p>
                </div>
              </div>

              <div className="pt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onBackToShop}
                  className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'उत्पाद संग्रह देखें' : 'Explore Our Store'}
                </button>
                <a
                  href="/contact-us"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('contact');
                  }}
                  className="rounded-lg border border-stone-300 dark:border-stone-700 px-5 py-2.5 text-xs font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  {lang === 'hi' ? 'चूरू स्टोर संपर्क विवरण' : 'View Churu Store Contact'}
                </a>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
              <h3 className="font-display text-base font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'व्यवसाय एवं अनुपालन सारांश' : 'Business & Compliance Summary'}
              </h3>
              <dl className="space-y-3 text-xs">
                <div>
                  <dt className="text-stone-500 dark:text-stone-400">
                    {lang === 'hi' ? 'ब्रांड / व्यापार नाम' : 'Business Name'}
                  </dt>
                  <dd className="font-semibold text-stone-900 dark:text-stone-100 mt-0.5">
                    AK Ayurveda (ए के आयुर्वेदा)
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400">
                    {lang === 'hi' ? 'श्रेणी' : 'Category'}
                  </dt>
                  <dd className="text-stone-800 dark:text-stone-200 mt-0.5">
                    Ayurvedic & Herbal Wellness Products (D2C E-Commerce)
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400">
                    {lang === 'hi' ? 'पंजीकृत पता' : 'Registered Location'}
                  </dt>
                  <dd className="text-stone-800 dark:text-stone-200 mt-0.5 leading-relaxed">
                    {lang === 'hi' ? BRAND_INFO.addressHi : BRAND_INFO.addressEn}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-500 dark:text-stone-400">
                    {lang === 'hi' ? 'संपर्क' : 'Support Contact'}
                  </dt>
                  <dd className="font-mono text-stone-800 dark:text-stone-200 mt-0.5">
                    {BRAND_INFO.phone} · {BRAND_INFO.email}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

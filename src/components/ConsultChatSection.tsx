import React, { useEffect, useRef, useState } from 'react';
import { Phone, Send, UserCheck } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BRAND_INFO } from '../data/catalogData';
import type { ConsultationMessage, ConsultationThread, Language } from '../types';
import { formatFirestoreDate, sendConsultationChat } from '../services/storeService';

interface Props {
  lang: Language;
  user: User | null;
  onSignIn: () => Promise<void>;
}

const QUICK_TOPICS = [
  {
    id: 'dosage',
    labelHi: 'च्यवनप्राश की सही मात्रा व समय',
    labelEn: 'Chyawanprash dosage & timing',
    guidanceHi:
      'बड़ों के लिए सुबह या रात को गुनगुने दूध के साथ 1–2 चम्मच तथा 4–12 वर्ष के बच्चों के लिए आधा चम्मच सर्वोत्तम है।',
    guidanceEn:
      'Adults: 1–2 teaspoons daily with warm milk morning or night. Children (4–12 yrs): half teaspoon daily.',
  },
  {
    id: 'diabetic',
    labelHi: 'डायबिटीज में शुगर-फ्री विकल्प',
    labelEn: 'Sugar-free option for diabetics',
    guidanceHi:
      'मधुमेह रोगियों के लिए हमारा ए के मधुशून्य शुगर-फ्री च्यवनप्राश बिना रिफाइंड चीनी के जामुन बीज और गिलोय से तैयार किया गया है।',
    guidanceEn:
      'Our AK Madhushunya Sugar-Free Chyawanprash contains zero refined sugar and is enriched with Jamun seed and Giloy.',
  },
  {
    id: 'immunity',
    labelHi: 'सर्दी-जुकाम व इम्युनिटी सलाह',
    labelEn: 'Seasonal immunity advice',
    guidanceHi:
      'सुबह खाली पेट 20 मिली ए के गिलोय-तुलसी रस और रात को गुनगुने दूध के साथ 52 जड़ी-बूटियों वाला ए के आयुर्वेदा च्यवनप्राश लें।',
    guidanceEn:
      'Pair 20ml AK Giloy-Tulsi Elixir in the morning with 1 teaspoon of 52-Herb AK Ayurveda Chyawanprash and warm milk at night.',
  },
  {
    id: 'order',
    labelHi: 'ऑर्डर व चूरू स्टोर पिकअप सहायता',
    labelEn: 'Order & Churu store pickup help',
    guidanceHi:
      'चूरू शहर (सुभाष चौक, नया बास) में उसी दिन डिलीवरी या सीधे स्टोर से पिकअप उपलब्ध है। अधिक जानकारी के लिए +91 96725 32191 पर कॉल करें।',
    guidanceEn:
      'Same-day delivery and store pickup available at Subash Chowk, Naya Bass, Churu. Call +91 96725 32191 for urgent orders.',
  },
];

export const ConsultChatSection: React.FC<Props> = ({ lang, user, onSignIn }) => {
  const [selectedTopic, setSelectedTopic] = useState(QUICK_TOPICS[0]);
  const [thread, setThread] = useState<ConsultationThread | null>(null);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) {
      setThread(null);
      setMessages([]);
      return;
    }

    const threadId = `thread_${user.uid}`;
    const qThreads = query(
      collection(db, 'consultations'),
      where('userId', '==', user.uid)
    );

    const unsubThread = onSnapshot(
      qThreads,
      (snap) => {
        const found = snap.docs.find((d) => d.id === threadId) || snap.docs[0];
        if (found) {
          setThread({ id: found.id, ...(found.data() as Omit<ConsultationThread, 'id'>) });
        } else {
          setThread(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'consultations')
    );

    return () => unsubThread();
  }, [user]);

  useEffect(() => {
    if (!user || !thread) {
      setMessages([]);
      return;
    }

    const msgCol = collection(db, 'consultations', thread.id, 'messages');
    const qMsgs = query(
      msgCol,
      where('threadOwnerId', '==', user.uid),
      orderBy('createdAt', 'asc')
    );

    const unsubMsgs = onSnapshot(
      qMsgs,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ConsultationMessage, 'id'>),
          }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, `consultations/${thread.id}/messages`)
    );

    return () => unsubMsgs();
  }, [user, thread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    if (!user) {
      await onSignIn();
      return;
    }
    setSending(true);
    try {
      await sendConsultationChat(
        user,
        thread,
        lang === 'hi' ? selectedTopic.labelHi : selectedTopic.labelEn,
        input.trim(),
        false
      );
      setInput('');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-6 py-12 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2D6A4F] dark:text-emerald-400">
            {lang === 'hi' ? 'चूरू आयुर्वेदिक परामर्श केंद्र' : 'Churu Ayurvedic Consultation Desk'}
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-stone-900 dark:text-stone-100">
            {lang === 'hi' ? 'विशेषज्ञ वैद्य परामर्श एवं लाइव चैट' : 'Vaidya Consultation & Live Support'}
          </h1>
          <p className="mt-3 text-base text-stone-600 dark:text-stone-300">
            {lang === 'hi'
              ? 'अपनी प्रकृति, च्यवनप्राश सेवन या ऑर्डर से जुड़ा कोई भी प्रश्न सीधे हमारे वैद्य डेस्क को भेजें।'
              : 'Ask our AK Ayurveda Churu specialists about Prakriti balance, Chyawanprash dosage, or active orders.'}
          </p>
        </div>

        <a
          href={`tel:+${BRAND_INFO.phoneRaw}`}
          className="inline-flex items-center gap-2 rounded-lg border border-stone-300 dark:border-stone-700 px-4 py-2.5 text-sm font-medium text-stone-800 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap shrink-0"
        >
          <Phone className="w-4 h-4 text-[#1B4332] dark:text-emerald-400" />
          <span className="font-mono tabular-nums">{BRAND_INFO.phone}</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left: Specialists & Quick Topics */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-[#1B4332] text-white flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                  {lang === 'hi' ? 'वैद्य आचार्य राजेश शर्मा' : 'Vaidya Acharya Rajesh Sharma'}
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  {lang === 'hi' ? 'रसायन एवं इम्युनिटी विशेषज्ञ · चूरू' : 'Rasayana & Immunity Specialist · Churu'}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              {lang === 'hi'
                ? `परामर्श समय: ${BRAND_INFO.hoursHi}। लाइव चैट में भेजे गए संदेश सीधे हमारे एडमिन वैद्य डेस्क पर प्राप्त होते हैं।`
                : `Consultation Hours: ${BRAND_INFO.hoursEn}. Messages sent here route directly to our Churu Vaidya desk.`}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] p-6 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
              {lang === 'hi' ? 'त्वरित परामर्श विषय चुनें' : 'Select Quick Consultation Topic'}
            </h3>
            <div className="space-y-2">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  onClick={() => setSelectedTopic(topic)}
                  className={`w-full text-left rounded-lg px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                    selectedTopic.id === topic.id
                      ? 'bg-[#1B4332] text-white'
                      : 'bg-stone-100 dark:bg-stone-900 text-stone-700 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                  }`}
                >
                  {lang === 'hi' ? topic.labelHi : topic.labelEn}
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-stone-100 dark:border-stone-800 text-xs leading-relaxed text-stone-600 dark:text-stone-300">
              <span className="font-semibold text-stone-900 dark:text-stone-100 block mb-1">
                {lang === 'hi' ? 'वैद्य त्वरित मार्गदर्शन:' : 'Instant Vaidya Guidance:'}
              </span>
              {lang === 'hi' ? selectedTopic.guidanceHi : selectedTopic.guidanceEn}
            </div>
          </div>
        </div>

        {/* Right: Live Firestore Chat Panel */}
        <div className="lg:col-span-8 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#161C18] flex flex-col h-[540px] overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-stone-900 dark:text-stone-100">
                {lang === 'hi' ? 'AK Ayurveda लाइव कंसल्टेशन' : 'AK Ayurveda Live Consultation'}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {lang === 'hi' ? selectedTopic.labelHi : selectedTopic.labelEn}
              </p>
            </div>
            {thread && (
              <span className="text-xs font-medium text-[#1B4332] dark:text-emerald-400">
                {thread.status === 'answered'
                  ? lang === 'hi'
                    ? 'वैद्य द्वारा उत्तरित'
                    : 'Replied by Vaidya'
                  : lang === 'hi'
                    ? 'सक्रिय संवाद'
                    : 'Active Thread'}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Welcome Card */}
            <div className="max-w-md rounded-xl bg-stone-100 dark:bg-stone-900 p-4 text-sm text-stone-800 dark:text-stone-200">
              <p className="text-xs font-semibold text-[#1B4332] dark:text-emerald-400 mb-1">
                {lang === 'hi' ? 'वैद्य डेस्क — ए के आयुर्वेदा चूरू' : 'Vaidya Desk — AK Ayurveda Churu'}
              </p>
              <p className="leading-relaxed">
                {lang === 'hi'
                  ? 'नमस्कार! ए के आयुर्वेदा चूरू में आपका स्वागत है। च्यवनप्राश की मात्रा, जड़ी-बूटियों या अपने ऑर्डर के बारे में नीचे संदेश लिखें।'
                  : 'Namaste! Welcome to AK Ayurveda Churu. Write your question below regarding Chyawanprash dosage, herbs, or your order.'}
              </p>
            </div>

            {!user && (
              <div className="rounded-xl border border-stone-200 dark:border-stone-800 p-5 text-center space-y-3">
                <p className="text-sm text-stone-600 dark:text-stone-300">
                  {lang === 'hi'
                    ? 'वैद्य से निजी परामर्श चैट शुरू करने और उत्तर सेव रखने के लिए गूगल से साइन इन करें।'
                    : 'Sign in with Google to start a private consultation thread and receive live replies from our Vaidya desk.'}
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] transition-colors cursor-pointer"
                >
                  {lang === 'hi' ? 'गूगल से साइन इन करें' : 'Sign in with Google'}
                </button>
              </div>
            )}

            {messages.map((msg) => {
              const isCustomer = msg.senderRole === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-md rounded-xl px-4 py-3 text-sm leading-relaxed ${
                      isCustomer
                        ? 'bg-[#1B4332] text-white'
                        : 'bg-stone-100 dark:bg-stone-900 text-stone-900 dark:text-stone-100'
                    }`}
                  >
                    <p className={`text-[11px] mb-1 ${isCustomer ? 'text-emerald-200' : 'text-[#2D6A4F] dark:text-emerald-400 font-medium'}`}>
                      {msg.senderName} · {formatFirestoreDate(msg.createdAt, lang)}
                    </p>
                    <p>{msg.text}</p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSend}
            className="p-4 border-t border-stone-200 dark:border-stone-800 flex gap-2.5 bg-[#FAF9F6] dark:bg-[#111613]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'hi'
                  ? 'अपना प्रश्न या लक्षण यहाँ लिखें...'
                  : 'Type your health question or order query...'
              }
              className="flex-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#161C18] px-4 py-2.5 text-sm text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B4332] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#143326] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{lang === 'hi' ? 'भेजें' : 'Send'}</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};

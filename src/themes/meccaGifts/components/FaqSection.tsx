import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, Minus, HelpCircle } from 'lucide-react';

export type FaqItem = {
  q?: string;
  qEn?: string;
  qAr?: string;
  a?: string;
  aEn?: string;
  aAr?: string;
  questionEn?: string;
  questionAr?: string;
  answerEn?: string;
  answerAr?: string;
};

export interface FaqSectionProps {
  /** Published / builder block settings — only real merchant FAQ rows */
  settings?: Record<string, any> | null;
}

function normalizeFaqs(settings?: Record<string, any> | null): FaqItem[] {
  const raw =
    (Array.isArray(settings?.faqs) && settings!.faqs) ||
    (Array.isArray(settings?.items) && settings!.items) ||
    (Array.isArray(settings?.faqItems) && settings!.faqItems) ||
    [];
  return (raw as FaqItem[]).filter((f) => {
    const q = String(f.qAr || f.questionAr || f.q || f.qEn || f.questionEn || '').trim();
    const a = String(f.aAr || f.answerAr || f.a || f.aEn || f.answerEn || '').trim();
    return Boolean(q || a);
  });
}

export const FaqSection: React.FC<FaqSectionProps> = ({ settings }) => {
  const { language } = useApp();
  const isAr = language === 'ar';
  const faqs = useMemo(() => normalizeFaqs(settings), [settings]);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const title = isAr
    ? String(settings?.titleAr || settings?.mainTitleAr || '').trim() || 'الأسئلة الشائعة'
    : String(settings?.titleEn || settings?.mainTitleEn || '').trim() || 'Frequently Asked Questions';
  const subtitle = isAr
    ? String(settings?.subtitleAr || '').trim()
    : String(settings?.subtitleEn || '').trim();

  if (!faqs.length) return null;

  return (
    <section className="py-14 md:py-20 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto" data-faq-dynamic="1">
      <div className="flex items-center justify-between mb-8 pb-3 border-b border-[#ece7de]">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold font-serif text-[#102a1c]">{title}</h2>
          {subtitle ? <p className="text-xs sm:text-sm text-[#7a7164] mt-1 font-light">{subtitle}</p> : null}
        </div>
        <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#102a1c]/10 text-[#102a1c] text-xs font-semibold shrink-0">
          <HelpCircle className="w-3.5 h-3.5 text-[#102a1c]" />
          <span>{isAr ? 'مركز المساعدة' : 'Help Center'}</span>
        </div>
      </div>

      <div className="space-y-3.5">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          const q = isAr
            ? String(faq.qAr || faq.questionAr || faq.q || faq.qEn || faq.questionEn || '').trim()
            : String(faq.qEn || faq.questionEn || faq.q || faq.qAr || faq.questionAr || '').trim();
          const a = isAr
            ? String(faq.aAr || faq.answerAr || faq.a || faq.aEn || faq.answerEn || '').trim()
            : String(faq.aEn || faq.answerEn || faq.a || faq.aAr || faq.answerAr || '').trim();
          return (
            <div
              key={index}
              className="bg-[#FAF9F5] border border-[#e8e4dc] rounded-2xl overflow-hidden transition-all duration-200"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="w-full py-4 px-5 sm:px-6 text-start flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-[#1a1f1b] hover:text-[#102a1c] transition-colors"
              >
                <span>{q || '—'}</span>
                <span className="w-7 h-7 rounded-full bg-[#f0ece3] flex items-center justify-center shrink-0 text-[#102a1c]">
                  {isOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                </span>
              </button>
              {isOpen && a ? (
                <div className="px-5 sm:px-6 pb-5 pt-1 text-xs sm:text-sm text-[#555] leading-relaxed border-t border-[#f0ede6] bg-[#faf8f3]">
                  {a}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};

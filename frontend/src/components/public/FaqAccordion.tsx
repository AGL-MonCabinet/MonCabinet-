import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export type FaqItem = {
  question: string;
  answer: string;
};

interface FaqAccordionProps {
  items: FaqItem[];
  className?: string;
}

export const FaqAccordion: React.FC<FaqAccordionProps> = ({ items, className = '' }) => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className={`max-w-2xl mx-auto ${className}`.trim()}>
      <div className="space-y-1">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          const headingId = `faq-heading-${idx}`;
          const panelId = `faq-collapse-${idx}`;

          return (
            <div
              key={item.question}
              id={headingId}
              className={`rounded-xl p-6 transition-colors duration-200 ${
                isOpen
                  ? 'bg-light-surface-container dark:bg-dark-surface-container-high'
                  : 'bg-transparent'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="group inline-flex w-full items-center justify-between gap-x-3 rounded-lg pb-3 text-start text-base font-semibold text-light-on-surface transition-colors hover:text-light-on-surface-variant focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:text-dark-on-surface dark:hover:text-dark-on-surface-variant md:text-lg"
              >
                <span>{item.question}</span>
                {isOpen ? (
                  <ChevronUp
                    className="h-5 w-5 shrink-0 text-light-on-surface-variant group-hover:text-light-on-surface dark:text-dark-on-surface-variant dark:group-hover:text-dark-on-surface"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                ) : (
                  <ChevronDown
                    className="h-5 w-5 shrink-0 text-light-on-surface-variant group-hover:text-light-on-surface dark:text-dark-on-surface-variant dark:group-hover:text-dark-on-surface"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
              </button>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={headingId}
                  className="w-full overflow-hidden transition-[opacity] duration-300"
                >
                  <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {item.answer}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

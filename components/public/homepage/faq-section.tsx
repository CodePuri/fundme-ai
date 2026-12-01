"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    question: "What is Fundme?",
    answer: "Fundme helps founders assess their startup profile, pitch direction, and funding readiness before applying to accelerators, grants, credits, and founder programs.",
  },
  {
    question: "Is it free?",
    answer: "Yes. The early-access assessment is free and does not require a credit card.",
  },
  {
    question: "How does Fundme use my submission?",
    answer: "We use your submitted startup context to prepare an early funding assessment and identify gaps in positioning, deck readiness, and application fit.",
  },
  {
    question: "Who is this for?",
    answer: "Early-stage founders, student founders, indie builders, and startup teams preparing to apply for funding programs.",
  },
  {
    question: "What happens after I submit?",
    answer: "Team Fundme reviews your profile and will contact you if you are selected for early access.",
  },
  {
    question: "Is this only for accelerators?",
    answer: "No. Fundme is being built for accelerators, grants, fellowships, cloud credits, incubators, and other founder programs.",
  },
];

export function FAQSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="scroll-mt-28 bg-[#f6f1ea] px-4 py-24 sm:px-6 xl:px-8 border-t border-[#e5d8c8]/50" id="faq">
      <div className="mx-auto max-w-[800px]">
        <div className="text-center mb-12 sm:mb-16">
          <h2 className="text-[32px] sm:text-[42px] font-semibold tracking-[-0.03em] text-[#171513]">
            Questions founders ask before applying
          </h2>
          <p className="mt-4 text-[15px] sm:text-[18px] text-[#645d54]">
            Quick answers before you start your free assessment.
          </p>
        </div>
        <div className="flex flex-col gap-4">
          {faqs.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div 
                key={index}
                className="group cursor-pointer overflow-hidden rounded-2xl border border-black/8 bg-white transition-all duration-300 hover:border-black/15 shadow-sm"
                onClick={() => setOpenIndex(isOpen ? null : index)}
              >
                <div className="flex items-center justify-between p-6 sm:p-8">
                  <h3 className="text-[16px] sm:text-[18px] font-medium text-[#171513] pr-4">
                    {faq.question}
                  </h3>
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f6f1ea] text-[#171513] group-hover:bg-[#eee3d6] transition-colors">
                    <ChevronDown className={cn("size-4 transition-transform duration-300", isOpen && "rotate-180")} />
                  </div>
                </div>
                <div 
                  className={cn("px-6 sm:px-8 transition-all duration-300 ease-in-out", isOpen ? "max-h-[200px] pb-6 sm:pb-8 opacity-100" : "max-h-0 opacity-0")}
                >
                  <p className="text-[15px] sm:text-[16px] leading-relaxed text-[#645d54]">
                    {faq.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

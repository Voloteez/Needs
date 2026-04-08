"use client";

import { useState, useRef, useEffect } from "react";

const faqData = [
  {
    question: "How does Needs know about my property?",
    answer: "You connect your Hospitable account, and we sync your property details automatically. Then our AI generates questions specific to your property — WiFi setup, parking instructions, check-in procedures — and you fill in the answers. That's it."
  },
  {
    question: "What if the AI gives a wrong answer?",
    answer: "Needs only answers questions it's confident about. If it's not sure, it tells the guest 'Let me check with your host' and escalates to you. You can also review every conversation and adjust the AI's knowledge anytime."
  },
  {
    question: "Do guests need to download an app?",
    answer: "No! It's just a web link. Works on any phone, any browser. You can even generate a QR code to put in your welcome packet."
  },
  {
    question: "What languages does Needs support?",
    answer: "French, English, German, and Spanish for now. The AI automatically detects what language your guest is using and responds in the same language."
  },
  {
    question: "What happens to guest data after checkout?",
    answer: "Guest sessions expire 24 hours after checkout. Chat history is cleared for privacy. We only keep anonymized analytics to help improve the service."
  },
  {
    question: "How is this different from a digital guidebook?",
    answer: "Digital guidebooks are static — guests have to search for information. Needs is conversational — guests just ask questions naturally and get instant answers. Plus, our AI learns from every escalation you handle, getting smarter over time."
  }
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const answerRefs = useRef<(HTMLDivElement | null)[]>([]);

  const toggleFaq = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  useEffect(() => {
    answerRefs.current.forEach((ref, index) => {
      if (ref) {
        if (openIndex === index) {
          ref.style.maxHeight = ref.scrollHeight + "px";
        } else {
          ref.style.maxHeight = "0px";
        }
      }
    });
  }, [openIndex]);

  return (
    <div className="faq-list">
      {faqData.map((item, index) => (
        <div
          key={index}
          className={`faq-item ${openIndex === index ? 'open' : ''}`}
        >
          <button
            className="faq-question"
            onClick={() => toggleFaq(index)}
            aria-expanded={openIndex === index}
          >
            <span className="faq-question-text">{item.question}</span>
            <span className="faq-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" className="faq-icon-vertical" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </span>
          </button>
          <div
            className="faq-answer"
            ref={(el) => { answerRefs.current[index] = el; }}
          >
            <p className="faq-answer-text">{item.answer}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

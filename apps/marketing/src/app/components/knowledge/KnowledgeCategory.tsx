"use client";

import { useState } from "react";
import KnowledgeItemCard from "./KnowledgeItemCard";

interface KnowledgeItem {
  id: string;
  question: string;
  answer: string | null;
  category: string;
  isRequired: boolean;
  source: string;
}

interface KnowledgeCategoryProps {
  category: string;
  items: KnowledgeItem[];
  onSave: (id: string, answer: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const CATEGORY_LABELS: Record<string, { label: string; icon: string }> = {
  critical: { label: "Critical Information", icon: "Key" },
  amenity: { label: "Amenities", icon: "Home" },
  local: { label: "Local Info", icon: "Map" },
  house_rules: { label: "House Rules", icon: "Rules" },
  other: { label: "Other", icon: "Note" },
};

export default function KnowledgeCategory({
  category,
  items,
  onSave,
  onDelete,
}: KnowledgeCategoryProps) {
  const [isExpanded, setIsExpanded] = useState(category === "critical");

  const categoryInfo = CATEGORY_LABELS[category] || { label: category, icon: "📄" };
  const answeredCount = items.filter(i => i.answer && i.answer.trim().length > 0).length;

  return (
    <div className="knowledge-category">
      <button
        className="knowledge-category-header"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="knowledge-category-title">
          <span className="knowledge-category-icon">{categoryInfo.icon}</span>
          <span className="knowledge-category-label">{categoryInfo.label}</span>
          <span className="knowledge-category-count">
            ({answeredCount}/{items.length} answered)
          </span>
        </div>
        <svg
          className={`h-5 w-5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isExpanded && (
        <div className="knowledge-category-items">
          {items.map((item) => (
            <KnowledgeItemCard
              key={item.id}
              item={item}
              onSave={onSave}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

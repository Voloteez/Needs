"use client";

import { useState } from "react";

interface KnowledgeItem {
  id: string;
  question: string;
  answer: string | null;
  category: string;
  isRequired: boolean;
  source: string;
}

interface KnowledgeItemCardProps {
  item: KnowledgeItem;
  onSave: (id: string, answer: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function KnowledgeItemCard({
  item,
  onSave,
  onDelete,
}: KnowledgeItemCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [answer, setAnswer] = useState(item.answer || "");
  const [saving, setSaving] = useState(false);

  const isAnswered = item.answer && item.answer.trim().length > 0;

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(item.id, answer);
      setIsEditing(false);
      setIsExpanded(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirm("Delete this question?")) {
      await onDelete(item.id);
    }
  };

  const handleCancel = () => {
    setAnswer(item.answer || "");
    setIsEditing(false);
    if (!isAnswered) {
      setIsExpanded(false);
    }
  };

  return (
    <div className={`knowledge-item-card ${isAnswered ? "answered" : "unanswered"} ${item.isRequired ? "required" : ""}`}>
      {/* Collapsed View */}
      <div
        className="knowledge-item-header"
        onClick={() => !isEditing && setIsExpanded(!isExpanded)}
      >
        <div className="knowledge-item-question">
          <span className="knowledge-item-text">{item.question}</span>
          <div className="knowledge-item-badges">
            {item.isRequired && (
              <span className="knowledge-badge required">Required</span>
            )}
            <span className={`knowledge-badge ${isAnswered ? "answered" : "unanswered"}`}>
              {isAnswered ? "Answered" : "Unanswered"}
            </span>
          </div>
        </div>
        <button className="knowledge-item-expand">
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
      </div>

      {/* Expanded View */}
      {isExpanded && (
        <div className="knowledge-item-content">
          {isEditing || !isAnswered ? (
            <>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here..."
                className="knowledge-item-textarea"
                rows={4}
                autoFocus
              />
              <div className="knowledge-item-actions">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="btn-primary btn-sm"
                >
                  {saving ? "Saving..." : "Save Answer"}
                </button>
                <button
                  onClick={handleCancel}
                  className="btn-secondary btn-sm"
                >
                  Cancel
                </button>
                {!item.isRequired && isAnswered && (
                  <button
                    onClick={handleDelete}
                    className="btn-ghost btn-sm text-red-500"
                  >
                    Delete
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="knowledge-item-answer">
                <p>{item.answer}</p>
              </div>
              <div className="knowledge-item-actions">
                <button
                  onClick={() => setIsEditing(true)}
                  className="btn-secondary btn-sm"
                >
                  Edit Answer
                </button>
                {!item.isRequired && (
                  <button
                    onClick={handleDelete}
                    className="btn-ghost btn-sm text-red-500"
                  >
                    Delete
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

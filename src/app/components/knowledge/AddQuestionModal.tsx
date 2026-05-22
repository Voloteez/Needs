"use client";

import { useState } from "react";

interface AddQuestionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (question: string, answer: string, category: string) => Promise<void>;
}

const CATEGORIES = [
  { value: "critical", label: "Critical Information" },
  { value: "amenity", label: "Amenities" },
  { value: "local", label: "Local Info" },
  { value: "house_rules", label: "House Rules" },
  { value: "other", label: "Other" },
];

export default function AddQuestionModal({
  isOpen,
  onClose,
  onAdd,
}: AddQuestionModalProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [category, setCategory] = useState("other");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;

    setSaving(true);
    try {
      await onAdd(question, answer, category);
      setQuestion("");
      setAnswer("");
      setCategory("other");
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    setQuestion("");
    setAnswer("");
    setCategory("other");
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Add Custom Question</h2>
          <button onClick={handleClose} className="modal-close">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label className="label">Question *</label>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What might guests ask?"
              className="input"
              required
            />
          </div>

          <div className="form-group">
            <label className="label">Answer (optional)</label>
            <textarea
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="You can add the answer now or later"
              className="input"
              rows={4}
            />
          </div>

          <div className="form-group">
            <label className="label">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="modal-actions">
            <button type="button" onClick={handleClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={saving || !question.trim()} className="btn-primary">
              {saving ? "Adding..." : "Add Question"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

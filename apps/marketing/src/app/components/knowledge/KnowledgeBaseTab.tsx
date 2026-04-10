"use client";

import { useEffect, useState } from "react";
import KnowledgeProgress from "./KnowledgeProgress";
import KnowledgeCategory from "./KnowledgeCategory";
import AddQuestionModal from "./AddQuestionModal";

interface KnowledgeItem {
  id: string;
  question: string;
  answer: string | null;
  category: string;
  isRequired: boolean;
  source: string;
}

interface KnowledgeMeta {
  total: number;
  unansweredCount: number;
  requiredUnanswered: number;
  completeness: number;
}

interface KnowledgeBaseTabProps {
  propertyId: string;
}

const CATEGORY_ORDER = ["critical", "amenity", "local", "house_rules", "other"];

export default function KnowledgeBaseTab({ propertyId }: KnowledgeBaseTabProps) {
  const [items, setItems] = useState<KnowledgeItem[]>([]);
  const [meta, setMeta] = useState<KnowledgeMeta>({
    total: 0,
    unansweredCount: 0,
    requiredUnanswered: 0,
    completeness: 0,
  });
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  useEffect(() => {
    fetchKnowledge();
  }, [propertyId, activeFilter]);

  const fetchKnowledge = async () => {
    try {
      const params = new URLSearchParams();
      if (activeFilter) {
        params.append("category", activeFilter);
      }

      const res = await fetch(`/api/knowledge/${propertyId}?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.data || []);
        setMeta(data.meta || meta);

        // Auto-generate if no items exist
        if (data.meta?.total === 0 && !generating) {
          handleGenerate();
        }
      }
    } catch (error) {
      console.error("Failed to fetch knowledge:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch(`/api/knowledge/${propertyId}/generate`, {
        method: "POST",
      });
      if (res.ok) {
        await fetchKnowledge();
      }
    } catch (error) {
      console.error("Failed to generate questions:", error);
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveAnswer = async (id: string, answer: string) => {
    const res = await fetch(`/api/knowledge/item/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answer }),
    });

    if (res.ok) {
      await fetchKnowledge();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/knowledge/item/${id}`, {
      method: "DELETE",
    });

    if (res.ok) {
      await fetchKnowledge();
    }
  };

  const handleAddQuestion = async (question: string, answer: string, category: string) => {
    const res = await fetch(`/api/knowledge/${propertyId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, answer: answer || null, category }),
    });

    if (res.ok) {
      await fetchKnowledge();
    }
  };

  // Group items by category
  const itemsByCategory = items.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, KnowledgeItem[]>);

  // Get category counts for filter tabs
  const categoryCounts = CATEGORY_ORDER.reduce((acc, cat) => {
    acc[cat] = items.filter(i => i.category === cat).length;
    return acc;
  }, {} as Record<string, number>);

  if (loading) {
    return (
      <div className="knowledge-loading">
        <div className="loading-spinner" />
        <p>Loading knowledge base...</p>
      </div>
    );
  }

  return (
    <div className="knowledge-base-tab">
      {/* Progress Section */}
      <KnowledgeProgress
        completeness={meta.completeness}
        total={meta.total}
        unansweredCount={meta.unansweredCount}
        requiredUnanswered={meta.requiredUnanswered}
      />

      {/* Filter Tabs & Actions */}
      <div className="knowledge-toolbar">
        <div className="knowledge-filters">
          <button
            className={`knowledge-filter-btn ${activeFilter === null ? "active" : ""}`}
            onClick={() => setActiveFilter(null)}
          >
            All ({meta.total})
          </button>
          {CATEGORY_ORDER.map((cat) => (
            <button
              key={cat}
              className={`knowledge-filter-btn ${activeFilter === cat ? "active" : ""}`}
              onClick={() => setActiveFilter(cat)}
            >
              {cat === "critical" ? "Critical" :
               cat === "amenity" ? "Amenities" :
               cat === "local" ? "Local" :
               cat === "house_rules" ? "Rules" : "Other"}
              {" "}({categoryCounts[cat] || 0})
            </button>
          ))}
        </div>
        <div className="knowledge-actions">
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-secondary"
          >
            + Add Question
          </button>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-secondary"
          >
            {generating ? "Generating..." : "Regenerate"}
          </button>
        </div>
      </div>

      {/* Categories List */}
      <div className="knowledge-categories">
        {items.length === 0 ? (
          <div className="knowledge-empty">
            <p>No questions yet. Click "Regenerate" to create questions based on your property.</p>
          </div>
        ) : activeFilter ? (
          // Show single category when filtered
          itemsByCategory[activeFilter] && itemsByCategory[activeFilter].length > 0 ? (
            <KnowledgeCategory
              key={activeFilter}
              category={activeFilter}
              items={itemsByCategory[activeFilter]}
              onSave={handleSaveAnswer}
              onDelete={handleDelete}
            />
          ) : (
            <div className="knowledge-empty">
              <p>No questions in this category.</p>
            </div>
          )
        ) : (
          // Show all categories
          CATEGORY_ORDER.map((cat) => {
            const catItems = itemsByCategory[cat];
            if (!catItems || catItems.length === 0) return null;
            return (
              <KnowledgeCategory
                key={cat}
                category={cat}
                items={catItems}
                onSave={handleSaveAnswer}
                onDelete={handleDelete}
              />
            );
          })
        )}
      </div>

      {/* Add Question Modal */}
      <AddQuestionModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAdd={handleAddQuestion}
      />
    </div>
  );
}

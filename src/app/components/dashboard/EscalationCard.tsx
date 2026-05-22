"use client";

import { useState } from "react";

interface Escalation {
  id: string;
  type: string;
  reason: string;
  triggerText: string | null;
  confidenceScore: number | null;
  status: string;
  createdAt: string;
  resolvedAt: string | null;
  resolution: string | null;
  property: {
    id: string;
    name: string;
  };
  conversation: {
    id: string;
    guestName: string | null;
  };
  message: {
    id: string;
    content: string;
    role: string;
    createdAt: string;
  };
}

interface EscalationCardProps {
  escalation: Escalation;
  onResolve: (id: string, resolution: string, dismiss?: boolean) => Promise<void>;
  onStatusChange: (id: string, status: string) => Promise<void>;
}

const TYPE_LABELS: Record<string, { label: string; color: string }> = {
  EMERGENCY: { label: "Emergency", color: "red" },
  HOST_REQUEST: { label: "Host Request", color: "blue" },
  COMPLAINT: { label: "Complaint", color: "orange" },
  LOW_CONFIDENCE: { label: "Low Confidence", color: "yellow" },
};

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  OPEN: { label: "Open", color: "red" },
  IN_PROGRESS: { label: "In Progress", color: "blue" },
  RESOLVED: { label: "Resolved", color: "green" },
  DISMISSED: { label: "Dismissed", color: "gray" },
};

export default function EscalationCard({ escalation, onResolve, onStatusChange }: EscalationCardProps) {
  const [showResolve, setShowResolve] = useState(false);
  const [resolution, setResolution] = useState("");
  const [resolving, setResolving] = useState(false);

  const typeInfo = TYPE_LABELS[escalation.type] || { label: escalation.type, color: "gray" };
  const statusInfo = STATUS_LABELS[escalation.status] || { label: escalation.status, color: "gray" };

  const handleResolve = async (dismiss = false) => {
    setResolving(true);
    try {
      await onResolve(escalation.id, resolution, dismiss);
      setShowResolve(false);
      setResolution("");
    } finally {
      setResolving(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    await onStatusChange(escalation.id, status);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const isOpen = escalation.status === "OPEN" || escalation.status === "IN_PROGRESS";

  return (
    <div className={`escalation-card ${escalation.status.toLowerCase()}`}>
      <div className="escalation-header">
        <div className="escalation-badges">
          <span className={`escalation-type-badge ${typeInfo.color}`}>
            {typeInfo.label}
          </span>
          <span className={`escalation-status-badge ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
        <span className="escalation-time">{formatDate(escalation.createdAt)}</span>
      </div>

      <div className="escalation-property">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
        </svg>
        <span>{escalation.property.name}</span>
        {escalation.conversation.guestName && (
          <>
            <span className="escalation-separator">•</span>
            <span>{escalation.conversation.guestName}</span>
          </>
        )}
      </div>

      <div className="escalation-reason">
        <strong>Reason:</strong> {escalation.reason}
      </div>

      {escalation.triggerText && (
        <div className="escalation-trigger">
          <strong>Guest message:</strong>
          <p className="escalation-trigger-text">&quot;{escalation.triggerText}&quot;</p>
        </div>
      )}

      <div className="escalation-ai-response">
        <strong>AI Response:</strong>
        <p className="escalation-response-text">{escalation.message.content}</p>
        {escalation.confidenceScore !== null && (
          <span className="escalation-confidence">
            Confidence: {Math.round(escalation.confidenceScore * 100)}%
          </span>
        )}
      </div>

      {escalation.resolution && (
        <div className="escalation-resolution">
          <strong>Resolution:</strong>
          <p>{escalation.resolution}</p>
        </div>
      )}

      {isOpen && (
        <div className="escalation-actions">
          {escalation.status === "OPEN" && (
            <button
              onClick={() => handleStatusChange("IN_PROGRESS")}
              className="btn-secondary btn-sm"
            >
              Mark In Progress
            </button>
          )}

          {!showResolve ? (
            <button
              onClick={() => setShowResolve(true)}
              className="btn-primary btn-sm"
            >
              Resolve
            </button>
          ) : (
            <div className="escalation-resolve-form">
              <textarea
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="Add resolution notes (optional)..."
                className="input"
                rows={2}
              />
              <div className="escalation-resolve-actions">
                <button
                  onClick={() => handleResolve(true)}
                  disabled={resolving}
                  className="btn-secondary btn-sm"
                >
                  Dismiss
                </button>
                <button
                  onClick={() => handleResolve(false)}
                  disabled={resolving}
                  className="btn-primary btn-sm"
                >
                  {resolving ? "Saving..." : "Resolve"}
                </button>
                <button
                  onClick={() => {
                    setShowResolve(false);
                    setResolution("");
                  }}
                  className="btn-ghost btn-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

"use client";

interface KnowledgeProgressProps {
  completeness: number;
  total: number;
  unansweredCount: number;
  requiredUnanswered: number;
  onActivate?: () => void;
}

export default function KnowledgeProgress({
  completeness,
  total,
  unansweredCount,
  requiredUnanswered,
  onActivate,
}: KnowledgeProgressProps) {
  const isReady = requiredUnanswered === 0;

  return (
    <div className="knowledge-progress">
      {/* Progress Bar */}
      <div className="knowledge-progress-bar-container">
        <div className="knowledge-progress-info">
          <span className="knowledge-progress-percent">{completeness}% complete</span>
          <span className="knowledge-progress-count">
            {total - unansweredCount} of {total} answered
          </span>
        </div>
        <div className="knowledge-progress-bar">
          <div
            className="knowledge-progress-fill"
            style={{ width: `${completeness}%` }}
          />
        </div>
      </div>

      {/* Status Banner */}
      {isReady ? (
        <div className="knowledge-status-banner ready">
          <div className="knowledge-status-content">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <strong>Ready to activate!</strong>
              <span>All required questions have been answered.</span>
            </div>
          </div>
          {onActivate && (
            <button onClick={onActivate} className="btn-primary">
              Activate Property
            </button>
          )}
        </div>
      ) : (
        <div className="knowledge-status-banner pending">
          <div className="knowledge-status-content">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <div>
              <strong>{requiredUnanswered} required question{requiredUnanswered !== 1 ? "s" : ""} remaining</strong>
              <span>Answer all required questions to activate your property.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

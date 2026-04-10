"use client";

import Link from "next/link";

interface EscalationAlertProps {
  count: number;
  urgentCount?: number;
}

export default function EscalationAlert({ count, urgentCount = 0 }: EscalationAlertProps) {
  if (count === 0) return null;

  return (
    <div className="escalation-alert">
      <div className="escalation-alert-content">
        <div className="escalation-alert-icon">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <div className="escalation-alert-text">
          <h3>
            {urgentCount > 0
              ? `${urgentCount} urgent escalation${urgentCount !== 1 ? "s" : ""} need attention`
              : `${count} escalation${count !== 1 ? "s" : ""} need${count === 1 ? "s" : ""} attention`}
          </h3>
          <p>
            {urgentCount > 0
              ? "Guests may need immediate help"
              : "Review and respond to guest concerns"}
          </p>
        </div>
      </div>
      <Link href="/dashboard/escalations" className="btn-primary">
        View Escalations
      </Link>
    </div>
  );
}

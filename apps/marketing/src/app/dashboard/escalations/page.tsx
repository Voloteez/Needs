"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";
import EscalationCard from "@/app/components/dashboard/EscalationCard";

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

interface Property {
  id: string;
  name: string;
}

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "DISMISSED", label: "Dismissed" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All Types" },
  { value: "EMERGENCY", label: "Emergency" },
  { value: "HOST_REQUEST", label: "Host Request" },
  { value: "COMPLAINT", label: "Complaint" },
  { value: "LOW_CONFIDENCE", label: "Low Confidence" },
];

export default function EscalationsPage() {
  const { user, loading: userLoading } = useUser();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [propertyFilter, setPropertyFilter] = useState("");

  useEffect(() => {
    if (!userLoading && user) {
      fetchProperties();
      fetchEscalations();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading]);

  useEffect(() => {
    if (user) {
      fetchEscalations();
    }
  }, [statusFilter, typeFilter, propertyFilter]);

  const fetchProperties = async () => {
    try {
      const res = await fetch("/api/properties");
      if (res.ok) {
        const data = await res.json();
        setProperties(data);
      }
    } catch (error) {
      console.error("Failed to fetch properties:", error);
    }
  };

  const fetchEscalations = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.append("status", statusFilter);
      if (typeFilter) params.append("type", typeFilter);
      if (propertyFilter) params.append("propertyId", propertyFilter);

      const res = await fetch(`/api/escalations?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setEscalations(data);
      }
    } catch (error) {
      console.error("Failed to fetch escalations:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (id: string, resolution: string, dismiss = false) => {
    try {
      const res = await fetch(`/api/escalations/${id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resolution, dismiss }),
      });

      if (res.ok) {
        await fetchEscalations();
      }
    } catch (error) {
      console.error("Failed to resolve escalation:", error);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    try {
      const res = await fetch(`/api/escalations/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        await fetchEscalations();
      }
    } catch (error) {
      console.error("Failed to update escalation:", error);
    }
  };

  // Count open escalations
  const openCount = escalations.filter(
    (e) => e.status === "OPEN" || e.status === "IN_PROGRESS"
  ).length;

  if (userLoading || loading) {
    return (
      <DashboardLayout>
        <div className="dashboard-content">
          <div className="loading-skeleton">
            <div className="skeleton-header" />
            <div className="skeleton-cards" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="dashboard-content">
        {/* Header */}
        <header className="escalations-header">
          <div>
            <h1 className="escalations-title">Escalations</h1>
            <p className="escalations-subtitle">
              {openCount > 0
                ? `${openCount} escalation${openCount !== 1 ? "s" : ""} requiring attention`
                : "No escalations requiring attention"}
            </p>
          </div>
        </header>

        {/* Filters */}
        <div className="escalations-filters">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            value={propertyFilter}
            onChange={(e) => setPropertyFilter(e.target.value)}
            className="input"
          >
            <option value="">All Properties</option>
            {properties.map((prop) => (
              <option key={prop.id} value={prop.id}>
                {prop.name}
              </option>
            ))}
          </select>
        </div>

        {/* Escalations List */}
        <div className="escalations-list">
          {escalations.length === 0 ? (
            <div className="escalations-empty">
              <div className="escalations-empty-icon">
                <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3>No escalations found</h3>
              <p>
                {statusFilter || typeFilter || propertyFilter
                  ? "Try adjusting your filters"
                  : "When AI can't confidently answer a guest, or detects an urgent issue, it will appear here."}
              </p>
            </div>
          ) : (
            escalations.map((escalation) => (
              <EscalationCard
                key={escalation.id}
                escalation={escalation}
                onResolve={handleResolve}
                onStatusChange={handleStatusChange}
              />
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

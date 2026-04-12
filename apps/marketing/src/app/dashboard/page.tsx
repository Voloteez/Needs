"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";
import StatCard from "@/app/components/dashboard/StatCard";
import PropertyCard from "@/app/components/dashboard/PropertyCard";
import EscalationAlert from "@/app/components/dashboard/EscalationAlert";

interface Property {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count: {
    knowledge: number;
    conversations: number;
  };
}

interface DashboardStats {
  totalProperties: number;
  activeProperties: number;
  totalKnowledge: number;
  totalConversations: number;
  aiResolutionRate: number | null;
  openEscalations: number;
  trends: {
    conversations: number | null;
    aiResolutionRate: number | null;
    escalations: number | null;
  };
}

export default function DashboardPage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [openEscalations, setOpenEscalations] = useState(0);
  const [urgentEscalations, setUrgentEscalations] = useState(0);

  useEffect(() => {
    if (!userLoading && user) {
      fetchProperties();
      fetchEscalations();
      fetchStats();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading]);

  const fetchProperties = async () => {
    try {
      const res = await fetch("/api/properties");
      if (res.ok) {
        const data = await res.json();
        setProperties(data);
      }
    } catch (error) {
      console.error("Failed to fetch properties:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/dashboard/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  const fetchEscalations = async () => {
    try {
      const res = await fetch("/api/escalations?status=OPEN");
      if (res.ok) {
        const data = await res.json();
        const openCount = data.length;
        const urgentCount = data.filter(
          (e: { type: string }) => e.type === "EMERGENCY"
        ).length;
        setOpenEscalations(openCount);
        setUrgentEscalations(urgentCount);
      }
    } catch (error) {
      console.error("Failed to fetch escalations:", error);
    }
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPropertyName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch("/api/properties", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newPropertyName }),
      });

      if (res.ok) {
        const property = await res.json();
        router.push(`/dashboard/property/${property.id}`);
      }
    } catch (error) {
      console.error("Failed to create property:", error);
    } finally {
      setCreating(false);
    }
  };

  const firstName = user?.name?.split(" ")[0] || "Host";
  const currentDate = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "long",
    day: "numeric",
  });

  // Use stats from API or calculate fallbacks from properties
  const totalProperties = stats?.totalProperties ?? properties.length;
  const activeProperties = stats?.activeProperties ?? properties.filter(p => p._count.knowledge > 0).length;
  const totalKnowledge = stats?.totalKnowledge ?? properties.reduce((sum, p) => sum + p._count.knowledge, 0);
  const totalConversations = stats?.totalConversations ?? properties.reduce((sum, p) => sum + p._count.conversations, 0);
  const aiResolutionRate = stats?.aiResolutionRate;

  if (userLoading || loading) {
    return (
      <DashboardLayout>
        <div className="dashboard-content">
          <div className="loading-skeleton">
            <div className="skeleton-header" />
            <div className="skeleton-stats" />
            <div className="skeleton-cards" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="dashboard-content">
        {/* Header */}
        <header className="dashboard-header">
          <p className="dashboard-date">{currentDate}</p>
          <h1 className="dashboard-greeting">Hello, {firstName}</h1>
          <p className="dashboard-tagline">How can I help you today?</p>
        </header>

        {/* Escalation Alert */}
        <EscalationAlert count={openEscalations} urgentCount={urgentEscalations} />

        {/* Stats Grid */}
        <section className="dashboard-stats">
          <StatCard
            label="Properties"
            value={activeProperties}
            total={totalProperties}
            icon={<HomeIcon />}
            color="primary"
          />
          <StatCard
            label="Knowledge Items"
            value={totalKnowledge}
            icon={<BookIcon />}
            color="info"
          />
          <StatCard
            label="Conversations"
            value={totalConversations}
            trend={stats?.trends.conversations !== null && stats?.trends.conversations !== undefined
              ? { value: Math.abs(stats.trends.conversations), isPositive: stats.trends.conversations >= 0 }
              : undefined}
            icon={<ChatIcon />}
            color="success"
          />
          <StatCard
            label="AI Resolution"
            value={aiResolutionRate !== null ? `${aiResolutionRate}%` : "—"}
            trend={stats?.trends.aiResolutionRate !== null && stats?.trends.aiResolutionRate !== undefined
              ? { value: Math.abs(stats.trends.aiResolutionRate), isPositive: stats.trends.aiResolutionRate >= 0 }
              : undefined}
            icon={<SparkIcon />}
            color="warning"
          />
        </section>

        {/* Properties Section */}
        <section className="dashboard-section">
          <div className="dashboard-section-card">
            {/* Section Header */}
            <div className="dashboard-section-header">
              <div className="dashboard-section-title">
                <div className="dashboard-section-icon">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                  </svg>
                </div>
                <div>
                  <h2>My Properties</h2>
                  <p>{properties.length} vacation rental{properties.length !== 1 ? "s" : ""}</p>
                </div>
              </div>
              <button
                onClick={() => setShowNewForm(true)}
                className="btn-primary"
              >
                + Add Property
              </button>
            </div>

            {/* New Property Form */}
            {showNewForm && (
              <div className="dashboard-new-property">
                <form onSubmit={handleCreateProperty} className="dashboard-new-property-form">
                  <input
                    type="text"
                    value={newPropertyName}
                    onChange={(e) => setNewPropertyName(e.target.value)}
                    placeholder="Property name (e.g., Sunset Villa)"
                    className="input"
                    autoFocus
                  />
                  <button type="submit" disabled={creating} className="btn-primary">
                    {creating ? "Creating..." : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewForm(false);
                      setNewPropertyName("");
                    }}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                </form>
              </div>
            )}

            {/* Properties Grid */}
            <div className="dashboard-properties">
              {properties.length === 0 ? (
                <div className="dashboard-empty">
                  <div className="dashboard-empty-icon">
                    <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                    </svg>
                  </div>
                  <h3>No properties yet</h3>
                  <p>Add your first property to start using AI-powered guest support.</p>
                  <button onClick={() => setShowNewForm(true)} className="btn-primary">
                    + Add Your First Property
                  </button>
                </div>
              ) : (
                <div className="dashboard-properties-grid">
                  {properties.map((property) => (
                    <PropertyCard key={property.id} property={property} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

// Icons
function HomeIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
    </svg>
  );
}

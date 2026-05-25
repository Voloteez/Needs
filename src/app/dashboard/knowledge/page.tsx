"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";

interface Property {
  id: string;
  name: string;
  knowledgeCompleteness: number;
  isActive: boolean;
  _count: {
    knowledge: number;
  };
}

export default function KnowledgePage() {
  const { user, loading: userLoading } = useUser();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userLoading && user) {
      fetchProperties();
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
        <header className="knowledge-page-header">
          <div>
            <h1 className="knowledge-page-title">Knowledge Base</h1>
            <p className="knowledge-page-subtitle">
              Manage your AI&apos;s knowledge for each property
            </p>
          </div>
        </header>

        {/* Properties List */}
        <div className="knowledge-properties-list">
          {properties.length === 0 ? (
            <div className="knowledge-empty-state">
              <div className="knowledge-empty-icon">
                <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
                </svg>
              </div>
              <h3>No properties yet</h3>
              <p>Add a property to start building your knowledge base.</p>
              <Link href="/dashboard" className="btn-primary">
                Go to Dashboard
              </Link>
            </div>
          ) : (
            properties.map((property) => (
              <Link
                key={property.id}
                href={`/dashboard/property/${property.id}?tab=knowledge`}
                className="knowledge-property-card"
              >
                <div className="knowledge-property-info">
                  <h3>{property.name}</h3>
                  <p>{property._count.knowledge} questions</p>
                </div>
                <div className="knowledge-property-progress">
                  <div className="knowledge-property-progress-bar">
                    <div
                      className="knowledge-property-progress-fill"
                      style={{ width: `${property.knowledgeCompleteness}%` }}
                    />
                  </div>
                  <span className="knowledge-property-percent">
                    {Math.round(property.knowledgeCompleteness)}% complete
                  </span>
                </div>
                <div className="knowledge-property-arrow">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

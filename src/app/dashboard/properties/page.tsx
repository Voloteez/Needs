"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";
import PropertyCard from "@/app/components/dashboard/PropertyCard";

interface Property {
  id: string;
  name: string;
  description: string | null;
  knowledgeCompleteness: number;
  isActive: boolean;
  createdAt: string;
  _count: {
    knowledge: number;
    conversations: number;
  };
}

export default function PropertiesPage() {
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewForm, setShowNewForm] = useState(false);
  const [newPropertyName, setNewPropertyName] = useState("");
  const [creating, setCreating] = useState(false);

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
        <header className="properties-page-header">
          <div>
            <h1 className="properties-page-title">My Properties</h1>
            <p className="properties-page-subtitle">
              Manage your vacation rental properties
            </p>
          </div>
          <button
            onClick={() => setShowNewForm(true)}
            className="btn-primary"
          >
            + Add Property
          </button>
        </header>

        {/* New Property Form */}
        {showNewForm && (
          <div className="properties-new-form-container">
            <form onSubmit={handleCreateProperty} className="properties-new-form">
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
        {properties.length === 0 ? (
          <div className="properties-empty-state">
            <div className="properties-empty-icon">
              <svg className="h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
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
          <div className="properties-grid">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

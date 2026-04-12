"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";
import KnowledgeBaseTab from "@/app/components/knowledge/KnowledgeBaseTab";
import GuideEditor from "@/app/components/guide/GuideEditor";

interface Property {
  id: string;
  name: string;
  description: string | null;
  amenities: string[];
  knowledgeCompleteness: number;
  isActive: boolean;
  _count: {
    knowledge: number;
    conversations: number;
    escalations: number;
  };
}

type TabType = "overview" | "knowledge" | "guide";

export default function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user, loading: userLoading } = useUser();
  const router = useRouter();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>("knowledge");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!userLoading && user && id) {
      fetchProperty();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading, id]);

  const fetchProperty = async () => {
    try {
      const res = await fetch(`/api/properties/${id}`);
      if (res.ok) {
        const data = await res.json();
        setProperty(data);
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Failed to fetch property:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProperty = async () => {
    if (!confirm("Delete this property and all its data? This cannot be undone.")) return;

    try {
      const res = await fetch(`/api/properties/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error("Failed to delete property:", error);
    }
  };

  const chatUrl = typeof window !== "undefined"
    ? `${window.location.origin}/chat/${id}`
    : "";

  const copyLink = () => {
    navigator.clipboard.writeText(chatUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (userLoading || loading) {
    return (
      <DashboardLayout>
        <div className="dashboard-content">
          <div className="flex items-center justify-center py-32">
            <div className="loading-spinner" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return null;
  }

  if (!property) {
    return (
      <DashboardLayout>
        <div className="dashboard-content">
          <div className="text-center py-32 text-gray-500">Property not found</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="dashboard-content">
        {/* Property Header */}
        <header className="property-page-header">
          <div className="property-page-title">
            <Link href="/dashboard" className="property-back-link">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              Back to Dashboard
            </Link>
            <h1>{property.name}</h1>
          </div>
          <button
            onClick={handleDeleteProperty}
            className="property-delete-btn"
          >
            Delete Property
          </button>
        </header>

        <div className="property-page-content">
          {/* Chat Link Card */}
          <div className="card mb-8 bg-gradient-to-r from-coral/10 to-amber/10 border-coral/20">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <h2 className="text-lg font-medium text-gray-900 mb-1">Guest Chat Link</h2>
                <p className="text-sm text-gray-600">Share this link with your guests so they can chat with your AI assistant</p>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <code className="px-3 py-2 bg-white rounded-lg text-sm border border-gray-200 max-w-xs truncate">
                  {chatUrl}
                </code>
                <button onClick={copyLink} className="btn-primary whitespace-nowrap">
                  {copied ? "Copied!" : "Copy Link"}
                </button>
                <Link href={`/chat/${id}`} target="_blank" className="btn-secondary whitespace-nowrap">
                  Preview
                </Link>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="card">
              <div className="text-3xl font-semibold text-gray-900">{property._count.knowledge}</div>
              <div className="text-gray-600">Knowledge Items</div>
            </div>
            <div className="card">
              <div className="text-3xl font-semibold text-gray-900">{property._count.conversations}</div>
              <div className="text-gray-600">Conversations</div>
            </div>
            <div className="card">
              <div className="text-3xl font-semibold text-gray-900">{Math.round(property.knowledgeCompleteness)}%</div>
              <div className="text-gray-600">Completeness</div>
            </div>
          </div>

          {/* Tabs */}
          <div className="property-tabs">
            <button
              className={`property-tab ${activeTab === "overview" ? "active" : ""}`}
              onClick={() => setActiveTab("overview")}
            >
              Overview
            </button>
            <button
              className={`property-tab ${activeTab === "knowledge" ? "active" : ""}`}
              onClick={() => setActiveTab("knowledge")}
            >
              Knowledge Base
            </button>
            <button
              className={`property-tab ${activeTab === "guide" ? "active" : ""}`}
              onClick={() => setActiveTab("guide")}
            >
              Guest Guide
            </button>
          </div>

          {/* Tab Content */}
          {activeTab === "overview" && (
            <div className="property-overview">
              <div className="card">
                <h3 className="text-lg font-medium text-gray-900 mb-4">Property Details</h3>
                <div className="space-y-4">
                  <div>
                    <label className="label">Property Name</label>
                    <p className="text-gray-900">{property.name}</p>
                  </div>
                  {property.description && (
                    <div>
                      <label className="label">Description</label>
                      <p className="text-gray-600">{property.description}</p>
                    </div>
                  )}
                  <div>
                    <label className="label">Status</label>
                    <span className={`knowledge-badge ${property.isActive ? "answered" : "unanswered"}`}>
                      {property.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                  {property.amenities && property.amenities.length > 0 && (
                    <div>
                      <label className="label">Amenities</label>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {property.amenities.map((amenity, i) => (
                          <span key={i} className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700">
                            {amenity}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === "knowledge" && (
            <KnowledgeBaseTab propertyId={id} />
          )}

          {activeTab === "guide" && (
            <GuideEditor propertyId={id} propertyName={property.name} />
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

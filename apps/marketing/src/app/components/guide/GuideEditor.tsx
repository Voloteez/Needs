"use client";

import { useState, useEffect } from "react";
import {
  GUIDE_SECTIONS,
  DEFAULT_GUIDE,
  type DigitalGuide,
  type GuideSectionId,
  type WelcomeSection,
  type CheckInSection,
  type EssentialsSection,
  type HouseRulesSection,
  type CheckOutSection,
  type EmergencySection,
} from "@/types/guide";

interface GuideEditorProps {
  propertyId: string;
  propertyName: string;
}

type ViewMode = "edit" | "phone" | "desktop";

export default function GuideEditor({ propertyId, propertyName }: GuideEditorProps) {
  const [guide, setGuide] = useState<DigitalGuide | null>(null);
  const [activeTab, setActiveTab] = useState<GuideSectionId>("welcome");
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  useEffect(() => {
    fetchGuide();
  }, [propertyId]);

  const fetchGuide = async () => {
    try {
      const res = await fetch(`/api/guide/${propertyId}`);
      if (res.ok) {
        const data = await res.json();
        setGuide(data);
      } else {
        setGuide({
          ...DEFAULT_GUIDE,
          id: propertyId,
          propertyId,
          propertyName,
          lastUpdated: new Date().toISOString(),
        });
      }
    } catch (error) {
      console.error("Failed to fetch guide:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveGuide = async () => {
    if (!guide) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/guide/${propertyId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(guide),
      });
      if (res.ok) {
        setLastSaved(new Date());
      }
    } catch (error) {
      console.error("Failed to save guide:", error);
    } finally {
      setSaving(false);
    }
  };

  const updateSection = <T extends keyof DigitalGuide>(
    section: T,
    updates: Partial<DigitalGuide[T]>
  ) => {
    if (!guide) return;
    setGuide({
      ...guide,
      [section]: { ...(guide[section] as object), ...updates },
    });
  };

  if (loading) {
    return (
      <div className="guide-editor-loading">
        <div className="loading-spinner" />
        <p>Loading guide...</p>
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="guide-editor-error">
        <p>Failed to load guide. Please refresh the page.</p>
      </div>
    );
  }

  return (
    <div className="guide-editor">
      {/* Header */}
      <div className="guide-editor-header">
        <div>
          <h2>Digital Guest Guide</h2>
          <p>Create your property&apos;s welcome guide for guests</p>
        </div>
        <div className="guide-editor-actions">
          {/* View Mode Toggle */}
          <div className="guide-view-toggle">
            <button
              onClick={() => setViewMode("edit")}
              className={`guide-view-btn ${viewMode === "edit" ? "active" : ""}`}
              title="Edit mode"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode("phone")}
              className={`guide-view-btn ${viewMode === "phone" ? "active" : ""}`}
              title="Phone preview"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode("desktop")}
              className={`guide-view-btn ${viewMode === "desktop" ? "active" : ""}`}
              title="Desktop preview"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
          {lastSaved && (
            <span className="guide-saved-status">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
          <button onClick={saveGuide} disabled={saving} className="btn-primary">
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* Edit Mode */}
      {viewMode === "edit" && (
        <>
          {/* Tab Navigation */}
          <div className="guide-tabs">
            {GUIDE_SECTIONS.map((section) => (
              <button
                key={section.id}
                onClick={() => setActiveTab(section.id)}
                className={`guide-tab ${activeTab === section.id ? "active" : ""}`}
              >
                <span className="guide-tab-icon">{section.icon}</span>
                <span className="guide-tab-label">{section.label}</span>
              </button>
            ))}
          </div>

          {/* Section Editor */}
          <div className="guide-section-editor">
            {activeTab === "welcome" && (
              <WelcomeEditor
                data={guide.welcome}
                onChange={(updates) => updateSection("welcome", updates)}
              />
            )}
            {activeTab === "checkin" && (
              <CheckInEditor
                data={guide.checkIn}
                onChange={(updates) => updateSection("checkIn", updates)}
              />
            )}
            {activeTab === "essentials" && (
              <EssentialsEditor
                data={guide.essentials}
                onChange={(updates) => updateSection("essentials", updates)}
              />
            )}
            {activeTab === "manual" && (
              <HouseManualEditor
                data={guide.houseManual}
                onChange={(updates) => updateSection("houseManual", updates)}
              />
            )}
            {activeTab === "rules" && (
              <HouseRulesEditor
                data={guide.houseRules}
                onChange={(updates) => updateSection("houseRules", updates)}
              />
            )}
            {activeTab === "checkout" && (
              <CheckOutEditor
                data={guide.checkOut}
                onChange={(updates) => updateSection("checkOut", updates)}
              />
            )}
            {activeTab === "emergency" && (
              <EmergencyEditor
                data={guide.emergency}
                onChange={(updates) => updateSection("emergency", updates)}
              />
            )}
            {activeTab === "upsells" && (
              <UpsellsEditor
                data={guide.upsells}
                onChange={(updates) => updateSection("upsells", updates)}
              />
            )}
          </div>
        </>
      )}

      {/* Preview Mode */}
      {(viewMode === "phone" || viewMode === "desktop") && (
        <DevicePreview mode={viewMode} guide={guide} />
      )}
    </div>
  );
}

// ============================================================================
// Device Preview Component
// ============================================================================

function DevicePreview({ mode, guide }: { mode: "phone" | "desktop"; guide: DigitalGuide }) {
  const [previewTab, setPreviewTab] = useState<"home" | "wifi" | "map" | "rules" | "contact">("home");

  if (mode === "desktop") {
    return (
      <div className="guide-preview-container">
        <div className="guide-desktop-frame">
          {/* Browser Chrome */}
          <div className="guide-browser-chrome">
            <div className="guide-browser-dots">
              <span className="dot red" />
              <span className="dot yellow" />
              <span className="dot green" />
            </div>
            <div className="guide-browser-url">
              guide.needs.ai/{guide.propertyName.toLowerCase().replace(/\s+/g, "-")}
            </div>
          </div>
          {/* Screen Content */}
          <div className="guide-desktop-screen">
            <GuidePreviewContent guide={guide} previewTab={previewTab} setPreviewTab={setPreviewTab} />
          </div>
        </div>
        <p className="guide-preview-label">Desktop Preview</p>
      </div>
    );
  }

  // Phone mode
  return (
    <div className="guide-preview-container">
      <div className="guide-phone-frame">
        {/* Phone Notch */}
        <div className="guide-phone-notch" />
        {/* Screen Content */}
        <div className="guide-phone-screen">
          <GuidePreviewContent guide={guide} previewTab={previewTab} setPreviewTab={setPreviewTab} isPhone />
        </div>
        {/* Home Indicator */}
        <div className="guide-phone-home-indicator" />
      </div>
      <p className="guide-preview-label">iPhone Preview</p>
    </div>
  );
}

// ============================================================================
// Guide Preview Content (What guests see)
// ============================================================================

function GuidePreviewContent({
  guide,
  previewTab,
  setPreviewTab,
  isPhone = false,
}: {
  guide: DigitalGuide;
  previewTab: "home" | "wifi" | "map" | "rules" | "contact";
  setPreviewTab: (tab: "home" | "wifi" | "map" | "rules" | "contact") => void;
  isPhone?: boolean;
}) {
  return (
    <div className="guide-preview-content">
      {/* Header — hidden on map tab */}
      {previewTab !== "map" && (
        <div className="guide-preview-header">
          <h1>{guide.propertyName || "Your Property"}</h1>
          <button className="guide-preview-sos">SOS</button>
        </div>
      )}

      {/* Content */}
      <div className="guide-preview-body">
        {previewTab === "home" && (
          <div className="guide-preview-section">
            {/* Welcome */}
            <div className="guide-preview-welcome">
              {guide.welcome.hostPhotoUrl && (
                <img src={guide.welcome.hostPhotoUrl} alt="Host" className="guide-preview-host-photo" />
              )}
              <h2>Welcome!</h2>
              {guide.welcome.hostName && <p className="host-name">From {guide.welcome.hostName}</p>}
              {guide.welcome.tagline && <p className="tagline">{guide.welcome.tagline}</p>}
              {guide.welcome.message && <p className="message">{guide.welcome.message}</p>}
            </div>

            {/* Quick Info Cards */}
            <div className="guide-preview-cards">
              <div className="guide-preview-card" onClick={() => setPreviewTab("wifi")}>
                <span className="icon">WiFi</span>
                <span className="label">WiFi</span>
                <span className="value">{guide.essentials.wifi.networkName || "Not set"}</span>
              </div>
              <div className="guide-preview-card">
                <span className="icon">Key</span>
                <span className="label">Check-in</span>
                <span className="value">{guide.checkIn.time || "3:00 PM"}</span>
              </div>
              <div className="guide-preview-card">
                <span className="icon">Out</span>
                <span className="label">Check-out</span>
                <span className="value">{guide.checkOut.time || "11:00 AM"}</span>
              </div>
            </div>

            {/* Check-in Steps */}
            {guide.checkIn.instructions.length > 0 && (
              <div className="guide-preview-checkin">
                <h3>Check-in Steps</h3>
                <div className="steps">
                  {guide.checkIn.instructions.map((step, i) => (
                    <div key={step.id} className="step">
                      <span className="step-num">{i + 1}</span>
                      <div>
                        <strong>{step.title}</strong>
                        {step.description && <p>{step.description}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {previewTab === "wifi" && (
          <div className="guide-preview-section">
            <h3>📶 WiFi & Essentials</h3>
            <div className="guide-preview-wifi-card">
              <div className="wifi-icon">📶</div>
              <div className="wifi-details">
                <p className="wifi-label">Network</p>
                <p className="wifi-value">{guide.essentials.wifi.networkName || "Not configured"}</p>
                <p className="wifi-label">Password</p>
                <p className="wifi-value wifi-password">{guide.essentials.wifi.password || "••••••••"}</p>
              </div>
            </div>
            {guide.essentials.accessCodes && guide.essentials.accessCodes.length > 0 && (
              <div className="guide-preview-codes">
                <h4>Access Codes</h4>
                {guide.essentials.accessCodes.map((code, i) => (
                  <div key={i} className="code-item">
                    <span>{code.name}</span>
                    <strong>{code.code}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {previewTab === "map" && (
          <div className="guide-preview-section" style={{ padding: 0 }}>
            {/* Around header */}
            <div style={{ padding: '16px 16px 0' }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: '#1A1A2E', letterSpacing: '-0.02em' }}>Around</h3>
              <p style={{ margin: '2px 0 0', fontSize: 12, fontWeight: 500, color: '#B0B0B8' }}>Discover what&apos;s around</p>
            </div>
            {/* Search bar */}
            <div style={{ padding: '10px 16px 0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderRadius: 14, backgroundColor: '#F5F3F8' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#B0B0B8" strokeWidth="2.5" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                <span style={{ fontSize: 13, color: '#B0B0B8' }}>Search places...</span>
              </div>
            </div>
            {/* Map placeholder */}
            <div style={{ position: 'relative', height: 200, margin: '10px 14px 0', borderRadius: 18, overflow: 'hidden', backgroundColor: '#EEF0F4' }}>
              <iframe
                title="Property location"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${(guide.checkIn.address.coordinates?.lng ?? 2.35) - 0.008},${(guide.checkIn.address.coordinates?.lat ?? 48.85) - 0.005},${(guide.checkIn.address.coordinates?.lng ?? 2.35) + 0.008},${(guide.checkIn.address.coordinates?.lat ?? 48.85) + 0.005}&layer=mapnik&marker=${guide.checkIn.address.coordinates?.lat ?? 48.85},${guide.checkIn.address.coordinates?.lng ?? 2.35}`}
              />
            </div>
            {/* Category chips */}
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '10px 16px' }}>
              <span style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 14, backgroundColor: '#1A1A2E', color: 'white', fontSize: 11, fontWeight: 600 }}>All</span>
              <span style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 14, backgroundColor: '#F5F3F8', color: '#6B6B7B', fontSize: 11, fontWeight: 600 }}>Restaurants</span>
              <span style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 14, backgroundColor: '#F5F3F8', color: '#6B6B7B', fontSize: 11, fontWeight: 600 }}>Cafés</span>
              <span style={{ flexShrink: 0, padding: '5px 12px', borderRadius: 14, backgroundColor: '#F5F3F8', color: '#6B6B7B', fontSize: 11, fontWeight: 600 }}>To Do</span>
            </div>
            {/* Nearby cards */}
            <div style={{ padding: '0 16px 16px' }}>
              <p style={{ fontSize: 15, fontWeight: 700, color: '#1A1A2E', marginBottom: 8 }}>Nearby</p>
              <div style={{ display: 'flex', gap: 10, overflowX: 'auto' }}>
                {[
                  { name: 'Restaurants', icon: 'R', bg: '#C8EDDF', iconBg: '#A0D6C0' },
                  { name: 'Cafés', icon: 'C', bg: '#DCD0F8', iconBg: '#BFB0E8' },
                  { name: 'Attractions', icon: 'A', bg: '#CCDAF5', iconBg: '#A8BFE5' },
                ].map(p => (
                  <div key={p.name} style={{ flexShrink: 0, width: 110, borderRadius: 18, backgroundColor: p.bg, padding: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: p.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>{p.icon}</div>
                    <p style={{ fontSize: 12, fontWeight: 700, color: '#1A1A2E', margin: 0 }}>{p.name}</p>
                    <p style={{ fontSize: 10, fontWeight: 500, color: '#6B6B7B', margin: 0 }}>Nearby</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {previewTab === "rules" && (
          <div className="guide-preview-section">
            <h3>House Rules</h3>
            <div className="guide-preview-policies">
              <div className={`policy ${guide.houseRules.policies.smoking.allowed ? "allowed" : "not-allowed"}`}>
                {guide.houseRules.policies.smoking.allowed ? "✓" : "✗"} Smoking
              </div>
              <div className={`policy ${guide.houseRules.policies.pets.allowed ? "allowed" : "not-allowed"}`}>
                {guide.houseRules.policies.pets.allowed ? "✓" : "✗"} Pets
              </div>
              <div className={`policy ${guide.houseRules.policies.parties.allowed ? "allowed" : "not-allowed"}`}>
                {guide.houseRules.policies.parties.allowed ? "✓" : "✗"} Parties
              </div>
            </div>
            {guide.houseRules.quietHours && (
              <div className="guide-preview-quiet">
                <span>Quiet</span> Quiet hours: {guide.houseRules.quietHours.start} - {guide.houseRules.quietHours.end}
              </div>
            )}
            {guide.houseRules.rules.length > 0 && (
              <ul className="guide-preview-rules-list">
                {guide.houseRules.rules.map((rule) => (
                  <li key={rule.id}>{rule.text}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {previewTab === "contact" && (
          <div className="guide-preview-section">
            <h3>Emergency Contacts</h3>
            <div className="guide-preview-contact-card">
              <strong>Your Host</strong>
              <p>{guide.emergency.hostContact.name || "Host"}</p>
              <p>{guide.emergency.hostContact.phone || "Phone not set"}</p>
              {guide.emergency.hostContact.email && <p>{guide.emergency.hostContact.email}</p>}
            </div>
            <div className="guide-preview-emergency-numbers">
              <h4>Emergency Numbers</h4>
              {guide.emergency.emergencyNumbers.map((num, i) => (
                <div key={i} className="emergency-number">
                  <span>{num.service}</span>
                  <strong>{num.number}</strong>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Tab Bar */}
      <div className="guide-preview-tabs">
        <button
          className={previewTab === "home" ? "active" : ""}
          onClick={() => setPreviewTab("home")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <span>Home</span>
        </button>
        <button
          className={previewTab === "wifi" ? "active" : ""}
          onClick={() => setPreviewTab("wifi")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
          <span>WiFi</span>
        </button>
        <button
          className={previewTab === "map" ? "active" : ""}
          onClick={() => setPreviewTab("map")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <span>Map</span>
        </button>
        <button
          className={previewTab === "rules" ? "active" : ""}
          onClick={() => setPreviewTab("rules")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
          <span>Rules</span>
        </button>
        <button
          className={previewTab === "contact" ? "active" : ""}
          onClick={() => setPreviewTab("contact")}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
          </svg>
          <span>Contact</span>
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Section Editors (same as before, but cleaned up)
// ============================================================================

function WelcomeEditor({
  data,
  onChange,
}: {
  data: WelcomeSection;
  onChange: (updates: Partial<WelcomeSection>) => void;
}) {
  return (
    <div className="guide-form">
      <h3>Welcome Message</h3>
      <p className="guide-form-description">
        The first thing guests see when they open your guide.
      </p>

      <div className="guide-form-field">
        <label>Host Name</label>
        <input
          type="text"
          value={data.hostName}
          onChange={(e) => onChange({ hostName: e.target.value })}
          placeholder="Your name(s)"
          className="input"
        />
      </div>

      <div className="guide-form-field">
        <label>Tagline</label>
        <input
          type="text"
          value={data.tagline || ""}
          onChange={(e) => onChange({ tagline: e.target.value })}
          placeholder="e.g., Your home in the heart of Paris"
          className="input"
        />
      </div>

      <div className="guide-form-field">
        <label>Welcome Message</label>
        <textarea
          value={data.message}
          onChange={(e) => onChange({ message: e.target.value })}
          placeholder="Write a warm welcome message for your guests..."
          className="textarea"
          rows={5}
        />
      </div>

      <div className="guide-form-field">
        <label>Host Photo URL</label>
        <input
          type="url"
          value={data.hostPhotoUrl || ""}
          onChange={(e) => onChange({ hostPhotoUrl: e.target.value })}
          placeholder="https://..."
          className="input"
        />
        {data.hostPhotoUrl && (
          <img src={data.hostPhotoUrl} alt="Host" className="guide-photo-preview" />
        )}
      </div>
    </div>
  );
}

function CheckInEditor({
  data,
  onChange,
}: {
  data: CheckInSection;
  onChange: (updates: Partial<CheckInSection>) => void;
}) {
  const addStep = () => {
    const newStep = {
      id: `step-${Date.now()}`,
      order: data.instructions.length + 1,
      title: "",
      description: "",
    };
    onChange({ instructions: [...data.instructions, newStep] });
  };

  const updateStep = (index: number, updates: Partial<CheckInSection["instructions"][0]>) => {
    const newSteps = [...data.instructions];
    newSteps[index] = { ...newSteps[index], ...updates };
    onChange({ instructions: newSteps });
  };

  const removeStep = (index: number) => {
    onChange({ instructions: data.instructions.filter((_, i) => i !== index) });
  };

  return (
    <div className="guide-form">
      <h3>Check-in Instructions</h3>
      <p className="guide-form-description">Help guests arrive smoothly.</p>

      <div className="guide-form-row">
        <div className="guide-form-field">
          <label>Check-in Time</label>
          <input
            type="time"
            value={data.time}
            onChange={(e) => onChange({ time: e.target.value })}
            className="input"
          />
        </div>
      </div>

      <div className="guide-form-field">
        <label>Address</label>
        <input
          type="text"
          value={data.address.street}
          onChange={(e) => onChange({ address: { ...data.address, street: e.target.value } })}
          placeholder="Street address"
          className="input"
        />
        <div className="guide-form-row" style={{ marginTop: "8px" }}>
          <input
            type="text"
            value={data.address.postalCode}
            onChange={(e) => onChange({ address: { ...data.address, postalCode: e.target.value } })}
            placeholder="Postal code"
            className="input"
          />
          <input
            type="text"
            value={data.address.city}
            onChange={(e) => onChange({ address: { ...data.address, city: e.target.value } })}
            placeholder="City"
            className="input"
          />
        </div>
      </div>

      <div className="guide-form-field">
        <div className="guide-form-field-header">
          <label>Check-in Steps</label>
          <button type="button" onClick={addStep} className="btn-secondary btn-sm">+ Add Step</button>
        </div>
        <div className="guide-steps-list">
          {data.instructions.map((step, index) => (
            <div key={step.id} className="guide-step-card">
              <div className="guide-step-number">{index + 1}</div>
              <div className="guide-step-content">
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) => updateStep(index, { title: e.target.value })}
                  placeholder="Step title"
                  className="input"
                />
                <textarea
                  value={step.description}
                  onChange={(e) => updateStep(index, { description: e.target.value })}
                  placeholder="Detailed instructions..."
                  className="textarea"
                  rows={2}
                />
              </div>
              <button type="button" onClick={() => removeStep(index)} className="guide-step-remove">&times;</button>
            </div>
          ))}
          {data.instructions.length === 0 && (
            <p className="guide-empty-state">No steps yet. Add your first check-in step!</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EssentialsEditor({
  data,
  onChange,
}: {
  data: EssentialsSection;
  onChange: (updates: Partial<EssentialsSection>) => void;
}) {
  return (
    <div className="guide-form">
      <h3>WiFi & Essentials</h3>
      <p className="guide-form-description">The most-asked questions.</p>

      <div className="guide-form-section">
        <h4>WiFi</h4>
        <div className="guide-form-row">
          <div className="guide-form-field">
            <label>Network Name</label>
            <input
              type="text"
              value={data.wifi.networkName}
              onChange={(e) => onChange({ wifi: { ...data.wifi, networkName: e.target.value } })}
              placeholder="WiFi network name"
              className="input"
            />
          </div>
          <div className="guide-form-field">
            <label>Password</label>
            <input
              type="text"
              value={data.wifi.password}
              onChange={(e) => onChange({ wifi: { ...data.wifi, password: e.target.value } })}
              placeholder="WiFi password"
              className="input"
            />
          </div>
        </div>
      </div>

      <div className="guide-form-section">
        <h4>🔐 Access Codes</h4>
        {(data.accessCodes || []).map((code, index) => (
          <div key={index} className="guide-form-row">
            <input
              type="text"
              value={code.name}
              onChange={(e) => {
                const newCodes = [...(data.accessCodes || [])];
                newCodes[index] = { ...newCodes[index], name: e.target.value };
                onChange({ accessCodes: newCodes });
              }}
              placeholder="e.g., Front Door"
              className="input"
            />
            <input
              type="text"
              value={code.code}
              onChange={(e) => {
                const newCodes = [...(data.accessCodes || [])];
                newCodes[index] = { ...newCodes[index], code: e.target.value };
                onChange({ accessCodes: newCodes });
              }}
              placeholder="Code"
              className="input"
            />
            <button
              type="button"
              onClick={() => onChange({ accessCodes: (data.accessCodes || []).filter((_, i) => i !== index) })}
              className="btn-icon"
            >&times;</button>
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange({ accessCodes: [...(data.accessCodes || []), { name: "", code: "" }] })}
          className="btn-secondary btn-sm"
        >+ Add Code</button>
      </div>
    </div>
  );
}

function HouseManualEditor({
  data,
  onChange,
}: {
  data: DigitalGuide["houseManual"];
  onChange: (updates: Partial<DigitalGuide["houseManual"]>) => void;
}) {
  const addAppliance = () => {
    const newAppliance = {
      id: `appliance-${Date.now()}`,
      name: "",
      icon: "📦",
      category: "other" as const,
      instructions: "",
    };
    onChange({ appliances: [...data.appliances, newAppliance] });
  };

  return (
    <div className="guide-form">
      <h3>House Manual</h3>
      <p className="guide-form-description">How to use appliances and amenities.</p>

      <div className="guide-form-field">
        <div className="guide-form-field-header">
          <label>Appliances & Amenities</label>
          <button type="button" onClick={addAppliance} className="btn-secondary btn-sm">+ Add Item</button>
        </div>
        <div className="guide-appliances-list">
          {data.appliances.map((appliance, index) => (
            <div key={appliance.id} className="guide-appliance-card">
              <div className="guide-appliance-header">
                <input
                  type="text"
                  value={appliance.name}
                  onChange={(e) => {
                    const newAppliances = [...data.appliances];
                    newAppliances[index] = { ...newAppliances[index], name: e.target.value };
                    onChange({ appliances: newAppliances });
                  }}
                  placeholder="Appliance name"
                  className="input"
                />
                <button
                  type="button"
                  onClick={() => onChange({ appliances: data.appliances.filter((_, i) => i !== index) })}
                  className="btn-icon"
                >&times;</button>
              </div>
              <textarea
                value={appliance.instructions}
                onChange={(e) => {
                  const newAppliances = [...data.appliances];
                  newAppliances[index] = { ...newAppliances[index], instructions: e.target.value };
                  onChange({ appliances: newAppliances });
                }}
                placeholder="How to use it..."
                className="textarea"
                rows={2}
              />
            </div>
          ))}
          {data.appliances.length === 0 && (
            <p className="guide-empty-state">Add appliances like TV, coffee machine, etc.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function HouseRulesEditor({
  data,
  onChange,
}: {
  data: HouseRulesSection;
  onChange: (updates: Partial<HouseRulesSection>) => void;
}) {
  const addRule = () => {
    const newRule = { id: `rule-${Date.now()}`, text: "" };
    onChange({ rules: [...data.rules, newRule] });
  };

  return (
    <div className="guide-form">
      <h3>House Rules</h3>
      <p className="guide-form-description">Set clear expectations.</p>

      <div className="guide-form-section">
        <h4>Policies</h4>
        <div className="guide-policies">
          <label className="guide-policy">
            <input
              type="checkbox"
              checked={data.policies.smoking.allowed}
              onChange={(e) => onChange({ policies: { ...data.policies, smoking: { allowed: e.target.checked } } })}
            />
            <span>Smoking allowed</span>
          </label>
          <label className="guide-policy">
            <input
              type="checkbox"
              checked={data.policies.pets.allowed}
              onChange={(e) => onChange({ policies: { ...data.policies, pets: { allowed: e.target.checked } } })}
            />
            <span>Pets allowed</span>
          </label>
          <label className="guide-policy">
            <input
              type="checkbox"
              checked={data.policies.parties.allowed}
              onChange={(e) => onChange({ policies: { ...data.policies, parties: { allowed: e.target.checked } } })}
            />
            <span>Events/parties allowed</span>
          </label>
        </div>
      </div>

      <div className="guide-form-section">
        <h4>Quiet Hours</h4>
        <div className="guide-form-row">
          <div className="guide-form-field">
            <label>Start</label>
            <input type="time" value={data.quietHours?.start || "22:00"} onChange={(e) => onChange({ quietHours: { start: e.target.value, end: data.quietHours?.end || "08:00" } })} className="input" />
          </div>
          <div className="guide-form-field">
            <label>End</label>
            <input type="time" value={data.quietHours?.end || "08:00"} onChange={(e) => onChange({ quietHours: { start: data.quietHours?.start || "22:00", end: e.target.value } })} className="input" />
          </div>
        </div>
      </div>

      <div className="guide-form-section">
        <div className="guide-form-field-header">
          <h4>Additional Rules</h4>
          <button type="button" onClick={addRule} className="btn-secondary btn-sm">+ Add Rule</button>
        </div>
        <div className="guide-rules-list">
          {data.rules.map((rule, index) => (
            <div key={rule.id} className="guide-rule-item">
              <input
                type="text"
                value={rule.text}
                onChange={(e) => {
                  const newRules = [...data.rules];
                  newRules[index] = { ...newRules[index], text: e.target.value };
                  onChange({ rules: newRules });
                }}
                placeholder="Enter a rule..."
                className="input"
              />
              <button type="button" onClick={() => onChange({ rules: data.rules.filter((_, i) => i !== index) })} className="btn-icon">&times;</button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CheckOutEditor({
  data,
  onChange,
}: {
  data: CheckOutSection;
  onChange: (updates: Partial<CheckOutSection>) => void;
}) {
  const addTask = () => {
    const newTask = { id: `task-${Date.now()}`, task: "", required: false };
    onChange({ tasks: [...data.tasks, newTask] });
  };

  return (
    <div className="guide-form">
      <h3>Check-out Instructions</h3>
      <p className="guide-form-description">What guests should do before leaving.</p>

      <div className="guide-form-row">
        <div className="guide-form-field">
          <label>Check-out Time</label>
          <input type="time" value={data.time} onChange={(e) => onChange({ time: e.target.value })} className="input" />
        </div>
      </div>

      <div className="guide-form-field">
        <label>Key Return Instructions</label>
        <textarea value={data.keyReturn || ""} onChange={(e) => onChange({ keyReturn: e.target.value })} placeholder="Where should guests leave the keys?" className="textarea" rows={2} />
      </div>

      <div className="guide-form-section">
        <div className="guide-form-field-header">
          <h4>Check-out Tasks</h4>
          <button type="button" onClick={addTask} className="btn-secondary btn-sm">+ Add Task</button>
        </div>
        <div className="guide-tasks-list">
          {data.tasks.map((task, index) => (
            <div key={task.id} className="guide-task-item">
              <label className="guide-task-required">
                <input
                  type="checkbox"
                  checked={task.required}
                  onChange={(e) => {
                    const newTasks = [...data.tasks];
                    newTasks[index] = { ...newTasks[index], required: e.target.checked };
                    onChange({ tasks: newTasks });
                  }}
                />
                Required
              </label>
              <input
                type="text"
                value={task.task}
                onChange={(e) => {
                  const newTasks = [...data.tasks];
                  newTasks[index] = { ...newTasks[index], task: e.target.value };
                  onChange({ tasks: newTasks });
                }}
                placeholder="Task description"
                className="input"
              />
              <button type="button" onClick={() => onChange({ tasks: data.tasks.filter((_, i) => i !== index) })} className="btn-icon">&times;</button>
            </div>
          ))}
          {data.tasks.length === 0 && (
            <p className="guide-empty-state">Common tasks: take out trash, turn off lights, etc.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function EmergencyEditor({
  data,
  onChange,
}: {
  data: EmergencySection;
  onChange: (updates: Partial<EmergencySection>) => void;
}) {
  return (
    <div className="guide-form">
      <h3>Emergency Information</h3>
      <p className="guide-form-description">Important contacts and safety info.</p>

      <div className="guide-form-section">
        <h4>Host Contact</h4>
        <div className="guide-form-row">
          <div className="guide-form-field">
            <label>Name</label>
            <input type="text" value={data.hostContact.name} onChange={(e) => onChange({ hostContact: { ...data.hostContact, name: e.target.value } })} placeholder="Your name" className="input" />
          </div>
          <div className="guide-form-field">
            <label>Phone</label>
            <input type="tel" value={data.hostContact.phone} onChange={(e) => onChange({ hostContact: { ...data.hostContact, phone: e.target.value } })} placeholder="+33 6 12 34 56 78" className="input" />
          </div>
        </div>
        <div className="guide-form-field">
          <label>Email</label>
          <input type="email" value={data.hostContact.email || ""} onChange={(e) => onChange({ hostContact: { ...data.hostContact, email: e.target.value } })} placeholder="your@email.com" className="input" />
        </div>
      </div>

      <div className="guide-form-section">
        <h4>Emergency Numbers</h4>
        {data.emergencyNumbers.map((num, index) => (
          <div key={index} className="guide-form-row">
            <input
              type="text"
              value={num.service}
              onChange={(e) => {
                const newNumbers = [...data.emergencyNumbers];
                newNumbers[index] = { ...newNumbers[index], service: e.target.value };
                onChange({ emergencyNumbers: newNumbers });
              }}
              placeholder="Service"
              className="input"
            />
            <input
              type="tel"
              value={num.number}
              onChange={(e) => {
                const newNumbers = [...data.emergencyNumbers];
                newNumbers[index] = { ...newNumbers[index], number: e.target.value };
                onChange({ emergencyNumbers: newNumbers });
              }}
              placeholder="Number"
              className="input"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function UpsellsEditor({
  data,
  onChange,
}: {
  data: DigitalGuide["upsells"];
  onChange: (updates: Partial<DigitalGuide["upsells"]>) => void;
}) {
  const upsells = data || { items: [] };

  const addItem = () => {
    const newItem = {
      id: `upsell-${Date.now()}`,
      name: "",
      description: "",
      price: "",
      icon: "",
      category: "service" as const,
    };
    onChange({ items: [...upsells.items, newItem] });
  };

  return (
    <div className="guide-form">
      <h3>Extras & Upsells</h3>
      <p className="guide-form-description">Offer additional services.</p>

      <div className="guide-form-field">
        <div className="guide-form-field-header">
          <label>Available Extras</label>
          <button type="button" onClick={addItem} className="btn-secondary btn-sm">+ Add Extra</button>
        </div>
        <div className="guide-upsells-list">
          {upsells.items.map((item, index) => (
            <div key={item.id} className="guide-upsell-card">
              <div className="guide-upsell-header">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => {
                    const newItems = [...upsells.items];
                    newItems[index] = { ...newItems[index], name: e.target.value };
                    onChange({ items: newItems });
                  }}
                  placeholder="Service name"
                  className="input"
                />
                <input
                  type="text"
                  value={item.price}
                  onChange={(e) => {
                    const newItems = [...upsells.items];
                    newItems[index] = { ...newItems[index], price: e.target.value };
                    onChange({ items: newItems });
                  }}
                  placeholder="€20"
                  className="input input-price"
                />
                <button type="button" onClick={() => onChange({ items: upsells.items.filter((_, i) => i !== index) })} className="btn-icon">&times;</button>
              </div>
              <textarea
                value={item.description}
                onChange={(e) => {
                  const newItems = [...upsells.items];
                  newItems[index] = { ...newItems[index], description: e.target.value };
                  onChange({ items: newItems });
                }}
                placeholder="Description..."
                className="textarea"
                rows={2}
              />
            </div>
          ))}
          {upsells.items.length === 0 && (
            <p className="guide-empty-state">Common upsells: late checkout, airport transfer, etc.</p>
          )}
        </div>
      </div>
    </div>
  );
}

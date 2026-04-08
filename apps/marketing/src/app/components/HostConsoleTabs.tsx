"use client";

import { useState } from "react";

const tabs = [
  {
    id: "dashboard",
    label: "Dashboard",
    bullets: [
      "See all properties at a glance",
      "Track today's questions and deflection rate",
      "One-click access to escalations"
    ]
  },
  {
    id: "inbox",
    label: "Inbox",
    bullets: [
      "Every guest conversation in one place",
      "Filter by property, status, or date",
      "Read AI's confidence for each response"
    ]
  },
  {
    id: "escalations",
    label: "Escalations",
    bullets: [
      "Prioritized by urgency",
      "AI suggests responses",
      "Save replies as knowledge for next time"
    ]
  },
  {
    id: "knowledge",
    label: "Knowledge",
    bullets: [
      "AI generates questions based on your property",
      "Add photos and detailed instructions",
      "Edit anytime — AI updates instantly"
    ]
  },
  {
    id: "analytics",
    label: "Analytics",
    bullets: [
      "See most common questions",
      "Track deflection rate over time",
      "Identify knowledge gaps"
    ]
  }
];

export default function HostConsoleTabs() {
  const [activeTab, setActiveTab] = useState("dashboard");

  const activeTabData = tabs.find(tab => tab.id === activeTab);

  return (
    <div className="host-tabs-wrapper">
      <div className="host-tabs-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`host-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="host-tabs-content">
        <div className="host-tab-mockup">
          <div className="host-mockup-window">
            <div className="host-mockup-header">
              <div className="host-mockup-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
              <span className="host-mockup-title">Needs — {activeTabData?.label}</span>
            </div>
            <div className="host-mockup-screen">
              <div className="host-mockup-placeholder">
                <span className="host-mockup-icon">
                  {activeTab === "dashboard" && "Dashboard"}
                  {activeTab === "inbox" && "Inbox"}
                  {activeTab === "escalations" && "Alerts"}
                  {activeTab === "knowledge" && "Knowledge"}
                  {activeTab === "analytics" && "Analytics"}
                </span>
                <span className="host-mockup-label">{activeTabData?.label} Preview</span>
              </div>
            </div>
          </div>
        </div>

        <div className="host-tab-bullets">
          {activeTabData?.bullets.map((bullet, index) => (
            <div key={index} className="host-bullet">
              <span className="host-bullet-icon">✓</span>
              <span>{bullet}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

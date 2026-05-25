"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";

interface KnowledgeGap {
  id: string;
  question: string;
  frequency: number;
  lastAskedAt: string;
}

interface AnalyticsData {
  totalConversations: number;
  totalMessages: number;
  avgConfidence: number;
  escalationRate: number;
  topQuestions: { question: string; count: number }[];
  conversationsByDay: { date: string; count: number }[];
  knowledgeGaps: KnowledgeGap[];
}

export default function AnalyticsPage() {
  const { user, loading: userLoading } = useUser();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("7d");
  const [data, setData] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    if (!userLoading && user) {
      fetchAnalytics();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [userLoading, user, period]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?period=${period}`);
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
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
            <div className="skeleton-stats" />
            <div className="skeleton-cards" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return null;
  }

  const maxCount = data?.conversationsByDay
    ? Math.max(...data.conversationsByDay.map((d) => d.count), 1)
    : 1;

  return (
    <DashboardLayout>
      <div className="dashboard-content">
        {/* Header */}
        <header className="analytics-header">
          <div>
            <h1 className="analytics-title">Analytics</h1>
            <p className="analytics-subtitle">Track your AI assistant performance</p>
          </div>
          <div className="analytics-period-selector">
            <button
              className={`period-btn ${period === "7d" ? "active" : ""}`}
              onClick={() => setPeriod("7d")}
            >
              7 days
            </button>
            <button
              className={`period-btn ${period === "30d" ? "active" : ""}`}
              onClick={() => setPeriod("30d")}
            >
              30 days
            </button>
            <button
              className={`period-btn ${period === "90d" ? "active" : ""}`}
              onClick={() => setPeriod("90d")}
            >
              90 days
            </button>
          </div>
        </header>

        {/* Stats Overview */}
        <div className="analytics-stats-grid">
          <div className="analytics-stat-card">
            <div className="analytics-stat-icon blue">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155" />
              </svg>
            </div>
            <div className="analytics-stat-content">
              <span className="analytics-stat-value">{data?.totalConversations || 0}</span>
              <span className="analytics-stat-label">Conversations</span>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="analytics-stat-icon green">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
            </div>
            <div className="analytics-stat-content">
              <span className="analytics-stat-value">{data?.totalMessages || 0}</span>
              <span className="analytics-stat-label">Messages</span>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="analytics-stat-icon purple">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </div>
            <div className="analytics-stat-content">
              <span className="analytics-stat-value">
                {data?.avgConfidence ? `${Math.round(data.avgConfidence * 100)}%` : "—"}
              </span>
              <span className="analytics-stat-label">AI Confidence</span>
            </div>
          </div>

          <div className="analytics-stat-card">
            <div className="analytics-stat-icon orange">
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <div className="analytics-stat-content">
              <span className="analytics-stat-value">
                {data?.escalationRate ? `${Math.round(data.escalationRate * 100)}%` : "0%"}
              </span>
              <span className="analytics-stat-label">Escalation Rate</span>
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="analytics-charts-row">
          {/* Conversations Chart */}
          <div className="analytics-chart-card">
            <h3 className="analytics-card-title">Conversations Over Time</h3>
            {data?.conversationsByDay && data.conversationsByDay.length > 0 ? (
              <div className="analytics-bar-chart">
                {data.conversationsByDay.map((day) => (
                  <div key={day.date} className="analytics-bar-item">
                    <div className="analytics-bar-container">
                      <div
                        className="analytics-bar"
                        style={{ height: `${(day.count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="analytics-bar-label">{day.date}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="analytics-empty-state">
                <p>No conversation data yet</p>
              </div>
            )}
          </div>

          {/* Top Questions */}
          <div className="analytics-chart-card">
            <h3 className="analytics-card-title">Top Questions</h3>
            {data?.topQuestions && data.topQuestions.length > 0 ? (
              <div className="analytics-questions-list">
                {data.topQuestions.map((item, index) => (
                  <div key={index} className="analytics-question-item">
                    <span className="analytics-question-rank">#{index + 1}</span>
                    <span className="analytics-question-text">{item.question}</span>
                    <span className="analytics-question-count">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="analytics-empty-state">
                <p>No questions recorded yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Knowledge Gaps */}
        <div className="analytics-gaps-card">
          <div className="analytics-gaps-header">
            <h3 className="analytics-card-title">Knowledge Gaps</h3>
            <p className="analytics-gaps-subtitle">Questions your AI couldn&apos;t confidently answer</p>
          </div>
          {data?.knowledgeGaps && data.knowledgeGaps.length > 0 ? (
            <div className="analytics-gaps-list">
              {data.knowledgeGaps.map((gap) => (
                <div key={gap.id} className="analytics-gap-item">
                  <div className="analytics-gap-content">
                    <span className="analytics-gap-question">&quot;{gap.question}&quot;</span>
                    <span className="analytics-gap-frequency">Asked {gap.frequency} time{gap.frequency !== 1 ? "s" : ""}</span>
                  </div>
                  <button className="btn-secondary btn-sm">Add Answer</button>
                </div>
              ))}
            </div>
          ) : (
            <div className="analytics-empty-state">
              <p>No knowledge gaps detected yet. Great job!</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

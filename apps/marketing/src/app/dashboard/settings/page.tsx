"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";

interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
}

interface UserSettings {
  emailNotifications: boolean;
  escalationAlerts: boolean;
  timezone: string;
  language: string;
}

export default function SettingsPage() {
  const { user, loading: userLoading, refreshUser } = useUser();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  // Edit mode
  const [editName, setEditName] = useState("");

  useEffect(() => {
    if (!userLoading && user) {
      fetchSettings();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading]);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setSettings(data.settings);
        setEditName(data.profile.name || "");
      }
    } catch (error) {
      console.error("Failed to fetch settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!profile) return;

    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName }),
      });

      if (res.ok) {
        const data = await res.json();
        setProfile(data.profile);
        setMessage({ type: "success", text: "Profile updated successfully" });
        refreshUser();
      } else {
        const error = await res.json();
        setMessage({ type: "error", text: error.error || "Failed to update profile" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to update profile" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSettings = async (updates: Partial<UserSettings>) => {
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });

      if (res.ok) {
        const data = await res.json();
        setSettings(data.settings);
        setMessage({ type: "success", text: "Settings updated successfully" });
      } else {
        const error = await res.json();
        setMessage({ type: "error", text: error.error || "Failed to update settings" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to update settings" });
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      setMessage({ type: "error", text: "New passwords do not match" });
      return;
    }

    if (newPassword.length < 8) {
      setMessage({ type: "error", text: "Password must be at least 8 characters" });
      return;
    }

    setChangingPassword(true);
    setMessage(null);

    try {
      const res = await fetch("/api/settings/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      if (res.ok) {
        setMessage({ type: "success", text: "Password changed successfully" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } else {
        const error = await res.json();
        setMessage({ type: "error", text: error.error || "Failed to change password" });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to change password" });
    } finally {
      setChangingPassword(false);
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
        <header className="settings-header">
          <h1 className="settings-title">Settings</h1>
          <p className="settings-subtitle">Manage your account and preferences</p>
        </header>

        {/* Message */}
        {message && (
          <div className={`settings-message ${message.type}`}>
            {message.text}
          </div>
        )}

        {/* Profile Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">Profile</h2>
          <div className="settings-card">
            <div className="settings-field">
              <label className="settings-label">Email</label>
              <p className="settings-value">{profile?.email}</p>
              <p className="settings-hint">Email cannot be changed</p>
            </div>
            <div className="settings-field">
              <label className="settings-label" htmlFor="name">Name</label>
              <input
                id="name"
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="input"
                placeholder="Your name"
              />
            </div>
            <div className="settings-field">
              <label className="settings-label">Member since</label>
              <p className="settings-value">
                {profile?.createdAt
                  ? new Date(profile.createdAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </p>
            </div>
            <div className="settings-actions">
              <button
                onClick={handleSaveProfile}
                disabled={saving || editName === (profile?.name || "")}
                className="btn-primary"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </section>

        {/* Password Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">Password</h2>
          <div className="settings-card">
            <form onSubmit={handleChangePassword}>
              <div className="settings-field">
                <label className="settings-label" htmlFor="currentPassword">
                  Current Password
                </label>
                <input
                  id="currentPassword"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="settings-field">
                <label className="settings-label" htmlFor="newPassword">
                  New Password
                </label>
                <input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="input"
                  minLength={8}
                  required
                />
                <p className="settings-hint">At least 8 characters</p>
              </div>
              <div className="settings-field">
                <label className="settings-label" htmlFor="confirmPassword">
                  Confirm New Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="settings-actions">
                <button
                  type="submit"
                  disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                  className="btn-primary"
                >
                  {changingPassword ? "Changing..." : "Change Password"}
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* Notifications Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">Notifications</h2>
          <div className="settings-card">
            <div className="settings-toggle-item">
              <div>
                <p className="settings-toggle-label">Email Notifications</p>
                <p className="settings-toggle-description">
                  Receive updates about your properties and conversations
                </p>
              </div>
              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={settings?.emailNotifications ?? true}
                  onChange={(e) => handleSaveSettings({ emailNotifications: e.target.checked })}
                  disabled={saving}
                />
                <span className="settings-toggle-slider"></span>
              </label>
            </div>
            <div className="settings-toggle-item">
              <div>
                <p className="settings-toggle-label">Escalation Alerts</p>
                <p className="settings-toggle-description">
                  Get notified immediately when a conversation needs your attention
                </p>
              </div>
              <label className="settings-toggle">
                <input
                  type="checkbox"
                  checked={settings?.escalationAlerts ?? true}
                  onChange={(e) => handleSaveSettings({ escalationAlerts: e.target.checked })}
                  disabled={saving}
                />
                <span className="settings-toggle-slider"></span>
              </label>
            </div>
          </div>
        </section>

        {/* Timezone Section */}
        <section className="settings-section">
          <h2 className="settings-section-title">Preferences</h2>
          <div className="settings-card">
            <div className="settings-field">
              <label className="settings-label" htmlFor="timezone">Timezone</label>
              <select
                id="timezone"
                value={settings?.timezone ?? "UTC"}
                onChange={(e) => handleSaveSettings({ timezone: e.target.value })}
                className="input"
                disabled={saving}
              >
                <option value="UTC">UTC</option>
                <option value="America/New_York">Eastern Time (ET)</option>
                <option value="America/Chicago">Central Time (CT)</option>
                <option value="America/Denver">Mountain Time (MT)</option>
                <option value="America/Los_Angeles">Pacific Time (PT)</option>
                <option value="Europe/London">London (GMT)</option>
                <option value="Europe/Paris">Paris (CET)</option>
                <option value="Europe/Berlin">Berlin (CET)</option>
                <option value="Asia/Tokyo">Tokyo (JST)</option>
                <option value="Australia/Sydney">Sydney (AEST)</option>
              </select>
            </div>
            <div className="settings-field">
              <label className="settings-label" htmlFor="language">Language</label>
              <select
                id="language"
                value={settings?.language ?? "en"}
                onChange={(e) => handleSaveSettings({ language: e.target.value })}
                className="input"
                disabled={saving}
              >
                <option value="en">English</option>
                <option value="fr">French</option>
                <option value="es">Spanish</option>
                <option value="de">German</option>
                <option value="it">Italian</option>
                <option value="pt">Portuguese</option>
              </select>
            </div>
          </div>
        </section>
      </div>
    </DashboardLayout>
  );
}

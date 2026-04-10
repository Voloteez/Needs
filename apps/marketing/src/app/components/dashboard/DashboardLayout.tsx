"use client";

import { useRouter } from "next/navigation";
import { useUser } from "@/lib/UserContext";
import Sidebar from "./Sidebar";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const router = useRouter();
  const { user, loading, logout } = useUser();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="dashboard-container">
      <Sidebar onLogout={handleLogout} />
      <main className="dashboard-main">
        {children}
      </main>
    </div>
  );
}

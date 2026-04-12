"use client";

import { UserProvider } from "@/lib/UserContext";
import PageTransition from "./components/PageTransition";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <UserProvider>
      <PageTransition>{children}</PageTransition>
    </UserProvider>
  );
}

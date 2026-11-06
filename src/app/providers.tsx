"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/features/auth/providers/auth-provider";
import { AuthModal } from "@/features/auth/components/auth-modal";

export function Providers({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthProvider>
      {children}
      <AuthModal />
    </AuthProvider>
  );
}
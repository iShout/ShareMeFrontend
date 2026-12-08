import type { ReactNode } from "react";
import { BusinessLayout } from "@/components/layouts/business-layout";
import { NotificationReadProvider } from "./notifications/notification-read-state";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <NotificationReadProvider>
      <BusinessLayout>{children}</BusinessLayout>
    </NotificationReadProvider>
  );
}

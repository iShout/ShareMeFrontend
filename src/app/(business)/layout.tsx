import type { ReactNode } from "react";
import { BusinessLayout } from "@/components/layouts/business-layout";

export default function Layout({ children }: { children: ReactNode }) {
  return <BusinessLayout>{children}</BusinessLayout>;
}

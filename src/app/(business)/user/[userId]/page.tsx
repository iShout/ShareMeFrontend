import { notFound } from "next/navigation";
import { UserDetailPage } from "@/features/user/pages/user-detail-page";

export default async function Page({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const { userId } = await params;
  if (!/^[1-9]\d*$/.test(userId)) notFound();
  return <UserDetailPage userId={userId} />;
}

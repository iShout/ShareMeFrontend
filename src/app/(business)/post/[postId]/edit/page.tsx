import { notFound } from "next/navigation";
import PostEditForm from "./post-edit-form";

export default async function Page({
  params,
}: {
  params: Promise<{ postId: string }>;
}) {
  const { postId } = await params;
  if (!/^[1-9]\d*$/.test(postId)) notFound();
  return <PostEditForm postId={postId} />;
}

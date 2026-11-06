import { PagePlaceholder } from "@/components/ui/page-placeholder";

export function UserDetailPage({ userId }: { userId: string }) {
  // TODO: 接入用户详情接口后，根据 userId 展示用户主页。
  return (
    <PagePlaceholder title="用户主页">
      <div data-user-id={userId} />
    </PagePlaceholder>
  );
}

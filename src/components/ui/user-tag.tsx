import type { UserResponse } from '@/types/user'
import { Image } from 'antd'
import Link from 'next/link'

export default function UserTag({
  user,
  className = '',
}: {
  user: Omit<UserResponse, 'email'>
  className?: string
}) {
  const { nickname, avatarUrl, id } = user
  return (
    <Link
      href={`/user/${id}`}
      onClick={(event) => event.stopPropagation()}
      className={`group/user-tag flex flex-row items-center gap-2 ${className}`}
    >
      <Image
        src={avatarUrl ?? undefined}
        alt={nickname ?? user.username}
        width={28}
        preview={false}
        style={{ borderRadius: '50%', objectFit: 'cover' }}
      />
      <p className="m-0 transition-colors group-hover/user-tag:text-primary group-focus-visible/user-tag:text-primary">
        {nickname}
      </p>
    </Link>
  )
}

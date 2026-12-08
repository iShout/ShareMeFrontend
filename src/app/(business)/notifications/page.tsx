import type { Metadata } from 'next'
import { Notifications } from './notifications'

export const metadata: Metadata = { title: '通知' }

export default function Page() {
  return <Notifications />
}

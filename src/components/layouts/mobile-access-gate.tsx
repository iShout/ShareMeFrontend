'use client'

import Image from 'next/image'
import { useSyncExternalStore, type ReactNode } from 'react'
import './mobile-access-gate.css'

// Check the short edge so rotating a phone does not bypass the notice.
const PHONE_MEDIA_QUERY =
  '(hover: none) and (pointer: coarse) and (max-width: 767px), ' +
  '(hover: none) and (pointer: coarse) and (max-height: 767px)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(PHONE_MEDIA_QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

function getSnapshot() {
  const { userAgent, maxTouchPoints } = window.navigator
  // Small tablets and iPad split view can also fall below the phone breakpoint.
  const isTablet =
    /iPad/i.test(userAgent) ||
    (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) ||
    (/Android/i.test(userAgent) && !/Mobile/i.test(userAgent))

  return !isTablet && window.matchMedia(PHONE_MEDIA_QUERY).matches
}

function getServerSnapshot() {
  // Server rendering must include route children so Next.js can validate segments.
  return false
}

export function MobileAccessGate({ children }: { children: ReactNode }) {
  const isPhone = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  if (!isPhone) return <div className="mobile-access-app">{children}</div>

  return (
    <main className="mobile-access-notice">
      <Image
        className="mobile-access-notice-image"
        src="/illustrations/shareme-mobile-notice.png"
        alt="手机端还在施工中，请用电脑打开 ShareMe"
        width={1254}
        height={1254}
        sizes="(max-height: 488px) calc(100vh - 48px), (max-width: 488px) calc(100vw - 48px), 440px"
        loading="eager"
      />
    </main>
  )
}

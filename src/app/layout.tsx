import type { Metadata } from 'next'
import { Suspense, type ReactNode } from 'react'
import { AntdRegistry } from '@ant-design/nextjs-registry'
import { AntdProvider } from '@/components/providers/antd-provider'
import { MobileAccessGate } from '@/components/layouts/mobile-access-gate'
import { themeStyle } from '@/config/antd-theme'
import { Providers } from './providers'
import './site.css'

export const metadata: Metadata = {
  title: { default: 'ShareMe', template: '%s | ShareMe' },
  description: 'ShareMe 内容分享平台',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN" style={themeStyle}>
      <body>
        <MobileAccessGate>
          {/* cssinjs creates a per-render cache ID; stream it with Cache Components. */}
          <Suspense fallback={null}>
            <AntdRegistry layer>
              <AntdProvider>
                <Providers>{children}</Providers>
              </AntdProvider>
            </AntdRegistry>
          </Suspense>
        </MobileAccessGate>
      </body>
    </html>
  )
}

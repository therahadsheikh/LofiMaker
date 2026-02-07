import type { Metadata } from 'next'
import './globals.css'
import { ToastContainer } from '@/components/ui/Toast'
import { AuthProvider } from '@/components/providers/AuthProvider'
import { SocialAuthProvider } from '@/components/providers/SocialAuthProvider'

export const metadata: Metadata = {
  title: 'LofiMaker - Chill Beats Generator',
  description: 'Convert YouTube videos to Lofi beats',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <AuthProvider>
          <SocialAuthProvider>
            {children}
          </SocialAuthProvider>
        </AuthProvider>
        <ToastContainer />
      </body>
    </html>
  )
}

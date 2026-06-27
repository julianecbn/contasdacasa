import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'casa.fin',
  description: 'Controle de contas da casa',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  )
}

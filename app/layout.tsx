import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'QuizMaster - Test Your Knowledge',
  description: 'Interactive quiz application - Generate quizzes on any topic and test your knowledge',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  )
}

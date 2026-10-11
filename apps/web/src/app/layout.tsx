import type { Metadata } from 'next';
import { Toaster } from 'sonner';
import './globals.css';

export const metadata: Metadata = {
  title: 'Cloud.ru Manus — рабочее пространство',
  description: 'Рабочее пространство AI-агента Cloud.ru Manus',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}

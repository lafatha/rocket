import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Rocket Engine Design Simulator',
  description: 'AI-assisted rocket engine design and assembly simulator with real-time 3D visualization',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#060612] text-gray-300 antialiased overflow-hidden">{children}</body>
    </html>
  );
}

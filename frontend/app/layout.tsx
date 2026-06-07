/**
 * layout.tsx
 * ----------
 * Root layout for the Next.js App Router. We add the `dark` class to <html> so
 * Tailwind's dark-mode classes are always active (dark mode by default).
 */

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Meeting Assistant",
  description:
    "Record any meeting in your browser, get an AI transcript and full analysis.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-base text-gray-100 antialiased">{children}</body>
    </html>
  );
}

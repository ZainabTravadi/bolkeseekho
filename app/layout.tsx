import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "BolKeSeekho", description: "Learn by explaining aloud." };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

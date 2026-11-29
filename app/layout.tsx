import type { Metadata } from "next";
import "./globals.css";
import { AppBoundary } from "@/components/AppBoundary";
import NetworkBadge from "@/components/NetworkBadge";

export const metadata: Metadata = { title: "BolKeSeekho", description: "Learn by explaining aloud.", icons: { icon: "/icon.svg" } };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><AppBoundary><NetworkBadge />{children}</AppBoundary></body></html>;
}

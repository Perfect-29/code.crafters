import type { Metadata } from "next";
import SiteBackground from "@/components/site-background";
import NovaChat from "@/components/nova-chat";
import "./globals.css";

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL
    ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL) }
    : {}),
  title: {
    default: "CODE CRAFTERS — Code. Create. Innovate.",
    template: "%s | CODE CRAFTERS",
  },
  description:
    "Creative digital solutions and technology agency. We turn ideas into digital reality through websites, apps, AI, design, and custom software.",
  openGraph: {
    title: "CODE CRAFTERS — Code. Create. Innovate.",
    description:
      "Creative digital solutions and technology agency. We turn ideas into digital reality.",
    siteName: "CODE CRAFTERS",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CODE CRAFTERS — Code. Create. Innovate.",
    description:
      "Creative digital solutions and technology agency. We turn ideas into digital reality.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <SiteBackground />
        <div className="site-content">{children}</div>
        <NovaChat />
      </body>
    </html>
  );
}

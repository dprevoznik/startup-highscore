import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kernel Speed Test - High Score Challenge",
  description: "Test how fast Kernel can spin up a browser. Compete for the fastest time on the leaderboard!",
  keywords: ["kernel", "browser", "speed test", "benchmark", "leaderboard"],
  openGraph: {
    title: "Kernel Speed Test - High Score Challenge",
    description: "Test how fast Kernel can spin up a browser. Compete for the fastest time on the leaderboard!",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen antialiased">
        {children}
        <Analytics />
      </body>
    </html>
  );
}

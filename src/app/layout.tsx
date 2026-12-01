import type { Metadata, Viewport } from "next";
import { Geist_Mono, Nunito } from "next/font/google";
import { DemoBanner } from "@/components/demo-banner";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { demoRobotsMeta } from "@/lib/demo";
import "./globals.css";

// Design: Nunito, a rounded sans, for a warm and friendly feel. Usernames and other
// strings that must be read exactly use Geist Mono.
const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Ancog Apartment", template: "%s · Ancog Apartment" },
  description: "Rent, electricity and payments for a 13-room apartment",
  applicationName: "Ancog Apartment",
  // iPhone Home Screen app (#27).
  appleWebApp: { capable: true, title: "Ancog", statusBarStyle: "default" },
  formatDetection: { telephone: false },
  // Public demo: keep search engines out (with /robots.txt).
  robots: demoRobotsMeta(),
};

export const viewport: Viewport = {
  themeColor: "#14452F",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${nunito.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DemoBanner />
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}

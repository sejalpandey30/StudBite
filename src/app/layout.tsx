import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#EA580C",
};

export const metadata: Metadata = {
  title: "StudBite — Eat Together. Save Together.",
  description:
    "The intelligent campus food and grocery demand network for verified college communities.",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "StudBite — Eat Together. Save Together.",
    description:
      "Pool hostel food demand, discover budget-accurate MealMatch options, coordinate Instamart groceries, and track spending in MoneyMap.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "StudBite — Campus Food & Grocery Demand Network",
    description:
      "AI-powered demand pooling, budget MealMatch, Smart Hostel Pantry, and MoneyMap for students.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

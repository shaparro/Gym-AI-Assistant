import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/authContext";
import Navigation from "@/components/Navigation";
import Script from "next/script";

// Specify RSC (React Server Components) segments and boundary
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gym AI Assistant",
  description: "AI-powered gym exercise recommendations",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gym AI",
  },
  icons: {
    apple: "/icons/icon-192x192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#4f46e5",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Script to apply dark mode before page renders */}
        <Script id="theme-script" strategy="beforeInteractive">{`
          (function() {
            // Sprawdź, czy użytkownik ma zapisane preferencje
            const savedTheme = localStorage.getItem('theme');
            
            // Jeśli ma zapisany tryb ciemny lub nie ma zapisanych preferencji, ale system preferuje ciemny motyw
            if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
              document.documentElement.classList.add('dark');
            } else {
              document.documentElement.classList.remove('dark');
            }
          })();
        `}</Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning
      >
        <AuthProvider>
          <Navigation />
          <div className="min-h-[calc(100vh-4rem)]">
            {children}
          </div>
        </AuthProvider>
      </body>
    </html>
  );
}

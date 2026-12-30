import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import { APP_CONFIG } from "@/config/app";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { AppProvider } from "@/components/providers/AppProvider";
import { CommandPalette } from "@/components/ui/CommandPalette";
import { QuickAIBar } from "@/components/ui/QuickAIBar";
import { DemoTourDock } from "@/components/ui/DemoTourDock";
import { AuthModal } from "@/components/ui/AuthModal";
import { ToastViewport } from "@/components/ui/Toast";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${APP_CONFIG.name} — ${APP_CONFIG.tagline}`,
  description: APP_CONFIG.description,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} dark`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <ThemeProvider>
          <AppProvider>
            {children}
            <CommandPalette />
            <QuickAIBar />
            <DemoTourDock />
            <AuthModal />
            <ToastViewport />
          </AppProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

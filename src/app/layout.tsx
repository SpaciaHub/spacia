import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import PurpleDust from "@/components/effects/PurpleDust";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Spacia — Student Housing in Nigeria",
  description: "Find verified student accommodation near Nigerian universities. Browse 360° virtual tours and connect with vetted landlords.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-zinc-950 text-white font-main" suppressHydrationWarning>
        <ThemeProvider>
          <AuthProvider>
            {children}
            <PurpleDust />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Scientific Webflow — Paper to Story",
  description: "Transform research papers into interactive, citation-grounded story websites and presentations. No hallucinations.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={fraunces.variable}>
      <body className="antialiased min-h-screen bg-fluid font-sans">
        {children}
      </body>
    </html>
  );
}

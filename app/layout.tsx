import type { Metadata } from "next";
import Header from "@/components/Header";
import "./globals.css";

export const metadata: Metadata = {
  title: "UnitFix — maintenance request tracker",
  description:
    "Track maintenance requests, vendors, and repair costs across your rental properties.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <Header />
        <main className="mx-auto w-full max-w-5xl px-6 py-8">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          UnitFix — repair tracking for small landlords
        </footer>
      </body>
    </html>
  );
}

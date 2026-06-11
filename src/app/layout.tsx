import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "نظام إدارة تأجير الغرف",
  description:
    "إدارة المواقع والغرف والعملاء والحجوزات والمدفوعات والمصروفات والتقارير.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}

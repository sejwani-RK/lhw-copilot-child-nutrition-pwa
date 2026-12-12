import type { Metadata } from "next";
import ViewSwitcher from "@/components/ViewSwitcher";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sindh LHW Nutrition Copilot",
  description: "Offline-First Child Nutrition Screening & District Surveillance",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-slate-100 text-slate-900 antialiased">
        <ViewSwitcher />
        {children}
      </body>
    </html>
  );
}
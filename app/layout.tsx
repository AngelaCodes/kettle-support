import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kettle — specialty coffee + kitchenware",
  description: "Beans roasted weekly. Tools that last. Juno answers the door.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

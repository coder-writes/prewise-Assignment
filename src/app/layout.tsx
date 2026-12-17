import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RequestFlow | Request management",
  description: "Create, submit, and review requests in one workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

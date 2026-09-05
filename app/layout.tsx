import type { Metadata } from "next";
import "@/styles/globals.css";
import { ToastProvider } from "@/components/Room/ToastProvider";

export const metadata: Metadata = {
  title: "Relay",
  description: "Private Voice Communication",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className="
        bg-[#030712]
        text-white
        antialiased
        selection:bg-blue-600
        selection:text-white
      "
      >
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

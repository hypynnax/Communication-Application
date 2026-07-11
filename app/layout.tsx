import type { Metadata } from "next";
import "@/styles/globals.css";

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
        {children}
      </body>
    </html>
  );
}

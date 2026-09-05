"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Radio } from "lucide-react";
import Logo from "@/components/Common/Logo";
import Container from "@/components/Base/Container";

export default function Navbar() {
  const pathname = usePathname();
  const inRoomArea = pathname?.startsWith("/room");

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <Container>
        <div className="flex h-20 items-center justify-between">
          <Logo />

          {inRoomArea ? (
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-all duration-200 hover:border-white/20 hover:bg-white/5 hover:text-white"
              title="Ana Sayfa"
            >
              <Home className="w-4 h-4" />
              <span className="hidden md:block">Ana Sayfa</span>
            </Link>
          ) : (
            <Link
              href="/room"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition-all duration-200 hover:bg-blue-500 hover:shadow-blue-500/30 active:scale-[0.98]"
              title="Oda Oluştur / Katıl"
            >
              <Radio className="w-4 h-4" />
              <span className="hidden md:block">Oda Oluştur / Katıl</span>
            </Link>
          )}
        </div>
      </Container>
    </header>
  );
}

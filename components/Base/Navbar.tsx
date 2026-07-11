"use client";
import Logo from "@/components/Common/Logo";
import Container from "@/components/Base/Container";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <Container>
        <div className="flex h-20 items-center justify-between">
          <Logo />

          <a
            className="rounded-xl bg-blue-600 px-5 py-2 text-white transition hover:bg-blue-500 cursor-pointer"
            href="/create-room"
          >
            Create Room
          </a>
        </div>
      </Container>
    </header>
  );
}

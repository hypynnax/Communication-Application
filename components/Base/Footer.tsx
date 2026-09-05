import Container from "@/components/Base/Container";
import Logo from "@/components/Common/Logo";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-10">
      <Container>
        <div className="flex flex-row items-center justify-between gap-6">
          <Logo size={36} showTagline={false} />

          <p className="text-sm text-zinc-500">© 2026 Relay</p>
        </div>
      </Container>
    </footer>
  );
}

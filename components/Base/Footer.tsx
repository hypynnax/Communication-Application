import Container from "@/components/Base/Container";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 py-12">
      <Container>
        <div className="flex justify-between">
          <div>
            <h2 className="text-xl font-bold">Relay</h2>

            <p className="mt-2 text-zinc-500">
              Ultra Low Latency Voice Platform
            </p>
          </div>

          <p className="text-zinc-500">© 2026 Relay</p>
        </div>
      </Container>
    </footer>
  );
}

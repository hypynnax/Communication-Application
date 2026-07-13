export default function Hero() {
  return (
    <section className="h-[calc(100vh-238px)] flex justify-center items-center">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Private Voice
          <br />
          Communication
        </h1>

        <p className="mt-8 text-lg text-zinc-400">
          Ultra-low latency voice chat built for friends. Fast. Secure. Simple.
        </p>

        <div className="mt-10 flex justify-center gap-4">
          <a
            className="rounded-xl bg-blue-600 px-6 py-3 text-white cursor-pointer"
            href="/room"
          >
            Create Room
          </a>

          <a
            className="rounded-xl border border-white/10 px-6 py-3"
            href="https://github.com/hypynnax/Communication-Application"
            target="_blank"
            rel="noopener noreferrer"
          >
            Github
          </a>
        </div>
      </div>
    </section>
  );
}

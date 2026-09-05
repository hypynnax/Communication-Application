import Link from "next/link";

export default function Hero() {
  return (
    <section className="h-[calc(100vh-80px)] flex justify-center items-center">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
          Özel Sesli İletişim
        </h1>

        <p className="mt-8 text-lg text-zinc-400">
          Arkadaşların için düşük gecikmeli sesli sohbet. Hızlı. Güvenli. Basit.
        </p>

        <div className="mt-10 flex justify-center gap-4">
          <Link
            className="rounded-xl bg-blue-600 px-6 py-3 text-white font-medium shadow-lg shadow-blue-600/20 cursor-pointer transition-all duration-200 hover:bg-blue-500 hover:shadow-blue-500/30 active:scale-[0.98]"
            href="/room"
          >
            Oda Oluştur
          </Link>

          <a
            className="rounded-xl border border-white/10 px-6 py-3 font-medium transition-all duration-200 hover:border-white/20 hover:bg-white/5"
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

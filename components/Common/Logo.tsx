import { RadioTower } from "lucide-react";

export default function Logo() {
  return (
    <a href="/" className="flex items-center gap-3">
      <div
        className="
        flex
        h-11
        w-11
        items-center
        justify-center
        rounded-2xl
        bg-gradient-to-br
        from-blue-500
        to-cyan-500
      "
      >
        <RadioTower size={20} />
      </div>

      <div>
        <h1 className="font-bold">Relay</h1>

        <p className="text-xs text-zinc-400">Voice Platform</p>
      </div>
    </a>
  );
}

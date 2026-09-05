"use client";
import { ConnectionQuality } from "livekit-client";
import { useConnectionQualityIndicator } from "@livekit/components-react";
import type { Participant } from "livekit-client";

const QUALITY_STYLES: Record<
  ConnectionQuality,
  { color: string; bars: number; label: string }
> = {
  [ConnectionQuality.Excellent]: {
    color: "bg-emerald-500",
    bars: 3,
    label: "Mükemmel",
  },
  [ConnectionQuality.Good]: { color: "bg-yellow-500", bars: 2, label: "İyi" },
  [ConnectionQuality.Poor]: { color: "bg-red-500", bars: 1, label: "Zayıf" },
  [ConnectionQuality.Lost]: {
    color: "bg-red-700",
    bars: 0,
    label: "Bağlantı Koptu",
  },
  [ConnectionQuality.Unknown]: {
    color: "bg-gray-700",
    bars: 0,
    label: "Bilinmiyor",
  },
};

export default function ConnectionQualityBadge({
  participant,
}: {
  participant?: Participant;
}) {
  const { quality } = useConnectionQualityIndicator({ participant });
  const style =
    QUALITY_STYLES[quality] ?? QUALITY_STYLES[ConnectionQuality.Unknown];

  return (
    <div
      className="flex items-end gap-[2px] h-3"
      title={`Bağlantı: ${style.label}`}
    >
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={`w-1 rounded-sm ${i < style.bars ? style.color : "bg-gray-700"}`}
          style={{ height: `${(i + 1) * 33}%` }}
        />
      ))}
    </div>
  );
}

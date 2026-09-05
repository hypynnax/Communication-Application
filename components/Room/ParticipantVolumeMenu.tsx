"use client";
import { Popover } from "@base-ui/react/popover";
import { MoreVertical, Volume2 } from "lucide-react";

export default function ParticipantVolumeMenu({
  initialVolume,
  onVolumeChange,
}: {
  initialVolume: number;
  onVolumeChange: (volume: number) => void;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger
        title="Ses Seviyesi"
        onClick={(e) => e.stopPropagation()}
        className="p-1.5 rounded-lg bg-gray-950/60 border border-gray-800/80 text-gray-400 hover:text-white hover:bg-gray-800 cursor-pointer transition-colors data-[popup-open]:bg-gray-800 data-[popup-open]:text-white"
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} className="z-[95] outline-none">
          <Popover.Popup
            className="w-48 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-3 outline-none duration-150 data-[side=bottom]:animate-in data-[side=bottom]:fade-in data-[side=bottom]:slide-in-from-top-2 data-[side=top]:animate-in data-[side=top]:fade-in data-[side=top]:slide-in-from-bottom-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">
              <Volume2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                defaultValue={initialVolume}
                onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
              />
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

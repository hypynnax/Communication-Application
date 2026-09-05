"use client";
import { Menu } from "@base-ui/react/menu";
import {
  MoreVertical,
  Clapperboard,
  Camera,
  CameraOff,
  ScreenShare,
  ScreenShareOff,
  Settings,
} from "lucide-react";

export default function RoomOptionsMenu({
  watchPartyOpen,
  onToggleWatchParty,
  isCameraEnabled,
  onToggleCamera,
  isScreenShareEnabled,
  onToggleScreenShare,
  onOpenSettings,
}: {
  watchPartyOpen: boolean;
  onToggleWatchParty: () => void;
  isCameraEnabled: boolean;
  onToggleCamera: () => void;
  isScreenShareEnabled: boolean;
  onToggleScreenShare: () => void;
  onOpenSettings: () => void;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger
        title="Diğer Seçenekler"
        className="p-2 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white cursor-pointer transition-colors data-[popup-open]:bg-gray-700 data-[popup-open]:text-white"
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          sideOffset={8}
          align="end"
          className="z-[95] outline-none"
        >
          <Menu.Popup className="w-56 bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-1.5 outline-none duration-150 data-[side=bottom]:animate-in data-[side=bottom]:fade-in data-[side=bottom]:slide-in-from-top-2 data-[side=top]:animate-in data-[side=top]:fade-in data-[side=top]:slide-in-from-bottom-2">
            <Menu.Item
              onClick={onToggleWatchParty}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer outline-none data-[highlighted]:bg-gray-800 ${watchPartyOpen ? "text-blue-400" : "text-gray-200"}`}
            >
              <Clapperboard className="w-4 h-4 shrink-0" />
              Birlikte İzle
            </Menu.Item>
            <Menu.Item
              onClick={onToggleCamera}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer outline-none data-[highlighted]:bg-gray-800 ${isCameraEnabled ? "text-blue-400" : "text-gray-200"}`}
            >
              {isCameraEnabled ? (
                <Camera className="w-4 h-4 shrink-0" />
              ) : (
                <CameraOff className="w-4 h-4 shrink-0" />
              )}
              {isCameraEnabled ? "Kamerayı Kapat" : "Kamerayı Aç"}
            </Menu.Item>
            <Menu.Item
              onClick={onToggleScreenShare}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm cursor-pointer outline-none data-[highlighted]:bg-gray-800 ${isScreenShareEnabled ? "text-blue-400" : "text-gray-200"}`}
            >
              {isScreenShareEnabled ? (
                <ScreenShare className="w-4 h-4 shrink-0" />
              ) : (
                <ScreenShareOff className="w-4 h-4 shrink-0" />
              )}
              {isScreenShareEnabled ? "Paylaşımı Durdur" : "Ekranı Paylaş"}
            </Menu.Item>
            <div className="my-1 h-px bg-gray-800" />
            <Menu.Item
              onClick={onOpenSettings}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm text-gray-200 cursor-pointer outline-none data-[highlighted]:bg-gray-800"
            >
              <Settings className="w-4 h-4 shrink-0" />
              Ayarlar
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

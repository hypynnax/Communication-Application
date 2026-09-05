"use client";
import { useCallback, useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Volume2,
  Sparkles,
  Settings,
  Clock,
  X,
  Lock,
  Users,
  RefreshCw,
  DoorOpen,
} from "lucide-react";
import Navbar from "@/components/Base/Navbar";
import SettingsPanel from "@/components/Room/SettingsPanel";
import { useToast } from "@/components/Room/ToastProvider";
import {
  addRecentRoom,
  getLastRoomName,
  getRecentRooms,
  getUsername,
  removeRecentRoom,
  setLastRoomName,
  setUsername as saveUsername,
  stashRoomPassword,
  type RecentRoom,
} from "@/lib/preferences";

const MAX_PARTICIPANTS = Number(process.env.NEXT_PUBLIC_MAX_PARTICIPANTS) || 5;

interface ActiveRoom {
  name: string;
  numParticipants: number;
  hasPassword: boolean;
}

export default function LobbyPage() {
  const [username, setUsername] = useState("");
  const [roomName, setRoomName] = useState("");
  const [password, setPassword] = useState("");
  const [recentRooms, setRecentRooms] = useState<RecentRoom[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeRooms, setActiveRooms] = useState<ActiveRoom[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(true);
  const router = useRouter();
  const { showToast } = useToast();

  const roomNameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const fetchActiveRooms = useCallback(async () => {
    setRoomsLoading(true);
    try {
      const res = await fetch("/api/rooms");
      const data = await res.json();
      setActiveRooms(Array.isArray(data.rooms) ? data.rooms : []);
    } catch {
    } finally {
      setRoomsLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedUsername = getUsername();
    const savedRoomName = getLastRoomName();

    if (savedUsername) setUsername(savedUsername);
    if (savedRoomName) setRoomName(savedRoomName);
    setRecentRooms(getRecentRooms());
    fetchActiveRooms();
  }, [fetchActiveRooms]);

  const joinRoom = (targetRoomName: string, targetPassword?: string) => {
    const trimmedRoom = targetRoomName.trim();
    if (!username.trim() || !trimmedRoom) {
      showToast(
        "Lütfen adınızı ve girmek istediğiniz oda adını yazın!",
        "error",
      );
      return;
    }

    saveUsername(username.trim());
    setLastRoomName(trimmedRoom);
    addRecentRoom(trimmedRoom);

    if (targetPassword?.trim()) {
      stashRoomPassword(trimmedRoom, targetPassword.trim());
    }

    router.push(`/room/${encodeURIComponent(trimmedRoom)}`);
  };

  const handleJoin = () => joinRoom(roomName, password);

  const handleRemoveRecent = (name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    removeRecentRoom(name);
    setRecentRooms(getRecentRooms());
  };

  const handleSelectActiveRoom = (room: ActiveRoom) => {
    if (room.hasPassword) {
      setRoomName(room.name);
      showToast(
        'Bu oda şifreli. Şifreyi girip "Odaya İlerle" butonuna bas.',
        "info",
      );
      passwordInputRef.current?.focus();
      return;
    }
    joinRoom(room.name);
  };

  const handleUsernameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      roomNameInputRef.current?.focus();
    }
  };

  const handleRoomNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleJoin();
    }
  };

  return (
    <>
      <Navbar />
      <div className="w-full min-h-[calc(100vh-238px)] flex flex-col lg:flex-row justify-center items-start gap-6 p-4 lg:py-12">
        <div className="relative max-w-md w-full mx-auto lg:mx-0 bg-gray-900/60 backdrop-blur-md border border-gray-800 p-8 rounded-3xl shadow-2xl text-center space-y-6">
          <button
            onClick={() => setSettingsOpen(true)}
            title="Ayarlar"
            className="absolute top-6 right-6 p-2.5 rounded-xl bg-gray-800/60 hover:bg-gray-800 text-gray-300 hover:text-white transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>

          <div className="mx-auto w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400">
            <Sparkles className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Sesli Odalar
            </h1>
            <p className="text-gray-400 text-sm">
              Adını yaz, bir oda ismi belirle veya arkadaşının odasının adını
              girerek anında konuşmaya başla.
            </p>
          </div>

          <div className="space-y-3 text-left">
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1">
                Adınız / Rumuz
              </label>
              <input
                type="text"
                placeholder="NICKNAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={handleUsernameKeyDown}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1">
                Oda Adı (Arkadaşlarınla aynı adı girin)
              </label>
              <input
                ref={roomNameInputRef}
                type="text"
                placeholder="KANAL ADI"
                value={roomName}
                onChange={(e) =>
                  setRoomName(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""),
                  )
                }
                onKeyDown={handleRoomNameKeyDown}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 mb-1 flex items-center gap-1.5">
                <Lock className="w-3 h-3" /> Oda Şifresi (opsiyonel)
              </label>
              <input
                ref={passwordInputRef}
                type="password"
                placeholder="Yeni odaysa şifre belirle, varsa gir"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleRoomNameKeyDown}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
          </div>

          <button
            onClick={handleJoin}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/20 flex items-center justify-center gap-3 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            Odaya İlerle
          </button>

          {recentRooms.length > 0 && (
            <div className="text-left space-y-2 pt-2 border-t border-gray-800">
              <span className="text-xs font-semibold text-gray-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" /> Son Odalar
              </span>
              <div className="space-y-1.5">
                {recentRooms.map((r) => (
                  <button
                    key={r.name}
                    onClick={() => joinRoom(r.name)}
                    className="w-full flex items-center justify-between bg-gray-950 hover:bg-gray-800/60 border border-gray-800 rounded-xl px-4 py-2.5 text-sm text-gray-200 transition-colors cursor-pointer group"
                  >
                    <span className="truncate">{r.name}</span>
                    <span
                      onClick={(e) => handleRemoveRecent(r.name, e)}
                      className="text-gray-600 group-hover:text-gray-400 hover:!text-red-400 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="max-w-md w-full mx-auto lg:mx-0 bg-gray-900/60 backdrop-blur-md border border-gray-800 p-8 rounded-3xl shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" /> Aktif Odalar
            </h2>
            <button
              onClick={fetchActiveRooms}
              title="Listeyi Yenile"
              disabled={roomsLoading}
              className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${roomsLoading ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {activeRooms.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">
              {roomsLoading
                ? "Yükleniyor..."
                : "Şu anda aktif oda yok. İlk odayı sen oluştur!"}
            </p>
          ) : (
            <div className="space-y-1.5 text-left">
              {activeRooms.map((room) => (
                <button
                  key={room.name}
                  onClick={() => handleSelectActiveRoom(room)}
                  className="w-full flex items-center justify-between bg-gray-950 hover:bg-gray-800/60 border border-gray-800 rounded-xl px-4 py-3 text-sm text-gray-200 transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 truncate">
                    {room.hasPassword && (
                      <Lock className="w-3 h-3 text-gray-500 shrink-0" />
                    )}
                    <span className="truncate">{room.name}</span>
                  </span>
                  <span className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-gray-500">
                      {room.numParticipants} / {MAX_PARTICIPANTS}
                    </span>
                    <DoorOpen className="w-3.5 h-3.5 text-gray-500" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}

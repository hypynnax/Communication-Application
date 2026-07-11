"use client";
import { useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
  useLocalParticipant,
} from "@livekit/components-react";
import { Mic, MicOff, PhoneOff, Volume2, Radio, Sparkles } from "lucide-react";
import Navbar from "@/components/Base/Navbar";
import Footer from "@/components/Base/Footer";

export default function VoiceRoomPage() {
  const [roomState, setRoomState] = useState<"idle" | "creating" | "connected">(
    "idle",
  );
  const [token, setToken] = useState<string | null>(null);

  // DÜZELTİLDİ: Kullanıcının dolduracağı dinamik state'ler
  const [username, setUsername] = useState("");
  const [roomName, setRoomName] = useState("");

  // Kendi wss:// adresinizi buraya direkt yapıştırabilirsiniz
  const LIVEKIT_SERVER_URL =
    process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://your-project.livekit.cloud";

  const handleCreateAndJoin = async () => {
    if (!username.trim() || !roomName.trim()) {
      alert("Lütfen adınızı ve girmek istediğiniz oda adını yazın!");
      return;
    }

    setRoomState("creating");

    try {
      // DÜZELTİLDİ: Seçilen oda ve kullanıcı adını API'ye gönderiyoruz
      const res = await fetch(
        `/api/room?room=${encodeURIComponent(roomName)}&username=${encodeURIComponent(username)}`,
      );

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || "Token alınamadı");
      }

      const data = await res.json();

      // NOT: 2 saniyelik yapay gecikme (setTimeout) kaldırıldı! Giriş anlık olacak.

      setToken(data.token);
      setRoomState("connected");
    } catch (error: any) {
      console.error("Oda oluşturulurken bir hata oluştu:", error);
      setRoomState("idle");
      alert(error.message || "Bağlantı hatası oluştu.");
    }
  };

  const handleDisconnect = () => {
    setToken(null);
    setRoomState("idle");
  };

  // 1. Giriş / Lobi Ekranı (DÜZELTİLDİ: İnput alanları eklendi)
  if (roomState === "idle") {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center p-4">
          <div className="max-w-md w-full bg-gray-900/60 backdrop-blur-md border border-gray-800 p-8 rounded-3xl shadow-2xl text-center space-y-6">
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

            {/* Giriş Alanları */}
            <div className="space-y-3 text-left">
              <div>
                <label className="text-xs font-semibold text-gray-400 block mb-1">
                  Adınız / Rumuz
                </label>
                <input
                  type="text"
                  placeholder="Örn: Ahmet"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-400 block mb-1">
                  Oda Adı (Arkadaşlarınla aynı adı girin)
                </label>
                <input
                  type="text"
                  placeholder="Örn: oyun-odasi"
                  value={roomName}
                  onChange={(e) =>
                    setRoomName(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""),
                    )
                  } // Sadece ingilizce karakter ve tire
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
                />
              </div>
            </div>

            <button
              onClick={handleCreateAndJoin}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/20 flex items-center justify-center gap-3 cursor-pointer"
            >
              <Volume2 className="w-5 h-5" />
              Odaya Katıl
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // 2. Oda Oluşturuluyor / Yükleniyor Ekranı
  if (roomState === "creating") {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center gap-4 text-gray-300">
          <Radio className="w-12 h-12 text-blue-400 animate-pulse" />
          <p className="text-sm font-medium">
            Odaya bağlanılıyor, lütfen bekleyin...
          </p>
        </div>
        <Footer />
      </>
    );
  }

  // 3. Aktif Ses Odası Ekranı
  return (
    <>
      <Navbar />
      <div className="w-full min-h-[calc(100vh-238px)] flex justify-center items-center p-6">
        <LiveKitRoom
          video={false}
          audio={true}
          token={token || ""}
          serverUrl={LIVEKIT_SERVER_URL}
          connect={true}
          onDisconnected={handleDisconnect}
          className="w-full max-w-4xl min-h-[500px] flex flex-col justify-between p-6 bg-gray-950/40 rounded-3xl border border-gray-800"
        >
          <RoomAudioRenderer />
          <ActiveRoomContent roomName={roomName} onLeave={handleDisconnect} />
        </LiveKitRoom>
      </div>
      <Footer />
    </>
  );
}

// Ses Odası İçi Bileşen (Aynen Kalıyor)
function ActiveRoomContent({
  roomName,
  onLeave,
}: {
  roomName: string;
  onLeave: () => void;
}) {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();

  const isMuted = localParticipant
    ? !localParticipant.isMicrophoneEnabled
    : true;

  const toggleMicrophone = async () => {
    if (localParticipant) {
      await localParticipant.setMicrophoneEnabled(isMuted);
    }
  };

  return (
    <div className="flex flex-col h-full justify-between gap-8 w-full">
      {/* Üst Bar Bilgilendirmesi */}
      <div className="flex justify-between items-center bg-gray-900/40 border border-gray-800 px-6 py-3 rounded-2xl backdrop-blur-sm">
        <span className="text-sm font-medium text-gray-400">
          Sinyal Aktif:{" "}
          <span className="text-emerald-400 font-bold">{roomName}</span>
        </span>
        <span className="text-xs bg-gray-800 text-gray-300 px-3 py-1 rounded-full font-semibold">
          Katılımcı: {participants.length} / 5
        </span>
      </div>

      {/* Arkadaş Kutuları Grid */}
      <div className="flex-1 flex items-center justify-center">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full">
          {participants.map((p) => {
            const isSpeaking = p.isSpeaking;
            const micEnabled = p.isMicrophoneEnabled;
            const initial = p.identity
              ? p.identity.charAt(0).toUpperCase()
              : "?";

            return (
              <div
                key={p.sid}
                className={`relative bg-gray-900/40 border-2 rounded-3xl p-6 flex flex-col items-center justify-center transition-all duration-300 min-h-[180px] backdrop-blur-sm ${
                  isSpeaking
                    ? "border-emerald-500 bg-emerald-500/5 shadow-[0_0_25px_rgba(16,185,129,0.15)] scale-[1.03]"
                    : "border-gray-800"
                }`}
              >
                {isSpeaking && (
                  <div className="absolute inset-0 rounded-3xl border-2 border-emerald-400 animate-ping opacity-25 pointer-events-none" />
                )}

                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl mb-4 transition-transform duration-300 ${
                    isSpeaking
                      ? "bg-emerald-500 text-black scale-110"
                      : "bg-gray-800 text-gray-300"
                  }`}
                >
                  {initial}
                </div>

                <span className="font-semibold text-sm tracking-wide text-gray-200">
                  {p.identity}{" "}
                  {p.isLocal && (
                    <span className="text-xs text-gray-500 font-normal">
                      (Sen)
                    </span>
                  )}
                </span>

                <div className="absolute bottom-4 right-4">
                  {micEnabled ? (
                    <div className="w-6 h-6 bg-emerald-500/15 text-emerald-400 rounded-full flex items-center justify-center">
                      <Mic className="w-3.5 h-3.5" />
                    </div>
                  ) : (
                    <div className="w-6 h-6 bg-red-500/15 text-red-500 rounded-full flex items-center justify-center">
                      <MicOff className="w-3.5 h-3.5" />
                    </div>
                  )}
                </div>

                {isSpeaking && (
                  <div className="absolute bottom-4 left-4 flex gap-0.5 items-end h-3">
                    <span className="w-0.5 h-1.5 bg-emerald-400 rounded-full animate-[bounce_1s_infinite_100ms]" />
                    <span className="w-0.5 h-3 bg-emerald-400 rounded-full animate-[bounce_1s_infinite_200ms]" />
                    <span className="w-0.5 h-2 bg-emerald-400 rounded-full animate-[bounce_1s_infinite_300ms]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Alt Kontrol Paneli */}
      <div className="flex justify-center items-center py-4">
        <div className="flex items-center gap-4 bg-gray-900 border border-gray-800 px-6 py-4 rounded-full shadow-2xl">
          <button
            onClick={toggleMicrophone}
            className={`p-4 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer ${
              isMuted
                ? "bg-red-500 hover:bg-red-600 text-white"
                : "bg-gray-800 hover:bg-gray-700 text-emerald-400"
            }`}
          >
            {isMuted ? (
              <MicOff className="w-6 h-6" />
            ) : (
              <Mic className="w-6 h-6" />
            )}
          </button>

          <div className="h-6 w-[1px] bg-gray-800" />

          <button
            onClick={onLeave}
            className="p-4 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

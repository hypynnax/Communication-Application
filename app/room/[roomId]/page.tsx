"use client";
import { useState, useEffect, useRef, use } from "react";
import { useRouter } from "next/navigation";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
  useLocalParticipant,
  useTracks,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  Radio,
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import Navbar from "@/components/Base/Navbar";
import Footer from "@/components/Base/Footer";

interface RoomPageProps {
  params: Promise<{ roomId: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { roomId } = use(params);
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Hata yönetimi için state'ler (Alert yerine Modal için)
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const LIVEKIT_SERVER_URL =
    process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://your-project.livekit.cloud";

  useEffect(() => {
    const savedUsername = localStorage.getItem("voice_room_username");

    if (!savedUsername) {
      setErrorMessage(
        "Lütfen önce lobi ekranından bir kullanıcı adı belirleyin.",
      );
      setLoading(false);
      return;
    }

    const fetchToken = async () => {
      try {
        const res = await fetch(
          `/api/room?room=${encodeURIComponent(roomId)}&username=${encodeURIComponent(savedUsername)}`,
        );

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          throw new Error(
            errorData.error || "Odaya bağlanırken bir hata oluştu.",
          );
        }

        const data = await res.json();
        setToken(data.token);
      } catch (error: any) {
        console.error(error);
        // Hatayı ekrana modal olarak basmak için state'e kaydediyoruz
        setErrorMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchToken();
  }, [roomId, router]);

  const handleDisconnect = () => {
    setToken(null);
    router.push("/room");
  };

  // --- MODAL / MODERN HATA EKRANI ---
  if (errorMessage) {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center p-4 bg-gray-950/20">
          <div className="max-w-md w-full bg-gray-900 border border-red-500/30 p-8 rounded-3xl shadow-2xl text-center space-y-6 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
            <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-400 border border-red-500/20">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight text-white">
                Erişim Engellendi
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                {errorMessage}
              </p>
            </div>

            <button
              onClick={() => router.push("/room")}
              className="w-full bg-gray-800 hover:bg-gray-750 text-white font-medium py-3.5 px-6 rounded-xl border border-gray-700 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Lobiye Geri Dön
            </button>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  // Yükleniyor Ekranı
  if (loading) {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center gap-4 text-gray-300">
          <Radio className="w-12 h-12 text-blue-400 animate-pulse" />
          <p className="text-sm font-medium">
            Oda hazırlanıyor, lütfen bekleyin...
          </p>
        </div>
        <Footer />
      </>
    );
  }

  // Canlı Canlı Canlı Oda Ekranı
  return (
    <>
      <Navbar />
      <div className="w-full min-h-[calc(100vh-238px)] flex justify-center items-center p-6">
        <LiveKitRoom
          video={false}
          audio={{
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          }}
          options={{
            publishDefaults: {
              audioPreset: {
                maxBitrate: 48000,
              },
              dtx: true,
            },
          }}
          token={token || ""}
          serverUrl={LIVEKIT_SERVER_URL}
          connect={true}
          onDisconnected={handleDisconnect}
          className="w-full max-w-4xl min-h-[500px] flex flex-col justify-between p-6 bg-gray-950/40 rounded-3xl border border-gray-800"
        >
          <RoomAudioRenderer />
          <ActiveRoomContent roomName={roomId} onLeave={handleDisconnect} />
        </LiveKitRoom>
      </div>
      <Footer />
    </>
  );
}

// Ses Odası İçi Alt Bileşen (Bireysel ses ayarı ve giriş-çıkış sesleri dahil)
function ActiveRoomContent({
  roomName,
  onLeave,
}: {
  roomName: string;
  onLeave: () => void;
}) {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();
  const audioTracks = useTracks([Track.Source.Microphone]);
  const prevParticipantsRef = useRef<string[]>([]);

  // Ses nesnelerini önden yükleyip referans içinde tutuyoruz (Tarayıcı engeline takılmamak için)
  const micOnSoundRef = useRef<HTMLAudioElement | null>(null);
  const micOffSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    micOnSoundRef.current = new Audio("/sounds/mic-on.mp3");
    micOffSoundRef.current = new Audio("/sounds/mic-off.mp3");
    micOnSoundRef.current.volume = 0.8;
    micOffSoundRef.current.volume = 0.8;
  }, []);

  // --- GİRİŞ-ÇIKIŞ SES EFEKTLERİ ---
  useEffect(() => {
    const currentSids = participants.map((p) => p.sid);
    const prevSids = prevParticipantsRef.current;

    if (prevSids.length > 0) {
      const joinedParticipant = participants.find(
        (p) => currentSids.includes(p.sid) && !prevSids.includes(p.sid),
      );

      if (joinedParticipant && !joinedParticipant.isLocal) {
        const joinSound = new Audio("/sounds/join.mp3");
        joinSound.volume = 1.0;
        joinSound.play().catch(() => {});
      }

      if (currentSids.length < prevSids.length) {
        const leaveSound = new Audio("/sounds/leave.mp3");
        leaveSound.volume = 1.0;
        leaveSound.play().catch(() => {});
      }
    }

    prevParticipantsRef.current = currentSids;
  }, [participants]);

  // Mikrofon kapalı mı? (Doğru kontrol)
  const isMuted = localParticipant
    ? !localParticipant.isMicrophoneEnabled
    : true;

  // --- MİKROFON AÇMA / KAPAMA VE SES ÇALMA FONKSİYONU ---
  const toggleMicrophone = async () => {
    if (!localParticipant) return;

    // TERSLİK DÜZELTİLDİ: Şu an kapalıysa (isMuted true ise) yeni durum 'enabled: true' olmalı.
    const shouldEnable = isMuted;

    await localParticipant.setMicrophoneEnabled(shouldEnable);

    // Ses çalma mantığı düzeltildi
    if (shouldEnable) {
      if (micOnSoundRef.current) {
        micOnSoundRef.current.currentTime = 0;
        micOnSoundRef.current
          .play()
          .catch((e) => console.log("Ses oynatılamadı:", e));
      }
    } else {
      if (micOffSoundRef.current) {
        micOffSoundRef.current.currentTime = 0;
        micOffSoundRef.current
          .play()
          .catch((e) => console.log("Ses oynatılamadı:", e));
      }
    }
  };

  // --- GLOBAL MEDYA TUŞU KISAYOLU (Oyundayken çalışması için) ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // İşletim sisteminden veya kulaklıktan gelen medya durdurma/oynatma tuşu
      if (e.key === "MediaPlayPause" || e.keyCode === 179) {
        e.preventDefault();
        toggleMicrophone();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [localParticipant, isMuted]); // Bağımlılıklar güncellendi, state takibi sorunsuz.

  const handleVolumeChange = (participantSid: string, volume: number) => {
    const track = audioTracks.find((t) => t.participant.sid === participantSid);
    if (track && track.publication && track.publication.track) {
      if (typeof (track.publication.track as any).setVolume === "function") {
        (track.publication.track as any).setVolume(volume);
      }
    }
  };

  return (
    <div className="flex flex-col h-full justify-between gap-8 w-full">
      <div className="flex justify-between items-center bg-gray-900/40 border border-gray-800 px-6 py-3 rounded-2xl backdrop-blur-sm">
        <span className="text-sm font-medium text-gray-400">
          Sinyal Aktif:{" "}
          <span className="text-emerald-400 font-bold">{roomName}</span>
        </span>
        <span className="text-xs bg-gray-800 text-gray-300 px-3 py-1 rounded-full font-semibold">
          Katılımcı: {participants.length} / 5
        </span>
      </div>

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
                className={`relative bg-gray-900/40 border-2 rounded-3xl p-6 flex flex-col items-center justify-center transition-all duration-300 min-h-[220px] backdrop-blur-sm ${
                  isSpeaking
                    ? "border-emerald-500 bg-emerald-500/5 scale-[1.03]"
                    : "border-gray-800"
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl mb-3 ${
                    isSpeaking
                      ? "bg-emerald-500 text-black"
                      : "bg-gray-800 text-gray-300"
                  }`}
                >
                  {initial}
                </div>

                <span className="font-semibold text-sm tracking-wide text-gray-200 mb-4">
                  {p.identity}{" "}
                  {p.isLocal && (
                    <span className="text-xs text-gray-500 font-normal">
                      (Sen)
                    </span>
                  )}
                </span>

                {!p.isLocal && (
                  <div className="w-full flex items-center gap-2 px-4 py-1.5 bg-gray-950/60 rounded-xl border border-gray-800/80 z-10">
                    <Volume2 className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      defaultValue="1"
                      onChange={(e) =>
                        handleVolumeChange(p.sid, parseFloat(e.target.value))
                      }
                      className="w-full h-1 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                  </div>
                )}

                <div className="absolute top-4 right-4">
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
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex justify-center items-center py-4">
        <div className="flex items-center gap-4 bg-gray-900 border border-gray-800 px-6 py-4 rounded-full shadow-2xl">
          <button
            onClick={toggleMicrophone}
            title="Mikrofonu Aç/Kapat (Kısa yol: Medya Durdurma Tuşu)"
            className={`p-4 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 ${
              isMuted ? "bg-red-500 text-white" : "bg-gray-800 text-emerald-400"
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
            className="p-4 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-full transition-all flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      </div>
    </div>
  );
}

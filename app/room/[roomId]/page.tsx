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

  if (errorMessage) {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center p-4 bg-gray-950/20">
          <div className="max-w-md w-full bg-gray-900 border border-red-500/30 p-8 rounded-3xl shadow-2xl text-center space-y-6 backdrop-blur-md">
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
            publishDefaults: { audioPreset: { maxBitrate: 48000 }, dtx: true },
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

  // Ses Modu: "normal" veya "telsiz" (Push-to-Talk)
  const [mode, setMode] = useState<"normal" | "telsiz">("normal");
  const [isRadioPressing, setIsRadioPressing] = useState(false);

  // Ses efekti referansları
  const micOnSoundRef = useRef<HTMLAudioElement | null>(null);
  const micOffSoundRef = useRef<HTMLAudioElement | null>(null);
  const radioOnSoundRef = useRef<HTMLAudioElement | null>(null);
  const radioOffSoundRef = useRef<HTMLAudioElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const streamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  useEffect(() => {
    micOnSoundRef.current = new Audio("/sounds/mic-on.mp3");
    micOffSoundRef.current = new Audio("/sounds/mic-off.mp3");
    radioOnSoundRef.current = new Audio("/sounds/radio-on.mp3"); // Telsiz basma sesi (Bip)
    radioOffSoundRef.current = new Audio("/sounds/radio-off.mp3"); // Telsiz bırakma sesi (Cızt)

    [micOnSoundRef, micOffSoundRef, radioOnSoundRef, radioOffSoundRef].forEach(
      (ref) => {
        if (ref.current) ref.current.volume = 0.6;
      },
    );
  }, []);

  // Giriş-Çıkış Sesleri
  useEffect(() => {
    const currentSids = participants.map((p) => p.sid);
    const prevSids = prevParticipantsRef.current;

    if (prevSids.length > 0) {
      const joinedParticipant = participants.find(
        (p) => currentSids.includes(p.sid) && !prevSids.includes(p.sid),
      );

      if (joinedParticipant && !joinedParticipant.isLocal) {
        new Audio("/sounds/join.mp3").play().catch(() => {});
      }

      if (currentSids.length < prevSids.length) {
        new Audio("/sounds/leave.mp3").play().catch(() => {});
      }
    }
    prevParticipantsRef.current = currentSids;
  }, [participants]);

  const isMuted = localParticipant
    ? !localParticipant.isMicrophoneEnabled
    : true;

  // --- MİKROFON METOTLARI ---
  const toggleMicrophone = async () => {
    if (!localParticipant || mode === "telsiz") return; // Telsiz modunda toggle çalışmaz
    const shouldEnable = isMuted;
    await localParticipant.setMicrophoneEnabled(shouldEnable);
    const sound = shouldEnable ? micOnSoundRef.current : micOffSoundRef.current;
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  };

  const makeDistortionCurve = (amount = 20) => {
    const k = typeof amount === "number" ? amount : 50;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  };

  const createRadioFilter = (originalStream: MediaStream): MediaStream => {
    if (!audioCtxRef.current) {
      audioCtxRef.current = new (
        window.AudioContext || (window as any).webkitAudioContext
      )();
    }
    const ctx = audioCtxRef.current;

    // Eski bağlantıları temizle
    if (streamSourceRef.current) streamSourceRef.current.disconnect();

    // 1. Kaynak (Ham Mikrofon Sesi)
    const source = ctx.createMediaStreamSource(originalStream);
    streamSourceRef.current = source;

    // 2. Filtre 1: Highpass (Çok boğuk bas sesleri tamamen keser)
    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 400; // 400Hz altındaki basları yok et

    // 3. Filtre 2: Lowpass (Çok tiz ve net sesleri keser)
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 2500; // 2500Hz üstündeki netliği yok et

    // 4. WaveShaper (Telsizdeki o hafif hoparlör patlamasını/bozulmasını yaratır)
    const distortion = ctx.createWaveShaper();
    distortion.curve = makeDistortionCurve(15); // Değer arttıkça ses daha çok cızırdayıp bozulur
    distortion.oversample = "4x";

    // 5. Gain Node (Sesi telsiz gibi daraltınca ses seviyesi düşer, bunu biraz patlatarak yükseltiyoruz)
    const gainNode = ctx.createGain();
    gainNode.gain.value = 1.8; // Sesi 1.8 katına çıkarıp hafifçe patlatıyoruz (Telsiz mantığı)

    // 6. Çıkış Noktası
    const destination = ctx.createMediaStreamDestination();
    destinationRef.current = destination;

    // 🔗 ZİNCİRİ BAĞLA: Mikrofon -> Bası Kes -> Tizi Kes -> Sesi Boz -> Sesi Patlat -> Yayınla
    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(distortion);
    distortion.connect(gainNode);
    gainNode.connect(destination);

    return destination.stream;
  };

  // Telsiz Modu için Basma ve Bırakma fonksiyonları
  const startRadioTalking = async () => {
    if (!localParticipant || mode !== "telsiz" || isRadioPressing) return;
    setIsRadioPressing(true);

    if (radioOnSoundRef.current) {
      radioOnSoundRef.current.currentTime = 0;
      radioOnSoundRef.current.play().catch(() => {});
    }

    try {
      // Mikrofonu önce normal aç
      await localParticipant.setMicrophoneEnabled(true);

      // LiveKit'in o an yayınladığı ham mikrofon track'ini al
      const trackPublication = localParticipant.getTrackPublication(
        Track.Source.Microphone,
      );
      if (trackPublication && trackPublication.track) {
        const localAudioTrack = trackPublication.track as any;
        const originalStream = localAudioTrack.mediaStream;

        if (originalStream) {
          // Ham sesi alıp telsiz filtresinden geçiriyoruz
          const filteredStream = createRadioFilter(originalStream);
          const filteredAudioTrack = filteredStream.getAudioTracks()[0];

          // LiveKit'e "ham sesi değil, bu filtrelenmiş telsiz sesini gönder" diyoruz
          if (localAudioTrack.sender) {
            await localAudioTrack.sender.replaceTrack(filteredAudioTrack);
          }
        }
      }
    } catch (err) {
      console.error("Telsiz filtresi uygulanamadı:", err);
    }
  };

  const stopRadioTalking = async () => {
    if (!localParticipant || mode !== "telsiz" || !isRadioPressing) return;
    setIsRadioPressing(false);

    await localParticipant.setMicrophoneEnabled(false);

    if (radioOffSoundRef.current) {
      radioOffSoundRef.current.currentTime = 0;
      radioOffSoundRef.current.play().catch(() => {});
    }

    // Audio Context'i kapatıp kaynakları serbest bırak (Ping ve şişme yapmaması için)
    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().then(() => {
        audioCtxRef.current = null;
      });
    }
  };

  // --- KLAVYE DİNLEYİCİLERİ ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Normal Mod Kısa Yolu (Medya tuşu)
      if (
        mode === "normal" &&
        (e.key === "MediaPlayPause" || e.keyCode === 179)
      ) {
        e.preventDefault();
        toggleMicrophone();
      }

      // Telsiz Modu Kısa Yolu: SPACE Tuşuna basılı tutma
      if (mode === "telsiz" && e.code === "Space") {
        if (e.repeat) return; // Basılı tutarken sürekli tetiklenmesini engeller
        e.preventDefault();
        startRadioTalking();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (mode === "telsiz" && e.code === "Space") {
        e.preventDefault();
        stopRadioTalking();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [localParticipant, isMuted, mode, isRadioPressing]);

  // Mod değiştirildiğinde mikrofonu güvenli moda çek (Kapat)
  const changeMode = async (newMode: "normal" | "telsiz") => {
    setMode(newMode);
    setIsRadioPressing(false);
    if (localParticipant) {
      await localParticipant.setMicrophoneEnabled(false);
    }
  };

  const handleVolumeChange = (participantSid: string, volume: number) => {
    const track = audioTracks.find((t) => t.participant.sid === participantSid);
    if (
      track?.publication?.track &&
      typeof (track.publication.track as any).setVolume === "function"
    ) {
      (track.publication.track as any).setVolume(volume);
    }
  };

  return (
    <div className="flex flex-col h-full justify-between gap-8 w-full">
      {/* Üst Bar */}
      <div className="flex justify-between items-center bg-gray-900/40 border border-gray-800 px-6 py-3 rounded-2xl backdrop-blur-sm">
        <span className="text-sm font-medium text-gray-400">
          Sinyal Aktif:{" "}
          <span className="text-emerald-400 font-bold">{roomName}</span>
        </span>

        {/* MOD SEÇİCİ */}
        <div className="flex bg-gray-950 p-1 rounded-xl border border-gray-800 text-xs">
          <button
            onClick={() => changeMode("normal")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${mode === "normal" ? "bg-blue-500 text-white" : "text-gray-400 hover:text-gray-200"}`}
          >
            Normal Mod
          </button>
          <button
            onClick={() => changeMode("telsiz")}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1 ${mode === "telsiz" ? "bg-emerald-500 text-black font-bold" : "text-gray-400 hover:text-gray-200"}`}
          >
            <Radio className="w-3 h-3" /> Telsiz (PTT)
          </button>
        </div>

        <span className="text-xs bg-gray-800 text-gray-300 px-3 py-1 rounded-full font-semibold">
          Katılımcı: {participants.length} / 5
        </span>
      </div>

      {/* Katılımcı Listesi Grid */}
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

      {/* Alt Kontrol Paneli */}
      <div className="flex flex-col items-center justify-center py-4 gap-2">
        {mode === "telsiz" && (
          <p className="text-xs text-gray-400 animate-pulse mb-1">
            {isRadioPressing
              ? "Telsiz Mandalı Basılı: Konuşabilirsiniz..."
              : "Konuşmak için SPACE (Boşluk) tuşuna basılı tutun"}
          </p>
        )}

        <div className="flex items-center gap-4 bg-gray-900 border border-gray-800 px-6 py-4 rounded-full shadow-2xl">
          {mode === "normal" ? (
            <button
              onClick={toggleMicrophone}
              title="Mikrofonu Aç/Kapat"
              className={`p-4 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 ${
                isMuted
                  ? "bg-red-500 text-white"
                  : "bg-gray-800 text-emerald-400"
              }`}
            >
              {isMuted ? (
                <MicOff className="w-6 h-6" />
              ) : (
                <Mic className="w-6 h-6" />
              )}
            </button>
          ) : (
            <button
              onMouseDown={startRadioTalking}
              onMouseUp={stopRadioTalking}
              onMouseLeave={stopRadioTalking}
              className={`p-4 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 select-none ${
                isRadioPressing
                  ? "bg-emerald-500 text-black scale-95"
                  : "bg-gray-800 text-emerald-400 active:scale-95"
              }`}
              title="Basılı Tutarak Konuş (Mandal)"
            >
              <Radio className="w-6 h-6" />
            </button>
          )}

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

"use client";
import { useState, useEffect, useRef, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useParticipants,
  useLocalParticipant,
  useTracks,
  useConnectionState,
  useRoomContext,
  useChat,
  VideoTrack,
} from "@livekit/components-react";
import { Track, ConnectionState } from "livekit-client";
import {
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  Radio,
  AlertTriangle,
  ArrowLeft,
  Link as LinkIcon,
  WifiOff,
  Lock,
  MessageSquare,
  ScreenShare,
  Maximize2,
  Minimize2,
} from "lucide-react";
import Navbar from "@/components/Base/Navbar";
import SettingsPanel from "@/components/Room/SettingsPanel";
import ConnectionQualityBadge from "@/components/Room/ConnectionQualityBadge";
import ChatPanel from "@/components/Room/ChatPanel";
import WatchPartyPanel from "@/components/Room/WatchPartyPanel";
import ModeSwitch from "@/components/Room/ModeSwitch";
import ParticipantVolumeMenu from "@/components/Room/ParticipantVolumeMenu";
import RoomOptionsMenu from "@/components/Room/RoomOptionsMenu";
import { useToast } from "@/components/Room/ToastProvider";
import { MEDIA_SESSION_RECLAIM_EVENT } from "@/lib/mediaSessionBus";
import {
  getAudioCaptureOptions,
  getCameraCaptureOptions,
  getCameraPublishOptions,
  getPublishOptions,
  getScreenShareCaptureOptions,
  getScreenSharePublishOptions,
} from "@/lib/audioSettings";
import {
  clearStashedRoomPassword,
  getMediaKeyToggleEnabled,
  getParticipantVolume,
  setParticipantVolume,
  getPttKey,
  getSoundEffectsEnabled,
  getStashedRoomPassword,
  getUsername,
  stashRoomPassword,
} from "@/lib/preferences";

const MAX_PARTICIPANTS = Number(process.env.NEXT_PUBLIC_MAX_PARTICIPANTS) || 5;

interface RoomPageProps {
  params: Promise<{ roomId: string }>;
}

export default function RoomPage({ params }: RoomPageProps) {
  const { roomId } = use(params);
  const router = useRouter();

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsPassword, setNeedsPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [submittingPassword, setSubmittingPassword] = useState(false);

  const LIVEKIT_SERVER_URL =
    process.env.NEXT_PUBLIC_LIVEKIT_URL || "wss://your-project.livekit.cloud";

  const fetchToken = useCallback(
    async (password?: string) => {
      setLoading(true);
      const savedUsername = getUsername();

      if (!savedUsername) {
        setErrorMessage(
          "Lütfen önce lobi ekranından bir kullanıcı adı belirleyin.",
        );
        setLoading(false);
        return;
      }

      try {
        const url =
          `/api/room?room=${encodeURIComponent(roomId)}&username=${encodeURIComponent(savedUsername)}` +
          (password ? `&password=${encodeURIComponent(password)}` : "");
        const res = await fetch(url);

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({}));
          if (errorData.requiresPassword) {
            setNeedsPassword(true);
            setErrorMessage(errorData.error || "Bu oda şifre korumalı.");
            return;
          }
          throw new Error(
            errorData.error || "Odaya bağlanırken bir hata oluştu.",
          );
        }

        const data = await res.json();
        setToken(data.token);
        setNeedsPassword(false);
        setErrorMessage(null);

        if (password) stashRoomPassword(roomId, password);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : "Odaya bağlanırken bir hata oluştu.",
        );
      } finally {
        setLoading(false);
        setSubmittingPassword(false);
      }
    },
    [roomId],
  );

  useEffect(() => {
    const stashedPassword = getStashedRoomPassword(roomId);
    fetchToken(stashedPassword || undefined);
  }, [roomId, fetchToken]);

  const handlePasswordSubmit = () => {
    if (!passwordInput.trim()) return;
    setSubmittingPassword(true);
    fetchToken(passwordInput.trim());
  };

  const handleDisconnect = () => {
    setToken(null);
    clearStashedRoomPassword(roomId);
    router.push("/room");
  };

  if (errorMessage) {
    return (
      <>
        <Navbar />
        <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center p-4 bg-gray-950/20">
          <div className="max-w-md w-full bg-gray-900 border border-red-500/30 p-8 rounded-3xl shadow-2xl text-center space-y-6 backdrop-blur-md">
            <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center text-red-400 border border-red-500/20">
              {needsPassword ? (
                <Lock className="w-8 h-8" />
              ) : (
                <AlertTriangle className="w-8 h-8" />
              )}
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold tracking-tight text-white">
                {needsPassword ? "Şifre Gerekli" : "Erişim Engellendi"}
              </h2>
              <p className="text-gray-400 text-sm leading-relaxed">
                {errorMessage}
              </p>
            </div>

            {needsPassword ? (
              <div className="space-y-3 text-left">
                <input
                  type="password"
                  autoFocus
                  placeholder="Oda şifresi"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handlePasswordSubmit();
                  }}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
                />
                <button
                  onClick={handlePasswordSubmit}
                  disabled={submittingPassword || !passwordInput.trim()}
                  className="w-full bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3.5 px-6 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-sm"
                >
                  <Lock className="w-4 h-4" />
                  {submittingPassword ? "Kontrol Ediliyor..." : "Katıl"}
                </button>
                <button
                  onClick={() => router.push("/room")}
                  className="w-full bg-gray-800 hover:bg-gray-750 text-white font-medium py-2.5 px-6 rounded-xl border border-gray-700 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Lobiye Geri Dön
                </button>
              </div>
            ) : (
              <button
                onClick={() => router.push("/room")}
                className="w-full bg-gray-800 hover:bg-gray-750 text-white font-medium py-3.5 px-6 rounded-xl border border-gray-700 transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer text-sm"
              >
                <ArrowLeft className="w-4 h-4" />
                Lobiye Geri Dön
              </button>
            )}
          </div>
        </div>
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
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="w-full min-h-[calc(100vh-238px)] flex justify-center items-center p-6">
        <LiveKitRoom
          video={false}
          audio={getAudioCaptureOptions()}
          options={{
            publishDefaults: getPublishOptions(),
            adaptiveStream: true,
            dynacast: true,
          }}
          token={token || ""}
          serverUrl={LIVEKIT_SERVER_URL}
          connect={true}
          onDisconnected={handleDisconnect}
          className="w-full max-w-4xl min-h-[500px] flex flex-col justify-between p-6 bg-gray-950/40 rounded-3xl border border-gray-800"
        >
          <RoomStage roomName={roomId} onLeave={handleDisconnect} />
        </LiveKitRoom>
      </div>
    </>
  );
}

function RoomStage({
  roomName,
  onLeave,
}: {
  roomName: string;
  onLeave: () => void;
}) {
  const [deafened, setDeafened] = useState(false);

  return (
    <>
      <RoomAudioRenderer muted={deafened} />
      <ActiveRoomContent
        roomName={roomName}
        onLeave={onLeave}
        deafened={deafened}
        setDeafened={setDeafened}
      />
    </>
  );
}

function ActiveRoomContent({
  roomName,
  onLeave,
  deafened,
  setDeafened,
}: {
  roomName: string;
  onLeave: () => void;
  deafened: boolean;
  setDeafened: (v: boolean) => void;
}) {
  const room = useRoomContext();
  const connectionState = useConnectionState(room);
  const participants = useParticipants();
  const { localParticipant, isCameraEnabled, isScreenShareEnabled } =
    useLocalParticipant();
  const audioTracks = useTracks([Track.Source.Microphone]);
  const videoTracks = useTracks([
    Track.Source.Camera,
    Track.Source.ScreenShare,
  ]);
  const {
    chatMessages,
    send: sendChatMessage,
    isSending: isSendingChat,
  } = useChat();
  const prevParticipantsRef = useRef<string[]>([]);
  const appliedVolumeSidsRef = useRef<Set<string>>(new Set());
  const wasReconnectingRef = useRef(false);
  const { showToast } = useToast();

  const [mode, setMode] = useState<"normal" | "telsiz">("normal");
  const [isRadioPressing, setIsRadioPressing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [watchPartyOpen, setWatchPartyOpen] = useState(false);
  const [expandedCameraSid, setExpandedCameraSid] = useState<string | null>(
    null,
  );
  const [mediaKeyVersion, setMediaKeyVersion] = useState(0);
  const screenShareBoxRef = useRef<HTMLDivElement>(null);
  const [isScreenShareFullscreen, setIsScreenShareFullscreen] = useState(false);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsScreenShareFullscreen(
        document.fullscreenElement === screenShareBoxRef.current,
      );
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const handleScreenShareFullscreen = () => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      screenShareBoxRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  useEffect(() => {
    if (!expandedCameraSid) return;
    const stillActive = videoTracks.some(
      (t) =>
        t.source === Track.Source.Camera &&
        t.participant.sid === expandedCameraSid &&
        !t.publication?.isMuted,
    );
    if (!stillActive) setExpandedCameraSid(null);
  }, [videoTracks, expandedCameraSid]);

  const micOnSoundRef = useRef<HTMLAudioElement | null>(null);
  const micOffSoundRef = useRef<HTMLAudioElement | null>(null);
  const radioOnSoundRef = useRef<HTMLAudioElement | null>(null);
  const radioOffSoundRef = useRef<HTMLAudioElement | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const originalTrackRef = useRef<any>(null);

  const playSound = useCallback(
    (ref: React.RefObject<HTMLAudioElement | null>) => {
      if (!getSoundEffectsEnabled()) return;
      const el = ref.current;
      if (el) {
        el.currentTime = 0;
        el.play().catch(() => {});
      }
    },
    [],
  );

  useEffect(() => {
    micOnSoundRef.current = new Audio("/sounds/mic-on.mp3");
    micOffSoundRef.current = new Audio("/sounds/mic-off.mp3");
    radioOnSoundRef.current = new Audio("/sounds/radio-on.mp3");
    radioOffSoundRef.current = new Audio("/sounds/radio-off.mp3");

    [micOnSoundRef, micOffSoundRef, radioOnSoundRef, radioOffSoundRef].forEach(
      (ref) => {
        if (ref.current) ref.current.volume = 0.6;
      },
    );
  }, []);

  useEffect(() => {
    const currentSids = participants.map((p) => p.sid);
    const prevSids = prevParticipantsRef.current;

    if (prevSids.length > 0) {
      const joinedParticipant = participants.find(
        (p) => currentSids.includes(p.sid) && !prevSids.includes(p.sid),
      );

      if (
        joinedParticipant &&
        !joinedParticipant.isLocal &&
        getSoundEffectsEnabled()
      ) {
        new Audio("/sounds/join.mp3").play().catch(() => {});
      }

      if (currentSids.length < prevSids.length && getSoundEffectsEnabled()) {
        new Audio("/sounds/leave.mp3").play().catch(() => {});
      }
    }
    prevParticipantsRef.current = currentSids;
  }, [participants]);

  useEffect(() => {
    if (
      connectionState === ConnectionState.Reconnecting ||
      connectionState === ConnectionState.SignalReconnecting
    ) {
      wasReconnectingRef.current = true;
      showToast("Bağlantı sorunu, yeniden bağlanılıyor...", "error");
    } else if (
      connectionState === ConnectionState.Connected &&
      wasReconnectingRef.current
    ) {
      wasReconnectingRef.current = false;
      showToast("Bağlantı yeniden kuruldu.", "success");
    }
  }, [connectionState, showToast]);

  useEffect(() => {
    audioTracks.forEach((t) => {
      const sid = t.publication?.trackSid;
      const track = t.publication?.track as any;
      if (!sid || !track || t.participant.isLocal) return;
      if (appliedVolumeSidsRef.current.has(sid)) return;
      if (typeof track.setVolume === "function") {
        track.setVolume(getParticipantVolume(t.participant.identity));
        appliedVolumeSidsRef.current.add(sid);
      }
    });
  }, [audioTracks]);

  const isMuted = localParticipant
    ? !localParticipant.isMicrophoneEnabled
    : true;

  const toggleMicrophone = async () => {
    if (!localParticipant || mode === "telsiz") return;
    const shouldEnable = isMuted;
    if (shouldEnable && deafened) setDeafened(false);
    await localParticipant.setMicrophoneEnabled(
      shouldEnable,
      shouldEnable ? getAudioCaptureOptions() : undefined,
      shouldEnable ? getPublishOptions() : undefined,
    );
    playSound(shouldEnable ? micOnSoundRef : micOffSoundRef);
  };

  const toggleDeafen = async () => {
    const next = !deafened;
    setDeafened(next);
    if (next && localParticipant?.isMicrophoneEnabled) {
      await localParticipant.setMicrophoneEnabled(false);
    }
    showToast(
      next
        ? "Sağırlaştırıldı: gelen ses kesildi."
        : "Sağırlaştırma kaldırıldı.",
      "info",
    );
  };

  const toggleMicrophoneRef = useRef(toggleMicrophone);
  useEffect(() => {
    toggleMicrophoneRef.current = toggleMicrophone;
  });

  useEffect(() => {
    if (
      !("mediaSession" in navigator) ||
      typeof MediaMetadata === "undefined"
    ) {
      return;
    }
    if (!getMediaKeyToggleEnabled()) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();

    const oscillator = ctx.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = 18500;
    const gainNode = ctx.createGain();
    gainNode.gain.value = 0.002;
    oscillator.connect(gainNode);
    const destination = ctx.createMediaStreamDestination();
    gainNode.connect(destination);
    oscillator.start();

    const silentAudio = new Audio();
    silentAudio.srcObject = destination.stream;
    silentAudio.volume = 1;
    silentAudio.play().catch(() => {});

    const toggle = () => {
      toggleMicrophoneRef.current();
    };
    const actions: MediaSessionAction[] = ["play", "pause", "stop"];

    const claimMediaSession = () => {
      silentAudio.play().catch(() => {});
      navigator.mediaSession.metadata = new MediaMetadata({
        title: "Relay çalışıyor",
        artist: "Medya tuşu mikrofonu aç/kapatır",
      });
      navigator.mediaSession.playbackState = "playing";
      actions.forEach((action) => {
        try {
          navigator.mediaSession.setActionHandler(action, toggle);
        } catch {}
      });
    };

    claimMediaSession();
    window.addEventListener(MEDIA_SESSION_RECLAIM_EVENT, claimMediaSession);

    return () => {
      window.removeEventListener(
        MEDIA_SESSION_RECLAIM_EVENT,
        claimMediaSession,
      );
      actions.forEach((action) => {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {}
      });
      navigator.mediaSession.playbackState = "none";
      silentAudio.pause();
      silentAudio.srcObject = null;
      oscillator.stop();
      ctx.close().catch(() => {});
    };
  }, [mediaKeyVersion]);

  const applyMicSettingsLive = useCallback(async () => {
    if (!localParticipant) return;
    if (mode === "telsiz") return;
    if (!localParticipant.isMicrophoneEnabled) return;
    try {
      const pub = localParticipant.getTrackPublication(Track.Source.Microphone);
      if (pub?.track) {
        await localParticipant.unpublishTrack(pub.track, true);
      }
      await localParticipant.setMicrophoneEnabled(
        true,
        getAudioCaptureOptions(),
        getPublishOptions(),
      );
    } catch (err) {
      console.error("Ayarlar uygulanamadı");
    }
  }, [localParticipant, mode]);

  const applyScreenShareSettingsLive = useCallback(async () => {
    if (!localParticipant || !localParticipant.isScreenShareEnabled) return;
    try {
      const pub = localParticipant.getTrackPublication(
        Track.Source.ScreenShare,
      );
      const track = pub?.track;
      if (!track) return;
      const capture = getScreenShareCaptureOptions();
      try {
        await track.mediaStreamTrack.applyConstraints({
          width: capture.resolution?.width,
          height: capture.resolution?.height,
          frameRate: capture.resolution?.frameRate,
        });
      } catch {}
      await localParticipant.unpublishTrack(track, false);
      await localParticipant.publishTrack(
        track,
        getScreenSharePublishOptions(),
      );
    } catch (err) {
      showToast("Ekran paylaşımı kalitesi güncellenemedi.", "error");
    }
  }, [localParticipant, showToast]);

  const applyCameraSettingsLive = useCallback(async () => {
    if (!localParticipant || !localParticipant.isCameraEnabled) return;
    try {
      const pub = localParticipant.getTrackPublication(Track.Source.Camera);
      const track = pub?.track;
      if (!track) return;
      const capture = getCameraCaptureOptions();
      try {
        await track.mediaStreamTrack.applyConstraints({
          width: capture.resolution?.width,
          height: capture.resolution?.height,
        });
      } catch {}
      await localParticipant.unpublishTrack(track, false);
      await localParticipant.publishTrack(track, getCameraPublishOptions());
    } catch (err) {
      showToast("Kamera kalitesi güncellenemedi.", "error");
    }
  }, [localParticipant, showToast]);

  const switchOutputDevice = useCallback(
    async (deviceId: string) => {
      try {
        await room.switchActiveDevice("audiooutput", deviceId);
      } catch (err) {
        console.error("Çıkış cihazı değiştirilemedi");
      }
    },
    [room],
  );

  const toggleCamera = async () => {
    try {
      await localParticipant.setCameraEnabled(
        !isCameraEnabled,
        !isCameraEnabled ? getCameraCaptureOptions() : undefined,
        !isCameraEnabled ? getCameraPublishOptions() : undefined,
      );
    } catch {
      showToast("Kameraya erişilemedi.", "error");
    }
  };

  const toggleScreenShare = async () => {
    try {
      await localParticipant.setScreenShareEnabled(
        !isScreenShareEnabled,
        !isScreenShareEnabled ? getScreenShareCaptureOptions() : undefined,
        !isScreenShareEnabled ? getScreenSharePublishOptions() : undefined,
      );
    } catch {}
  };

  const prevChatCountRef = useRef(0);
  useEffect(() => {
    if (chatMessages.length > prevChatCountRef.current && !chatOpen) {
      setHasUnreadChat(true);
    }
    prevChatCountRef.current = chatMessages.length;
  }, [chatMessages.length, chatOpen]);

  const toggleChat = () => {
    setChatOpen((v) => {
      const next = !v;
      if (next) setHasUnreadChat(false);
      return next;
    });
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

    if (streamSourceRef.current) streamSourceRef.current.disconnect();

    const source = ctx.createMediaStreamSource(originalStream);
    streamSourceRef.current = source;

    const highpass = ctx.createBiquadFilter();
    highpass.type = "highpass";
    highpass.frequency.value = 400;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 2500;

    const distortion = ctx.createWaveShaper();
    distortion.curve = makeDistortionCurve(15);
    distortion.oversample = "4x";

    const gainNode = ctx.createGain();
    gainNode.gain.value = 1.8;

    const destination = ctx.createMediaStreamDestination();
    destinationRef.current = destination;

    source.connect(highpass);
    highpass.connect(lowpass);
    lowpass.connect(distortion);
    distortion.connect(gainNode);
    gainNode.connect(destination);

    return destination.stream;
  };

  const startRadioTalking = async () => {
    if (!localParticipant || mode !== "telsiz" || isRadioPressing) return;
    setIsRadioPressing(true);
    if (deafened) setDeafened(false);
    playSound(radioOnSoundRef);

    try {
      await localParticipant.setMicrophoneEnabled(
        true,
        getAudioCaptureOptions(),
        getPublishOptions(),
      );

      const trackPublication = localParticipant.getTrackPublication(
        Track.Source.Microphone,
      );
      if (trackPublication && trackPublication.track) {
        const localAudioTrack = trackPublication.track as any;

        if (!originalTrackRef.current && localAudioTrack.mediaStreamTrack) {
          originalTrackRef.current = localAudioTrack.mediaStreamTrack;
        }

        const originalStream = localAudioTrack.mediaStream;
        if (originalStream) {
          const filteredStream = createRadioFilter(originalStream);
          const filteredAudioTrack = filteredStream.getAudioTracks()[0];

          if (localAudioTrack.sender) {
            await localAudioTrack.sender.replaceTrack(filteredAudioTrack);
          }
        }
      }
    } catch (err) {
      console.error("Telsiz filtresi uygulanamadı");
    }
  };

  const stopRadioTalking = async () => {
    if (!localParticipant || mode !== "telsiz" || !isRadioPressing) return;
    setIsRadioPressing(false);

    await localParticipant.setMicrophoneEnabled(false);

    playSound(radioOffSoundRef);

    try {
      const trackPublication = localParticipant.getTrackPublication(
        Track.Source.Microphone,
      );
      if (
        trackPublication &&
        trackPublication.track &&
        originalTrackRef.current
      ) {
        const localAudioTrack = trackPublication.track as any;
        if (localAudioTrack.sender) {
          await localAudioTrack.sender.replaceTrack(originalTrackRef.current);
        }
      }
    } catch (e) {
      console.error("Track resetleme hatası");
    }

    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      audioCtxRef.current.close().then(() => {
        audioCtxRef.current = null;
      });
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;

      if (
        mode === "normal" &&
        (e.key === "MediaPlayPause" || e.keyCode === 179)
      ) {
        e.preventDefault();
        toggleMicrophone();
      }

      if (mode === "telsiz" && e.code === getPttKey()) {
        if (e.repeat) return;
        e.preventDefault();
        startRadioTalking();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (mode === "telsiz" && e.code === getPttKey()) {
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

  const changeMode = async (newMode: "normal" | "telsiz") => {
    setIsRadioPressing(false);

    if (localParticipant) {
      await localParticipant.setMicrophoneEnabled(false);

      if (newMode === "normal" && originalTrackRef.current) {
        try {
          const trackPublication = localParticipant.getTrackPublication(
            Track.Source.Microphone,
          );
          if (trackPublication && trackPublication.track) {
            const localAudioTrack = trackPublication.track as any;
            if (localAudioTrack.sender) {
              await localAudioTrack.sender.replaceTrack(
                originalTrackRef.current,
              );
            }
          }
        } catch (err) {
          console.error("Mod değiştirirken track sıfırlanamadı");
        }
        originalTrackRef.current = null;
      }
    }

    if (audioCtxRef.current && audioCtxRef.current.state !== "closed") {
      await audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }

    setMode(newMode);
  };

  const handleVolumeChange = (
    participantSid: string,
    identity: string,
    volume: number,
  ) => {
    const track = audioTracks.find((t) => t.participant.sid === participantSid);
    if (
      track?.publication?.track &&
      typeof (track.publication.track as any).setVolume === "function"
    ) {
      (track.publication.track as any).setVolume(volume);
    }
    setParticipantVolume(identity, volume);
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast("Oda bağlantısı kopyalandı!", "success");
    } catch {
      showToast("Bağlantı kopyalanamadı.", "error");
    }
  };

  const isReconnecting =
    connectionState === ConnectionState.Reconnecting ||
    connectionState === ConnectionState.SignalReconnecting;

  return (
    <div className="flex flex-col h-full justify-between gap-8 w-full">
      {isReconnecting && (
        <div className="flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-medium px-4 py-2 rounded-xl">
          <WifiOff className="w-3.5 h-3.5 animate-pulse" />
          Bağlantı sorunu, yeniden bağlanılıyor...
        </div>
      )}

      {/* Üst Bar */}
      <div className="flex flex-wrap justify-between items-center gap-2 bg-gray-900/40 border border-gray-800 px-6 py-3 rounded-2xl backdrop-blur-sm">
        <div className="w-full md:w-auto flex items-center gap-2 text-sm font-medium text-gray-400">
          <ConnectionQualityBadge participant={localParticipant} />
          Sinyal Aktif:{" "}
          <span className="text-emerald-400 font-bold">{roomName}</span>
          <button
            onClick={copyInviteLink}
            title="Davet Bağlantısını Kopyala"
            className="p-1.5 rounded-lg hover:bg-gray-800 text-gray-500 hover:text-gray-200 cursor-pointer"
          >
            <LinkIcon className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* MOD SEÇİCİ */}
        <div className="w-full md:w-auto flex justify-center items-center">
          <ModeSwitch mode={mode} onChange={changeMode} />
        </div>

        <div className="w-full md:w-auto flex flex-wrap justify-end items-center gap-2">
          <span className="text-xs bg-gray-800 text-gray-300 px-3 py-1 rounded-full font-semibold">
            Katılımcı: {participants.length} / {MAX_PARTICIPANTS}
          </span>
          <RoomOptionsMenu
            watchPartyOpen={watchPartyOpen}
            onToggleWatchParty={() => setWatchPartyOpen((v) => !v)}
            isCameraEnabled={isCameraEnabled}
            onToggleCamera={toggleCamera}
            isScreenShareEnabled={isScreenShareEnabled}
            onToggleScreenShare={toggleScreenShare}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        </div>
      </div>

      {!chatOpen && (
        <button
          onClick={toggleChat}
          title="Sohbet"
          className="fixed bottom-4 right-4 z-[86] p-3.5 rounded-full bg-gray-800 hover:bg-gray-700 text-gray-200 hover:text-white shadow-2xl border border-gray-700 cursor-pointer transition-colors"
        >
          <MessageSquare className="w-5 h-5" />
          {hasUnreadChat && (
            <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-red-500 rounded-full ring-2 ring-gray-900" />
          )}
        </button>
      )}

      {/* Ekran Paylaşımı (varsa büyük görünüm) */}
      {(() => {
        const activeScreenShare = videoTracks.find(
          (t) => t.source === Track.Source.ScreenShare,
        );
        if (!activeScreenShare) return null;
        return (
          <motion.div
            ref={screenShareBoxRef}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="relative w-full rounded-2xl overflow-hidden bg-black ring-1 ring-white/10 shadow-2xl"
          >
            <div className="flex items-center gap-2 px-4 py-2.5 bg-gray-900/80 backdrop-blur-sm">
              <span className="relative flex w-2 h-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                <span className="relative inline-flex w-2 h-2 rounded-full bg-red-500" />
              </span>
              <ScreenShare className="w-3.5 h-3.5 text-gray-400" />
              <span className="text-xs font-medium text-gray-300">
                {activeScreenShare.participant.identity} ekranını paylaşıyor
              </span>
            </div>
            <button
              onClick={handleScreenShareFullscreen}
              title={isScreenShareFullscreen ? "Tam Ekrandan Çık" : "Tam Ekran"}
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white cursor-pointer"
            >
              {isScreenShareFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <VideoTrack
              trackRef={activeScreenShare}
              className={`w-full object-contain bg-black ${isScreenShareFullscreen ? "h-screen" : "max-h-96"}`}
            />
          </motion.div>
        );
      })()}

      <WatchPartyPanel
        open={watchPartyOpen}
        onClose={() => setWatchPartyOpen(false)}
      />

      {/* Katılımcı Listesi Grid */}
      <div className="flex-1 flex items-center justify-center">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 w-full">
          {participants.map((p) => {
            const isSpeaking = p.isSpeaking;
            const micEnabled = p.isMicrophoneEnabled;
            const initial = p.identity
              ? p.identity.charAt(0).toUpperCase()
              : "?";

            const camTrack = videoTracks.find(
              (t) =>
                t.source === Track.Source.Camera &&
                t.participant.sid === p.sid &&
                !t.publication?.isMuted,
            );

            return (
              <div
                key={p.sid}
                className={`relative bg-gray-900/40 border-2 rounded-3xl p-6 flex flex-col items-center justify-center transition-all duration-300 min-h-[220px] backdrop-blur-sm ${
                  isSpeaking
                    ? "border-emerald-500 bg-emerald-500/5 scale-[1.03]"
                    : "border-gray-800"
                }`}
              >
                {camTrack ? (
                  <button
                    onClick={() => setExpandedCameraSid(p.sid)}
                    title="Büyüt"
                    className="w-full h-28 rounded-xl overflow-hidden mb-3 bg-black cursor-pointer group relative"
                  >
                    <VideoTrack
                      trackRef={camTrack}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/0 group-hover:bg-black/30 transition-colors">
                      <Maximize2 className="w-5 h-5 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </button>
                ) : (
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center font-bold text-xl mb-3 ${
                      isSpeaking
                        ? "bg-emerald-500 text-black"
                        : "bg-gray-800 text-gray-300"
                    }`}
                  >
                    {initial}
                  </div>
                )}

                <span className="font-semibold text-sm tracking-wide text-gray-200 mb-1 flex items-center gap-1.5">
                  {p.identity}{" "}
                  {p.isLocal && (
                    <span className="text-xs text-gray-500 font-normal">
                      (Sen)
                    </span>
                  )}
                  {!p.isLocal && (
                    <ParticipantVolumeMenu
                      initialVolume={getParticipantVolume(p.identity)}
                      onVolumeChange={(volume) =>
                        handleVolumeChange(p.sid, p.identity, volume)
                      }
                    />
                  )}
                </span>
                <div className="mb-3">
                  <ConnectionQualityBadge participant={p} />
                </div>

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
      <div className="relative flex flex-col items-center justify-center py-4 gap-2">
        {mode === "telsiz" && (
          <p className="absolute bottom-20 text-xs text-gray-400 animate-pulse mb-1 text-center px-4">
            {isRadioPressing ? (
              "Telsiz Mandalı Basılı: Konuşabilirsiniz..."
            ) : (
              <>
                <span className="hidden md:block">
                  Ayarlanan tuşu basılı tutun
                </span>
                <span className="md:hidden">Butona BASILI TUTUN</span>
              </>
            )}
          </p>
        )}

        <div className="flex items-center gap-4 bg-gray-900 border border-gray-800 p-2 rounded-full shadow-2xl">
          {mode === "normal" ? (
            <button
              onClick={toggleMicrophone}
              title="Mikrofonu Aç/Kapat"
              className={`p-2 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 ${
                isMuted
                  ? "bg-red-500 text-white"
                  : "bg-gray-800 text-emerald-400"
              }`}
            >
              {isMuted ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>
          ) : (
            <button
              onMouseDown={startRadioTalking}
              onMouseUp={stopRadioTalking}
              onMouseLeave={stopRadioTalking}
              onTouchStart={(e) => {
                e.preventDefault();
                startRadioTalking();
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                stopRadioTalking();
              }}
              className={`p-2 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 select-none touch-none ${
                isRadioPressing
                  ? "bg-emerald-500 text-black scale-95"
                  : "bg-gray-800 text-emerald-400 active:scale-95"
              }`}
              title="Basılı Tutarak Konuş (Mandal)"
            >
              <Radio className="w-5 h-5" />
            </button>
          )}

          <button
            onClick={toggleDeafen}
            title={deafened ? "Sağırlaştırmayı Kaldır" : "Sağırlaştır"}
            className={`p-2 rounded-full flex items-center justify-center cursor-pointer transition-all duration-200 ${
              deafened ? "bg-red-500 text-white" : "bg-gray-800 text-gray-300"
            }`}
          >
            {deafened ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5" />
            )}
          </button>

          <div className="h-5 w-[1px] bg-gray-800" />

          <button
            onClick={onLeave}
            className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-full transition-all flex items-center justify-center cursor-pointer"
          >
            <PhoneOff className="w-5 h-5" />
          </button>
        </div>
      </div>

      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onApplyLive={applyMicSettingsLive}
        onApplyScreenShareLive={applyScreenShareSettingsLive}
        onApplyCameraLive={applyCameraSettingsLive}
        switchOutputDevice={switchOutputDevice}
        onMediaKeyToggleChange={() => setMediaKeyVersion((v) => v + 1)}
      />

      <ChatPanel
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        chatMessages={chatMessages}
        send={sendChatMessage}
        isSending={isSendingChat}
      />

      {(() => {
        if (!expandedCameraSid) return null;
        const expandedTrack = videoTracks.find(
          (t) =>
            t.source === Track.Source.Camera &&
            t.participant.sid === expandedCameraSid &&
            !t.publication?.isMuted,
        );
        if (!expandedTrack) return null;
        return (
          <div
            className="fixed inset-0 z-[92] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200"
            onClick={() => setExpandedCameraSid(null)}
          >
            <div
              className="w-full max-w-3xl aspect-video rounded-2xl overflow-hidden bg-black ring-1 ring-white/10 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              <VideoTrack
                trackRef={expandedTrack}
                className="w-full h-full object-contain"
              />
              <div className="absolute top-3 left-3 text-sm font-medium text-white bg-black/50 px-3 py-1 rounded-full">
                {expandedTrack.participant.identity}
              </div>
              <button
                onClick={() => setExpandedCameraSid(null)}
                title="Küçült"
                className="absolute top-3 right-3 p-2 rounded-full bg-black/50 hover:bg-black/70 text-white cursor-pointer"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

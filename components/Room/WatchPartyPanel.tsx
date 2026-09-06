"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDataChannel, useLocalParticipant } from "@livekit/components-react";
import type { DataPublishOptions } from "livekit-client";
import { Clapperboard, Gauge, Link2, X } from "lucide-react";
import { useToast } from "@/components/Room/ToastProvider";
import {
  extractYouTubeId,
  loadYouTubeIframeApi,
  YT_PLAYER_STATE,
  type YTPlayer,
} from "@/lib/youtube";
import { detectVideoSourceKind } from "@/lib/videoSource";
import { requestMediaSessionReclaim } from "@/lib/mediaSessionBus";
import {
  getWatchPartyHighQuality,
  setWatchPartyHighQuality,
} from "@/lib/preferences";

type VideoSource =
  | { kind: "file"; url: string }
  | { kind: "youtube"; id: string }
  | { kind: "iframe"; url: string };

type WatchPartyOutbound =
  | ({ type: "load" } & VideoSource)
  | { type: "play"; time: number }
  | { type: "pause"; time: number }
  | { type: "seek"; time: number }
  | { type: "heartbeat"; time: number }
  | { type: "clear" }
  | { type: "sync-request" }
  | ({ type: "sync-response"; time: number; playing: boolean } & VideoSource);

type WatchPartyMessage = WatchPartyOutbound & { by: string };

function toVideoSource(msg: {
  kind: VideoSource["kind"];
  url?: string;
  id?: string;
}): VideoSource {
  if (msg.kind === "youtube") return { kind: "youtube", id: msg.id! };
  if (msg.kind === "file") return { kind: "file", url: msg.url! };
  return { kind: "iframe", url: msg.url! };
}

const TOPIC = "watch-party";
const SUPPRESS_WINDOW_MS = 500;
const HEARTBEAT_MS_NORMAL = 8000;
const HEARTBEAT_MS_HIGH_QUALITY = 3000;
const DRIFT_THRESHOLD_S_NORMAL = 1.5;
const DRIFT_THRESHOLD_S_HIGH_QUALITY = 0.4;

export default function WatchPartyPanel({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { localParticipant } = useLocalParticipant();
  const { showToast } = useToast();
  const [source, setSource] = useState<VideoSource | null>(null);
  const [urlInput, setUrlInput] = useState("");
  const [youtubeReady, setYoutubeReady] = useState(false);
  const [highQuality, setHighQualityState] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const youtubeContainerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const suppressUntilRef = useRef(0);
  const hasRequestedSyncRef = useRef(false);
  const pendingSyncRef = useRef<{ time: number; playing: boolean } | null>(
    null,
  );
  const lastYtStateRef = useRef<number | null>(null);
  const sourceRef = useRef<VideoSource | null>(null);
  const highQualityRef = useRef(false);
  const rawSendRef = useRef<
    ((payload: Uint8Array, options: DataPublishOptions) => Promise<void>) | null
  >(null);

  useEffect(() => {
    setHighQualityState(getWatchPartyHighQuality());
  }, []);

  useEffect(() => {
    sourceRef.current = source;
  }, [source]);
  useEffect(() => {
    highQualityRef.current = highQuality;
  }, [highQuality]);

  const send = useCallback(
    (msg: WatchPartyOutbound) => {
      const full = {
        ...msg,
        by: localParticipant.identity,
      } as WatchPartyMessage;
      rawSendRef.current?.(new TextEncoder().encode(JSON.stringify(full)), {
        reliable: true,
        topic: TOPIC,
      });
    },
    [localParticipant.identity],
  );

  const applyRemote = (fn: () => void) => {
    suppressUntilRef.current = Date.now() + SUPPRESS_WINDOW_MS;
    fn();
  };

  const shouldBroadcast = () => Date.now() > suppressUntilRef.current;

  const getCurrentTime = (): number => {
    const current = sourceRef.current;
    if (current?.kind === "youtube")
      return playerRef.current?.getCurrentTime() ?? 0;
    return videoRef.current?.currentTime ?? 0;
  };

  const applyPlayAt = (time: number) => {
    applyRemote(() => {
      if (sourceRef.current?.kind === "youtube") {
        playerRef.current?.seekTo(time, true);
        playerRef.current?.playVideo();
      } else if (videoRef.current) {
        videoRef.current.currentTime = time;
        videoRef.current.play().catch(() => {});
      }
    });
  };

  const applyPauseAt = (time: number) => {
    applyRemote(() => {
      if (sourceRef.current?.kind === "youtube") {
        playerRef.current?.seekTo(time, true);
        playerRef.current?.pauseVideo();
      } else if (videoRef.current) {
        videoRef.current.currentTime = time;
        videoRef.current.pause();
      }
    });
  };

  const applySeekTo = (time: number) => {
    applyRemote(() => {
      if (sourceRef.current?.kind === "youtube") {
        playerRef.current?.seekTo(time, true);
      } else if (videoRef.current) {
        videoRef.current.currentTime = time;
      }
    });
  };

  const messageHandlerRef = useRef<(msg: WatchPartyMessage) => void>(() => {});
  const handleMessage = (parsed: WatchPartyMessage) => {
    if (parsed.by === localParticipant.identity) return;
    const current = sourceRef.current;

    switch (parsed.type) {
      case "load":
        setSource(toVideoSource(parsed));
        showToast(`${parsed.by} bir video yükledi.`, "info");
        break;
      case "play":
        applyPlayAt(parsed.time);
        break;
      case "pause":
        applyPauseAt(parsed.time);
        break;
      case "seek":
        applySeekTo(parsed.time);
        break;
      case "heartbeat": {
        const threshold = highQualityRef.current
          ? DRIFT_THRESHOLD_S_HIGH_QUALITY
          : DRIFT_THRESHOLD_S_NORMAL;
        if (Math.abs(getCurrentTime() - parsed.time) > threshold) {
          applySeekTo(parsed.time);
        }
        break;
      }
      case "clear":
        setSource(null);
        showToast(`${parsed.by} videoyu kapattı.`, "info");
        break;
      case "sync-request":
        if (current) {
          send({
            type: "sync-response",
            ...current,
            time: getCurrentTime(),
            playing:
              current.kind === "youtube"
                ? playerRef.current?.getPlayerState() ===
                  YT_PLAYER_STATE.PLAYING
                : current.kind === "file"
                  ? !videoRef.current?.paused
                  : true,
          } as WatchPartyOutbound);
        }
        break;
      case "sync-response":
        if (!current) {
          pendingSyncRef.current = {
            time: parsed.time,
            playing: parsed.playing,
          };
          setSource(toVideoSource(parsed));
        }
        break;
    }
  };

  useEffect(() => {
    messageHandlerRef.current = handleMessage;
  });

  const stableOnMessage = useCallback((msg: { payload: Uint8Array }) => {
    let parsed: WatchPartyMessage;
    try {
      parsed = JSON.parse(new TextDecoder().decode(msg.payload));
    } catch {
      return;
    }
    messageHandlerRef.current(parsed);
  }, []);

  const { send: rawSend } = useDataChannel(TOPIC, stableOnMessage);

  useEffect(() => {
    rawSendRef.current = rawSend;
  }, [rawSend]);

  useEffect(() => {
    if (open && !source && !hasRequestedSyncRef.current) {
      hasRequestedSyncRef.current = true;
      send({ type: "sync-request" });
    }
    if (!open) hasRequestedSyncRef.current = false;
  }, [open, source, send]);

  useEffect(() => {
    if (source?.kind !== "youtube") return;
    let cancelled = false;

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !youtubeContainerRef.current) return;
      setYoutubeReady(true);
      playerRef.current = new window.YT!.Player(youtubeContainerRef.current, {
        videoId: source.id,
        playerVars: { playsinline: 1 },
        events: {
          onReady: () => {
            if (highQualityRef.current) {
              try {
                playerRef.current?.setPlaybackQuality("hd1080");
              } catch {}
            }
            const pending = pendingSyncRef.current;
            if (pending) {
              pendingSyncRef.current = null;
              applyRemote(() => {
                playerRef.current?.seekTo(pending.time, true);
                if (pending.playing) playerRef.current?.playVideo();
              });
            }
          },
          onStateChange: (e) => {
            if (lastYtStateRef.current === e.data) return;
            lastYtStateRef.current = e.data;

            if (e.data !== YT_PLAYER_STATE.PLAYING) {
              requestMediaSessionReclaim();
            }

            if (!shouldBroadcast()) return;
            if (e.data === YT_PLAYER_STATE.PLAYING) {
              send({ type: "play", time: e.target.getCurrentTime() });
            } else if (e.data === YT_PLAYER_STATE.PAUSED) {
              send({ type: "pause", time: e.target.getCurrentTime() });
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      setYoutubeReady(false);
      requestMediaSessionReclaim();
    };
  }, [source?.kind === "youtube" ? source.id : null]);

  useEffect(() => {
    if (!source || source.kind === "iframe") return;
    const heartbeatMs = highQuality
      ? HEARTBEAT_MS_HIGH_QUALITY
      : HEARTBEAT_MS_NORMAL;
    const interval = window.setInterval(() => {
      const isPlaying =
        source.kind === "youtube"
          ? playerRef.current?.getPlayerState() === YT_PLAYER_STATE.PLAYING
          : videoRef.current && !videoRef.current.paused;
      if (isPlaying) send({ type: "heartbeat", time: getCurrentTime() });
    }, heartbeatMs);
    return () => window.clearInterval(interval);
  }, [source, highQuality]);

  const handleLoad = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const kind = detectVideoSourceKind(trimmed);
    const youtubeId = kind === "youtube" ? extractYouTubeId(trimmed) : null;
    const newSource: VideoSource =
      kind === "youtube" && youtubeId
        ? { kind: "youtube", id: youtubeId }
        : kind === "file"
          ? { kind: "file", url: trimmed }
          : { kind: "iframe", url: trimmed };
    setSource(newSource);
    setUrlInput("");
    send({ type: "load", ...newSource });
    if (newSource.kind === "iframe") {
      showToast(
        "Bu bağlantı senkronize oynatmayı desteklemeyebilir; birçok site kendini başka sayfalar içinde göstermeyi engelliyor.",
        "info",
      );
    }
  };

  const handleClear = () => {
    setSource(null);
    send({ type: "clear" });
    requestMediaSessionReclaim();
  };

  const handleQualityToggle = () => {
    const next = !highQuality;
    setHighQualityState(next);
    setWatchPartyHighQuality(next);
    if (next && source?.kind === "youtube" && playerRef.current) {
      try {
        playerRef.current.setPlaybackQuality("hd1080");
      } catch {}
    }
    showToast(
      next
        ? "Yüksek kalite/düşük gecikme modu açık: daha sık senkronize edilecek."
        : "Verimli mod açık.",
      "info",
    );
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] flex flex-col bg-gray-950 border border-gray-800 rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
            <span className="text-lg font-bold text-white flex items-center gap-2">
              <Clapperboard className="w-5 h-5 text-blue-400" /> Birlikte İzle
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleQualityToggle}
                title="Yüksek kalite/düşük gecikme (daha fazla veri kullanır)"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  highQuality
                    ? "bg-blue-500/20 text-blue-400 border border-blue-500/40"
                    : "bg-gray-800 text-gray-400 border border-gray-700 hover:text-gray-200"
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                {highQuality ? "Yüksek Kalite" : "Verimli"}
              </button>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {!source ? (
              <div className="space-y-3">
                <p className="text-sm text-gray-400">
                  Bir YouTube linki, doğrudan bir video dosyası bağlantısı
                  (.mp4, .webm vb.) ya da bir video/film sitesinin sayfa linkini
                  yapıştır. Video her katılımcının kendi tarayıcısından
                  oynatılır - ses kalitesini etkilemez. YouTube ve dosya
                  linkleri için oynat/duraklat herkese senkronize edilir; diğer
                  sitelerde bu garanti edilemez (siteye bağlıdır).
                </p>
                <div className="flex gap-2">
                  <div className="flex-1 flex items-center gap-2 bg-gray-900 border border-gray-800 rounded-xl px-3 focus-within:border-blue-500 transition-colors">
                    <Link2 className="w-4 h-4 text-gray-500 shrink-0" />
                    <input
                      autoFocus
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleLoad();
                      }}
                      placeholder="https://youtube.com/watch?v=... veya .../video.mp4"
                      className="flex-1 bg-transparent py-3 text-sm text-white focus:outline-none"
                    />
                  </div>
                  <button
                    onClick={handleLoad}
                    disabled={!urlInput.trim()}
                    className="px-5 py-3 rounded-xl bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium cursor-pointer shrink-0 transition-colors"
                  >
                    Yükle
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-full aspect-video rounded-2xl overflow-hidden bg-black ring-1 ring-white/10 shadow-xl">
                  {source.kind === "youtube" ? (
                    <div ref={youtubeContainerRef} className="w-full h-full">
                      {!youtubeReady && (
                        <div className="w-full h-full flex items-center justify-center text-gray-600 text-sm">
                          Yükleniyor...
                        </div>
                      )}
                    </div>
                  ) : source.kind === "iframe" ? (
                    <iframe
                      src={source.url}
                      className="w-full h-full border-0"
                      allow="autoplay; fullscreen; picture-in-picture"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <video
                      ref={videoRef}
                      src={source.url}
                      controls
                      className="w-full h-full"
                      onPlay={() =>
                        shouldBroadcast() &&
                        videoRef.current &&
                        send({
                          type: "play",
                          time: videoRef.current.currentTime,
                        })
                      }
                      onPause={() => {
                        requestMediaSessionReclaim();
                        if (shouldBroadcast() && videoRef.current) {
                          send({
                            type: "pause",
                            time: videoRef.current.currentTime,
                          });
                        }
                      }}
                      onEnded={requestMediaSessionReclaim}
                      onSeeked={() =>
                        shouldBroadcast() &&
                        videoRef.current &&
                        send({
                          type: "seek",
                          time: videoRef.current.currentTime,
                        })
                      }
                      onLoadedMetadata={() => {
                        const pending = pendingSyncRef.current;
                        if (!pending || !videoRef.current) return;
                        pendingSyncRef.current = null;
                        applyRemote(() => {
                          videoRef.current!.currentTime = pending.time;
                          if (pending.playing)
                            videoRef.current!.play().catch(() => {});
                        });
                      }}
                    />
                  )}
                </div>
                {source.kind === "iframe" && (
                  <p className="text-xs text-gray-500">
                    Bu site senkronize oynatmayı desteklemeyebilir; her
                    katılımcı kendi ilerlemesini kendisi kontrol edebilir. Bazı
                    siteler kendini burada hiç göstermeyebilir.
                  </p>
                )}
                <button
                  onClick={handleClear}
                  className="text-xs text-gray-500 hover:text-red-400 cursor-pointer transition-colors"
                >
                  Videoyu kapat
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

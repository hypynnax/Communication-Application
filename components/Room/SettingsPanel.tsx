"use client";
import { useEffect, useRef, useState } from "react";
import {
  X,
  Mic,
  Volume2,
  Radio,
  Gauge,
  Sliders,
  Bell,
  Gamepad2,
} from "lucide-react";
import MicLevelMeter from "@/components/Room/MicLevelMeter";
import { BANDWIDTH_PRESETS } from "@/lib/audioSettings";
import {
  DEFAULT_PTT_KEY,
  getAudioProcessing,
  getBandwidthMode,
  getInputDeviceId,
  getMediaKeyToggleEnabled,
  getOutputDeviceId,
  getPttKey,
  getSoundEffectsEnabled,
  setAudioProcessing,
  setBandwidthMode,
  setInputDeviceId,
  setMediaKeyToggleEnabled,
  setOutputDeviceId,
  setPttKey,
  setSoundEffectsEnabled,
  type AudioProcessingSettings,
  type BandwidthMode,
} from "@/lib/preferences";
import { useToast } from "@/components/Room/ToastProvider";

const KEY_LABELS: Record<string, string> = {
  Space: "Boşluk",
  ControlLeft: "Sol Ctrl",
  ControlRight: "Sağ Ctrl",
  AltLeft: "Sol Alt",
  AltRight: "Sağ Alt",
  ShiftLeft: "Sol Shift",
  ShiftRight: "Sağ Shift",
  CapsLock: "Caps Lock",
  Backquote: "` (Backtick)",
};

function keyLabel(code: string) {
  return KEY_LABELS[code] ?? code;
}

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
  onApplyLive?: () => void;
  switchOutputDevice?: (deviceId: string) => Promise<void> | void;
  onMediaKeyToggleChange?: () => void;
}

export default function SettingsPanel({
  open,
  onClose,
  onApplyLive,
  switchOutputDevice,
  onMediaKeyToggleChange,
}: SettingsPanelProps) {
  const { showToast } = useToast();

  const [inputDevices, setInputDevices] = useState<MediaDeviceInfo[]>([]);
  const [outputDevices, setOutputDevices] = useState<MediaDeviceInfo[]>([]);
  const [inputDeviceId, setInputDeviceIdState] = useState("default");
  const [outputDeviceId, setOutputDeviceIdState] = useState("default");
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const previewStreamRef = useRef<MediaStream | null>(null);
  const [pttKey, setPttKeyState] = useState(DEFAULT_PTT_KEY);
  const [listeningForKey, setListeningForKey] = useState(false);
  const [bandwidthMode, setBandwidthModeState] =
    useState<BandwidthMode>("balanced");
  const [audioProcessing, setAudioProcessingState] =
    useState<AudioProcessingSettings>({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    });
  const [soundEffects, setSoundEffectsState] = useState(true);
  const [mediaKeyToggle, setMediaKeyToggleState] = useState(true);
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const supportsSinkId =
    typeof window !== "undefined" && "setSinkId" in HTMLMediaElement.prototype;

  useEffect(() => {
    if (!open) return;

    setInputDeviceIdState(getInputDeviceId());
    setOutputDeviceIdState(getOutputDeviceId());
    setPttKeyState(getPttKey());
    setBandwidthModeState(getBandwidthMode());
    setAudioProcessingState(getAudioProcessing());
    setSoundEffectsState(getSoundEffectsEnabled());
    setMediaKeyToggleState(getMediaKeyToggleEnabled());

    let cancelled = false;

    (async () => {
      try {
        const localStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });
        if (cancelled) {
          localStream.getTracks().forEach((t) => t.stop());
          return;
        }
        previewStreamRef.current = localStream;
        setPreviewStream(localStream);
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (cancelled) return;
        setInputDevices(devices.filter((d) => d.kind === "audioinput"));
        setOutputDevices(devices.filter((d) => d.kind === "audiooutput"));
      } catch {
        showToast(
          "Mikrofon erişimi alınamadı. Cihaz listesi ve seviye göstergesi kullanılamıyor.",
          "error",
        );
      }
    })();

    return () => {
      cancelled = true;
      previewStreamRef.current?.getTracks().forEach((t) => t.stop());
      previewStreamRef.current = null;
      setPreviewStream(null);
    };
  }, [open]);

  useEffect(() => {
    if (!listeningForKey) return;
    const handler = (e: KeyboardEvent) => {
      e.preventDefault();
      if (e.code === "Escape") {
        setListeningForKey(false);
        return;
      }
      setPttKeyState(e.code);
      setPttKey(e.code);
      setListeningForKey(false);
      showToast(
        `Telsiz tuşu "${keyLabel(e.code)}" olarak ayarlandı.`,
        "success",
      );
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [listeningForKey, showToast]);

  if (!open) return null;

  const handleInputDeviceChange = async (id: string) => {
    setInputDeviceIdState(id);
    setInputDeviceId(id);

    previewStreamRef.current?.getTracks().forEach((t) => t.stop());
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: id === "default" ? true : { deviceId: { exact: id } },
      });
      previewStreamRef.current = stream;
      setPreviewStream(stream);
    } catch {
      previewStreamRef.current = null;
      setPreviewStream(null);
    }

    onApplyLive?.();
  };

  const handleOutputDeviceChange = async (id: string) => {
    setOutputDeviceIdState(id);
    setOutputDeviceId(id);
    if (switchOutputDevice) {
      await switchOutputDevice(id);
    }
    if (testAudioRef.current && supportsSinkId) {
      try {
        await (
          testAudioRef.current as HTMLAudioElement & {
            setSinkId(id: string): Promise<void>;
          }
        ).setSinkId(id === "default" ? "" : id);
      } catch {}
    }
  };

  const playTestSound = () => {
    if (!testAudioRef.current) return;
    testAudioRef.current.currentTime = 0;
    testAudioRef.current.play().catch(() => {
      showToast("Test sesi çalınamadı.", "error");
    });
  };

  const handleBandwidthChange = (mode: BandwidthMode) => {
    setBandwidthModeState(mode);
    setBandwidthMode(mode);
    onApplyLive?.();
  };

  const handleProcessingToggle = (key: keyof AudioProcessingSettings) => {
    const next = { ...audioProcessing, [key]: !audioProcessing[key] };
    setAudioProcessingState(next);
    setAudioProcessing(next);
    onApplyLive?.();
  };

  const handleSoundEffectsToggle = () => {
    const next = !soundEffects;
    setSoundEffectsState(next);
    setSoundEffectsEnabled(next);
  };

  const handleMediaKeyToggle = () => {
    const next = !mediaKeyToggle;
    setMediaKeyToggleState(next);
    setMediaKeyToggleEnabled(next);
    onMediaKeyToggleChange?.();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <audio ref={testAudioRef} src="/sounds/join.mp3" className="hidden" />
      <div
        className="w-full max-w-lg max-h-[85vh] overflow-y-auto bg-gray-950 border border-gray-800 rounded-3xl shadow-2xl p-6 space-y-7 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Ayarlar</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bant Genişliği */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Gauge className="w-4 h-4" /> Bağlantı Kalitesi
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {(Object.keys(BANDWIDTH_PRESETS) as BandwidthMode[]).map((mode) => {
              const preset = BANDWIDTH_PRESETS[mode];
              const active = bandwidthMode === mode;
              return (
                <button
                  key={mode}
                  onClick={() => handleBandwidthChange(mode)}
                  className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? "border-blue-500 bg-blue-500/10"
                      : "border-gray-800 hover:border-gray-700"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm text-white">
                      {preset.label}
                    </span>
                    <span className="text-xs text-gray-500">
                      {preset.approxKbps}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Cihazlar */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Mic className="w-4 h-4" /> Mikrofon
          </h3>
          <select
            value={inputDeviceId}
            onChange={(e) => handleInputDeviceChange(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
          >
            <option value="default">Sistem Varsayılanı</option>
            {inputDevices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.label || "Mikrofon"}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-3 bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3">
            <span className="text-xs text-gray-400 shrink-0">Seviye</span>
            <MicLevelMeter stream={previewStream} />
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Volume2 className="w-4 h-4" /> Ses Çıkışı
          </h3>
          {supportsSinkId ? (
            <div className="flex gap-2">
              <select
                value={outputDeviceId}
                onChange={(e) => handleOutputDeviceChange(e.target.value)}
                className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                <option value="default">Sistem Varsayılanı</option>
                {outputDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || "Hoparlör"}
                  </option>
                ))}
              </select>
              <button
                onClick={playTestSound}
                className="px-4 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-750 text-sm text-gray-200 cursor-pointer shrink-0"
              >
                Test Et
              </button>
            </div>
          ) : (
            <p className="text-xs text-gray-500">
              Tarayıcınız çıkış cihazı seçimini desteklemiyor.
            </p>
          )}
        </section>

        {/* Telsiz tuşu */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Radio className="w-4 h-4" /> Telsiz (PTT) Tuşu
          </h3>
          <div className="flex items-center justify-between bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3">
            <span className="text-sm text-gray-200">
              {listeningForKey
                ? "Bir tuşa basın... (İptal: Esc)"
                : keyLabel(pttKey)}
            </span>
            <button
              onClick={() => setListeningForKey(true)}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 cursor-pointer"
            >
              Değiştir
            </button>
          </div>
        </section>

        {/* Oyun içi medya tuşu kısayolu */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Gamepad2 className="w-4 h-4" /> Oyun İçi Kısayol
          </h3>
          <label className="flex items-center justify-between bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3 cursor-pointer">
            <div className="pr-4">
              <span className="text-sm text-gray-200 block">
                Medya tuşuyla mikrofonu aç/kapat
              </span>
              <span className="text-xs text-gray-500">
                Oyun odaktayken bile klavyenin Oynat/Duraklat/Durdur tuşuyla
                mikrofonu aç-kapat yapar, ekstra bir program gerekmez. Başka bir
                sekmede müzik/video çalıyorsa tuş oraya gidebilir.
              </span>
            </div>
            <input
              type="checkbox"
              checked={mediaKeyToggle}
              onChange={handleMediaKeyToggle}
              className="w-4 h-4 accent-blue-500 cursor-pointer shrink-0"
            />
          </label>
        </section>

        {/* Mikrofon işleme */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Sliders className="w-4 h-4" /> Mikrofon İşleme
          </h3>
          <div className="space-y-2">
            {(
              [
                ["echoCancellation", "Yankı Engelleme"],
                ["noiseSuppression", "Gürültü Bastırma"],
                ["autoGainControl", "Otomatik Kazanç"],
              ] as [keyof AudioProcessingSettings, string][]
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3 cursor-pointer"
              >
                <span className="text-sm text-gray-200">{label}</span>
                <input
                  type="checkbox"
                  checked={audioProcessing[key]}
                  onChange={() => handleProcessingToggle(key)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Ses efektleri */}
        <section className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-gray-300">
            <Bell className="w-4 h-4" /> Bildirim Sesleri
          </h3>
          <label className="flex items-center justify-between bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-3 cursor-pointer">
            <span className="text-sm text-gray-200">
              Giriş / çıkış / mikrofon sesleri
            </span>
            <input
              type="checkbox"
              checked={soundEffects}
              onChange={handleSoundEffectsToggle}
              className="w-4 h-4 accent-blue-500 cursor-pointer"
            />
          </label>
        </section>
      </div>
    </div>
  );
}

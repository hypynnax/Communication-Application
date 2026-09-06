import {
  AudioPresets,
  ScreenSharePresets,
  VideoPreset,
  VideoPresets,
} from "livekit-client";
import type {
  AudioCaptureOptions,
  ScreenShareCaptureOptions,
  TrackPublishOptions,
  VideoCaptureOptions,
} from "livekit-client";
import {
  getAudioProcessing,
  getBandwidthMode,
  getCameraHighQuality,
  getInputDeviceId,
  getScreenShareHighQuality,
  type BandwidthMode,
} from "@/lib/preferences";

export const BANDWIDTH_PRESETS: Record<
  BandwidthMode,
  {
    label: string;
    description: string;
    approxKbps: string;
    audioPreset: { maxBitrate: number };
    red: boolean;
  }
> = {
  saver: {
    label: "Veri Tasarrufu",
    description:
      "En düşük internet kullanımı. Oyun sırasında pingi korumak için önerilir.",
    approxKbps: "~12 kbps",
    audioPreset: AudioPresets.telephone,
    red: false,
  },
  balanced: {
    label: "Dengeli",
    description: "Ses kalitesi ile bant genişliği arasında en iyi denge.",
    approxKbps: "~24 kbps",
    audioPreset: AudioPresets.speech,
    red: true,
  },
  high: {
    label: "Yüksek Kalite",
    description: "En net, en dolgun ses; daha fazla veri kullanır.",
    approxKbps: "~96 kbps",
    audioPreset: AudioPresets.musicHighQuality,
    red: true,
  },
};

export function getPublishOptions(): TrackPublishOptions {
  const preset = BANDWIDTH_PRESETS[getBandwidthMode()];
  const processing = getAudioProcessing();
  const noProcessing =
    !processing.echoCancellation &&
    !processing.noiseSuppression &&
    !processing.autoGainControl;
  return {
    audioPreset: preset.audioPreset,
    dtx: !noProcessing,
    red: preset.red,
    forceStereo: false,
  };
}

export function getAudioCaptureOptions(): AudioCaptureOptions {
  const processing = getAudioProcessing();
  const deviceId = getInputDeviceId();
  return {
    echoCancellation: processing.echoCancellation,
    noiseSuppression: processing.noiseSuppression,
    autoGainControl: processing.autoGainControl,
    voiceIsolation: processing.noiseSuppression,
    ...(deviceId && deviceId !== "default" ? { deviceId } : {}),
  };
}

const CAMERA_HIGH_QUALITY_PRESET = new VideoPreset(1280, 720, 2_500_000, 60);
const SCREEN_SHARE_HIGH_QUALITY_PRESET = new VideoPreset(
  1920,
  1080,
  4_500_000,
  60,
  "medium",
);

function getCameraPreset() {
  return getCameraHighQuality()
    ? CAMERA_HIGH_QUALITY_PRESET
    : VideoPresets.h180;
}

export function getCameraCaptureOptions(): VideoCaptureOptions {
  return { resolution: getCameraPreset().resolution };
}

export function getCameraPublishOptions(): TrackPublishOptions {
  return {
    videoEncoding: getCameraPreset().encoding,
    videoCodec: "vp8",
    simulcast: false,
  };
}

function getScreenSharePreset() {
  return getScreenShareHighQuality()
    ? SCREEN_SHARE_HIGH_QUALITY_PRESET
    : ScreenSharePresets.h720fps15;
}

export function getScreenShareCaptureOptions(): ScreenShareCaptureOptions {
  return {
    resolution: getScreenSharePreset().resolution,
    audio: false,
    contentHint: getScreenShareHighQuality() ? "detail" : "text",
  };
}

export function getScreenSharePublishOptions(): TrackPublishOptions {
  const highQuality = getScreenShareHighQuality();
  return {
    screenShareEncoding: getScreenSharePreset().encoding,
    videoCodec: "vp8",
    simulcast: !highQuality,
    ...(highQuality
      ? {}
      : { screenShareSimulcastLayers: [ScreenSharePresets.h360fps15] }),
  };
}

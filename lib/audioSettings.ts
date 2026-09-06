import { AudioPresets, ScreenSharePresets, VideoPresets } from "livekit-client";
import type {
  AudioCaptureOptions,
  ScreenShareCaptureOptions,
  TrackPublishOptions,
  VideoCaptureOptions,
} from "livekit-client";
import {
  getAudioProcessing,
  getBandwidthMode,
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
    description: "En iyi ses netliği, daha fazla veri kullanır.",
    approxKbps: "~48 kbps",
    audioPreset: AudioPresets.music,
    red: true,
  },
};

export function getPublishOptions(): TrackPublishOptions {
  const preset = BANDWIDTH_PRESETS[getBandwidthMode()];
  return {
    audioPreset: preset.audioPreset,
    dtx: true,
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
    ...(deviceId && deviceId !== "default" ? { deviceId } : {}),
  };
}

export function getCameraCaptureOptions(): VideoCaptureOptions {
  return { resolution: VideoPresets.h180.resolution };
}

export function getCameraPublishOptions(): TrackPublishOptions {
  return {
    videoEncoding: VideoPresets.h180.encoding,
    videoCodec: "vp8",
    simulcast: false,
  };
}

function getScreenSharePreset() {
  return getScreenShareHighQuality()
    ? ScreenSharePresets.h1080fps30
    : ScreenSharePresets.h720fps5;
}

export function getScreenShareCaptureOptions(): ScreenShareCaptureOptions {
  return {
    resolution: getScreenSharePreset().resolution,
    audio: false,
    contentHint: "text",
  };
}

export function getScreenSharePublishOptions(): TrackPublishOptions {
  return {
    screenShareEncoding: getScreenSharePreset().encoding,
    videoCodec: "vp8",
    simulcast: false,
  };
}

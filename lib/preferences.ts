export type BandwidthMode = "saver" | "balanced" | "high";

export interface AudioProcessingSettings {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
}

export interface RecentRoom {
  name: string;
  lastJoined: number;
}

const KEYS = {
  username: "voice_room_username",
  roomName: "voice_room_name",
  recentRooms: "relay_recent_rooms",
  pttKey: "relay_ptt_key",
  bandwidthMode: "relay_bandwidth_mode",
  audioProcessing: "relay_audio_processing",
  soundEffects: "relay_sound_effects",
  inputDeviceId: "relay_input_device",
  outputDeviceId: "relay_output_device",
  participantVolumes: "relay_participant_volumes",
  mediaKeyToggle: "relay_media_key_toggle",
  watchPartyHighQuality: "relay_watch_party_high_quality",
  screenShareHighQuality: "relay_screen_share_high_quality",
  cameraHighQuality: "relay_camera_high_quality",
} as const;

const isBrowser = () => typeof window !== "undefined";

function readRaw(key: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeRaw(key: string, value: string) {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

function readJson<T>(key: string, fallback: T): T {
  const raw = readRaw(key);
  if (!raw) return fallback;
  try {
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

// --- Kullanıcı adı / oda adı (mevcut anahtarlarla uyumlu) ---

export function getUsername(): string {
  return readRaw(KEYS.username) ?? "";
}

export function setUsername(value: string) {
  writeRaw(KEYS.username, value);
}

export function getLastRoomName(): string {
  return readRaw(KEYS.roomName) ?? "";
}

export function setLastRoomName(value: string) {
  writeRaw(KEYS.roomName, value);
}

// --- Son katılınan odalar ---

const MAX_RECENT_ROOMS = 5;

export function getRecentRooms(): RecentRoom[] {
  const raw = readRaw(KEYS.recentRooms);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export function addRecentRoom(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const existing = getRecentRooms().filter((r) => r.name !== trimmed);
  const updated = [
    { name: trimmed, lastJoined: Date.now() },
    ...existing,
  ].slice(0, MAX_RECENT_ROOMS);
  writeRaw(KEYS.recentRooms, JSON.stringify(updated));
}

export function removeRecentRoom(name: string) {
  const updated = getRecentRooms().filter((r) => r.name !== name);
  writeRaw(KEYS.recentRooms, JSON.stringify(updated));
}

// --- Telsiz (PTT) tuşu ---

export const DEFAULT_PTT_KEY = "Space";

export function getPttKey(): string {
  return readRaw(KEYS.pttKey) ?? DEFAULT_PTT_KEY;
}

export function setPttKey(code: string) {
  writeRaw(KEYS.pttKey, code);
}

// --- Bant genişliği modu ---

export const DEFAULT_BANDWIDTH_MODE: BandwidthMode = "balanced";

export function getBandwidthMode(): BandwidthMode {
  const value = readRaw(KEYS.bandwidthMode);
  if (value === "saver" || value === "balanced" || value === "high") {
    return value;
  }
  return DEFAULT_BANDWIDTH_MODE;
}

export function setBandwidthMode(mode: BandwidthMode) {
  writeRaw(KEYS.bandwidthMode, mode);
}

// --- Mikrofon işleme ayarları ---

export const DEFAULT_AUDIO_PROCESSING: AudioProcessingSettings = {
  echoCancellation: true,
  noiseSuppression: false,
  autoGainControl: false,
};

export function getAudioProcessing(): AudioProcessingSettings {
  return readJson(KEYS.audioProcessing, DEFAULT_AUDIO_PROCESSING);
}

export function setAudioProcessing(settings: AudioProcessingSettings) {
  writeRaw(KEYS.audioProcessing, JSON.stringify(settings));
}

// --- Ses efektleri (giriş/çıkış/mikrofon sesleri) ---

export function getSoundEffectsEnabled(): boolean {
  const raw = readRaw(KEYS.soundEffects);
  return raw === null ? true : raw === "true";
}

export function setSoundEffectsEnabled(enabled: boolean) {
  writeRaw(KEYS.soundEffects, String(enabled));
}

// --- Cihaz seçimi ---

export function getInputDeviceId(): string {
  return readRaw(KEYS.inputDeviceId) ?? "default";
}

export function setInputDeviceId(id: string) {
  writeRaw(KEYS.inputDeviceId, id);
}

export function getOutputDeviceId(): string {
  return readRaw(KEYS.outputDeviceId) ?? "default";
}

export function setOutputDeviceId(id: string) {
  writeRaw(KEYS.outputDeviceId, id);
}

// --- Katılımcı bazlı ses seviyesi (kişi adına göre, odalar arası kalıcı) ---

export function getParticipantVolume(identity: string): number {
  const map = readJson<Record<string, number>>(KEYS.participantVolumes, {});
  return map[identity] ?? 1;
}

export function setParticipantVolume(identity: string, volume: number) {
  const map = readJson<Record<string, number>>(KEYS.participantVolumes, {});
  map[identity] = volume;
  writeRaw(KEYS.participantVolumes, JSON.stringify(map));
}

// --- Oyun içi medya tuşu ile mikrofon kısayolu ---

export function getMediaKeyToggleEnabled(): boolean {
  const raw = readRaw(KEYS.mediaKeyToggle);
  return raw === null ? true : raw === "true";
}

export function setMediaKeyToggleEnabled(enabled: boolean) {
  writeRaw(KEYS.mediaKeyToggle, String(enabled));
}

// --- Oda şifresi (yalnızca sessionStorage, sekme kapanınca silinir) ---

function roomPasswordSessionKey(roomName: string): string {
  return `relay_room_pw_${roomName}`;
}

export function stashRoomPassword(roomName: string, password: string) {
  if (!isBrowser() || !password) return;
  try {
    window.sessionStorage.setItem(roomPasswordSessionKey(roomName), password);
  } catch {}
}

export function getStashedRoomPassword(roomName: string): string | null {
  if (!isBrowser()) return null;
  try {
    return window.sessionStorage.getItem(roomPasswordSessionKey(roomName));
  } catch {
    return null;
  }
}

export function clearStashedRoomPassword(roomName: string) {
  if (!isBrowser()) return;
  try {
    window.sessionStorage.removeItem(roomPasswordSessionKey(roomName));
  } catch {}
}

// --- Kalite/gecikme tercihleri (isteğe bağlı, varsayılan kapalı) ---

export function getWatchPartyHighQuality(): boolean {
  return readRaw(KEYS.watchPartyHighQuality) === "true";
}

export function setWatchPartyHighQuality(enabled: boolean) {
  writeRaw(KEYS.watchPartyHighQuality, String(enabled));
}

export function getScreenShareHighQuality(): boolean {
  return readRaw(KEYS.screenShareHighQuality) === "true";
}

export function setScreenShareHighQuality(enabled: boolean) {
  writeRaw(KEYS.screenShareHighQuality, String(enabled));
}

export function getCameraHighQuality(): boolean {
  return readRaw(KEYS.cameraHighQuality) === "true";
}

export function setCameraHighQuality(enabled: boolean) {
  writeRaw(KEYS.cameraHighQuality, String(enabled));
}

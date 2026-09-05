export const MEDIA_SESSION_RECLAIM_EVENT = "relay:reclaim-media-session";

export function requestMediaSessionReclaim() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(MEDIA_SESSION_RECLAIM_EVENT));
  }
}

import { extractYouTubeId } from "@/lib/youtube";

export type VideoSourceKind = "youtube" | "file" | "iframe";

const VIDEO_FILE_EXTENSIONS = [".mp4", ".webm", ".ogg", ".ogv", ".mov", ".m4v"];

function isDirectVideoFileUrl(url: string): boolean {
  try {
    const { pathname } = new URL(url);
    const lower = pathname.toLowerCase();
    return VIDEO_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
  } catch {
    return false;
  }
}

export function detectVideoSourceKind(url: string): VideoSourceKind {
  if (extractYouTubeId(url)) return "youtube";
  if (isDirectVideoFileUrl(url)) return "file";
  return "iframe";
}

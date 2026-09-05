import { RoomServiceClient } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";

interface RoomMetadata {
  passwordHash?: string;
}

export async function GET(req: NextRequest) {
  try {
    if (isRateLimited(getClientIp(req))) {
      return NextResponse.json(
        { error: "Çok fazla istek gönderildi. Lütfen biraz bekleyin." },
        { status: 429 },
      );
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    const livekitUrl =
      process.env.LIVEKIT_URL || process.env.NEXT_PUBLIC_LIVEKIT_URL;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "LiveKit API anahtarları eksik!" },
        { status: 500 },
      );
    }

    const httpUrl = livekitUrl
      ?.replace("wss://", "https://")
      .replace("ws://", "http://");
    const roomService = new RoomServiceClient(httpUrl || "", apiKey, apiSecret);

    const rooms = await roomService.listRooms();

    const result = rooms
      .map((r) => {
        let hasPassword = false;
        if (r.metadata) {
          try {
            hasPassword = Boolean(
              (JSON.parse(r.metadata) as RoomMetadata).passwordHash,
            );
          } catch {
            hasPassword = false;
          }
        }
        return {
          name: r.name,
          numParticipants: r.numParticipants,
          hasPassword,
        };
      })
      .sort((a, b) => b.numParticipants - a.numParticipants);

    return NextResponse.json({ rooms: result });
  } catch (error) {
    return NextResponse.json(
      { error: "Oda listesi alınamadı." },
      { status: 500 },
    );
  }
}

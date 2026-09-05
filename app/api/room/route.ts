import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";
import { createHash } from "crypto";
import { getClientIp, isRateLimited } from "@/lib/rateLimit";
import { isKnownOwner, recordIdentityIp } from "@/lib/identityGuard";

const MAX_PARTICIPANTS = Number(process.env.NEXT_PUBLIC_MAX_PARTICIPANTS) || 5;

function hashPassword(password: string): string {
  return createHash("sha256").update(password).digest("hex");
}

interface RoomMetadata {
  passwordHash?: string;
}

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Çok fazla istek gönderildi. Lütfen biraz bekleyin." },
        { status: 429 },
      );
    }

    const { searchParams } = new URL(req.url);
    const room = searchParams.get("room") || "default-room";
    const username =
      searchParams.get("username") ||
      `guest-${Math.floor(Math.random() * 100)}`;
    const passwordInput = searchParams.get("password") || "";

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

    try {
      const existingRooms = await roomService.listRooms([room]);
      const existingRoom = existingRooms[0];

      let metadata: RoomMetadata = {};
      if (existingRoom?.metadata) {
        try {
          metadata = JSON.parse(existingRoom.metadata);
        } catch {
          metadata = {};
        }
      }

      if (metadata.passwordHash) {
        if (
          !passwordInput ||
          hashPassword(passwordInput) !== metadata.passwordHash
        ) {
          return NextResponse.json(
            {
              error: "Bu oda şifre korumalı. Devam etmek için şifreyi girin.",
              requiresPassword: true,
            },
            { status: 401 },
          );
        }
      } else if (!existingRoom && passwordInput) {
        await roomService.createRoom({
          name: room,
          maxParticipants: MAX_PARTICIPANTS,
          metadata: JSON.stringify({
            passwordHash: hashPassword(passwordInput),
          } satisfies RoomMetadata),
        });
      }
    } catch {}

    try {
      const participants = await roomService.listParticipants(room);

      const staleParticipant = participants.find(
        (p) => p.identity.toLowerCase() === username.trim().toLowerCase(),
      );
      if (staleParticipant) {
        if (!isKnownOwner(room, username, ip)) {
          return NextResponse.json(
            {
              error: `"${username}" ismi bu odada zaten kullanılıyor. Lütfen başka bir isim deneyin.`,
            },
            { status: 409 },
          );
        }
      }

      const effectiveCount = participants.filter(
        (p) => p.sid !== staleParticipant?.sid,
      ).length;
      if (effectiveCount >= MAX_PARTICIPANTS) {
        return NextResponse.json(
          {
            error: `Bu oda maalesef dolu! (Maksimum ${MAX_PARTICIPANTS} kişi)`,
          },
          { status: 403 },
        );
      }
    } catch {}

    recordIdentityIp(room, username.trim(), ip);

    const at = new AccessToken(apiKey, apiSecret, {
      identity: username.trim(),
      ttl: "24h",
    });

    at.addGrant({
      roomJoin: true,
      room: room,
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
      hidden: false,
    });

    return NextResponse.json({ token: await at.toJwt(), room });
  } catch (error) {
    return NextResponse.json(
      { error: "Token oluşturulamadı." },
      { status: 500 },
    );
  }
}

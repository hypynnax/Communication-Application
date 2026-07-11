import { AccessToken } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    // URL'den dinamik oda adı ve kullanıcı adını çekiyoruz
    const { searchParams } = new URL(req.url);
    const room = searchParams.get("room") || "varsayilan-oda";
    const username =
      searchParams.get("username") ||
      `misafir-${Math.floor(Math.random() * 100)}`;

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "LiveKit API anahtarları eksik!" },
        { status: 500 },
      );
    }

    // Tokenı kullanıcının yazdığı isimle oluşturuyoruz
    const at = new AccessToken(apiKey, apiSecret, {
      identity: username,
      ttl: "60m", // 1 saat boyunca odada kalabilirler
    });

    at.addGrant({
      roomJoin: true,
      room: room, // Kullanıcının girmek istediği oda adı
      canPublish: true,
      canPublishData: true,
      canSubscribe: true,
    });

    return NextResponse.json({ token: await at.toJwt(), room });
  } catch (error) {
    console.error("API Rota Hatası:", error);
    return NextResponse.json(
      { error: "Token oluşturulamadı." },
      { status: 500 },
    );
  }
}

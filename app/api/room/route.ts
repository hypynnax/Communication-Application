import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const room = searchParams.get("room") || "default-room";
    const username =
      searchParams.get("username") ||
      `guest-${Math.floor(Math.random() * 100)}`;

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
      // Aktif odadaki katılımcıları listele
      const participants = await roomService.listParticipants(room);

      // 1. KONTROL: Oda Dolu mu? (Maksimum 5 Kişi)
      if (participants.length >= 5) {
        return NextResponse.json(
          { error: "Bu oda maalesef dolu! (Maksimum 5 kişi)" },
          { status: 403 },
        );
      }

      // 2. KONTROL: Bu isimde biri içeride zaten var mı?
      // Gelen username ile içerideki participant identity'lerini karşılaştırıyoruz
      const isNameTaken = participants.some(
        (p) => p.identity.toLowerCase() === username.trim().toLowerCase(),
      );

      if (isNameTaken) {
        return NextResponse.json(
          {
            error: `"${username}" ismi bu odada zaten kullanılıyor. Lütfen lobiye dönüp isminizi değiştirin!`,
          },
          { status: 409 }, // 409 Conflict (Çakışma) kodu en doğrusudur
        );
      }
    } catch (roomError: any) {
      // Oda henüz kurulmadıysa (ilk giren kişiyse) hata yutulur, devam edilir.
      console.log("Oda henüz aktif değil, sorun yok.");
    }

    // Kontrollerden geçtiyse Token oluştur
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
    console.error("API Rota Hatası:", error);
    return NextResponse.json(
      { error: "Token oluşturulamadı." },
      { status: 500 },
    );
  }
}

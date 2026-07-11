"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Volume2, Sparkles } from "lucide-react";
import Navbar from "@/components/Base/Navbar";
import Footer from "@/components/Base/Footer";

export default function LobbyPage() {
  const [username, setUsername] = useState("");
  const [roomName, setRoomName] = useState("");
  const router = useRouter();

  // Oda adı input alanına odaklanabilmek için ref oluşturuyoruz
  const roomNameInputRef = useRef<HTMLInputElement>(null);

  // Tarayıcı hafızasından kayıtlı kullanıcı adını yükle
  useEffect(() => {
    const savedUsername = localStorage.getItem("voice_room_username");
    const savedRoomName = localStorage.getItem("voice_room_name");

    if (savedUsername) setUsername(savedUsername);
    if (savedRoomName) setRoomName(savedRoomName);
  }, []);

  const handleJoin = () => {
    if (!username.trim() || !roomName.trim()) {
      alert("Lütfen adınızı ve girmek istediğiniz oda adını yazın!");
      return;
    }

    // Kullanıcı adını ve oda adını kaydet
    localStorage.setItem("voice_room_username", username.trim());
    localStorage.setItem("voice_room_name", roomName.trim());

    // Dinamik odaya yönlendir
    router.push(`/room/${encodeURIComponent(roomName.trim())}`);
  };

  // İsim alanında Enter tuşuna basıldığında tetiklenecek fonksiyon
  const handleUsernameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault(); // Varsayılan form submit davranışını engelle
      roomNameInputRef.current?.focus(); // Oda adı alanına odaklan (Zıpla)
    }
  };

  // Oda adı alanında Enter tuşuna basıldığında tetiklenecek fonksiyon
  const handleRoomNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleJoin(); // Direkt odaya gir
    }
  };

  return (
    <>
      <Navbar />
      <div className="w-full h-[calc(100vh-238px)] flex justify-center items-center p-4">
        <div className="max-w-md w-full bg-gray-900/60 backdrop-blur-md border border-gray-800 p-8 rounded-3xl shadow-2xl text-center space-y-6">
          <div className="mx-auto w-16 h-16 bg-blue-500/10 rounded-2xl flex items-center justify-center text-blue-400">
            <Sparkles className="w-8 h-8" />
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Sesli Odalar
            </h1>
            <p className="text-gray-400 text-sm">
              Adını yaz, bir oda ismi belirle veya arkadaşının odasının adını
              girerek anında konuşmaya başla.
            </p>
          </div>

          <div className="space-y-3 text-left">
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1">
                Adınız / Rumuz
              </label>
              <input
                type="text"
                placeholder="NICKNAME"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={handleUsernameKeyDown}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1">
                Oda Adı (Arkadaşlarınla aynı adı girin)
              </label>
              <input
                ref={roomNameInputRef}
                type="text"
                placeholder="KANAL ADI"
                value={roomName}
                onChange={(e) =>
                  setRoomName(
                    e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""),
                  )
                }
                onKeyDown={handleRoomNameKeyDown}
                className="w-full bg-gray-950 border border-gray-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500 text-sm"
              />
            </div>
          </div>

          <button
            onClick={handleJoin}
            className="w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-4 px-6 rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/20 flex items-center justify-center gap-3 cursor-pointer"
          >
            <Volume2 className="w-5 h-5" />
            Odaya İlerle
          </button>
        </div>
      </div>
      <Footer />
    </>
  );
}

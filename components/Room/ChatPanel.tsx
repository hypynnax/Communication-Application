"use client";
import { useEffect, useRef, useState } from "react";
import type { ReceivedChatMessage } from "@livekit/components-react";
import { Send, X } from "lucide-react";

export default function ChatPanel({
  open,
  onClose,
  chatMessages,
  send,
  isSending,
}: {
  open: boolean;
  onClose: () => void;
  chatMessages: ReceivedChatMessage[];
  send: (message: string) => Promise<unknown>;
  isSending: boolean;
}) {
  const [text, setText] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [chatMessages.length]);

  if (!open) return null;

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    send(trimmed).catch(() => {});
    setText("");
  };

  return (
    <div className="fixed bottom-15 right-4 z-[85] w-[calc(100%-2rem)] max-w-xs sm:max-w-sm flex flex-col h-96 bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-gray-800 shrink-0">
        <span className="text-sm font-semibold text-gray-200">Sohbet</span>
        <button
          onClick={onClose}
          className="p-1 rounded-full hover:bg-gray-800 text-gray-400 hover:text-white cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
      <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-2 space-y-2">
        {chatMessages.length === 0 && (
          <p className="text-xs text-gray-600 text-center pt-6">
            Henüz mesaj yok.
          </p>
        )}
        {chatMessages.map((m) => (
          <div key={m.id} className="text-sm leading-snug">
            <span className="font-semibold text-blue-400">
              {m.from?.identity ?? "?"}:{" "}
            </span>
            <span className="text-gray-200 break-words">{m.message}</span>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-2 p-2 border-t border-gray-800 shrink-0">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          placeholder="Mesaj yaz..."
          maxLength={500}
          className="flex-1 bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
        />
        <button
          onClick={handleSend}
          disabled={isSending || !text.trim()}
          className="p-2 rounded-lg bg-blue-500 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed text-white cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

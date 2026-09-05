"use client";
import { motion } from "framer-motion";
import { Mic, Radio } from "lucide-react";

interface ModeSwitchProps {
  mode: "normal" | "telsiz";
  onChange: (mode: "normal" | "telsiz") => void;
}

const OPTIONS = [
  {
    key: "normal" as const,
    label: "Normal Mod",
    icon: Mic,
    activeClass: "text-white",
  },
  {
    key: "telsiz" as const,
    label: "Telsiz (PTT)",
    icon: Radio,
    activeClass: "text-black",
  },
];

export default function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  return (
    <div className="relative flex bg-gray-950 p-1 rounded-xl border border-gray-800 text-xs">
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.key;
        return (
          <button
            key={opt.key}
            onClick={() => onChange(opt.key)}
            className={`relative z-10 flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-medium transition-colors duration-200 cursor-pointer ${
              active ? opt.activeClass : "text-gray-400 hover:text-gray-200"
            }`}
          >
            {active && (
              <motion.div
                layoutId="mode-switch-indicator"
                className={`absolute inset-0 -z-10 rounded-lg ${
                  opt.key === "normal" ? "bg-blue-500" : "bg-emerald-500"
                }`}
                transition={{ type: "spring", stiffness: 500, damping: 35 }}
              />
            )}
            <Icon className="w-3 h-3" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

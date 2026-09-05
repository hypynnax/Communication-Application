"use client";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";

interface DeviceSelectOption {
  value: string;
  label: string;
}

export default function DeviceSelect({
  value,
  onValueChange,
  options,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: DeviceSelectOption[];
}) {
  return (
    <Select.Root
      value={value}
      onValueChange={(v) => onValueChange(v as string)}
      items={options}
    >
      <Select.Trigger className="w-full flex items-center justify-between gap-2 bg-gray-900 border border-gray-800 rounded-xl pl-3 pr-2.5 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500 data-[popup-open]:border-blue-500 cursor-pointer transition-colors">
        <Select.Value className="truncate text-left" />
        <Select.Icon className="shrink-0 text-gray-500">
          <ChevronDown className="w-4 h-4" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="z-[110] outline-none" sideOffset={6}>
          <Select.Popup className="w-[var(--anchor-width)] max-h-64 overflow-y-auto bg-gray-900 border border-gray-800 rounded-xl shadow-2xl p-1 outline-none animate-in fade-in zoom-in-95 duration-150">
            {options.map((opt) => (
              <Select.Item
                key={opt.value}
                value={opt.value}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm text-gray-200 cursor-pointer outline-none data-[highlighted]:bg-gray-800"
              >
                <Select.ItemText className="truncate">
                  {opt.label}
                </Select.ItemText>
                <Select.ItemIndicator className="shrink-0 text-blue-400">
                  <Check className="w-3.5 h-3.5" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

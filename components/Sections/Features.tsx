import type { LucideIcon } from "lucide-react";
import {
  Gauge,
  Radio,
  Lock,
  MessageSquare,
  ScreenShare,
  Clapperboard,
  Gamepad2,
  Wifi,
} from "lucide-react";
import Section from "@/components/Common/Section";
import Heading from "@/components/Common/Heading";

interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
}

const FEATURES: Feature[] = [
  {
    icon: Gauge,
    title: "Bant Genişliği Öncelikli",
    description:
      "Sesin bit hızını sen seçersin (12-48 kbps). Sessizlikte hiç veri gönderilmez; oyununun pingini bloke etmez.",
  },
  {
    icon: Radio,
    title: "Telsiz (PTT) Modu",
    description:
      "Basılı tutarak konuş, bıraktığında otomatik sussun. İstersen tuşunu kendin seçersin.",
  },
  {
    icon: Gamepad2,
    title: "Oyun İçi Medya Tuşu",
    description:
      "Tarayıcı arka planda olsa bile klavyenin Oynat/Duraklat tuşuyla mikrofonu aç/kapat - ekstra program yok.",
  },
  {
    icon: Lock,
    title: "Şifreli Odalar",
    description:
      "İstersen odana bir şifre koy, sadece bildiği kişiler katılsın.",
  },
  {
    icon: MessageSquare,
    title: "Metin Sohbeti",
    description:
      "Sesin yanında hafif bir yazışma paneli; sadece mesaj gönderildiğinde veri kullanır.",
  },
  {
    icon: ScreenShare,
    title: "Ekran & Kamera Paylaşımı",
    description:
      "İstediğinde aç, kimse zorlamaz. Düşük bit hızıyla bağlantını yormadan paylaş.",
  },
  {
    icon: Clapperboard,
    title: "Birlikte Video İzle",
    description:
      "YouTube ya da bir video linkini yapıştır, herkes senkronize izlesin.",
  },
  {
    icon: Wifi,
    title: "Anlık Bağlantı Durumu",
    description:
      "Kimin sinyali zayıf, kim yeniden bağlanıyor - her zaman görünür.",
  },
];

export default function Features() {
  return (
    <Section>
      <Heading
        title="Arkadaşların için tasarlandı"
        description="Discord Türkiye'de kapanınca, Steam sesli kanalı yetmeyince yapıldı. Sadece ihtiyacın olanlar, gereksiz hiçbir şey yok."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-200 hover:border-white/20 hover:bg-white/[0.05]"
          >
            <div className="mb-4 flex w-10 h-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400">
              <feature.icon className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-white">{feature.title}</h3>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}

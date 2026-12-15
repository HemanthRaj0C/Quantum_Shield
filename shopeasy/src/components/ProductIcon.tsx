import { Headphones, Keyboard, Volume2, Watch } from "lucide-react";

const ICONS = { headphones: Headphones, smartwatch: Watch, speaker: Volume2, keyboard: Keyboard };

export default function ProductIcon({ id, size }: { id: string; size: number }) {
  const Icon = ICONS[id as keyof typeof ICONS] ?? Headphones;
  return <Icon size={size} strokeWidth={1.25} aria-hidden />;
}

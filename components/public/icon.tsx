import {
  BellRing,
  Briefcase,
  Calculator,
  CalendarClock,
  ClipboardList,
  Code,
  Cpu,
  Database,
  FileText,
  FolderOpen,
  Globe,
  Headset,
  Image,
  Keyboard,
  Layers,
  MessagesSquare,
  Monitor,
  Receipt,
  Sparkles,
  Tag,
  Tags,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// Icons you can pick for categories and services (stored by name in the database).
// To add one: import it from lucide-react and add it to this list.
// Browse names at https://lucide.dev/icons
export const ICONS: Record<string, LucideIcon> = {
  BellRing,
  Briefcase,
  Calculator,
  CalendarClock,
  ClipboardList,
  Code,
  Cpu,
  Database,
  FileText,
  FolderOpen,
  Globe,
  Headset,
  Image,
  Keyboard,
  Layers,
  MessagesSquare,
  Monitor,
  Receipt,
  Sparkles,
  Tag,
  Tags,
  UserRound,
  Wrench,
};

export function Icon({ name, className }: { name: string; className?: string }) {
  const Component = ICONS[name] ?? Sparkles; // fallback if the name is unknown
  return <Component className={className} aria-hidden />;
}

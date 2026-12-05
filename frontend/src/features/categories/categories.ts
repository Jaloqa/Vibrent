import { Dices, Dumbbell, Home, PartyPopper, Sparkles, Users, type LucideIcon } from "lucide-react";
import type { ActivityId } from "../../data/types";

export interface CategoryStyle {
  icon: LucideIcon;
  tint: string;
  text: string;
  dot: string;
  solid: string;
  photo: string;
}

export const CATEGORY_IDS = {
  parties: "019a9c40-0000-7000-8000-000000000001",
  houseParties: "019a9c40-0000-7000-8000-000000000002",
  boardGames: "019a9c40-0000-7000-8000-000000000003",
  outings: "019a9c40-0000-7000-8000-000000000004",
  sport: "019a9c40-0000-7000-8000-000000000005",
} as const;

export const SEEDED_CATEGORY_IDS: string[] = Object.values(CATEGORY_IDS);

const STYLES: Record<string, CategoryStyle> = {
  [CATEGORY_IDS.parties]: {
    icon: PartyPopper,
    tint: "bg-violet-100",
    text: "text-violet-900",
    dot: "bg-violet-500",
    solid: "#8b5cf6",
    photo: "/categories/imprezy.jpg",
  },
  [CATEGORY_IDS.houseParties]: {
    icon: Home,
    tint: "bg-amber-100",
    text: "text-amber-900",
    dot: "bg-amber-500",
    solid: "#f59e0b",
    photo: "/categories/domowki.jpg",
  },
  [CATEGORY_IDS.boardGames]: {
    icon: Dices,
    tint: "bg-sky-100",
    text: "text-sky-900",
    dot: "bg-sky-500",
    solid: "#0ea5e9",
    photo: "/categories/gry-planszowe.jpg",
  },
  [CATEGORY_IDS.outings]: {
    icon: Users,
    tint: "bg-rose-100",
    text: "text-rose-900",
    dot: "bg-rose-500",
    solid: "#f43f5e",
    photo: "/categories/wspolne-wyjscia.jpg",
  },
  [CATEGORY_IDS.sport]: {
    icon: Dumbbell,
    tint: "bg-emerald-100",
    text: "text-emerald-900",
    dot: "bg-emerald-500",
    solid: "#10b981",
    photo: "/categories/sport.jpg",
  },
};

const NEUTRAL: CategoryStyle = {
  icon: Sparkles,
  tint: "bg-slate-100",
  text: "text-slate-900",
  dot: "bg-slate-500",
  solid: "#64748b",
  photo: "/categories/wspolne-wyjscia.jpg",
};

const IDS_BY_NAME: Record<string, string> = {
  Imprezy: CATEGORY_IDS.parties,
  Domówki: CATEGORY_IDS.houseParties,
  "Gry planszowe": CATEGORY_IDS.boardGames,
  "Wspólne wyjścia": CATEGORY_IDS.outings,
  Sport: CATEGORY_IDS.sport,
};

const ACTIVITIES: Record<string, ActivityId> = {
  [CATEGORY_IDS.parties]: "impreza",
  [CATEGORY_IDS.houseParties]: "znajomi",
  [CATEGORY_IDS.boardGames]: "gaming",
  [CATEGORY_IDS.outings]: "miasto",
  [CATEGORY_IDS.sport]: "bieganie",
};

export function categoryStyle(id: string | null | undefined, name?: string): CategoryStyle {
  const key = id && STYLES[id] ? id : name ? IDS_BY_NAME[name] : undefined;
  return (key && STYLES[key]) || NEUTRAL;
}

export function categoryActivity(id: string | null | undefined, name?: string): ActivityId {
  const key = id && ACTIVITIES[id] ? id : name ? IDS_BY_NAME[name] : undefined;
  return (key && ACTIVITIES[key]) || "wspolny-czas";
}

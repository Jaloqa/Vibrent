import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from "react";
import { DEMO_MEETINGS, DEMO_USERS, VENUES } from "./data/demo";
import type {
  Meeting,
  Message,
  Report,
  ReportKind,
  TravelMode,
  User,
  UserLocation,
  Venue,
} from "./data/types";
import { straightDistance } from "./lib/eta";

export interface State {
  now: number;
  currentUserId: string | null;
  users: User[];
  meetings: Meeting[];
  messages: Message[];
  reports: Report[];
  blocked: Record<string, string[]>;
  mapError: boolean;
}

const STORAGE_KEY = "vibrent-demo-v5";

export interface AccountSnapshot {
  id: string;
  name: string;
  photo: string;
  city?: string | null;
  bio?: string | null;
  email: string;
}

function accountUser(account: AccountSnapshot, existing?: User): User {
  if (existing)
    return {
      ...existing,
      name: account.name,
      photo: account.photo,
      bio: account.bio ?? existing.bio,
      email: account.email,
    };
  return {
    id: account.id,
    name: account.name,
    birthYear: 0,
    showAge: false,
    photo: account.photo,
    bio: account.bio ?? "",
    styles: [],
    interests: [],
    hobbies: [],
    favActivities: [],
    location: { mode: "manual", city: account.city ?? "Kraków", district: "", x: 0, y: 0 },
    travelMode: "walk",
    email: account.email,
  };
}

export const initialState = (): State => ({
  now: 0,
  currentUserId: null,
  users: structuredClone(DEMO_USERS),
  meetings: structuredClone(DEMO_MEETINGS),
  messages: [],
  reports: [],
  blocked: {},
  mapError: false,
});

export type Action =
  | { type: "sync_account"; account: AccountSnapshot | null }
  | { type: "update_profile"; patch: Partial<User> }
  | { type: "set_location"; location: UserLocation }
  | { type: "update_position"; location: UserLocation }
  | { type: "set_travel_mode"; mode: TravelMode }
  | { type: "set_map_error"; value: boolean }
  | { type: "reset" }
  | { type: "chat_message"; eventId: string; text: string; id: string }
  | {
      type: "report";
      kind: ReportKind;
      meetingId?: string;
      targetId?: string;
      reason: string;
      id: string;
    }
  | { type: "block"; targetId: string };

let counter = 0;
export const uid = (p: string) => `${p}_${Date.now().toString(36)}${(counter++).toString(36)}`;

function updateMe(s: State, patch: Partial<User>): State {
  return { ...s, users: s.users.map((u) => (u.id === s.currentUserId ? { ...u, ...patch } : u)) };
}

export function reducer(s: State, a: Action): State {
  const me = s.currentUserId;
  switch (a.type) {
    case "sync_account": {
      if (!a.account) return { ...s, currentUserId: null };
      const account = a.account;
      const existing = s.users.find((u) => u.id === account.id);
      const user = accountUser(account, existing);
      return {
        ...s,
        currentUserId: account.id,
        users: existing ? s.users.map((u) => (u.id === user.id ? user : u)) : [...s.users, user],
      };
    }
    case "update_profile":
      return updateMe(s, a.patch);
    case "set_location":
    case "update_position":
      return updateMe(s, { location: a.location });
    case "set_travel_mode":
      return updateMe(s, { travelMode: a.mode });
    case "set_map_error":
      return { ...s, mapError: a.value };
    case "reset":
      return {
        ...initialState(),
        currentUserId: s.currentUserId,
        users: [...initialState().users, ...s.users.filter((u) => u.id === me)],
      };
    case "chat_message":
      return me
        ? {
            ...s,
            messages: [
              ...s.messages,
              { id: a.id, meetingId: a.eventId, fromId: me, text: a.text, at: Date.now() },
            ],
          }
        : s;
    case "report":
      return me
        ? {
            ...s,
            reports: [
              ...s.reports,
              {
                id: a.id,
                kind: a.kind,
                meetingId: a.meetingId,
                reporterId: me,
                targetId: a.targetId,
                reason: a.reason,
                at: Date.now(),
                status: "under_review",
              },
            ],
          }
        : s;
    case "block":
      return me
        ? {
            ...s,
            blocked: { ...s.blocked, [me]: [...new Set([...(s.blocked[me] ?? []), a.targetId])] },
          }
        : s;
  }
}

interface Ctx {
  state: State;
  dispatch: (a: Action) => void;
}

const StoreContext = createContext<Ctx | null>(null);

function load(): State {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...initialState(), ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    return initialState();
  }
  return initialState();
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      return;
    }
  }, [state]);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("StoreProvider missing");
  return ctx;
}

export const venueById = (id: string): Venue => VENUES.find((v) => v.id === id) ?? VENUES[0];
export const venueOf = (m: Pick<Meeting, "venueId" | "customVenue">): Venue =>
  m.customVenue ?? venueById(m.venueId);
export const findUser = (s: State, id?: string | null) => s.users.find((u) => u.id === id);

export function useMe(): User | undefined {
  const { state } = useStore();
  return findUser(state, state.currentUserId);
}

export const commonInterests = (a?: User, b?: User) =>
  a && b ? a.interests.filter((i) => b.interests.includes(i)) : [];

export function distanceTo(me: User, venue: Venue): number | null {
  if (me.location.city !== venue.city) return null;
  return straightDistance(me.location, venue);
}

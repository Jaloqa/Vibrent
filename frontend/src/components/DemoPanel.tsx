import { FlaskConical, Home, LogIn, Map, MapPinOff, Palette, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../features/auth/AuthProvider";
import { DEMO_LOGINS, DEMO_PASSWORD } from "../features/demo/accounts";
import { navigate } from "../lib/router";
import { problemMessage } from "../shared/api/problems";
import { useMe, useStore } from "../store";
import { Button, cx, SectionLabel, Sheet, useToast } from "./ui";

export function DemoPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const { profile, login } = useAuth();
  const me = useMe();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const switchTo = async (email: string) => {
    setBusy(email);
    try {
      const account = await login(email, DEMO_PASSWORD);
      onClose();
      navigate("/app");
      toast(`Jesteś teraz: ${account.displayName}`, { tone: "success" });
    } catch (error) {
      toast(problemMessage(error), {
        tone: "error",
        sub: "Konta demo tworzy skrypt seedujący (npm run seed).",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Panel demonstracyjny" wide>
      <p className="text-sm leading-relaxed text-ink-600">
        Konta, wydarzenia i zgłoszenia pochodzą z API. Lokalizacja, mapa, czat i oceny są symulowane
        w przeglądarce.
      </p>

      <SectionLabel className="mt-5">Konta demonstracyjne (hasło {DEMO_PASSWORD})</SectionLabel>
      <ul className="mt-2 grid gap-2 sm:grid-cols-2">
        {DEMO_LOGINS.map((a) => {
          const active = profile?.email === a.email;
          return (
            <li key={a.key}>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void switchTo(a.email)}
                aria-current={active || undefined}
                className={cx(
                  "flex min-h-16 w-full items-center gap-3 rounded-2xl p-3 text-left ring-1 transition disabled:opacity-60",
                  active
                    ? "bg-brand-50 ring-2 ring-brand-600"
                    : "bg-white ring-ink-200 hover:ring-ink-300",
                )}
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-ink-100">
                  <LogIn className="size-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{a.displayName}</span>
                  <span className="block text-xs leading-snug text-ink-600">{a.scenario}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <SectionLabel className="mt-6">Symulacje</SectionLabel>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {me && me.location.mode === "gps" && (
          <Button
            variant="secondary"
            size="sm"
            icon={<MapPinOff className="size-4" />}
            onClick={() => {
              dispatch({
                type: "update_position",
                location: { ...me.location, mode: "manual", updatedAt: undefined },
              });
              onClose();
            }}
          >
            Symuluj utratę dostępu do lokalizacji
          </Button>
        )}
        <Button
          variant={state.mapError ? "dark" : "secondary"}
          size="sm"
          aria-pressed={state.mapError}
          icon={<Map className="size-4" />}
          onClick={() => dispatch({ type: "set_map_error", value: !state.mapError })}
        >
          {state.mapError ? "Przywróć mapę" : "Symuluj błąd mapy"}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          icon={<RotateCcw className="size-4" />}
          onClick={() => {
            dispatch({ type: "reset" });
            onClose();
            toast("Wyczyszczono lokalne dane demonstracyjne", { tone: "success" });
          }}
        >
          Wyczyść lokalne dane demo
        </Button>
      </div>

      <SectionLabel className="mt-6">Widoki</SectionLabel>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          icon={<Home className="size-4" />}
          onClick={() => (onClose(), navigate("/"))}
        >
          Landing page
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<Palette className="size-4" />}
          onClick={() => (onClose(), navigate("/ds"))}
        >
          Design system
        </Button>
        <Button
          variant="ghost"
          size="sm"
          icon={<FlaskConical className="size-4" />}
          onClick={() => (onClose(), navigate("/start"))}
        >
          Onboarding
        </Button>
      </div>
    </Sheet>
  );
}

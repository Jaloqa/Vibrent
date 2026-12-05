import { Eye, EyeOff, LogIn } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button, Field, Logo, Notice, TextInput } from "../../components/ui";
import { navigate } from "../../lib/router";
import { problemMessage } from "../../shared/api/problems";
import { useAuth } from "./AuthProvider";

export function SignIn() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Podaj e-mail i hasło.");
      return;
    }
    setBusy(true);
    setError(undefined);
    try {
      await login(email.trim(), password);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(problemMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-paper">
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 pb-6">
        <header className="flex min-h-16 items-center">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="rounded-xl"
            aria-label="Wróć na stronę główną"
          >
            <Logo compact />
          </button>
        </header>
        <main className="flex-1 pt-8 animate-fade-up">
          <h1 className="text-[2rem] font-extrabold leading-tight">Zaloguj się</h1>
          <p className="mt-1 text-[0.9375rem] text-ink-600">Miło Cię znowu widzieć.</p>
          <form className="mt-6 flex flex-col gap-5" onSubmit={submit} noValidate>
            <Field id="si-email" label="E-mail">
              <TextInput
                id="si-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(x) => setEmail(x.target.value)}
                placeholder="ty@przyklad.pl"
              />
            </Field>
            <Field id="si-pw" label="Hasło">
              <div className="relative">
                <TextInput
                  id="si-pw"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(x) => setPassword(x.target.value)}
                  className="pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-700 hover:bg-ink-100"
                  aria-label={showPassword ? "Ukryj hasło" : "Pokaż hasło"}
                >
                  {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
                </button>
              </div>
            </Field>
            {error && (
              <div role="alert">
                <Notice tone="danger">{error}</Notice>
              </div>
            )}
            <Button
              type="submit"
              block
              size="lg"
              disabled={busy}
              icon={<LogIn className="size-5" />}
            >
              {busy ? "Logowanie…" : "Zaloguj się"}
            </Button>
            <Button variant="ghost" block onClick={() => navigate("/start")}>
              Nie masz konta? Załóż je
            </Button>
          </form>
        </main>
      </div>
    </div>
  );
}

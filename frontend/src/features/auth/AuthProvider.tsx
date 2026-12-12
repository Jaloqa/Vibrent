import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { api, configureAuth, unwrap, type Schemas } from "../../shared/api/client";
import { stopRealtime } from "../../shared/realtime/connection";
import { profileLoadFailure } from "./outcome";
import { clearToken, readStoredToken, readToken, writeToken } from "./session";

export type AuthStatus = "loading" | "anonymous" | "authenticated" | "unavailable";

interface AuthContextValue {
  status: AuthStatus;
  profile?: Schemas["Profile"];
  login(email: string, password: string): Promise<Schemas["Profile"]>;
  register(input: Schemas["RegisterRequest"]): Promise<Schemas["Profile"]>;
  logout(): void;
  refreshProfile(): Promise<void>;
  setProfile(profile: Schemas["Profile"]): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthState {
  status: AuthStatus;
  profile?: Schemas["Profile"];
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(() => ({
    status: readToken() ? "loading" : "anonymous",
  }));
  const signOutRef = useRef(() => {});
  signOutRef.current = () => {
    clearToken();
    void stopRealtime();
    setState({ status: "anonymous" });
  };

  useState(() =>
    configureAuth({ getToken: readStoredToken, onUnauthorized: () => signOutRef.current() }),
  );

  const refreshProfile = useCallback(async () => {
    if (!readToken()) {
      signOutRef.current();
      return;
    }
    try {
      const profile = await unwrap(api.GET("/users/me"));
      setState({ status: "authenticated", profile });
    } catch (error) {
      if (profileLoadFailure(error) === "anonymous") signOutRef.current();
      else setState((s) => ({ ...s, status: "unavailable" }));
    }
  }, []);

  useEffect(() => {
    if (state.status === "loading") void refreshProfile();
  }, [state.status, refreshProfile]);

  const startSession = useCallback(async (auth: Schemas["AuthResponse"]) => {
    writeToken(auth.accessToken, auth.expiresAt);
    const profile = await unwrap(api.GET("/users/me"));
    setState({ status: "authenticated", profile });
    return profile;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      login: async (email, password) =>
        startSession(await unwrap(api.POST("/auth/login", { body: { email, password } }))),
      register: async (input) =>
        startSession(await unwrap(api.POST("/auth/register", { body: input }))),
      logout: () => signOutRef.current(),
      refreshProfile,
      setProfile: (profile) => setState({ status: "authenticated", profile }),
    }),
    [state, startSession, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("AuthProvider missing");
  return ctx;
}

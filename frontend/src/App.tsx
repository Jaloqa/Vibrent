import { WifiOff } from "lucide-react";
import { useEffect } from "react";
import { LocationGate } from "./components/Location";
import { AppShell } from "./components/Shell";
import { Button, EmptyState, ToastProvider } from "./components/ui";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider";
import { SignIn } from "./features/auth/SignIn";
import { ApiError } from "./shared/api/client";
import { mediaUrl } from "./shared/api/media";
import { problemMessage } from "./shared/api/problems";
import { match, Redirect, useRoute } from "./lib/router";
import { findUser, StoreProvider, useStore } from "./store";
import { Chat } from "./screens/Chat";
import { Create } from "./screens/Create";
import { DesignSystem } from "./screens/DesignSystem";
import { Discover } from "./screens/Discover";
import { Finished } from "./screens/Finished";
import { Landing } from "./screens/Landing";
import { Match } from "./screens/Match";
import { MeetingDetails } from "./screens/MeetingDetails";
import { MeetingMap } from "./screens/MeetingMap";
import { MyMeetings } from "./screens/MyMeetings";
import { Notifications } from "./screens/Notifications";
import { Onboarding } from "./screens/Onboarding";
import { Organizer } from "./screens/Organizer";
import { OwnProfile, ProfileEdit, UserProfile } from "./screens/Profile";

function useAccountSync() {
  const { status, profile } = useAuth();
  const { dispatch } = useStore();
  useEffect(() => {
    if (status === "authenticated" && profile)
      dispatch({
        type: "sync_account",
        account: {
          id: profile.id,
          name: profile.displayName,
          photo: mediaUrl(profile.avatarUrl) ?? "",
          city: profile.city,
          bio: profile.bio,
          email: profile.email,
        },
      });
    else if (status === "anonymous") dispatch({ type: "sync_account", account: null });
  }, [status, profile, dispatch]);
}

function Routes() {
  const path = useRoute();
  const { state } = useStore();
  const auth = useAuth();
  useAccountSync();
  const me = auth.status === "authenticated" ? state.currentUserId : null;

  // Pokaż ekran dopasowania, gdy użytkownik ma nowy, jeszcze nieobejrzany match
  const unseen = me
    ? state.meetings.find(
        (m) =>
          m.status === "matched" &&
          (m.participantId === me || m.organizerId === me) &&
          !m.matchSeenBy.includes(me),
      )
    : undefined;
  useEffect(() => {
    if (unseen && path.startsWith("/app") && !path.startsWith("/app/match"))
      window.location.hash = `/app/match/${unseen.id}`;
  }, [unseen, path]);

  useEffect(() => {
    document.title = path.startsWith("/app")
      ? "Vibrent.pl – odkrywaj spotkania"
      : "Vibrent.pl — spontaniczne spotkania w Twojej okolicy";
  }, [path]);

  if (path === "/" || path === "") return <Landing />;
  if (path === "/start") return <Onboarding />;
  if (path === "/login")
    return auth.status === "authenticated" ? <Redirect to="/app" /> : <SignIn />;
  if (path === "/ds") return <DesignSystem />;
  if (!path.startsWith("/app")) return <Redirect to="/" />;
  if (auth.status === "loading") return <SessionLoading />;
  if (auth.status === "unavailable") return <ServerUnavailable onRetry={auth.refreshProfile} />;
  if (auth.status === "anonymous") return <Redirect to="/login" />;
  if (!me) return <SessionLoading />;
  // Lokalizacja jest wymagana – bez bieżącej pozycji aplikacja prosi o jej udostępnienie.
  if (findUser(state, me)?.location.mode !== "gps") return <LocationGate />;

  let p: Record<string, string> | null;
  let screen: React.ReactNode = null;
  let hideNav = false;
  if (path === "/app") screen = <Discover />;
  else if ((p = match("/app/meeting/:id", path)))
    ((screen = <MeetingDetails key={p.id} id={p.id} />), (hideNav = true));
  else if (path === "/app/create") ((screen = <Create />), (hideNav = true));
  else if ((p = match("/app/event/:id/edit", path)))
    ((screen = <Create key={p.id} editId={p.id} />), (hideNav = true));
  else if (path === "/app/meetings") screen = <MyMeetings />;
  else if ((p = match("/app/meetings/:tab", path))) screen = <MyMeetings tab={p.tab} />;
  else if ((p = match("/app/organize/:id", path))) screen = <Organizer id={p.id} />;
  else if ((p = match("/app/match/:id", path))) return <Match id={p.id} />;
  else if ((p = match("/app/map/:id", path)))
    ((screen = <MeetingMap id={p.id} />), (hideNav = true));
  else if ((p = match("/app/chat/:id", path))) ((screen = <Chat id={p.id} />), (hideNav = true));
  else if ((p = match("/app/finished/:id", path))) screen = <Finished id={p.id} />;
  else if (path === "/app/notifications") screen = <Notifications />;
  else if (path === "/app/profile") screen = <OwnProfile />;
  else if (path === "/app/profile/edit") ((screen = <ProfileEdit />), (hideNav = true));
  else if ((p = match("/app/user/:id", path))) screen = <UserProfile id={p.id} />;
  else return <Redirect to="/app" />;

  return (
    <AppShell path={path} hideNav={hideNav} key={me}>
      {screen}
    </AppShell>
  );
}

function SessionLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper" role="status">
      <span className="text-sm font-bold text-ink-600">Ładowanie…</span>
    </div>
  );
}

function ServerUnavailable({ onRetry }: { onRetry: () => Promise<void> }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-paper px-5">
      <EmptyState
        icon={<WifiOff className="size-9" aria-hidden />}
        title="Brak połączenia z serwerem"
        actions={<Button onClick={() => void onRetry().catch(() => {})}>Spróbuj ponownie</Button>}
      >
        {problemMessage(new ApiError({ kind: "network", status: 0 }))}
      </EmptyState>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <ToastProvider>
          <Routes />
        </ToastProvider>
      </StoreProvider>
    </AuthProvider>
  );
}

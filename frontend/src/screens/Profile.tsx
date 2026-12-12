import {
  Ban,
  Camera,
  Check,
  EyeOff,
  Flag,
  KeyRound,
  LocateFixed,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { INTERESTS, STYLE_GROUPS, STYLES } from "../data/catalog";
import { getUserProfile, saveAvatar, updateProfile } from "../features/profile/api";
import {
  MAX_FAVORITE_CATEGORIES,
  MAX_HOBBIES,
  MAX_INTERESTS,
  MAX_STYLES,
  MIN_AGE,
  ageFrom,
  commonInterests,
  ownProfileView,
  parseHobbies,
  userProfileView,
  type ProfileView,
} from "../features/profile/view";
import { useCategories } from "../features/categories/useCategories";
import { categoryStyle } from "../features/categories/categories";
import { invalidate, useQuery } from "../shared/api/useQuery";
import { blockUser, listBlocks, unblockUser } from "../features/moderation/api";
import { useUserRatings } from "../features/ratings/api";
import { ratingSummary } from "../features/ratings/format";
import { ChangePasswordForm } from "../features/profile/ChangePasswordForm";
import { IMAGE_TOO_LARGE, isImageTooLarge } from "../shared/api/images";
import type { Schemas } from "../shared/api/client";
import { mediaUrl } from "../shared/api/media";
import { fieldMessage, problemMessage } from "../shared/api/problems";
import { ReportSheet } from "../components/ReportSheet";
import { Page, TopBar } from "../components/Shell";
import {
  Avatar,
  Button,
  Chip,
  cx,
  EmptyState,
  Field,
  Modal,
  Notice,
  SectionLabel,
  TextArea,
  TextInput,
  useToast,
} from "../components/ui";
import { goBack, navigate, Redirect } from "../lib/router";
import { useMe } from "../store";
import { LocationSheet, fmtUpdated } from "../components/Location";
import { useAuth } from "../features/auth/AuthProvider";

function ProfileBody({
  user,
  viewerInterests,
  own,
  showAge = true,
  rating,
}: {
  user: ProfileView;
  viewerInterests?: string[];
  own?: boolean;
  showAge?: boolean;
  rating?: { average: number | null; count: number };
}) {
  const { categories } = useCategories();
  const common = own || !viewerInterests ? [] : commonInterests(viewerInterests, user.interests);
  const favorites = categories.filter((c) => user.favoriteCategoryIds.includes(c.id));
  return (
    <>
      <div className="flex flex-col items-center text-center lg:flex-row lg:items-end lg:gap-6 lg:text-left">
        <Avatar
          src={user.photo}
          alt={`Zdjęcie profilowe: ${user.name}`}
          size={132}
          className="ring-4 ring-white shadow-card"
        />
        <div className="mt-4 lg:mb-2">
          <h1 className="text-4xl font-extrabold">
            {user.name}
            {user.age !== null && <span className="font-bold text-ink-600">, {user.age}</span>}
          </h1>
          {own && user.age !== null && !showAge && (
            <p className="mt-1 text-[0.8125rem] font-semibold text-ink-600">
              Wiek widzisz tylko Ty
            </p>
          )}
          {user.city && (
            <p className="mt-1 flex items-center justify-center gap-1 text-[0.9375rem] font-semibold text-ink-700 lg:justify-start">
              <MapPin className="size-4" aria-hidden /> {user.city}
            </p>
          )}
          {rating && (
            <p className="mt-1 flex items-center justify-center gap-1 text-[0.9375rem] font-semibold text-ink-700 lg:justify-start">
              <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden />{" "}
              {ratingSummary(rating.average, rating.count)}
            </p>
          )}
        </div>
      </div>
      {common.length > 0 && (
        <div className="mt-6 rounded-3xl bg-brand-50 p-4 ring-1 ring-brand-200">
          <p className="flex items-center gap-1.5 text-sm font-extrabold text-brand-800">
            <Sparkles className="size-4" aria-hidden /> Wspólne zainteresowania: {common.length}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {common.map((i) => (
              <Chip key={i} tone="common" size="sm">
                {i}
              </Chip>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Section title="O mnie" className="lg:col-span-2">
          {user.bio ? (
            <p className="text-[1rem] leading-relaxed text-ink-900">{user.bio}</p>
          ) : (
            <p className="text-sm text-ink-600">Brak opisu</p>
          )}
        </Section>
        <Section title="Mój styl bycia">
          <TagList tags={user.styles} />
        </Section>
        <Section title="Zainteresowania">
          <TagList tags={user.interests} highlighted={common} />
        </Section>
        <Section title="Hobby">
          <TagList tags={user.hobbies} />
        </Section>
        {rating && rating.count > 0 && (
          <Section title="Opinie" className="lg:col-span-2">
            <Reviews userId={user.id} />
          </Section>
        )}
        <Section title="Ulubione kategorie">
          {favorites.length ? (
            <div className="flex flex-wrap gap-2">
              {favorites.map((c) => {
                const Icon = categoryStyle(c.id, c.name).icon;
                return (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1.5 text-[0.8125rem] font-bold ring-1 ring-ink-200"
                  >
                    <Icon className="size-4" aria-hidden /> {c.name}
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-ink-600">Brak</p>
          )}
        </Section>
      </div>
      <p className="mt-5 flex items-start gap-2 text-[0.8125rem] text-ink-600">
        <EyeOff className="mt-0.5 size-4 shrink-0" aria-hidden />{" "}
        {own
          ? "Inni widzą tylko informacje publiczne. Nigdy nie pokazujemy adresu e-mail, daty urodzenia ani bieżącej lokalizacji."
          : "Widzisz tylko informacje udostępnione publicznie. Adres i lokalizacja tej osoby są prywatne."}
      </p>
    </>
  );
}

function Reviews({ userId }: { userId: string }) {
  const { data } = useUserRatings(userId);
  if (!data) return <p className="text-sm text-ink-600">Ładowanie opinii…</p>;
  return (
    <ul className="flex flex-col gap-3">
      {data.items.map((r) => (
        <li key={r.id} className="flex gap-3">
          <Avatar src={mediaUrl(r.raterAvatarUrl) ?? ""} alt="" size={36} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">
              {r.raterName}{" "}
              <span className="font-semibold text-amber-600" aria-label={`${r.score} na 5`}>
                {"★".repeat(r.score)}
                <span className="text-ink-200">{"★".repeat(5 - r.score)}</span>
              </span>
            </p>
            <p className="text-[0.8125rem] text-ink-600">{r.eventTitle}</p>
            {r.comment && <p className="mt-1 text-sm text-ink-900">{r.comment}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function TagList({ tags, highlighted = [] }: { tags: string[]; highlighted?: string[] }) {
  if (!tags.length) return <p className="text-sm text-ink-600">Brak</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {tags.map((t) => (
        <li key={t}>
          <Chip size="sm" tone={highlighted.includes(t) ? "common" : "default"}>
            {t}
          </Chip>
        </li>
      ))}
    </ul>
  );
}

function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx("rounded-3xl bg-white p-5 ring-1 ring-ink-200", className)}>
      <SectionLabel className="mb-3">{title}</SectionLabel>
      {children}
    </section>
  );
}

function EmailNotificationsToggle({ profile }: { profile: Schemas["Profile"] }) {
  const { setProfile } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const change = async (emailNotifications: boolean) => {
    setBusy(true);
    try {
      setProfile(await updateProfile({ displayName: profile.displayName, emailNotifications }));
      toast(
        emailNotifications ? "Powiadomienia e-mail włączone" : "Powiadomienia e-mail wyłączone",
        {
          tone: "success",
        },
      );
    } catch (err) {
      toast(problemMessage(err), { tone: "error" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <label className="flex min-h-16 cursor-pointer items-center gap-3 px-5 py-3 hover:bg-paper">
      <Mail className="size-5 text-brand-600" aria-hidden />
      <span className="flex-1">
        <span className="block font-bold">Powiadomienia e-mail</span>
        <span className="block text-[0.8125rem] text-ink-600">
          Zgłoszenia, decyzje organizatorów, odwołania i przypomnienia na {profile.email}
        </span>
      </span>
      <input
        type="checkbox"
        checked={profile.emailNotifications}
        disabled={busy}
        onChange={(e) => void change(e.target.checked)}
        className="size-6 accent-brand-600"
      />
    </label>
  );
}

export function OwnProfile() {
  const me = useMe()!;
  const { logout, profile } = useAuth();
  const publicSelf = useQuery(profile ? `user:${profile.id}` : null, () =>
    getUserProfile(profile!.id),
  );
  const toast = useToast();
  const [locOpen, setLocOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [blocksOpen, setBlocksOpen] = useState(false);
  return (
    <Page className="pt-5 lg:pt-10">
      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="secondary"
          icon={<Pencil className="size-4" />}
          onClick={() => navigate("/app/profile/edit")}
        >
          Edytuj profil
        </Button>
      </div>
      {profile && (
        <ProfileBody
          user={ownProfileView(profile)}
          own
          showAge={profile.showAge}
          rating={
            publicSelf.data
              ? {
                  average: publicSelf.data.ratingAverage ?? null,
                  count: publicSelf.data.ratingCount,
                }
              : undefined
          }
        />
      )}
      <section className="mt-8">
        <SectionLabel>Ustawienia</SectionLabel>
        <div className="mt-2 divide-y divide-ink-100 overflow-hidden rounded-3xl bg-white ring-1 ring-ink-200">
          <button
            type="button"
            onClick={() => setLocOpen(true)}
            className="flex min-h-16 w-full items-center gap-3 px-5 text-left hover:bg-paper"
          >
            <LocateFixed className="size-5 text-brand-600" aria-hidden />
            <span className="flex-1">
              <span className="block font-bold">Lokalizacja</span>
              <span className="block text-[0.8125rem] text-ink-600">
                {me.location.city} · {fmtUpdated(me.location.updatedAt)}
              </span>
            </span>
          </button>
          {profile && <EmailNotificationsToggle profile={profile} />}
          <div className="flex min-h-16 items-center gap-3 px-5 py-3">
            <ShieldCheck className="size-5 text-emerald-700" aria-hidden />
            <span className="flex-1">
              <span className="block font-bold">Prywatność</span>
              <span className="block text-[0.8125rem] text-ink-600">
                E-mail ({profile?.email}) i dane kontaktowe nigdy nie są pokazywane innym.
              </span>
            </span>
          </div>
          {profile?.role === "Admin" && (
            <button
              type="button"
              onClick={() => navigate("/app/admin")}
              className="flex min-h-16 w-full items-center gap-3 px-5 text-left hover:bg-paper"
            >
              <ShieldCheck className="size-5 text-ink-950" aria-hidden />
              <span className="flex-1 font-bold">Panel administratora</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setBlocksOpen(true)}
            className="flex min-h-16 w-full items-center gap-3 px-5 text-left hover:bg-paper"
          >
            <Ban className="size-5 text-brand-600" aria-hidden />
            <span className="flex-1 font-bold">Zablokowani użytkownicy</span>
          </button>
          <button
            type="button"
            onClick={() => setPasswordOpen(true)}
            className="flex min-h-16 w-full items-center gap-3 px-5 text-left hover:bg-paper"
          >
            <KeyRound className="size-5 text-brand-600" aria-hidden />
            <span className="flex-1 font-bold">Zmień hasło</span>
          </button>
          <button
            type="button"
            onClick={() => {
              logout();
              navigate("/");
            }}
            className="flex min-h-16 w-full items-center gap-3 px-5 text-left text-red-700 hover:bg-red-50"
          >
            <LogOut className="size-5" aria-hidden /> <span className="font-bold">Wyloguj</span>
          </button>
        </div>
      </section>
      <LocationSheet open={locOpen} onClose={() => setLocOpen(false)} />
      <Modal open={blocksOpen} onClose={() => setBlocksOpen(false)} title="Zablokowani użytkownicy">
        {blocksOpen && <BlockedUsers />}
      </Modal>
      <Modal open={passwordOpen} onClose={() => setPasswordOpen(false)} title="Zmień hasło">
        <ChangePasswordForm
          onDone={() => {
            setPasswordOpen(false);
            toast("Hasło zostało zmienione", { tone: "success" });
          }}
        />
      </Modal>
    </Page>
  );
}

export function UserProfile({ id }: { id: string }) {
  const { profile } = useAuth();
  const toast = useToast();
  const { data, loading, error } = useQuery(`user:${id}`, () => getUserProfile(id));
  const [report, setReport] = useState(false);
  const [block, setBlock] = useState(false);
  const [blocking, setBlocking] = useState(false);
  if (profile?.id === id) return <Redirect to={"/app/profile"} />;
  if (!data) {
    if (loading) return <ProfileLoading />;
    return (
      <EmptyState icon={<Ban className="size-9" />} title="Profil niedostępny">
        {error ? problemMessage(error) : null}
      </EmptyState>
    );
  }
  const u = userProfileView(data);
  const confirmBlock = async () => {
    setBlocking(true);
    try {
      await blockUser(u.id);
      invalidate("feed");
      invalidate("applications");
      setBlock(false);
      toast(`Zablokowano: ${u.name}`, { tone: "success" });
      goBack("/app");
    } catch (err) {
      toast(problemMessage(err), { tone: "error" });
    } finally {
      setBlocking(false);
    }
  };
  return (
    <>
      <TopBar title={u.name} sub="Profil publiczny" />
      <Page className="pt-6">
        <ProfileBody
          user={u}
          viewerInterests={profile?.interests ?? []}
          rating={{ average: data.ratingAverage ?? null, count: data.ratingCount }}
        />
        <div className="mt-6 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="ghost"
            icon={<Flag className="size-4" />}
            onClick={() => setReport(true)}
          >
            Zgłoś profil
          </Button>
          <Button
            size="sm"
            variant="destructive"
            icon={<Ban className="size-4" />}
            onClick={() => setBlock(true)}
          >
            Zablokuj
          </Button>
        </div>
      </Page>
      <ReportSheet open={report} onClose={() => setReport(false)} target={{ userId: u.id }} />
      <Modal
        open={block}
        onClose={() => setBlock(false)}
        title={`Zablokować: ${u.name}?`}
        actions={
          <>
            <Button block variant="dark" disabled={blocking} onClick={() => void confirmBlock()}>
              {blocking ? "Blokowanie…" : "Zablokuj"}
            </Button>
            <Button block variant="ghost" onClick={() => setBlock(false)}>
              Anuluj
            </Button>
          </>
        }
      >
        Nie zobaczycie nawzajem swoich profili, a wydarzenia tej osoby znikną z Twojego feedu. Wasze
        oczekujące i zaakceptowane zgłoszenia zostaną wycofane. Blokadę możesz zdjąć w ustawieniach
        profilu.
      </Modal>
    </>
  );
}

/* ---------- Edycja profilu (współdzielone z onboardingiem) ---------- */

export function PhotoPicker({
  value,
  onChange,
  error,
  removable,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
  removable?: boolean;
}) {
  const [tooLarge, setTooLarge] = useState(false);
  const shownError = error || (tooLarge ? IMAGE_TOO_LARGE : "");
  return (
    <div>
      <p className="text-sm font-bold">Zdjęcie profilowe</p>
      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        <label className="flex size-16 cursor-pointer flex-col items-center justify-center rounded-full bg-white text-ink-700 ring-1 ring-dashed ring-ink-300 hover:ring-ink-500 focus-within:ring-2 focus-within:ring-brand-600">
          <Upload className="size-5" aria-hidden />
          <span className="text-[0.625rem] font-bold">Wgraj</span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Wgraj własne zdjęcie"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setTooLarge(isImageTooLarge(f));
              if (isImageTooLarge(f)) {
                e.target.value = "";
                return;
              }
              const r = new FileReader();
              r.onload = () => onChange(String(r.result));
              r.readAsDataURL(f);
            }}
          />
        </label>
        {value && (
          <span className="relative rounded-full ring-[3px] ring-brand-600 ring-offset-2">
            <Avatar src={value} alt="Wybrane zdjęcie" size={64} />
          </span>
        )}
        {removable && value && (
          <Button size="sm" variant="ghost" onClick={() => onChange("")}>
            Usuń zdjęcie
          </Button>
        )}
      </div>
      {shownError && (
        <p role="alert" className="mt-1.5 text-[0.8125rem] font-semibold text-red-700">
          {shownError}
        </p>
      )}
      <p className="mt-1.5 flex items-center gap-1 text-[0.8125rem] text-ink-600">
        <Camera className="size-3.5" aria-hidden /> Wyraźna twarz zwiększa zaufanie i szansę na
        akceptację.
      </p>
    </div>
  );
}

export const toggle = <T,>(list: T[], v: T, max = 99) =>
  list.includes(v) ? list.filter((x) => x !== v) : list.length >= max ? list : [...list, v];

export function ProfileEdit() {
  const { profile, setProfile } = useAuth();
  const { categories } = useCategories();
  const toast = useToast();
  const currentPhoto = mediaUrl(profile?.avatarUrl) ?? "";
  const [f, setF] = useState(() => ({
    name: profile?.displayName ?? "",
    bio: profile?.bio ?? "",
    city: profile?.city ?? "",
    photo: currentPhoto,
    birthDate: profile?.birthDate ?? "",
    showAge: profile?.showAge ?? true,
    styles: profile?.styles ?? [],
    interests: profile?.interests ?? [],
    favoriteCategoryIds: profile?.favoriteCategoryIds ?? [],
    hobbiesText: (profile?.hobbies ?? []).join(", "),
  }));
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<unknown>();
  const years = f.birthDate ? ageFrom(f.birthDate) : null;
  const clientErrors = {
    name: f.name.trim().length < 2 ? "Podaj imię lub pseudonim (min. 2 znaki)" : "",
    birthDate:
      years === null
        ? ""
        : Number.isNaN(years)
          ? "Nieprawidłowa data"
          : years < MIN_AGE
            ? `Vibrent jest dostępny od ${MIN_AGE}. roku życia`
            : years > 120
              ? "Sprawdź datę urodzenia"
              : "",
  };
  const errors = {
    name: fieldMessage(saveError, "displayName") ?? clientErrors.name,
    birthDate: fieldMessage(saveError, "birthDate") ?? clientErrors.birthDate,
    bio: fieldMessage(saveError, "bio") ?? "",
    city: fieldMessage(saveError, "city") ?? "",
    hobbies: fieldMessage(saveError, "hobbies") ?? "",
  };
  const invalid = Object.values(clientErrors).some(Boolean);
  const save = async () => {
    setTried(true);
    if (invalid) return;
    setSaveError(undefined);
    setBusy(true);
    try {
      const updated = await updateProfile({
        displayName: f.name.trim(),
        bio: f.bio.trim() || null,
        city: f.city.trim() || null,
        birthDate: f.birthDate || null,
        showAge: f.showAge,
        styles: f.styles,
        interests: f.interests,
        hobbies: parseHobbies(f.hobbiesText),
        favoriteCategoryIds: f.favoriteCategoryIds,
      });
      const withAvatar = await saveAvatar(f.photo, currentPhoto);
      setProfile(withAvatar ?? updated);
      toast("Profil zapisany", { tone: "success" });
      goBack("/app/profile");
    } catch (error) {
      setSaveError(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pb-32">
      <TopBar title="Edytuj profil" />
      <Page className="flex flex-col gap-7 pt-6">
        <PhotoPicker value={f.photo} onChange={(photo) => setF({ ...f, photo })} removable />
        <Field id="pe-name" label="Imię lub pseudonim" error={tried ? errors.name : ""}>
          <TextInput
            id="pe-name"
            value={f.name}
            maxLength={50}
            onChange={(e) => setF({ ...f, name: e.target.value })}
            invalid={tried && !!errors.name}
          />
        </Field>
        <Field id="pe-city" label="Miasto" error={tried ? errors.city : ""}>
          <TextInput
            id="pe-city"
            value={f.city}
            maxLength={100}
            onChange={(e) => setF({ ...f, city: e.target.value })}
            invalid={tried && !!errors.city}
          />
        </Field>
        <Field
          id="pe-birth"
          label="Data urodzenia"
          hint="Nigdy nie pokazujemy jej innym"
          error={tried ? errors.birthDate : ""}
        >
          <TextInput
            id="pe-birth"
            type="date"
            value={f.birthDate}
            onChange={(e) => setF({ ...f, birthDate: e.target.value })}
            invalid={tried && !!errors.birthDate}
          />
        </Field>
        <label className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl bg-white px-4 ring-1 ring-ink-200">
          <span>
            <span className="block text-sm font-bold">Pokazuj mój wiek</span>
            <span className="block text-xs text-ink-600">
              {years !== null && !Number.isNaN(years) ? `Wiek: ${years} – ` : ""}data urodzenia
              zawsze pozostaje prywatna
            </span>
          </span>
          <input
            type="checkbox"
            checked={f.showAge}
            onChange={(e) => setF({ ...f, showAge: e.target.checked })}
            className="size-6 accent-brand-600"
          />
        </label>
        <Field
          id="pe-bio"
          label="Krótki opis"
          counter={`${f.bio.length}/500`}
          error={tried ? errors.bio : ""}
        >
          <TextArea
            id="pe-bio"
            value={f.bio}
            maxLength={500}
            onChange={(e) => setF({ ...f, bio: e.target.value })}
            invalid={tried && !!errors.bio}
          />
        </Field>
        <ChipGroup
          label="Mój styl bycia"
          sub={`Do ${MAX_STYLES} cech`}
          options={STYLES}
          groups={STYLE_GROUPS}
          value={f.styles}
          onChange={(styles) => setF({ ...f, styles })}
          max={MAX_STYLES}
        />
        <ChipGroup
          label="Zainteresowania"
          sub={`Maks. ${MAX_INTERESTS}`}
          options={INTERESTS}
          value={f.interests}
          onChange={(interests) => setF({ ...f, interests })}
          max={MAX_INTERESTS}
        />
        <Field
          id="pe-hob"
          label="Hobby"
          hint={`Oddziel przecinkami, np. Wspinaczka, Ceramika (do ${MAX_HOBBIES})`}
          error={tried ? errors.hobbies : ""}
        >
          <TextInput
            id="pe-hob"
            value={f.hobbiesText}
            onChange={(e) => setF({ ...f, hobbiesText: e.target.value })}
          />
        </Field>
        <fieldset>
          <legend className="text-sm font-bold">Ulubione kategorie</legend>
          <p className="text-[0.8125rem] text-ink-600">Do {MAX_FAVORITE_CATEGORIES}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {categories.map((c) => {
              const Icon = categoryStyle(c.id, c.name).icon;
              return (
                <Chip
                  key={c.id}
                  selected={f.favoriteCategoryIds.includes(c.id)}
                  onClick={() =>
                    setF({
                      ...f,
                      favoriteCategoryIds: toggle(
                        f.favoriteCategoryIds,
                        c.id,
                        MAX_FAVORITE_CATEGORIES,
                      ),
                    })
                  }
                  icon={<Icon className="size-4" aria-hidden />}
                >
                  {c.name}
                </Chip>
              );
            })}
          </div>
        </fieldset>
        {tried && invalid && (
          <Notice tone="danger">Popraw zaznaczone pola, aby zapisać profil.</Notice>
        )}
        {saveError !== undefined && (
          <div role="alert">
            <Notice tone="danger">{problemMessage(saveError)}</Notice>
          </div>
        )}
      </Page>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur lg:left-[17rem]">
        <div className="mx-auto flex max-w-2xl gap-2">
          <Button size="lg" variant="ghost" onClick={() => goBack("/app/profile")}>
            Anuluj
          </Button>
          <Button size="lg" block onClick={() => void save()} disabled={busy}>
            {busy ? "Zapisywanie…" : "Zapisz zmiany"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function BlockedUsers() {
  const toast = useToast();
  const { data, loading, error, reload } = useQuery("blocks", () => listBlocks());
  const [busy, setBusy] = useState<string>();
  const unblock = async (userId: string, name: string) => {
    setBusy(userId);
    try {
      await unblockUser(userId);
      toast(`Odblokowano: ${name}`, { tone: "success" });
      invalidate("feed");
      reload();
    } catch (err) {
      toast(problemMessage(err), { tone: "error" });
    } finally {
      setBusy(undefined);
    }
  };
  if (!data)
    return (
      <p className="text-sm text-ink-600" role="status">
        {loading ? "Ładowanie…" : problemMessage(error)}
      </p>
    );
  if (!data.items.length) return <p className="text-sm text-ink-600">Nie blokujesz nikogo.</p>;
  return (
    <ul className="flex flex-col divide-y divide-ink-100">
      {data.items.map((b) => (
        <li key={b.userId} className="flex items-center gap-3 py-2.5">
          <Avatar src={mediaUrl(b.avatarUrl) ?? ""} alt="" size={40} />
          <span className="flex-1 font-bold">{b.displayName}</span>
          <Button
            size="sm"
            variant="secondary"
            disabled={busy === b.userId}
            onClick={() => void unblock(b.userId, b.displayName)}
          >
            Odblokuj
          </Button>
        </li>
      ))}
    </ul>
  );
}

function ProfileLoading() {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center" role="status">
      <span className="text-sm font-bold text-ink-600">Ładowanie profilu…</span>
    </div>
  );
}

export function ChipGroup({
  label,
  sub,
  options,
  groups,
  value,
  onChange,
  max,
  error,
}: {
  label: string;
  sub?: string;
  options: string[];
  /** Opcjonalny podział opcji na podpisane grupy (zamiast jednej listy). */
  groups?: { label: string; options: string[] }[];
  value: string[];
  onChange: (v: string[]) => void;
  max: number;
  error?: string;
}) {
  const renderChips = (list: string[]) => (
    <div className="mt-2 flex flex-wrap gap-2">
      {list.map((o) => (
        <Chip key={o} selected={value.includes(o)} onClick={() => onChange(toggle(value, o, max))}>
          {value.includes(o) && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
          {o}
        </Chip>
      ))}
    </div>
  );
  return (
    <fieldset>
      <legend className="text-sm font-bold">{label}</legend>
      <p className="text-[0.8125rem] text-ink-600">
        {sub ? `${sub} · ` : ""}wybrano {value.length}/{max}
      </p>
      {groups ? (
        <div className="mt-1 flex flex-col gap-4">
          {groups.map((g) => (
            <div key={g.label} role="group" aria-label={g.label}>
              <p className="mt-2 text-xs font-bold uppercase tracking-wider text-ink-500">
                {g.label}
              </p>
              {renderChips(g.options)}
            </div>
          ))}
        </div>
      ) : (
        renderChips(options)
      )}
      {error && (
        <p className="mt-1.5 text-[0.8125rem] font-semibold text-red-700" role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
}

import { ArrowRight, CircleCheck, MapPin, Pencil, Rocket } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { VENUES } from "../data/demo";
import { VenueCard } from "../components/cards";
import {
  buildCustomVenue,
  CustomPlaceTile,
  PlacePickerSheet,
  type CustomPlace,
} from "../components/PlacePicker";
import { TopBar } from "../components/Shell";
import {
  Button,
  cx,
  EmptyState,
  Field,
  Notice,
  SectionLabel,
  Skeleton,
  TextArea,
  TextInput,
  useToast,
} from "../components/ui";
import { useAuth } from "../features/auth/AuthProvider";
import { categoryActivity, categoryStyle } from "../features/categories/categories";
import { useCategories } from "../features/categories/useCategories";
import { createEvent, getEvent, saveEventImage, updateEvent } from "../features/events/api";
import { EventCardFace, eventPhoto } from "../features/events/EventCardFace";
import { EventImagePicker } from "../features/events/EventImagePicker";
import {
  defaultStart,
  serverFieldError,
  fromEvent,
  toDateInput,
  toEventRequest,
  toTimeInput,
  validateDraft,
  type DraftErrors,
  type EventDraft,
} from "../features/events/form";
import { goBack, navigate } from "../lib/router";
import type { Schemas } from "../shared/api/client";
import { mediaUrl } from "../shared/api/media";
import { problemMessage } from "../shared/api/problems";
import { distanceTo, useMe } from "../store";

const STEPS = ["Kategoria", "Szczegóły", "Miejsce", "Podsumowanie"];

type Place =
  | { kind: "venue"; venueId: string }
  | { kind: "custom" }
  | { kind: "existing"; address: string; position: { x: number; y: number } };

const STEP_OF_FIELD: Record<string, number> = {
  categoryId: 0,
  title: 1,
  description: 1,
  startsAt: 1,
  capacity: 1,
  address: 2,
  latitude: 2,
  longitude: 2,
};

function emptyDraft(): EventDraft {
  const start = defaultStart();
  return {
    categoryId: "",
    title: "",
    description: "",
    date: toDateInput(start),
    time: toTimeInput(start),
    capacity: 4,
    address: "",
    position: { x: 0, y: 0 },
  };
}

export function Create({ editId }: { editId?: string }) {
  const me = useMe()!;
  const { profile } = useAuth();
  const toast = useToast();
  const { categories, loading: categoriesLoading } = useCategories();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<EventDraft>(emptyDraft);
  const [place, setPlace] = useState<Place | null>(null);
  const [customPlace, setCustomPlace] = useState<CustomPlace | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [image, setImage] = useState("");
  const [currentImage, setCurrentImage] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<unknown>();
  const [loadError, setLoadError] = useState<unknown>();
  const [loaded, setLoaded] = useState(!editId);
  const [published, setPublished] = useState<string | null>(null);

  useEffect(() => {
    if (!editId) return;
    getEvent(editId).then((event) => {
      const existing = fromEvent(event);
      setDraft(existing);
      setPlace({ kind: "existing", address: existing.address, position: existing.position });
      const photo = mediaUrl(event.imageUrl) ?? "";
      setImage(photo);
      setCurrentImage(photo);
      setLoaded(true);
    }, setLoadError);
  }, [editId]);

  const activity = categoryActivity(draft.categoryId);
  const category = categories.find((c) => c.id === draft.categoryId);
  const customVenue = useMemo(
    () => (customPlace ? buildCustomVenue(customPlace, me, activity) : null),
    [customPlace, me, activity],
  );
  const venues = useMemo(
    () =>
      VENUES.filter((v) => v.city === me.location.city)
        .map((v) => ({ v, d: distanceTo(me, v) ?? Infinity }))
        .sort((a, b) => a.d - b.d)
        .map((x) => x.v),
    [me],
  );

  const located: EventDraft = useMemo(() => {
    if (place?.kind === "venue") {
      const v = VENUES.find((x) => x.id === place.venueId)!;
      return {
        ...draft,
        address: `${v.name}, ${v.address}`.slice(0, 200),
        position: { x: v.x, y: v.y },
      };
    }
    if (place?.kind === "custom" && customVenue)
      return {
        ...draft,
        address: `${customVenue.name}, ${customVenue.address}`.slice(0, 200),
        position: {
          x: customVenue.x,
          y: customVenue.y,
          lat: customVenue.lat,
          lng: customVenue.lng,
        },
      };
    if (place?.kind === "existing")
      return { ...draft, address: place.address, position: place.position };
    return { ...draft, address: "" };
  }, [draft, place, customVenue]);

  const clientErrors = validateDraft(located);
  const errorFor = (field: keyof DraftErrors) =>
    serverFieldError(serverError, field) ?? (touched ? clientErrors[field] : undefined);

  const stepValid = (s: number) =>
    s === 0
      ? !clientErrors.categoryId
      : s === 1
        ? !clientErrors.title &&
          !clientErrors.description &&
          !clientErrors.startsAt &&
          !clientErrors.capacity
        : s === 2
          ? !clientErrors.address
          : true;

  const next = () => {
    setTouched(true);
    if (!stepValid(step)) return;
    setTouched(false);
    setStep((s) => s + 1);
    window.scrollTo({ top: 0 });
  };

  const submit = async () => {
    const invalidStep = [0, 1, 2].find((s) => !stepValid(s));
    if (invalidStep !== undefined) {
      setTouched(true);
      setStep(invalidStep);
      return;
    }
    setBusy(true);
    setServerError(undefined);
    try {
      const request = toEventRequest(located);
      const event = editId ? await updateEvent(editId, request) : await createEvent(request);
      try {
        await saveEventImage(event.id, image, currentImage);
      } catch (error) {
        toast(`Wydarzenie zapisane, ale nie zapisano zdjęcia. ${problemMessage(error)}`, {
          tone: "error",
        });
      }
      if (editId) {
        toast("Zmiany zapisane", { tone: "success" });
        navigate(`/app/organize/${event.id}`, { replace: true });
      } else setPublished(event.id);
    } catch (error) {
      setServerError(error);
      const field = Object.keys(STEP_OF_FIELD).find((f) => serverFieldError(error, f));
      if (field) setStep(STEP_OF_FIELD[field]);
    } finally {
      setBusy(false);
    }
  };

  if (loadError)
    return (
      <>
        <TopBar title="Edycja wydarzenia" />
        <EmptyState icon={<MapPin className="size-9" />} title="Nie udało się wczytać wydarzenia">
          {problemMessage(loadError)}
        </EmptyState>
      </>
    );

  if (published)
    return (
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 py-12 text-center">
        <div className="relative mb-8">
          <span
            className="absolute inset-0 rounded-full bg-brand-400 animate-pulse-ring"
            aria-hidden
          />
          <span className="relative flex size-24 items-center justify-center rounded-full bg-brand-600 text-white animate-pop">
            <Rocket className="size-11" />
          </span>
        </div>
        <h1 className="text-3xl font-extrabold text-balance">Wydarzenie opublikowane!</h1>
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-600">
          Pokazujemy je w feedzie innych osób. Zgłoszenia zobaczysz w panelu organizatora.
        </p>
        <div className="mt-8 flex w-full flex-col gap-2.5">
          <Button
            block
            size="lg"
            onClick={() => navigate(`/app/organize/${published}`, { replace: true })}
          >
            Przejdź do panelu organizatora
          </Button>
          <Button block variant="ghost" onClick={() => navigate("/app", { replace: true })}>
            Wróć do odkrywania
          </Button>
        </div>
      </div>
    );

  const fallbackPhoto = categoryStyle(draft.categoryId).photo;
  const preview = {
    title: located.title || "Tytuł wydarzenia",
    description: located.description,
    categoryId: located.categoryId,
    categoryName: category?.name ?? "",
    organizerName: profile?.displayName ?? me.name,
    startsAt: toEventRequest(located).startsAt,
    address: located.address,
    freeSeats: located.capacity,
    capacity: located.capacity,
  };

  return (
    <div className="pb-32 lg:pb-12">
      <TopBar
        title={editId ? "Edycja wydarzenia" : "Nowe wydarzenie"}
        sub={`Krok ${step + 1} z 4 · ${STEPS[step]}`}
        onBack={() => (step === 0 ? goBack("/app") : setStep(step - 1))}
      />
      <div className="mx-auto max-w-2xl px-4 lg:px-8">
        <div
          className="mt-3 flex gap-1.5"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={4}
          aria-valuenow={step + 1}
          aria-label="Postęp kreatora"
        >
          {STEPS.map((_, i) => (
            <span
              key={i}
              className={cx(
                "h-1.5 flex-1 rounded-full transition-colors",
                i <= step ? "bg-brand-600" : "bg-ink-200",
              )}
            />
          ))}
        </div>

        {!loaded && <Skeleton className="mt-6 h-64" />}

        {loaded && step === 0 && (
          <section className="mt-6">
            <h2 className="text-[1.75rem] font-extrabold">Jakie wydarzenie organizujesz?</h2>
            <p className="mt-1 text-[0.9375rem] text-ink-600">
              Wybierz kategorię – pomoże innym Cię znaleźć.
            </p>
            {categoriesLoading && <Skeleton className="mt-5 h-40" />}
            <div
              className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3"
              role="radiogroup"
              aria-label="Kategoria"
            >
              {categories.map((c) => (
                <CategoryTile
                  key={c.id}
                  category={c}
                  selected={draft.categoryId === c.id}
                  onClick={() => setDraft({ ...draft, categoryId: c.id })}
                />
              ))}
            </div>
            {errorFor("categoryId") && (
              <p className="mt-3 text-[0.8125rem] font-semibold text-red-700" role="alert">
                {errorFor("categoryId")}
              </p>
            )}
          </section>
        )}

        {loaded && step === 1 && (
          <section className="mt-6 flex flex-col gap-5">
            <div>
              <h2 className="text-[1.75rem] font-extrabold">Opisz wydarzenie</h2>
              <p className="mt-1 text-[0.9375rem] text-ink-600">
                Krótko i konkretnie – ludzie decydują w kilka sekund.
              </p>
            </div>
            <Field
              id="ev-title"
              label="Tytuł"
              counter={`${draft.title.length}/100`}
              error={errorFor("title")}
            >
              <TextInput
                id="ev-title"
                value={draft.title}
                maxLength={100}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                invalid={!!errorFor("title")}
              />
            </Field>
            <Field
              id="ev-desc"
              label="Opis"
              counter={`${draft.description.length}/2000`}
              error={errorFor("description")}
            >
              <TextArea
                id="ev-desc"
                value={draft.description}
                maxLength={2000}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                invalid={!!errorFor("description")}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id="ev-date" label="Data" error={errorFor("startsAt")}>
                <TextInput
                  id="ev-date"
                  type="date"
                  value={draft.date}
                  onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                  invalid={!!errorFor("startsAt")}
                />
              </Field>
              <Field id="ev-time" label="Godzina">
                <TextInput
                  id="ev-time"
                  type="time"
                  value={draft.time}
                  onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                  invalid={!!errorFor("startsAt")}
                />
              </Field>
            </div>
            <Field
              id="ev-capacity"
              label="Limit miejsc"
              hint="Ile osób możesz przyjąć (bez Ciebie)"
              error={errorFor("capacity")}
            >
              <TextInput
                id="ev-capacity"
                type="number"
                min={1}
                max={1000}
                value={Number.isNaN(draft.capacity) ? "" : draft.capacity}
                onChange={(e) => setDraft({ ...draft, capacity: e.target.valueAsNumber })}
                invalid={!!errorFor("capacity")}
              />
            </Field>
            <EventImagePicker value={image} fallback={fallbackPhoto} onChange={setImage} />
          </section>
        )}

        {loaded && step === 2 && (
          <section className="mt-6">
            <h2 className="text-[1.75rem] font-extrabold">Gdzie się spotykacie?</h2>
            <p className="mt-1 text-[0.9375rem] text-ink-600">
              Wskaż punkt na mapie albo wybierz jedno z miejsc w okolicy.
            </p>
            {place?.kind === "existing" && (
              <button
                type="button"
                onClick={() => setPlace(place)}
                className="mt-5 flex w-full items-center gap-3 rounded-3xl bg-white p-4 text-left ring-2 ring-brand-600"
              >
                <MapPin className="size-5 text-brand-600" aria-hidden />
                <span className="flex-1">
                  <span className="block text-xs font-bold uppercase text-ink-600">
                    Obecne miejsce
                  </span>
                  <span className="block font-bold">{place.address}</span>
                </span>
              </button>
            )}
            <div className="mt-5">
              <CustomPlaceTile
                venue={customVenue}
                me={me}
                selected={place?.kind === "custom"}
                onSelect={() => setPlace({ kind: "custom" })}
                onEdit={() => setPickerOpen(true)}
              />
            </div>
            <PlacePickerSheet
              open={pickerOpen}
              onClose={() => setPickerOpen(false)}
              me={me}
              activity={activity}
              initial={customPlace}
              onSave={(p) => {
                setCustomPlace(p);
                setPlace({ kind: "custom" });
                setPickerOpen(false);
              }}
            />
            {venues.length > 0 && (
              <div className="mt-6 flex flex-col gap-3">
                <SectionLabel>Miejsca w okolicy</SectionLabel>
                {venues.map((v) => (
                  <VenueCard
                    key={v.id}
                    venue={v}
                    me={me}
                    activity={activity}
                    mapOnDemand
                    selected={place?.kind === "venue" && place.venueId === v.id}
                    onSelect={() => setPlace({ kind: "venue", venueId: v.id })}
                  />
                ))}
              </div>
            )}
            {errorFor("address") && (
              <p className="mt-3 text-[0.8125rem] font-semibold text-red-700" role="alert">
                {errorFor("address")}
              </p>
            )}
          </section>
        )}

        {loaded && step === 3 && (
          <section className="mt-6">
            <h2 className="text-[1.75rem] font-extrabold">Tak zobaczą je inni</h2>
            <p className="mt-1 text-[0.9375rem] text-ink-600">Sprawdź podgląd karty i opublikuj.</p>
            <div className="mx-auto mt-5 h-[32.5rem] max-w-sm">
              <EventCardFace card={preview} photo={image || eventPhoto(preview)} />
            </div>
            <ul className="mx-auto mt-5 flex max-w-sm flex-col gap-2 text-sm text-ink-800">
              <li className="flex gap-2">
                <CircleCheck className="size-5 shrink-0 text-emerald-700" aria-hidden /> Limit
                miejsc: {located.capacity}
              </li>
              <li className="flex gap-2">
                <CircleCheck className="size-5 shrink-0 text-emerald-700" aria-hidden /> Zgłoszenia
                akceptujesz w panelu organizatora
              </li>
            </ul>
            {serverError !== undefined && (
              <div role="alert" className="mx-auto mt-5 max-w-sm">
                <Notice tone="danger">{problemMessage(serverError)}</Notice>
              </div>
            )}
          </section>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-ink-200 bg-white/95 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur lg:left-[17rem]">
        <div className="mx-auto flex max-w-2xl gap-2">
          {step === 3 ? (
            <>
              <Button
                size="lg"
                variant="secondary"
                icon={<Pencil className="size-4" />}
                onClick={() => setStep(1)}
              >
                Edytuj
              </Button>
              <Button
                size="lg"
                block
                onClick={() => void submit()}
                disabled={busy}
                icon={<Rocket className="size-5" />}
              >
                {busy ? "Zapisywanie…" : editId ? "Zapisz zmiany" : "Opublikuj"}
              </Button>
            </>
          ) : (
            <Button size="lg" block onClick={next} disabled={!loaded}>
              Dalej
              <ArrowRight className="size-5" aria-hidden />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function CategoryTile({
  category,
  selected,
  onClick,
}: {
  category: Schemas["Category"];
  selected: boolean;
  onClick: () => void;
}) {
  const style = categoryStyle(category.id, category.name);
  const Icon = style.icon;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onClick}
      className={cx(
        "group relative flex aspect-square flex-col items-start justify-end overflow-hidden rounded-3xl p-3.5 text-left text-white ring-1 transition",
        selected
          ? "ring-[3px] ring-brand-600 ring-offset-2"
          : "ring-transparent hover:scale-[1.02]",
      )}
    >
      <img
        src={style.photo}
        alt=""
        className="absolute inset-0 size-full object-cover transition group-hover:scale-105"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-ink-950/90 via-ink-950/30 to-transparent" />
      <span
        className={cx(
          "relative mb-2 flex size-9 items-center justify-center rounded-full",
          selected ? "bg-brand-600" : "bg-white/20 backdrop-blur",
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="relative text-[1.0625rem] font-extrabold">{category.name}</span>
      {selected && (
        <span className="absolute right-3 top-3 flex size-7 items-center justify-center rounded-full bg-brand-600">
          <CircleCheck className="size-4" aria-hidden />
        </span>
      )}
    </button>
  );
}

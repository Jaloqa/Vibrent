import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { createReport, type ReportTarget } from "../features/moderation/api";
import { REASON_LABELS, reasonsFor } from "../features/moderation/reasons";
import { ApiError, type Schemas } from "../shared/api/client";
import { problemMessage } from "../shared/api/problems";
import { Button, cx, Field, Notice, Sheet, TextArea, useToast } from "./ui";

const MAX_DETAILS = 1000;

export function ReportSheet({
  open,
  onClose,
  target,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  target: ReportTarget;
  onDone?: () => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState<Schemas["ReportReason"]>();
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [already, setAlready] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      setReason(undefined);
      setNote("");
      setError("");
      setAlready(false);
    }
  }, [open]);

  const submit = async () => {
    if (!reason) return setError("Wybierz powód zgłoszenia");
    setBusy(true);
    try {
      await createReport(target, reason, note.trim() || null);
      toast("Zgłoszenie wysłane", {
        tone: "success",
        sub: "Moderatorzy sprawdzą je możliwie szybko.",
      });
      onClose();
      onDone?.();
    } catch (err) {
      if (err instanceof ApiError && err.code === "Report.AlreadyReported") setAlready(true);
      else setError(problemMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={"userId" in target ? "Zgłoś profil" : "Zgłoś wydarzenie"}
      footer={
        already ? (
          <Button block variant="secondary" onClick={onClose}>
            Zamknij
          </Button>
        ) : (
          <Button block onClick={() => void submit()} disabled={busy}>
            {busy ? "Wysyłanie…" : "Wyślij zgłoszenie"}
          </Button>
        )
      }
    >
      {already ? (
        <Notice
          tone="success"
          title="Już to zgłoszono"
          icon={<ShieldCheck className="size-[1.125rem]" />}
        >
          Twoje zgłoszenie jest w weryfikacji. Aby ograniczyć nadużycia, w jednej sprawie można mieć
          tylko jedno otwarte zgłoszenie.
        </Notice>
      ) : (
        <div className="flex flex-col gap-5">
          <p className="text-sm text-ink-600">
            Zgłoszenie jest poufne – druga osoba nie dowie się, kto je wysłał.
          </p>
          <fieldset>
            <legend className="mb-2 text-sm font-bold">Powód</legend>
            <div className="flex flex-col gap-2" role="radiogroup">
              {reasonsFor(target).map((r) => (
                <label
                  key={r}
                  className={cx(
                    "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2.5 ring-1 transition",
                    reason === r
                      ? "bg-brand-50 ring-2 ring-brand-600"
                      : "bg-white ring-ink-200 hover:ring-ink-300",
                  )}
                >
                  <input
                    type="radio"
                    name="reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => (setReason(r), setError(""))}
                    className="size-5 accent-brand-600"
                  />
                  <span className="text-[0.9375rem] font-semibold">{REASON_LABELS[r]}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <Field
            id="report-note"
            label="Dodatkowe informacje (opcjonalnie)"
            counter={`${note.length}/${MAX_DETAILS}`}
            error={error}
          >
            <TextArea
              id="report-note"
              value={note}
              maxLength={MAX_DETAILS}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Opisz krótko, co się stało"
            />
          </Field>
        </div>
      )}
    </Sheet>
  );
}

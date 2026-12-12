import type { Schemas } from "../../shared/api/client";
import type { ReportTarget } from "./api";

type Reason = Schemas["ReportReason"];

export const REASON_LABELS: Record<Reason, string> = {
  Spam: "Spam, reklama lub wyłudzenie",
  Harassment: "Obraźliwe lub nękające zachowanie",
  InappropriateContent: "Nieodpowiednie zdjęcie, opis lub treść",
  FakeProfile: "Fałszywy profil lub podszywanie się",
  NoShow: "Nie pojawił(a) się na wydarzeniu",
  Scam: "Oszustwo lub prośba o pieniądze",
  Other: "Inne",
};

const USER_REASONS: Reason[] = [
  "FakeProfile",
  "Harassment",
  "InappropriateContent",
  "NoShow",
  "Spam",
  "Other",
];
const EVENT_REASONS: Reason[] = ["Scam", "InappropriateContent", "Spam", "Other"];

export function reasonsFor(target: ReportTarget): Reason[] {
  return "userId" in target ? USER_REASONS : EVENT_REASONS;
}

export const STATUS_LABELS: Record<Schemas["ReportStatus"], string> = {
  Open: "Otwarte",
  Resolved: "Rozwiązane",
  Dismissed: "Odrzucone",
};

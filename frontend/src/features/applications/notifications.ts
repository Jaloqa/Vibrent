import type { Schemas } from "../../shared/api/client";

export interface DerivedNotification {
  id: string;
  type: "accepted" | "rejected" | "pending";
  title: string;
  body: string;
  at: string;
  link: string;
}

export function deriveNotifications(input: {
  myApplications: Schemas["MyApplication"][];
  myEvents: Schemas["MyEvent"][];
}): DerivedNotification[] {
  const decided: DerivedNotification[] = input.myApplications
    .filter((a) => (a.status === "Accepted" || a.status === "Rejected") && a.decidedAt)
    .map((a) =>
      a.status === "Accepted"
        ? {
            id: `application:${a.id}:Accepted`,
            type: "accepted",
            title: "Zgłoszenie zaakceptowane",
            body: `Organizator „${a.eventTitle}” przyjął Twoje zgłoszenie. Do zobaczenia!`,
            at: a.decidedAt!,
            link: `/app/meeting/${a.eventId}`,
          }
        : {
            id: `application:${a.id}:Rejected`,
            type: "rejected",
            title: "Zgłoszenie odrzucone",
            body: `Organizator „${a.eventTitle}” wybrał inne osoby. W okolicy są kolejne wydarzenia.`,
            at: a.decidedAt!,
            link: `/app/meeting/${a.eventId}`,
          },
    );
  const pending: DerivedNotification[] = input.myEvents
    .filter((e) => e.pendingApplications > 0)
    .map((e) => ({
      id: `event:${e.id}:pending:${e.pendingApplications}`,
      type: "pending",
      title: "Nowe zgłoszenia",
      body: `„${e.title}”: ${e.pendingApplications} ${e.pendingApplications === 1 ? "osoba czeka" : "osoby czekają"} na Twoją decyzję.`,
      at: e.startsAt,
      link: `/app/organize/${e.id}`,
    }));
  return [...decided, ...pending].sort((a, b) => b.at.localeCompare(a.at));
}

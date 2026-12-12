import type { Schemas } from "../../shared/api/client";

export type Notification = Schemas["Notification"];
export type NotificationTone = "brand" | "success" | "muted" | "danger" | "info";

export interface NotificationView {
  title: string;
  body: string;
  link: string;
  tone: NotificationTone;
}

const when = new Intl.DateTimeFormat("pl-PL", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function notificationView(n: Notification): NotificationView {
  const title = `„${n.eventTitle}”`;
  const actor = n.actorName ?? "Ktoś";
  const meeting = `/app/meeting/${n.eventId}`;
  const organize = `/app/organize/${n.eventId}`;
  switch (n.type) {
    case "ApplicationReceived":
      return {
        title: "Nowe zgłoszenie",
        body: `${actor} chce dołączyć do ${title}.`,
        link: organize,
        tone: "brand",
      };
    case "ApplicationAccepted":
      return {
        title: "Zgłoszenie zaakceptowane",
        body: `Organizator ${title} przyjął Twoje zgłoszenie. Do zobaczenia!`,
        link: meeting,
        tone: "success",
      };
    case "ApplicationRejected":
      return {
        title: "Zgłoszenie odrzucone",
        body: `Organizator ${title} wybrał inne osoby. W okolicy są kolejne wydarzenia.`,
        link: meeting,
        tone: "muted",
      };
    case "ApplicationWithdrawn":
      return {
        title: "Wycofane zgłoszenie",
        body: `${actor} rezygnuje z udziału w ${title}.`,
        link: organize,
        tone: "muted",
      };
    case "EventCancelled":
      return {
        title: "Wydarzenie odwołane",
        body: `${title} (${when.format(new Date(n.eventStartsAt))}) zostało odwołane.`,
        link: meeting,
        tone: "danger",
      };
    case "EventReminder":
      return {
        title: "Już niedługo",
        body: `${title} zaczyna się ${when.format(new Date(n.eventStartsAt))}.`,
        link: meeting,
        tone: "info",
      };
  }
}

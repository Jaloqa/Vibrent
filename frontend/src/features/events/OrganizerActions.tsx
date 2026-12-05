import { Ban, Pencil, Trash2, Users } from "lucide-react";
import { useState } from "react";
import { Button, Modal, useToast } from "../../components/ui";
import { navigate } from "../../lib/router";
import type { Schemas } from "../../shared/api/client";
import { problemMessage } from "../../shared/api/problems";
import { cancelEvent, deleteEvent } from "./api";

export function OrganizerActions({
  event,
  showPanelLink,
}: {
  event: Pick<Schemas["Event"], "id" | "title" | "status">;
  showPanelLink?: boolean;
}) {
  const toast = useToast();
  const [confirm, setConfirm] = useState<"cancel" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const active = event.status === "Active";

  const run = async () => {
    setBusy(true);
    try {
      if (confirm === "cancel") {
        await cancelEvent(event.id);
        toast("Wydarzenie zostało odwołane");
      } else {
        await deleteEvent(event.id);
        toast("Wydarzenie zostało usunięte");
        navigate("/app/meetings", { replace: true });
      }
    } catch (error) {
      toast(problemMessage(error), { tone: "error" });
    } finally {
      setBusy(false);
      setConfirm(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {showPanelLink && (
        <Button
          block
          size="lg"
          icon={<Users className="size-5" />}
          onClick={() => navigate(`/app/organize/${event.id}`)}
        >
          Panel organizatora
        </Button>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={<Pencil className="size-4" />}
          disabled={!active}
          onClick={() => navigate(`/app/event/${event.id}/edit`)}
        >
          Edytuj
        </Button>
        <Button
          variant="secondary"
          icon={<Ban className="size-4" />}
          disabled={!active}
          onClick={() => setConfirm("cancel")}
        >
          Odwołaj
        </Button>
        <Button
          variant="ghost"
          icon={<Trash2 className="size-4" />}
          onClick={() => setConfirm("delete")}
        >
          Usuń
        </Button>
      </div>
      <Modal
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm === "cancel" ? `Odwołać „${event.title}”?` : `Usunąć „${event.title}”?`}
        actions={
          <>
            <Button block variant="dark" disabled={busy} onClick={() => void run()}>
              {confirm === "cancel" ? "Tak, odwołaj" : "Tak, usuń"}
            </Button>
            <Button block variant="ghost" onClick={() => setConfirm(null)}>
              Nie
            </Button>
          </>
        }
      >
        {confirm === "cancel"
          ? "Uczestnicy zobaczą, że wydarzenie zostało odwołane. Tej operacji nie można cofnąć."
          : "Usunąć można tylko wydarzenie bez zgłoszeń. Jeśli ktoś już się zgłosił, odwołaj wydarzenie."}
      </Modal>
    </div>
  );
}

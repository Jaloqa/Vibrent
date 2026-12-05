import { useState, type FormEvent } from "react";
import { Button, Field, Notice, TextInput } from "../../components/ui";
import { fieldMessage, problemMessage } from "../../shared/api/problems";
import { changePassword } from "./api";

export function ChangePasswordForm({ onDone }: { onDone: () => void }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await changePassword({ currentPassword, newPassword });
      onDone();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const currentError = fieldMessage(error, "currentPassword");
  const newError = fieldMessage(error, "newPassword");

  return (
    <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
      <Field id="cp-current" label="Obecne hasło" error={currentError}>
        <TextInput
          id="cp-current"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          invalid={!!currentError}
        />
      </Field>
      <Field id="cp-new" label="Nowe hasło" hint="Min. 8 znaków" error={newError}>
        <TextInput
          id="cp-new"
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          invalid={!!newError}
        />
      </Field>
      {error !== undefined && !currentError && !newError && (
        <div role="alert">
          <Notice tone="danger">{problemMessage(error)}</Notice>
        </div>
      )}
      <Button type="submit" block disabled={busy}>
        {busy ? "Zapisywanie…" : "Zmień hasło"}
      </Button>
    </form>
  );
}

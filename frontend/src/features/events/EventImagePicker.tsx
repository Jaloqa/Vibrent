import { ImagePlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "../../components/ui";
import { IMAGE_TOO_LARGE, isImageTooLarge } from "../../shared/api/images";

export function EventImagePicker({
  value,
  fallback,
  onChange,
}: {
  value: string;
  fallback: string;
  onChange: (value: string) => void;
}) {
  const [tooLarge, setTooLarge] = useState(false);
  return (
    <div>
      <p className="text-sm font-bold">Zdjęcie wydarzenia (opcjonalnie)</p>
      <div className="mt-2 flex items-center gap-3">
        <img
          src={value || fallback}
          alt={value ? "Wybrane zdjęcie wydarzenia" : ""}
          className="h-20 w-28 shrink-0 rounded-2xl bg-ink-100 object-cover ring-1 ring-ink-200"
        />
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 text-sm font-bold ring-1 ring-ink-200 hover:ring-ink-300 focus-within:ring-2 focus-within:ring-brand-600">
            <ImagePlus className="size-4" aria-hidden />
            {value ? "Zmień zdjęcie" : "Dodaj zdjęcie"}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Wgraj zdjęcie wydarzenia"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setTooLarge(isImageTooLarge(file));
                if (isImageTooLarge(file)) {
                  e.target.value = "";
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => onChange(String(reader.result));
                reader.readAsDataURL(file);
              }}
            />
          </label>
          {value && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="size-4" />}
              onClick={() => onChange("")}
            >
              Usuń zdjęcie
            </Button>
          )}
        </div>
      </div>
      {tooLarge && (
        <p role="alert" className="mt-1.5 text-[0.8125rem] font-semibold text-red-700">
          {IMAGE_TOO_LARGE}
        </p>
      )}
      <p className="mt-1.5 text-[0.8125rem] text-ink-600">
        JPEG, PNG lub WebP do 5 MB. Bez zdjęcia pokażemy grafikę kategorii.
      </p>
    </div>
  );
}

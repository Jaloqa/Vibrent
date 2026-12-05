export type ImageChange = "keep" | "remove" | "upload";

export function imageChange(selected: string, current: string): ImageChange {
  if (selected === current) return "keep";
  return selected ? "upload" : "remove";
}

export function imageForm(file: Blob): FormData {
  const form = new FormData();
  form.append("file", file, file instanceof File ? file.name : "image");
  return form;
}

export const multipart = { bodySerializer: (body: unknown) => body as FormData };

export async function sourceToBlob(source: string): Promise<Blob> {
  const response = await fetch(source);
  if (!response.ok) throw new Error(`Cannot read image ${source}`);
  return response.blob();
}

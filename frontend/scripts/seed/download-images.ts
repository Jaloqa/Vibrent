import { mkdir, writeFile } from "node:fs/promises";
import { IMAGES_DIR, SEED_USERS, seedEvents, unsplash } from "./data.ts";

async function download(url: string, file: string) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await writeFile(new URL(file, IMAGES_DIR), Buffer.from(await response.arrayBuffer()));
  console.log(`saved ${file}`);
}

await mkdir(IMAGES_DIR, { recursive: true });
for (const user of SEED_USERS)
  await download(unsplash(user.photo, "crop=faces&w=400&h=400"), user.avatarFile);
for (const event of seedEvents())
  await download(unsplash(event.photo, "w=1200&h=800"), event.imageFile);

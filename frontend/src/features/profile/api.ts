import { api, unwrap, type Schemas } from "../../shared/api/client";
import { imageChange, imageForm, multipart, sourceToBlob } from "../../shared/api/images";

export function updateProfile(body: Schemas["UpdateProfileRequest"]): Promise<Schemas["Profile"]> {
  return unwrap(api.PUT("/users/me", { body }));
}

export function uploadAvatar(file: Blob): Promise<Schemas["Profile"]> {
  return unwrap(
    api.PUT("/users/me/avatar", {
      body: imageForm(file) as unknown as { file: string },
      ...multipart,
    }),
  );
}

export function removeAvatar(): Promise<void> {
  return unwrap(api.DELETE("/users/me/avatar"));
}

export function changePassword(body: Schemas["ChangePasswordRequest"]): Promise<void> {
  return unwrap(api.PUT("/auth/change-password", { body }));
}

export async function saveAvatar(
  selected: string,
  current: string,
): Promise<Schemas["Profile"] | undefined> {
  const change = imageChange(selected, current);
  if (change === "upload") return uploadAvatar(await sourceToBlob(selected));
  if (change === "remove") {
    await removeAvatar();
    return unwrap(api.GET("/users/me"));
  }
  return undefined;
}

export function getUserProfile(userId: string): Promise<Schemas["UserProfile"]> {
  return unwrap(api.GET("/users/{userId}", { params: { path: { userId } } }));
}

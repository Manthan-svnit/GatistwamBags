"use server";

import { revalidatePath } from "next/cache";
import { profileFormSchema, saveUserProfile, type ProfileDbClient } from "./profile";
import { createSupabaseRouteClient } from "./supabase-server";

export interface ProfileActionState {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function updateProfileAction(
  _prevState: ProfileActionState,
  formData: FormData,
): Promise<ProfileActionState> {
  const supabase = await createSupabaseRouteClient();
  const { data: userData, error: authError } = await supabase.auth.getUser();

  if (authError || !userData.user) {
    return { ok: false, error: "Please sign in to update your profile." };
  }

  const parsed = profileFormSchema.safeParse({
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    addressLine1: String(formData.get("addressLine1") ?? ""),
    addressLine2: String(formData.get("addressLine2") ?? ""),
    city: String(formData.get("city") ?? ""),
    state: String(formData.get("state") ?? ""),
    pinCode: String(formData.get("pinCode") ?? ""),
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please check your profile details.",
      fieldErrors,
    };
  }

  // Always bind user_id to the authenticated session user — never trust client input.
  const { error } = await saveUserProfile(
    supabase as unknown as ProfileDbClient,
    userData.user.id,
    parsed.data,
  );

  if (error) {
    return { ok: false, error: "Could not save your profile. Please try again." };
  }

  revalidatePath("/account");
  return { ok: true, message: "Profile updated." };
}

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isRole } from "@/lib/auth/roles";

async function resolveRouteForUser() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return "/";
  }

  const { data } = await supabase
    .from("employees")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data || !isRole(data.role)) {
    return "/";
  }

  return `/${data.role}`;
}

export async function signInAction(
  _prevState: { error?: string },
  formData: FormData
) {
  const supabase = await createClient();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: error.message };
  }

  redirect(await resolveRouteForUser());
}

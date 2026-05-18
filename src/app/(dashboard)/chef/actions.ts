"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";

export async function updateMealItemStatusAction(formData: FormData) {
  await requireRole(["chef", "manager"]);
  const supabase = await createClient();

  const mealItemId = String(formData.get("mealItemId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!mealItemId || !["preparing", "ready", "served", "cancelled"].includes(status)) return;

  await supabase.from("meal_items").update({ status }).eq("id", mealItemId);
  revalidatePath("/chef");
  revalidatePath("/waiter");
}

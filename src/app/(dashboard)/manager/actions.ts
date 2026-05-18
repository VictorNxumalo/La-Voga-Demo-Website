"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/employee";
import { isRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";

export async function addEmployeeAction(formData: FormData) {
  const context = await requireRole(["manager"]);
  const supabase = await createClient();

  const userId = String(formData.get("userId") ?? "");
  const fullName = String(formData.get("fullName") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!isRole(role) || !userId || !fullName) return;

  await supabase.from("employees").insert({
    user_id: userId,
    branch_id: context.branchId,
    full_name: fullName,
    role
  });

  revalidatePath("/manager");
}

export async function addMenuItemAction(formData: FormData) {
  const context = await requireRole(["manager"]);
  const supabase = await createClient();

  const name = String(formData.get("name") ?? "");
  const sectionName = String(formData.get("sectionName") ?? "General");
  const description = String(formData.get("description") ?? "");
  const price = Number(formData.get("price") ?? 0);
  if (!name || Number.isNaN(price) || price < 0) return;

  let { data: menu } = await supabase
    .from("menus")
    .select("id")
    .eq("branch_id", context.branchId)
    .eq("is_active", true)
    .maybeSingle();

  if (!menu) {
    const created = await supabase
      .from("menus")
      .insert({ branch_id: context.branchId, name: "Main Menu", is_active: true })
      .select("id")
      .single();
    if (created.error) return;
    menu = created.data;
  }

  let { data: section } = await supabase
    .from("menu_sections")
    .select("id")
    .eq("menu_id", menu.id)
    .eq("name", sectionName)
    .maybeSingle();

  if (!section) {
    const created = await supabase
      .from("menu_sections")
      .insert({ menu_id: menu.id, name: sectionName })
      .select("id")
      .single();
    if (created.error) return;
    section = created.data;
  }

  await supabase.from("menu_items").insert({
    section_id: section.id,
    branch_id: context.branchId,
    name,
    description,
    price
  });

  revalidatePath("/manager");
}

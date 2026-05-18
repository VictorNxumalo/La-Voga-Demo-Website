"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";

export async function addTableAction(formData: FormData) {
  const context = await requireRole(["receptionist", "manager"]);
  const supabase = await createClient();

  const tableNumber = String(formData.get("tableNumber") ?? "");
  const maxCapacity = Number(formData.get("maxCapacity") ?? 0);
  const layoutName = String(formData.get("layoutName") ?? "main");

  if (!tableNumber || Number.isNaN(maxCapacity) || maxCapacity <= 0) return;

  const { data: table, error } = await supabase
    .from("restaurant_tables")
    .insert({
      branch_id: context.branchId,
      table_number: tableNumber,
      max_capacity: maxCapacity,
      layout_name: layoutName
    })
    .select("id")
    .single();
  if (error) return;

  for (let i = 1; i <= maxCapacity; i += 1) {
    await supabase.from("table_seats").insert({ table_id: table.id, seat_number: i });
  }

  revalidatePath("/receptionist");
}

export async function createReservationAction(formData: FormData) {
  const context = await requireRole(["receptionist", "manager"]);
  const supabase = await createClient();

  const tableId = String(formData.get("tableId") ?? "");
  const customerName = String(formData.get("customerName") ?? "");
  const guestCount = Number(formData.get("guestCount") ?? 0);
  const startTime = String(formData.get("startTime") ?? "");
  const endTime = String(formData.get("endTime") ?? "");

  if (!tableId || !customerName || Number.isNaN(guestCount) || guestCount <= 0) return;

  const customerRes = await supabase
    .from("customers")
    .insert({
      full_name: customerName,
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? "") || null
    })
    .select("id")
    .single();
  if (customerRes.error) return;

  const reservationRes = await supabase
    .from("reservations")
    .insert({
      branch_id: context.branchId,
      table_id: tableId,
      customer_id: customerRes.data.id,
      guest_count: guestCount,
      start_time: startTime,
      end_time: endTime,
      created_by: context.employeeId
    })
    .select("id")
    .single();

  if (reservationRes.error) return;

  await supabase.from("notifications").insert({
    branch_id: context.branchId,
    reservation_id: reservationRes.data.id,
    customer_id: customerRes.data.id,
    type: "reservation_confirmation",
    message: "Your reservation has been confirmed."
  });

  revalidatePath("/receptionist");
}

export async function updateReservationStatusAction(formData: FormData) {
  const context = await requireRole(["receptionist", "manager"]);
  const supabase = await createClient();
  const reservationId = String(formData.get("reservationId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!reservationId || !["cancelled", "checked_in"].includes(status)) return;

  const { data, error } = await supabase
    .from("reservations")
    .update({ status })
    .eq("id", reservationId)
    .eq("branch_id", context.branchId)
    .select("id, customer_id")
    .single();
  if (error) return;

  if (status === "cancelled") {
    await supabase.from("notifications").insert({
      branch_id: context.branchId,
      reservation_id: data.id,
      customer_id: data.customer_id,
      type: "reservation_cancellation",
      message: "Your reservation has been cancelled."
    });
  }
  revalidatePath("/receptionist");
}

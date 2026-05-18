"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/employee";
import { calculateSubtotal, calculateTotal } from "@/lib/domain/billing";
import { createClient } from "@/lib/supabase/server";

export async function createOrderAction(formData: FormData) {
  const context = await requireRole(["waiter", "manager"]);
  const supabase = await createClient();

  const tableId = String(formData.get("tableId") ?? "");
  const menuItemId = String(formData.get("menuItemId") ?? "");
  const quantity = Number(formData.get("quantity") ?? 1);
  if (!tableId || !menuItemId || Number.isNaN(quantity) || quantity <= 0) return;

  const orderRes = await supabase
    .from("orders")
    .insert({
      branch_id: context.branchId,
      table_id: tableId,
      waiter_id: context.employeeId,
      status: "new"
    })
    .select("id")
    .single();
  if (orderRes.error) return;

  const mealRes = await supabase
    .from("meals")
    .insert({ order_id: orderRes.data.id, guest_label: "Seat 1" })
    .select("id")
    .single();
  if (mealRes.error) return;

  const menuItemRes = await supabase
    .from("menu_items")
    .select("name, price")
    .eq("id", menuItemId)
    .single();
  if (menuItemRes.error) return;

  await supabase.from("meal_items").insert({
    meal_id: mealRes.data.id,
    menu_item_id: menuItemId,
    item_name: menuItemRes.data.name,
    unit_price: menuItemRes.data.price,
    quantity
  });

  revalidatePath("/waiter");
}

export async function updateOrderStatusAction(formData: FormData) {
  await requireRole(["waiter", "manager", "chef"]);
  const supabase = await createClient();
  const orderId = String(formData.get("orderId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!orderId || !["in_kitchen", "ready", "served", "closed"].includes(status)) return;

  await supabase.from("orders").update({ status }).eq("id", orderId);
  revalidatePath("/waiter");
  revalidatePath("/chef");
}

export async function generateBillAction(formData: FormData) {
  const context = await requireRole(["waiter", "manager"]);
  const supabase = await createClient();
  const orderId = String(formData.get("orderId") ?? "");
  const taxAmount = Number(formData.get("taxAmount") ?? 0);
  const discountAmount = Number(formData.get("discountAmount") ?? 0);
  if (!orderId || Number.isNaN(taxAmount) || Number.isNaN(discountAmount)) return;

  const itemsRes = await supabase
    .from("meal_items")
    .select("id, item_name, quantity, unit_price, meals!inner(order_id)")
    .eq("meals.order_id", orderId);
  if (itemsRes.error) return;

  const subtotal = Number(
    calculateSubtotal(
      itemsRes.data.map((line) => ({ quantity: line.quantity, unitPrice: Number(line.unit_price) }))
    ).toFixed(2)
  );
  const total = Number(calculateTotal(subtotal, taxAmount, discountAmount).toFixed(2));

  const billRes = await supabase
    .from("bills")
    .upsert(
      {
        order_id: orderId,
        branch_id: context.branchId,
        subtotal,
        tax_amount: taxAmount,
        discount_amount: discountAmount,
        total_amount: total,
        status: "pending"
      },
      { onConflict: "order_id" }
    )
    .select("id")
    .single();
  if (billRes.error) return;

  await supabase.from("bill_items").delete().eq("bill_id", billRes.data.id);
  if (itemsRes.data.length > 0) {
    await supabase.from("bill_items").insert(
      itemsRes.data.map((line) => ({
        bill_id: billRes.data.id,
        meal_item_id: line.id,
        item_name: line.item_name,
        quantity: line.quantity,
        unit_price: line.unit_price,
        line_total: Number((line.quantity * Number(line.unit_price)).toFixed(2))
      }))
    );
  }

  revalidatePath("/waiter");
}

export async function recordPaymentAction(formData: FormData) {
  await requireRole(["waiter", "manager"]);
  const supabase = await createClient();

  const billId = String(formData.get("billId") ?? "");
  const method = String(formData.get("method") ?? "cash");
  const amount = Number(formData.get("amount") ?? 0);
  const referenceNo = String(formData.get("referenceNo") ?? "");
  if (!billId || Number.isNaN(amount) || amount < 0) return;
  if (!["cash", "check", "card"].includes(method)) return;

  await supabase.from("payments").insert({
    bill_id: billId,
    method,
    amount,
    reference_no: referenceNo,
    status: "paid"
  });

  await supabase.from("bills").update({ status: "paid" }).eq("id", billId);
  revalidatePath("/waiter");
}

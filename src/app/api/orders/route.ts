import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiEmployeeContext } from "@/lib/api/authz";
import { createClient } from "@/lib/supabase/server";

const createOrderSchema = z.object({
  tableId: z.string().uuid(),
  notes: z.string().optional().default(""),
  meals: z.array(
    z.object({
      seatId: z.string().uuid().optional(),
      guestLabel: z.string().optional().default(""),
      items: z.array(
        z.object({
          menuItemId: z.string().uuid(),
          quantity: z.number().int().positive().default(1),
          notes: z.string().optional().default("")
        })
      )
    })
  )
});

const updateOrderSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["new", "in_kitchen", "ready", "served", "closed", "cancelled"]).optional(),
  mealItemId: z.string().uuid().optional(),
  mealItemStatus: z
    .enum(["pending", "preparing", "ready", "served", "cancelled"])
    .optional()
});

export async function GET() {
  const auth = await getApiEmployeeContext(["manager", "waiter", "chef"]);
  if (auth.response) return auth.response;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select("id, table_id, status, created_at, waiter_id, chef_id")
    .eq("branch_id", auth.context.branchId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ orders: data });
}

export async function POST(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "waiter"]);
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      branch_id: auth.context.branchId,
      table_id: parsed.data.tableId,
      waiter_id: auth.context.employeeId,
      notes: parsed.data.notes
    })
    .select("id")
    .single();

  if (orderError) return NextResponse.json({ error: orderError.message }, { status: 400 });

  for (const meal of parsed.data.meals) {
    const { data: mealRow, error: mealError } = await supabase
      .from("meals")
      .insert({
        order_id: order.id,
        seat_id: meal.seatId ?? null,
        guest_label: meal.guestLabel
      })
      .select("id")
      .single();

    if (mealError) return NextResponse.json({ error: mealError.message }, { status: 400 });

    for (const item of meal.items) {
      const { data: menuItem, error: menuItemError } = await supabase
        .from("menu_items")
        .select("name, price")
        .eq("id", item.menuItemId)
        .single();
      if (menuItemError) {
        return NextResponse.json({ error: menuItemError.message }, { status: 400 });
      }

      const { error: mealItemError } = await supabase.from("meal_items").insert({
        meal_id: mealRow.id,
        menu_item_id: item.menuItemId,
        item_name: menuItem.name,
        unit_price: menuItem.price,
        quantity: item.quantity,
        notes: item.notes
      });

      if (mealItemError) {
        return NextResponse.json({ error: mealItemError.message }, { status: 400 });
      }
    }
  }

  return NextResponse.json({ orderId: order.id });
}

export async function PATCH(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "waiter", "chef"]);
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createClient();
  if (parsed.data.status) {
    const { error } = await supabase
      .from("orders")
      .update({ status: parsed.data.status })
      .eq("id", parsed.data.orderId)
      .eq("branch_id", auth.context.branchId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (parsed.data.mealItemId && parsed.data.mealItemStatus) {
    const { error } = await supabase
      .from("meal_items")
      .update({ status: parsed.data.mealItemStatus })
      .eq("id", parsed.data.mealItemId);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true });
}

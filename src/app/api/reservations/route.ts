import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiEmployeeContext } from "@/lib/api/authz";
import { createClient } from "@/lib/supabase/server";

const createReservationSchema = z.object({
  tableId: z.string().uuid(),
  customerName: z.string().min(2),
  customerPhone: z.string().optional().default(""),
  customerEmail: z.string().email().optional().or(z.literal("")),
  guestCount: z.number().int().positive(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  notes: z.string().optional().default("")
});

const mutateReservationSchema = z.object({
  reservationId: z.string().uuid(),
  action: z.enum(["cancel", "check_in"])
});

export async function GET(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "receptionist"]);
  if (auth.response) return auth.response;

  const supabase = await createClient();
  const branchId = auth.context.branchId;
  const start = request.nextUrl.searchParams.get("startTime");
  const end = request.nextUrl.searchParams.get("endTime");

  if (!start || !end) {
    const { data, error } = await supabase
      .from("reservations")
      .select("id, table_id, guest_count, start_time, end_time, status")
      .eq("branch_id", branchId)
      .order("start_time", { ascending: true })
      .limit(50);

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ reservations: data });
  }

  const { data: tables, error: tableError } = await supabase
    .from("restaurant_tables")
    .select("id, table_number, max_capacity")
    .eq("branch_id", branchId)
    .eq("is_active", true);

  if (tableError) return NextResponse.json({ error: tableError.message }, { status: 400 });

  const { data: conflicts, error: conflictError } = await supabase
    .from("reservations")
    .select("table_id")
    .eq("branch_id", branchId)
    .in("status", ["booked", "checked_in", "seated"])
    .lt("start_time", end)
    .gt("end_time", start);

  if (conflictError) {
    return NextResponse.json({ error: conflictError.message }, { status: 400 });
  }

  const blocked = new Set(conflicts.map((item) => item.table_id));
  const available = tables.filter((table) => !blocked.has(table.id));
  return NextResponse.json({ availableTables: available });
}

export async function POST(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "receptionist"]);
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = createReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createClient();
  const payload = parsed.data;

  const { data: customer, error: customerError } = await supabase
    .from("customers")
    .insert({
      full_name: payload.customerName,
      phone: payload.customerPhone,
      email: payload.customerEmail || null
    })
    .select("id")
    .single();

  if (customerError) {
    return NextResponse.json({ error: customerError.message }, { status: 400 });
  }

  const { data: reservation, error: reservationError } = await supabase
    .from("reservations")
    .insert({
      branch_id: auth.context.branchId,
      table_id: payload.tableId,
      customer_id: customer.id,
      guest_count: payload.guestCount,
      start_time: payload.startTime,
      end_time: payload.endTime,
      created_by: auth.context.employeeId,
      notes: payload.notes
    })
    .select("id")
    .single();

  if (reservationError) {
    return NextResponse.json({ error: reservationError.message }, { status: 400 });
  }

  await supabase.from("notifications").insert({
    branch_id: auth.context.branchId,
    reservation_id: reservation.id,
    customer_id: customer.id,
    type: "reservation_confirmation",
    message: "Your reservation has been confirmed."
  });

  return NextResponse.json({ reservationId: reservation.id });
}

export async function PATCH(request: NextRequest) {
  const auth = await getApiEmployeeContext(["manager", "receptionist"]);
  if (auth.response) return auth.response;

  const body = await request.json();
  const parsed = mutateReservationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const supabase = await createClient();
  const status = parsed.data.action === "cancel" ? "cancelled" : "checked_in";

  const { data: reservation, error } = await supabase
    .from("reservations")
    .update({ status })
    .eq("id", parsed.data.reservationId)
    .eq("branch_id", auth.context.branchId)
    .select("id, customer_id")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  if (parsed.data.action === "cancel") {
    await supabase.from("notifications").insert({
      branch_id: auth.context.branchId,
      reservation_id: reservation.id,
      customer_id: reservation.customer_id,
      type: "reservation_cancellation",
      message: "Your reservation has been cancelled."
    });
  }

  return NextResponse.json({ reservationId: reservation.id, status });
}

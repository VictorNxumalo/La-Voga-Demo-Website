import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL") ?? "",
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
);

Deno.serve(async () => {
  const now = new Date();
  const reminderWindowEnd = new Date(now.getTime() + 30 * 60 * 1000);

  const { data: reservations, error } = await supabase
    .from("reservations")
    .select("id, branch_id, customer_id, start_time")
    .in("status", ["booked", "checked_in"])
    .gte("start_time", now.toISOString())
    .lte("start_time", reminderWindowEnd.toISOString());

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  if (!reservations || reservations.length === 0) {
    return new Response(JSON.stringify({ sent: 0 }), { status: 200 });
  }

  const payload = reservations.map((reservation) => ({
    branch_id: reservation.branch_id,
    reservation_id: reservation.id,
    customer_id: reservation.customer_id,
    type: "reservation_reminder",
    message: "Reminder: your reservation is approaching."
  }));

  const { error: notificationError } = await supabase.from("notifications").insert(payload);
  if (notificationError) {
    return new Response(JSON.stringify({ error: notificationError.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ sent: payload.length }), { status: 200 });
});

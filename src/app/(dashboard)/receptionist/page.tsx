import { DashboardShell } from "../dashboard-shell";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";
import {
  addTableAction,
  createReservationAction,
  updateReservationStatusAction
} from "./actions";

export default async function ReceptionistPage() {
  const context = await requireRole(["receptionist", "manager"]);
  const supabase = await createClient();

  const [{ data: tables }, { data: reservations }, { data: webReservations }, { data: webMessages }] =
    await Promise.all([
      supabase
        .from("restaurant_tables")
        .select("id, table_number, max_capacity, layout_name")
        .eq("branch_id", context.branchId)
        .eq("is_active", true)
        .order("table_number"),
      supabase
        .from("reservations")
        .select("id, table_id, guest_count, start_time, end_time, status")
        .eq("branch_id", context.branchId)
        .order("start_time", { ascending: true })
        .limit(50),
      supabase
        .from("website_reservation_requests")
        .select("id, full_name, email, phone, requested_start, guest_count, notes, status, created_at")
        .eq("branch_id", context.branchId)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("website_contact_messages")
        .select("id, full_name, email, subject, message, created_at")
        .eq("branch_id", context.branchId)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(20)
    ]);

  return (
    <DashboardShell
      title="Receptionist Dashboard"
      subtitle="Manage tables, reservations, and guest check-ins."
    >
      <div className="grid">
        <form className="card" action={addTableAction}>
          <h3>Add Table</h3>
          <label>
            Table Number
            <input name="tableNumber" required />
          </label>
          <label>
            Capacity
            <input name="maxCapacity" type="number" min="1" required />
          </label>
          <label>
            Layout
            <input name="layoutName" defaultValue="main" />
          </label>
          <button type="submit">Create Table</button>
        </form>

        <form className="card" action={createReservationAction}>
          <h3>Create Reservation</h3>
          <label>
            Table
            <select name="tableId" required>
              {(tables ?? []).map((table) => (
                <option key={table.id} value={table.id}>
                  Table {table.table_number} ({table.max_capacity})
                </option>
              ))}
            </select>
          </label>
          <label>
            Customer Name
            <input name="customerName" required />
          </label>
          <label>
            Phone
            <input name="phone" />
          </label>
          <label>
            Email
            <input name="email" type="email" />
          </label>
          <label>
            Guest Count
            <input name="guestCount" type="number" min="1" required />
          </label>
          <label>
            Start
            <input name="startTime" type="datetime-local" required />
          </label>
          <label>
            End
            <input name="endTime" type="datetime-local" required />
          </label>
          <button type="submit">Reserve Table</button>
        </form>
      </div>

      <div className="card">
        <h3>Website — pending table requests</h3>
        {(webReservations ?? []).length === 0 ? (
          <p>No pending requests from the public site.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>When</th>
                <th>Guests</th>
                <th>Contact</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {(webReservations ?? []).map((request) => (
                <tr key={request.id}>
                  <td>{request.full_name}</td>
                  <td>{new Date(request.requested_start).toLocaleString()}</td>
                  <td>{request.guest_count}</td>
                  <td>
                    {request.phone}
                    <br />
                    {request.email}
                  </td>
                  <td>{request.notes || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3>Website — contact messages</h3>
        {(webMessages ?? []).length === 0 ? (
          <p>No unread messages from the public site.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>From</th>
                <th>Subject</th>
                <th>Message</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {(webMessages ?? []).map((message) => (
                <tr key={message.id}>
                  <td>
                    {message.full_name}
                    <br />
                    {message.email}
                  </td>
                  <td>{message.subject}</td>
                  <td>{message.message}</td>
                  <td>{new Date(message.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="card">
        <h3>Current Reservations</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Table ID</th>
              <th>Guests</th>
              <th>Start</th>
              <th>End</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {(reservations ?? []).map((reservation) => (
              <tr key={reservation.id}>
                <td>{reservation.table_id}</td>
                <td>{reservation.guest_count}</td>
                <td>{new Date(reservation.start_time).toLocaleString()}</td>
                <td>{new Date(reservation.end_time).toLocaleString()}</td>
                <td>{reservation.status}</td>
                <td>
                  <form action={updateReservationStatusAction} style={{ display: "inline-block" }}>
                    <input type="hidden" name="reservationId" value={reservation.id} />
                    <input type="hidden" name="status" value="checked_in" />
                    <button type="submit">Check In</button>
                  </form>
                  <form
                    action={updateReservationStatusAction}
                    style={{ display: "inline-block", marginLeft: "0.5rem" }}
                  >
                    <input type="hidden" name="reservationId" value={reservation.id} />
                    <input type="hidden" name="status" value="cancelled" />
                    <button type="submit">Cancel</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

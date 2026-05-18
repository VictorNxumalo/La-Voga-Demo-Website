import { DashboardShell } from "../dashboard-shell";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";
import { updateMealItemStatusAction } from "./actions";

export default async function ChefPage() {
  const context = await requireRole(["chef", "manager"]);
  const supabase = await createClient();

  const { data: queue } = await supabase
    .from("meal_items")
    .select(
      "id, item_name, quantity, status, meal:meals(order_id, order:orders(status, table_id, branch_id))"
    )
    .eq("meal.order.branch_id", context.branchId)
    .in("status", ["pending", "preparing", "ready"])
    .order("status", { ascending: true });

  return (
    <DashboardShell title="Chef Dashboard" subtitle="Kitchen queue and preparation updates.">
      <div className="card">
        <h3>Kitchen Queue</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Item</th>
              <th>Qty</th>
              <th>Status</th>
              <th>Update</th>
            </tr>
          </thead>
          <tbody>
            {(queue ?? []).map((item) => (
              <tr key={item.id}>
                <td>{item.item_name}</td>
                <td>{item.quantity}</td>
                <td>{item.status}</td>
                <td>
                  <form action={updateMealItemStatusAction}>
                    <input type="hidden" name="mealItemId" value={item.id} />
                    <select name="status" defaultValue={item.status}>
                      <option value="preparing">Preparing</option>
                      <option value="ready">Ready</option>
                      <option value="served">Served</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                    <button type="submit">Save</button>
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

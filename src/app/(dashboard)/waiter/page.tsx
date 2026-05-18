import { DashboardShell } from "../dashboard-shell";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";
import {
  createOrderAction,
  generateBillAction,
  recordPaymentAction,
  updateOrderStatusAction
} from "./actions";

export default async function WaiterPage() {
  const context = await requireRole(["waiter", "manager"]);
  const supabase = await createClient();

  const [{ data: tables }, { data: menuItems }, { data: orders }, { data: bills }] =
    await Promise.all([
      supabase
        .from("restaurant_tables")
        .select("id, table_number")
        .eq("branch_id", context.branchId)
        .eq("is_active", true)
        .order("table_number"),
      supabase
        .from("menu_items")
        .select("id, name, price")
        .eq("branch_id", context.branchId)
        .eq("is_available", true)
        .order("name"),
      supabase
        .from("orders")
        .select("id, table_id, status, created_at")
        .eq("branch_id", context.branchId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("bills")
        .select("id, order_id, total_amount, status")
        .eq("branch_id", context.branchId)
        .order("created_at", { ascending: false })
        .limit(20)
    ]);

  return (
    <DashboardShell title="Waiter Dashboard" subtitle="Take orders and close checks.">
      <div className="grid">
        <form className="card" action={createOrderAction}>
          <h3>Create Order</h3>
          <label>
            Table
            <select name="tableId" required>
              {(tables ?? []).map((table) => (
                <option key={table.id} value={table.id}>
                  Table {table.table_number}
                </option>
              ))}
            </select>
          </label>
          <label>
            Menu Item
            <select name="menuItemId" required>
              {(menuItems ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.price})
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantity
            <input name="quantity" type="number" min="1" defaultValue={1} />
          </label>
          <button type="submit">Place Order</button>
        </form>

        <form className="card" action={generateBillAction}>
          <h3>Generate Bill</h3>
          <label>
            Order
            <select name="orderId" required>
              {(orders ?? []).map((order) => (
                <option key={order.id} value={order.id}>
                  {order.id.slice(0, 8)} - {order.status}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tax Amount
            <input name="taxAmount" type="number" step="0.01" defaultValue={0} />
          </label>
          <label>
            Discount Amount
            <input name="discountAmount" type="number" step="0.01" defaultValue={0} />
          </label>
          <button type="submit">Build Bill</button>
        </form>

        <form className="card" action={recordPaymentAction}>
          <h3>Record Payment</h3>
          <label>
            Bill
            <select name="billId" required>
              {(bills ?? []).map((bill) => (
                <option key={bill.id} value={bill.id}>
                  {bill.id.slice(0, 8)} - {bill.total_amount} ({bill.status})
                </option>
              ))}
            </select>
          </label>
          <label>
            Method
            <select name="method">
              <option value="cash">Cash</option>
              <option value="check">Check</option>
              <option value="card">Card</option>
            </select>
          </label>
          <label>
            Amount
            <input name="amount" type="number" min="0" step="0.01" required />
          </label>
          <label>
            Reference No
            <input name="referenceNo" />
          </label>
          <button type="submit">Capture Payment</button>
        </form>
      </div>

      <div className="card">
        <h3>Active Orders</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Order ID</th>
              <th>Table ID</th>
              <th>Status</th>
              <th>Set Status</th>
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).map((order) => (
              <tr key={order.id}>
                <td>{order.id.slice(0, 8)}</td>
                <td>{order.table_id.slice(0, 8)}</td>
                <td>{order.status}</td>
                <td>
                  <form action={updateOrderStatusAction}>
                    <input type="hidden" name="orderId" value={order.id} />
                    <select name="status" defaultValue={order.status}>
                      <option value="in_kitchen">In kitchen</option>
                      <option value="ready">Ready</option>
                      <option value="served">Served</option>
                      <option value="closed">Closed</option>
                    </select>
                    <button type="submit">Update</button>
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

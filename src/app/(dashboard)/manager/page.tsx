import { DashboardShell } from "../dashboard-shell";
import { requireRole } from "@/lib/auth/employee";
import { createClient } from "@/lib/supabase/server";
import { addEmployeeAction, addMenuItemAction } from "./actions";

export default async function ManagerPage() {
  const context = await requireRole(["manager"]);
  const supabase = await createClient();

  const [{ data: employees }, { data: menuItems }] = await Promise.all([
    supabase
      .from("employees")
      .select("id, full_name, role, is_active")
      .eq("branch_id", context.branchId)
      .order("full_name"),
    supabase
      .from("menu_items")
      .select("id, name, price, is_available")
      .eq("branch_id", context.branchId)
      .order("name")
  ]);

  return (
    <DashboardShell
      title="Manager Dashboard"
      subtitle="Manage branch employees and menu items."
    >
      <div className="grid">
        <form className="card" action={addEmployeeAction}>
          <h3>Add Employee</h3>
          <label>
            Auth User ID
            <input name="userId" required />
          </label>
          <label>
            Full Name
            <input name="fullName" required />
          </label>
          <label>
            Role
            <select name="role" defaultValue="waiter">
              <option value="manager">Manager</option>
              <option value="receptionist">Receptionist</option>
              <option value="waiter">Waiter</option>
              <option value="chef">Chef</option>
            </select>
          </label>
          <button type="submit">Create Employee</button>
        </form>

        <form className="card" action={addMenuItemAction}>
          <h3>Add Menu Item</h3>
          <label>
            Section Name
            <input name="sectionName" defaultValue="Main" />
          </label>
          <label>
            Item Name
            <input name="name" required />
          </label>
          <label>
            Description
            <input name="description" />
          </label>
          <label>
            Price
            <input name="price" type="number" step="0.01" min="0" required />
          </label>
          <button type="submit">Create Menu Item</button>
        </form>
      </div>

      <div className="card">
        <h3>Employees</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {(employees ?? []).map((employee) => (
              <tr key={employee.id}>
                <td>{employee.full_name}</td>
                <td>{employee.role}</td>
                <td>{employee.is_active ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3>Menu Items</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Price</th>
              <th>Available</th>
            </tr>
          </thead>
          <tbody>
            {(menuItems ?? []).map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{item.price}</td>
                <td>{item.is_available ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}

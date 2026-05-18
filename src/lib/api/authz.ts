import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isRole, type EmployeeRole } from "@/lib/auth/roles";

export type ApiEmployeeContext = {
  employeeId: string;
  branchId: string;
  role: EmployeeRole;
};

export async function getApiEmployeeContext(allowedRoles: EmployeeRole[]) {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return { response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const { data } = await supabase
    .from("employees")
    .select("id, branch_id, role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!data || !isRole(data.role) || !allowedRoles.includes(data.role)) {
    return { response: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return {
    context: {
      employeeId: data.id,
      branchId: data.branch_id,
      role: data.role
    } satisfies ApiEmployeeContext
  };
}

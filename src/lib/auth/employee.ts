import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isRole, type EmployeeRole } from "./roles";

export type EmployeeContext = {
  employeeId: string;
  branchId: string;
  role: EmployeeRole;
  fullName: string;
};

export async function getEmployeeContext(): Promise<EmployeeContext | null> {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data, error } = await supabase
    .from("employees")
    .select("id, branch_id, role, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data || !isRole(data.role)) {
    return null;
  }

  return {
    employeeId: data.id,
    branchId: data.branch_id,
    role: data.role,
    fullName: data.full_name
  };
}

export async function requireRole(allowed: EmployeeRole[]) {
  const context = await getEmployeeContext();
  if (!context || !allowed.includes(context.role)) {
    redirect("/login");
  }
  return context;
}

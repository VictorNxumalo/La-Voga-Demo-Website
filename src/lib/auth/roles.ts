export const ROLES = ["manager", "receptionist", "waiter", "chef"] as const;

export type EmployeeRole = (typeof ROLES)[number];

export function isRole(value: string): value is EmployeeRole {
  return ROLES.includes(value as EmployeeRole);
}

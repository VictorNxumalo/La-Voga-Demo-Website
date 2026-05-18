import Link from "next/link";
import type { ReactNode } from "react";

type DashboardShellProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

const links = [
  { href: "/manager", label: "Manager" },
  { href: "/receptionist", label: "Receptionist" },
  { href: "/waiter", label: "Waiter" },
  { href: "/chef", label: "Chef" }
];

export function DashboardShell({ title, subtitle, children }: DashboardShellProps) {
  return (
    <main>
      <h1>{title}</h1>
      <p>{subtitle}</p>
      <div className="card">
        {links.map((link) => (
          <Link key={link.href} href={link.href} style={{ marginRight: "1rem" }}>
            {link.label}
          </Link>
        ))}
      </div>
      {children}
    </main>
  );
}

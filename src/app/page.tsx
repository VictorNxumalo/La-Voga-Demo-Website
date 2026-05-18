import Link from "next/link";

const modules = [
  { href: "/login", label: "Sign in", desc: "Authenticate staff access by role" },
  { href: "/manager", label: "Manager", desc: "Manage workers and menu" },
  { href: "/receptionist", label: "Receptionist", desc: "Tables and reservations" },
  { href: "/waiter", label: "Waiter", desc: "Orders and meal items" },
  { href: "/chef", label: "Chef", desc: "Kitchen queue and statuses" }
];

export default function HomePage() {
  return (
    <main>
      <h1>Restaurant Management System</h1>
      <p>Multi-branch operations dashboard built with Next.js + Supabase.</p>
      <div className="grid">
        {modules.map((module) => (
          <div className="card" key={module.href}>
            <h3>{module.label}</h3>
            <p>{module.desc}</p>
            <Link href={module.href}>Open</Link>
          </div>
        ))}
      </div>
    </main>
  );
}

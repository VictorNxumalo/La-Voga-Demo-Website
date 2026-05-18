-- Public website submissions (contact + reservation requests)

create table website_contact_messages (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  full_name text not null,
  email text not null,
  subject text not null default '',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table website_reservation_requests (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text not null,
  requested_start timestamptz not null,
  guest_count int not null check (guest_count > 0 and guest_count <= 24),
  notes text not null default '',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'declined')),
  created_at timestamptz not null default now()
);

create index idx_website_contact_branch_created on website_contact_messages (branch_id, created_at desc);
create index idx_website_reservation_branch_created on website_reservation_requests (branch_id, created_at desc);

alter table website_contact_messages enable row level security;
alter table website_reservation_requests enable row level security;

-- Anonymous visitors may submit for any branch (branch_id validated client-side from public config)
create policy website_contact_public_insert on website_contact_messages
for insert
to anon, authenticated
with check (branch_id is not null);

create policy website_reservation_public_insert on website_reservation_requests
for insert
to anon, authenticated
with check (branch_id is not null);

create policy website_contact_staff_read on website_contact_messages
for select
using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
);

create policy website_reservation_staff_read on website_reservation_requests
for select
using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
);

create policy website_contact_staff_update on website_contact_messages
for update
using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
);

create policy website_reservation_staff_update on website_reservation_requests
for update
using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('receptionist', 'manager')
);

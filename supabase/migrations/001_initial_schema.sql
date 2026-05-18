create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create type employee_role as enum ('manager', 'receptionist', 'waiter', 'chef');
create type reservation_status as enum ('booked', 'checked_in', 'seated', 'cancelled', 'completed', 'no_show');
create type order_status as enum ('new', 'in_kitchen', 'ready', 'served', 'closed', 'cancelled');
create type meal_item_status as enum ('pending', 'preparing', 'ready', 'served', 'cancelled');
create type payment_method as enum ('cash', 'check', 'card');
create type payment_status as enum ('pending', 'paid', 'failed', 'voided');
create type notification_type as enum ('reservation_confirmation', 'reservation_reminder', 'reservation_cancellation');
create type notification_status as enum ('queued', 'sent', 'failed');

create table restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table branches (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references restaurants(id) on delete cascade,
  name text not null,
  timezone text not null default 'UTC',
  created_at timestamptz not null default now()
);

create table employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  full_name text not null,
  role employee_role not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (user_id),
  unique (branch_id, full_name)
);

create table menus (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table menu_sections (
  id uuid primary key default gen_random_uuid(),
  menu_id uuid not null references menus(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

create table menu_items (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references menu_sections(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  name text not null,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  is_available boolean not null default true
);

create table restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  table_number text not null,
  max_capacity int not null check (max_capacity > 0),
  layout_name text not null default 'main',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (branch_id, table_number)
);

create table table_seats (
  id uuid primary key default gen_random_uuid(),
  table_id uuid not null references restaurant_tables(id) on delete cascade,
  seat_number int not null check (seat_number > 0),
  unique (table_id, seat_number)
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  created_at timestamptz not null default now()
);

create table reservations (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  table_id uuid not null references restaurant_tables(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  guest_count int not null check (guest_count > 0),
  start_time timestamptz not null,
  end_time timestamptz not null,
  status reservation_status not null default 'booked',
  notes text not null default '',
  created_by uuid references employees(id),
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

alter table reservations
  add constraint reservations_no_overlap
  exclude using gist (
    table_id with =,
    tstzrange(start_time, end_time, '[)') with &&
  )
  where (status in ('booked', 'checked_in', 'seated'));

create table orders (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  table_id uuid not null references restaurant_tables(id),
  reservation_id uuid references reservations(id),
  waiter_id uuid references employees(id),
  chef_id uuid references employees(id),
  status order_status not null default 'new',
  notes text not null default '',
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table meals (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  seat_id uuid references table_seats(id),
  guest_label text not null default ''
);

create table meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references meals(id) on delete cascade,
  menu_item_id uuid not null references menu_items(id),
  item_name text not null,
  unit_price numeric(10,2) not null check (unit_price >= 0),
  quantity int not null default 1 check (quantity > 0),
  status meal_item_status not null default 'pending',
  notes text not null default ''
);

create table bills (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  branch_id uuid not null references branches(id) on delete cascade,
  subtotal numeric(10,2) not null default 0 check (subtotal >= 0),
  tax_amount numeric(10,2) not null default 0 check (tax_amount >= 0),
  discount_amount numeric(10,2) not null default 0 check (discount_amount >= 0),
  total_amount numeric(10,2) not null default 0 check (total_amount >= 0),
  status payment_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table bill_items (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills(id) on delete cascade,
  meal_item_id uuid not null references meal_items(id),
  item_name text not null,
  quantity int not null,
  unit_price numeric(10,2) not null,
  line_total numeric(10,2) not null
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills(id) on delete cascade,
  method payment_method not null,
  amount numeric(10,2) not null check (amount >= 0),
  status payment_status not null default 'paid',
  reference_no text not null default '',
  paid_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  branch_id uuid not null references branches(id) on delete cascade,
  reservation_id uuid not null references reservations(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  type notification_type not null,
  status notification_status not null default 'queued',
  channel text not null default 'sms',
  message text not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_employees_branch_role on employees (branch_id, role);
create index idx_menus_branch on menus (branch_id) where is_active = true;
create index idx_menu_items_branch on menu_items (branch_id, is_available);
create index idx_tables_branch_layout on restaurant_tables (branch_id, layout_name);
create index idx_reservations_branch_window on reservations (branch_id, start_time, end_time);
create index idx_orders_branch_status on orders (branch_id, status);
create index idx_meal_items_status on meal_items (status);
create index idx_notifications_status_type on notifications (status, type);

alter table restaurants enable row level security;
alter table branches enable row level security;
alter table employees enable row level security;
alter table menus enable row level security;
alter table menu_sections enable row level security;
alter table menu_items enable row level security;
alter table restaurant_tables enable row level security;
alter table table_seats enable row level security;
alter table customers enable row level security;
alter table reservations enable row level security;
alter table orders enable row level security;
alter table meals enable row level security;
alter table meal_items enable row level security;
alter table bills enable row level security;
alter table bill_items enable row level security;
alter table payments enable row level security;
alter table notifications enable row level security;

create or replace function current_employee_role()
returns employee_role
language sql
stable
as $$
  select role
  from employees
  where user_id = auth.uid()
  limit 1
$$;

create or replace function current_employee_branch()
returns uuid
language sql
stable
as $$
  select branch_id
  from employees
  where user_id = auth.uid()
  limit 1
$$;

create policy branch_scope_branches_select on branches
for select using (id = current_employee_branch());

create policy employee_branch_read on employees
for select using (branch_id = current_employee_branch());

create policy manager_employee_write on employees
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() = 'manager'
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() = 'manager'
);

create policy menu_branch_read on menus
for select using (branch_id = current_employee_branch());

create policy menu_manager_write on menus
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() = 'manager'
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() = 'manager'
);

create policy menu_sections_read on menu_sections
for select using (
  exists (
    select 1
    from menus m
    where m.id = menu_sections.menu_id
      and m.branch_id = current_employee_branch()
  )
);

create policy menu_sections_manager_write on menu_sections
for all using (
  current_employee_role() = 'manager'
  and exists (
    select 1
    from menus m
    where m.id = menu_sections.menu_id
      and m.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() = 'manager'
  and exists (
    select 1
    from menus m
    where m.id = menu_sections.menu_id
      and m.branch_id = current_employee_branch()
  )
);

create policy menu_items_read on menu_items
for select using (branch_id = current_employee_branch());

create policy menu_items_manager_write on menu_items
for all using (
  current_employee_role() = 'manager'
  and branch_id = current_employee_branch()
)
with check (
  current_employee_role() = 'manager'
  and branch_id = current_employee_branch()
);

create policy tables_read on restaurant_tables
for select using (branch_id = current_employee_branch());

create policy tables_reception_manager_write on restaurant_tables
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
);

create policy seats_read on table_seats
for select using (
  exists (
    select 1
    from restaurant_tables t
    where t.id = table_seats.table_id
      and t.branch_id = current_employee_branch()
  )
);

create policy seats_reception_manager_write on table_seats
for all using (
  current_employee_role() in ('manager', 'receptionist')
  and exists (
    select 1
    from restaurant_tables t
    where t.id = table_seats.table_id
      and t.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() in ('manager', 'receptionist')
  and exists (
    select 1
    from restaurant_tables t
    where t.id = table_seats.table_id
      and t.branch_id = current_employee_branch()
  )
);

create policy customers_staff_rw on customers
for all using (
  current_employee_role() in ('manager', 'receptionist', 'waiter', 'chef')
)
with check (
  current_employee_role() in ('manager', 'receptionist', 'waiter', 'chef')
);

create policy reservations_read on reservations
for select using (branch_id = current_employee_branch());

create policy reservations_reception_manager_write on reservations
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
);

create policy orders_read on orders
for select using (branch_id = current_employee_branch());

create policy orders_waiter_manager_write on orders
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'waiter')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'waiter')
);

create policy meals_read on meals
for select using (
  exists (
    select 1
    from orders o
    where o.id = meals.order_id
      and o.branch_id = current_employee_branch()
  )
);

create policy meals_waiter_manager_write on meals
for all using (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from orders o
    where o.id = meals.order_id
      and o.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from orders o
    where o.id = meals.order_id
      and o.branch_id = current_employee_branch()
  )
);

create policy meal_items_read on meal_items
for select using (
  exists (
    select 1
    from meals m
    join orders o on o.id = m.order_id
    where m.id = meal_items.meal_id
      and o.branch_id = current_employee_branch()
  )
);

create policy meal_items_waiter_chef_manager_write on meal_items
for all using (
  current_employee_role() in ('manager', 'waiter', 'chef')
  and exists (
    select 1
    from meals m
    join orders o on o.id = m.order_id
    where m.id = meal_items.meal_id
      and o.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() in ('manager', 'waiter', 'chef')
  and exists (
    select 1
    from meals m
    join orders o on o.id = m.order_id
    where m.id = meal_items.meal_id
      and o.branch_id = current_employee_branch()
  )
);

create policy bills_read on bills
for select using (branch_id = current_employee_branch());

create policy bills_waiter_manager_write on bills
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'waiter')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'waiter')
);

create policy bill_items_read on bill_items
for select using (
  exists (
    select 1
    from bills b
    where b.id = bill_items.bill_id
      and b.branch_id = current_employee_branch()
  )
);

create policy bill_items_waiter_manager_write on bill_items
for all using (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from bills b
    where b.id = bill_items.bill_id
      and b.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from bills b
    where b.id = bill_items.bill_id
      and b.branch_id = current_employee_branch()
  )
);

create policy payments_read on payments
for select using (
  exists (
    select 1
    from bills b
    where b.id = payments.bill_id
      and b.branch_id = current_employee_branch()
  )
);

create policy payments_waiter_manager_write on payments
for all using (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from bills b
    where b.id = payments.bill_id
      and b.branch_id = current_employee_branch()
  )
)
with check (
  current_employee_role() in ('manager', 'waiter')
  and exists (
    select 1
    from bills b
    where b.id = payments.bill_id
      and b.branch_id = current_employee_branch()
  )
);

create policy notifications_read on notifications
for select using (branch_id = current_employee_branch());

create policy notifications_reception_manager_write on notifications
for all using (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
)
with check (
  branch_id = current_employee_branch()
  and current_employee_role() in ('manager', 'receptionist')
);

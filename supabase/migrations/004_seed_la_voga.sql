-- La Voga Tsakane — MVP seed (stable IDs for website/js/site-config.js)

insert into restaurants (id, name)
values ('a1111111-1111-1111-1111-111111111101', 'La Voga')
on conflict (id) do nothing;

insert into branches (id, restaurant_id, name, timezone)
values (
  'a1111111-1111-1111-1111-111111111102',
  'a1111111-1111-1111-1111-111111111101',
  'La Voga Tsakane',
  'Africa/Johannesburg'
)
on conflict (id) do nothing;

insert into menus (id, branch_id, name, is_active)
values (
  'a1111111-1111-1111-1111-111111111103',
  'a1111111-1111-1111-1111-111111111102',
  'La Vama Menu',
  true
)
on conflict (id) do nothing;

insert into menu_sections (id, menu_id, name, sort_order)
values (
  'a1111111-1111-1111-1111-111111111104',
  'a1111111-1111-1111-1111-111111111103',
  'Kotas',
  1
)
on conflict (id) do nothing;

insert into menu_items (branch_id, section_id, name, description, price, is_available)
values
  (
    'a1111111-1111-1111-1111-111111111102',
    'a1111111-1111-1111-1111-111111111104',
    'The Classic',
    'Polony, cheese, chips & atchar',
    65.00,
    true
  ),
  (
    'a1111111-1111-1111-1111-111111111102',
    'a1111111-1111-1111-1111-111111111104',
    'The Full House',
    'Russian, polony, cheese, chips & atchar',
    85.00,
    true
  ),
  (
    'a1111111-1111-1111-1111-111111111102',
    'a1111111-1111-1111-1111-111111111104',
    'Jalapeño',
    'Mince, jalapeño & cheddar cheese',
    140.00,
    true
  );

insert into restaurant_tables (branch_id, table_number, max_capacity, layout_name)
values
  ('a1111111-1111-1111-1111-111111111102', '1', 2, 'main'),
  ('a1111111-1111-1111-1111-111111111102', '2', 4, 'main'),
  ('a1111111-1111-1111-1111-111111111102', '3', 6, 'main'),
  ('a1111111-1111-1111-1111-111111111102', '4', 8, 'main')
on conflict (branch_id, table_number) do nothing;

-- Focused NearStock launch categories.
-- Keep the existing category IDs so current requests and seller selections remain valid.
update public.categories
set
  is_active = name in (
    'Hardware & Plumbing',
    'Electrical',
    'Construction Materials',
    'Tools & Machinery',
    'Industrial Supplies'
  ),
  is_launch_category = name in (
    'Hardware & Plumbing',
    'Electrical',
    'Construction Materials',
    'Tools & Machinery',
    'Industrial Supplies'
  ),
  sort_order = case name
    when 'Hardware & Plumbing' then 1
    when 'Electrical' then 2
    when 'Construction Materials' then 3
    when 'Tools & Machinery' then 4
    when 'Industrial Supplies' then 5
    else 99
  end,
  updated_at = now()
where name in (
  'Hardware & Plumbing',
  'Electrical',
  'Construction Materials',
  'Tools & Machinery',
  'Industrial Supplies',
  'Automobile Parts'
);

-- Ensure the five launch categories exist even if an environment was seeded differently.
insert into public.categories (name, slug, description, icon, is_active, is_launch_category, sort_order)
values
  ('Hardware & Plumbing', 'hardware-plumbing', 'Pipes, fittings, valves, sanitary ware, and hardware supplies.', 'Wrench', true, true, 1),
  ('Electrical', 'electrical', 'Wiring, switches, lighting, circuit breakers, and electrical fittings.', 'Zap', true, true, 2),
  ('Construction Materials', 'construction-materials', 'Cement, steel, tiles, paints, and building materials.', 'Building2', true, true, 3),
  ('Tools & Machinery', 'tools-machinery', 'Power tools, hand tools, and machinery for professionals.', 'Hammer', true, true, 4),
  ('Industrial Supplies', 'industrial-supplies', 'Industrial components, bearings, motors, and maintenance supplies.', 'Factory', true, true, 5)
on conflict (name) do update set
  is_active = true,
  is_launch_category = true,
  sort_order = excluded.sort_order,
  updated_at = now();

update public.categories
set is_active = false, is_launch_category = false, updated_at = now()
where name = 'Automobile Parts';

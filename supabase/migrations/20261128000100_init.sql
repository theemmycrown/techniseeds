-- Tecniseeds management system: schema and access rules for live mode (Supabase Postgres).
-- Access is enforced here with row-level security, so it holds even if someone calls the API directly.
-- The app's demo mode (src/lib/store.ts) mirrors these rules.

create type app_role as enum ('md', 'admin', 'accountant', 'warehouse');

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role app_role not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Role of the signed-in user, read from profiles (never from the token), and only while active.
create function current_role_name() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid() and active
$$;

create function has_role(variadic roles app_role[]) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(current_role_name() = any (roles), false)
$$;

-- ---------- Finance ----------

create table expense_categories (
  name text primary key,
  created_at timestamptz not null default now()
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null,
  amount numeric(14, 2) not null check (amount > 0),
  category text not null references expense_categories (name) on update cascade,
  description text not null check (length(trim(description)) > 0),
  payee text not null check (length(trim(payee)) > 0),
  payment_method text not null check (payment_method in ('Bank transfer', 'Cash', 'Cheque', 'POS / Card')),
  reference text not null default '',
  status text not null default 'active' check (status in ('active', 'void')),
  void_reason text,
  created_by uuid not null default auth.uid() references profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'active' or length(trim(coalesce(void_reason, ''))) > 0)
);
create index expenses_date_idx on expenses (expense_date desc);
create index expenses_category_idx on expenses (category, expense_date);

-- ---------- Warehouse ----------

create table items (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  unit text not null,
  reorder_level numeric(14, 2) not null default 0 check (reorder_level >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table stock_movements (
  id uuid primary key default gen_random_uuid(),
  movement_type text not null check (movement_type in ('in', 'out')),
  movement_date date not null,
  item_id uuid not null references items (id),
  quantity numeric(14, 2) not null check (quantity > 0),
  party text not null check (length(trim(party)) > 0), -- supplier for 'in', customer/destination for 'out'
  reference text not null default '',
  notes text not null default '',
  status text not null default 'active' check (status in ('active', 'void')),
  void_reason text,
  recorded_by uuid not null default auth.uid() references profiles (id),
  created_at timestamptz not null default now(),
  check (status = 'active' or length(trim(coalesce(void_reason, ''))) > 0)
);
create index stock_movements_date_idx on stock_movements (movement_date desc);
create index stock_movements_item_idx on stock_movements (item_id, movement_date);

create view stock_levels with (security_invoker = true) as
select i.id as item_id, i.name, i.unit, i.reorder_level,
       coalesce(sum(case when m.movement_type = 'in' then m.quantity else -m.quantity end)
                filter (where m.status = 'active'), 0) as quantity
from items i left join stock_movements m on m.item_id = i.id
group by i.id;

-- A dispatch may not take stock below zero.
create function check_stock() returns trigger
language plpgsql security definer set search_path = public as $$
declare available numeric;
begin
  if new.movement_type = 'out' and new.status = 'active' then
    select coalesce(sum(case when movement_type = 'in' then quantity else -quantity end), 0)
      into available
      from stock_movements
     where item_id = new.item_id and status = 'active' and movement_date <= new.movement_date and id <> new.id;
    if new.quantity > available then
      raise exception 'Only % in stock on %', available, new.movement_date using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
create trigger stock_movements_check before insert or update on stock_movements
  for each row execute function check_stock();

-- ---------- Audit log (append-only) ----------

create table audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid,
  action text not null,
  entity text not null,
  entity_id text not null,
  detail jsonb not null default '{}'
);

create function write_audit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (user_id, action, entity, entity_id, detail)
  values (auth.uid(), lower(tg_op), tg_table_name,
          coalesce((case when tg_op = 'DELETE' then old.id else new.id end)::text, '-'),
          jsonb_build_object('old', case when tg_op <> 'INSERT' then to_jsonb(old) end,
                             'new', case when tg_op <> 'DELETE' then to_jsonb(new) end));
  return coalesce(new, old);
end $$;

create trigger audit_expenses after insert or update or delete on expenses for each row execute function write_audit();
create trigger audit_movements after insert or update or delete on stock_movements for each row execute function write_audit();
create trigger audit_items after insert or update or delete on items for each row execute function write_audit();
create trigger audit_profiles after insert or update or delete on profiles for each row execute function write_audit();

create function forbid_change() returns trigger language plpgsql as $$
begin raise exception 'The audit log cannot be changed'; end $$;
create trigger audit_log_immutable before update or delete on audit_log for each row execute function forbid_change();
create trigger audit_log_no_truncate before truncate on audit_log for each statement execute function forbid_change();

-- Records are voided, never deleted; only status/void fields and (for expenses) details may change.
create function touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger expenses_touch before update on expenses for each row execute function touch_updated_at();

-- ---------- Row-level security: the PRD access matrix ----------

alter table profiles enable row level security;
alter table expense_categories enable row level security;
alter table expenses enable row level security;
alter table items enable row level security;
alter table stock_movements enable row level security;
alter table audit_log enable row level security;

-- Profiles: everyone sees their own; MD and admins see and manage all.
create policy profiles_self on profiles for select using (id = auth.uid() or has_role('md', 'admin'));
create policy profiles_manage on profiles for all using (has_role('md', 'admin')) with check (has_role('md', 'admin'));

-- Finance: MD, admin, accountant read; admin and accountant write. Warehouse staff: nothing.
create policy categories_read on expense_categories for select using (has_role('md', 'admin', 'accountant'));
create policy categories_write on expense_categories for insert with check (has_role('admin', 'accountant'));
create policy expenses_read on expenses for select using (has_role('md', 'admin', 'accountant'));
create policy expenses_insert on expenses for insert with check (has_role('admin', 'accountant') and created_by = auth.uid());
create policy expenses_update on expenses for update using (has_role('admin', 'accountant') and status = 'active')
  with check (has_role('admin', 'accountant'));

-- Warehouse: MD, admin, warehouse read; warehouse staff record; warehouse and admin manage items.
create policy items_read on items for select using (has_role('md', 'admin', 'warehouse'));
create policy items_write on items for insert with check (has_role('admin', 'warehouse'));
create policy items_update on items for update using (has_role('admin', 'warehouse'));
create policy movements_read on stock_movements for select using (has_role('md', 'admin', 'warehouse'));
create policy movements_insert on stock_movements for insert with check (has_role('warehouse') and recorded_by = auth.uid());
create policy movements_void on stock_movements for update using (has_role('warehouse') and status = 'active')
  with check (has_role('warehouse'));

-- Audit log: MD and admins read.
create policy audit_read on audit_log for select using (has_role('md', 'admin'));

-- No deletes on business records for anyone through the API.
revoke delete on expenses, stock_movements, items, expense_categories from authenticated, anon;
revoke all on audit_log from anon;
revoke insert, update, delete on audit_log from authenticated;
revoke execute on function current_role_name(), has_role(app_role[]) from public, anon;
grant execute on function current_role_name(), has_role(app_role[]) to authenticated;

insert into expense_categories (name) values
  ('Salaries & Wages'), ('Transport & Logistics'), ('Fuel & Generator'), ('Utilities'), ('Rent'),
  ('Office Supplies'), ('Repairs & Maintenance'), ('Packaging Materials'), ('Marketing'),
  ('Bank Charges'), ('Taxes & Levies'), ('Miscellaneous')
on conflict do nothing;

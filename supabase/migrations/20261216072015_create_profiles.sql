-- 사용자별 프로필. Auth 사용자와 1:1이며 소유자만 읽고 고칠 수 있다.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- 소유자만 자기 행을 읽고, display_name만 고칠 수 있다.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

-- 가입 시 프로필을 만든다. 이메일은 이때 한 번만 복사하고 이후에는 동기화하지 않는다.
-- created_at과 updated_at은 같은 트랜잭션의 now()라 처음에는 값이 같다.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 수정할 때마다 DB가 updated_at을 올리고, 불변 컬럼은 되돌린다.
create function public.profiles_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.email := old.email;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_before_update
  before update on public.profiles
  for each row execute function public.profiles_before_update();

-- 이미 있는 Auth 사용자의 프로필을 채운다.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- 사용자가 저장 버튼을 눌러 남긴 결과 문서. 만든 사용자 한 명만 읽고 지울 수 있다.
create table public.saved_articles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  author text not null default '',
  url text not null,
  markdown text not null,
  saved_at timestamptz not null default now(),
  -- 같은 사용자의 같은 출처 URL은 한 항목이다. 다시 저장하면 이 행을 갱신한다.
  unique (user_id, url)
);

-- 내 글 목록은 사용자별 최신 저장순이다.
create index saved_articles_user_saved_at_idx
  on public.saved_articles (user_id, saved_at desc);

alter table public.saved_articles enable row level security;

create policy "saved_articles_select_own" on public.saved_articles
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "saved_articles_insert_own" on public.saved_articles
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_update_own" on public.saved_articles
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_articles_delete_own" on public.saved_articles
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.saved_articles from anon, authenticated;
grant select, delete on public.saved_articles to authenticated;
grant insert (user_id, title, author, url, markdown) on public.saved_articles to authenticated;
-- upsert는 충돌 시 보낸 컬럼을 모두 SET하므로 user_id와 url에도 update 권한이 필요하다.
-- 두 값은 아래 트리거가 원래대로 되돌린다.
grant update (user_id, title, author, url, markdown) on public.saved_articles to authenticated;

-- 다시 저장하면 DB가 저장 시각을 올린다. 클라이언트가 보낸 시각은 쓰지 않는다.
create function public.saved_articles_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.id := old.id;
  new.user_id := old.user_id;
  new.url := old.url;
  new.saved_at := now();
  return new;
end;
$$;

create trigger saved_articles_before_update
  before update on public.saved_articles
  for each row execute function public.saved_articles_before_update();

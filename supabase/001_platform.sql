-- Информатика платформасы: 5–11 сыныптардың БЖБ/ТЖБ (СОР/СОЧ) нәтижелері.
-- Жауап кілттері (private.pt_key, private.pt_tests) мен мұғалім құпиясөзі (private.pt_cfg) бұл файлда жоқ: олар тек базада.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.pt_cfg(
  id int primary key default 1 check (id = 1),
  teacher_hash text not null);

create table if not exists private.pt_classes(
  class_id text primary key,
  grade int not null,
  lang text not null check (lang in ('kz','ru')),
  label text not null);

create table if not exists private.pt_tests(
  test_id text primary key,
  grade int not null,
  lang text not null check (lang in ('kz','ru')),
  title text not null,
  total numeric not null check (total > 0),
  time_min int not null);

create table if not exists private.pt_key(
  test_id text not null references private.pt_tests(test_id) on delete cascade,
  ord int not null,
  part text not null,
  typ text not null check (typ in ('mcq','match','tf','fill','table')),
  pts numeric not null,
  half int,
  opt jsonb,
  k jsonb not null,
  primary key (test_id, ord),
  unique (test_id, part));

-- қай сыныпқа қай тест ашық
create table if not exists public.pt_open(
  class_id text not null,
  test_id text not null,
  opened_at timestamptz not null default now(),
  primary key (class_id, test_id));
alter table public.pt_open enable row level security;
revoke all on public.pt_open from anon, authenticated;

create table if not exists public.pt_attempts(
  id bigint generated always as identity primary key,
  aid text unique not null check (length(aid) between 6 and 40),
  tok_hash text not null,
  test_id text not null check (length(test_id) <= 40),
  class_id text not null check (length(class_id) <= 10),
  name text not null check (length(name) between 1 and 80),
  stage text not null default 'test' check (stage in ('test','done')),
  t0 timestamptz,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finished_at timestamptz,
  why text,
  cur int,
  viol jsonb not null default '[]',
  ans jsonb not null default '{}',
  perm jsonb,
  per jsonb, raw numeric, pen numeric, fin numeric);
create index if not exists pt_attempts_test_idx on public.pt_attempts(test_id, class_id);
alter table public.pt_attempts enable row level security;
revoke all on public.pt_attempts from anon, authenticated;

-- жауапты салыстыруға дайындау: тырнақшалар біріздендіріледі, бос орындар алынады (nows), бас-кіші әріп ескерілмейді (ci)
create or replace function private.pt_norm(t text, opt jsonb) returns text
language sql immutable set search_path = '' as $$
  select case when coalesce((opt ->> 'ci')::boolean, false) then lower(x) else x end
  from (select case when coalesce((opt ->> 'nows')::boolean, true)
                    then regexp_replace(y, '\s+', '', 'g')
                    else btrim(regexp_replace(y, '\s+', ' ', 'g')) end as x
        from (select translate(coalesce(t, ''), '«»“”„‘’`', '"""""''''''') as y) q0) q;
$$;

-- балл есептеу
create or replace function private.pt_score(p_test text, p_ans jsonb) returns jsonb
language plpgsql stable set search_path = '' as $$
declare r record; a jsonb; s numeric; c int; n int; i int; per jsonb := '[]'; raw numeric := 0;
  col text; kk jsonb; vv jsonb; colper numeric;
begin
  for r in select * from private.pt_key where test_id = p_test order by ord loop
    a := p_ans -> r.part; s := 0;
    if a is not null and jsonb_typeof(a) <> 'null' then
      if r.typ = 'mcq' then
        if a = r.k then s := r.pts; end if;
      elsif r.typ in ('match','tf') and jsonb_typeof(a) = 'array' then
        select count(*) into c from jsonb_array_elements(r.k) with ordinality e(x,j) where a -> (e.j::int - 1) = e.x;
        n := jsonb_array_length(r.k);
        if r.typ = 'match' then s := case when c = n then r.pts when c >= coalesce(r.half, n) then r.pts/2 else 0 end;
        else s := c * r.pts / n; end if;
      elsif r.typ = 'fill' and jsonb_typeof(a) = 'array' then
        n := jsonb_array_length(r.k); c := 0;
        for i in 0 .. n - 1 loop
          if jsonb_typeof(a -> i) = 'string' and length(a ->> i) <= 200 and exists (
               select 1 from jsonb_array_elements_text(r.k -> i) e(x)
               where private.pt_norm(e.x, r.opt) = private.pt_norm(a ->> i, r.opt)) then
            c := c + 1;
          end if;
        end loop;
        s := c * r.pts / n;
      elsif r.typ = 'table' and jsonb_typeof(a) = 'object' then
        colper := r.pts / (select count(*) from jsonb_object_keys(r.k));
        for col in select jsonb_object_keys(r.k) loop
          kk := r.k -> col; vv := a -> col;
          if vv is not null and jsonb_typeof(vv) = 'array' then
            select count(*) into c from jsonb_array_elements(kk) with ordinality e(x,j) where vv -> (e.j::int - 1) = e.x;
            n := jsonb_array_length(kk);
            s := s + case when c = n then colper when c = n - 1 then colper/2 else 0 end;
          end if;
        end loop;
      end if;
    end if;
    s := round(s, 2);
    per := per || to_jsonb(s); raw := raw + s;
  end loop;
  return jsonb_build_object('per', per, 'raw', raw);
end $$;

create or replace function private.pt_check(p_viol jsonb, p_ans jsonb, p_perm jsonb) returns void
language plpgsql immutable set search_path = '' as $$
begin
  if p_viol is not null and (jsonb_typeof(p_viol) <> 'array' or jsonb_array_length(p_viol) > 60) then raise exception 'bad viol'; end if;
  if p_ans is not null and (jsonb_typeof(p_ans) <> 'object' or length(p_ans::text) > 12000) then raise exception 'bad ans'; end if;
  if p_perm is not null and (jsonb_typeof(p_perm) <> 'object' or length(p_perm::text) > 3000) then raise exception 'bad perm'; end if;
end $$;

create or replace function private.pt_res(r public.pt_attempts) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('per', r.per, 'raw', r.raw, 'pen', r.pen, 'fin', r.fin, 'why', r.why,
    'at', round(extract(epoch from r.finished_at) * 1000));
$$;

-- жазбаны ашу (тек ашық тестке) немесе жаңарту (тек оқушының токенімен)
create or replace function private.pt_upsert(p_test text, p_class text, p_aid text, p_tok text, p_name text, p_t0 bigint,
  p_viol jsonb, p_ans jsonb, p_perm jsonb, p_cur int) returns public.pt_attempts
language plpgsql set search_path = '' as $$
declare h text; r public.pt_attempts;
begin
  if p_tok is null or length(p_tok) < 16 or length(p_tok) > 64 then raise exception 'bad token'; end if;
  perform private.pt_check(p_viol, p_ans, p_perm);
  h := encode(extensions.digest(p_tok, 'sha256'), 'hex');
  select * into r from public.pt_attempts where aid = p_aid for update;
  if not found then
    if not exists (select 1 from public.pt_open o
        join private.pt_classes c on c.class_id = o.class_id
        join private.pt_tests t on t.test_id = o.test_id
        where o.class_id = p_class and o.test_id = p_test and t.grade = c.grade and t.lang = c.lang) then
      raise exception 'closed' using errcode = 'TCLSD';
    end if;
    if p_name is null or length(trim(p_name)) < 1 then raise exception 'bad name'; end if;
    insert into public.pt_attempts(aid, tok_hash, test_id, class_id, name, t0, viol, ans, perm, cur)
    values (p_aid, h, p_test, p_class, left(trim(p_name), 80),
      case when p_t0 > 0 then to_timestamp(p_t0 / 1000.0) end,
      coalesce(p_viol, '[]'), coalesce(p_ans, '{}'), p_perm, p_cur)
    returning * into r;
    return r;
  end if;
  if r.tok_hash is distinct from h or r.test_id is distinct from p_test then
    raise exception 'forbidden' using errcode = '42501'; end if;
  if r.stage = 'done' then return r; end if;
  update public.pt_attempts set
    viol = case when jsonb_array_length(coalesce(p_viol, '[]')) >= jsonb_array_length(r.viol) then coalesce(p_viol, '[]') else r.viol end,
    ans = coalesce(p_ans, r.ans), perm = coalesce(r.perm, p_perm), cur = coalesce(p_cur, r.cur), updated_at = now()
  where id = r.id returning * into r;
  return r;
end $$;

create or replace function private.pt_grade(r public.pt_attempts) returns public.pt_attempts
language plpgsql set search_path = '' as $$
declare sc jsonb; v_pen numeric; v_tot numeric;
begin
  select total into v_tot from private.pt_tests where test_id = r.test_id;
  sc := private.pt_score(r.test_id, r.ans);
  v_pen := least(jsonb_array_length(r.viol), coalesce(v_tot, 0));
  update public.pt_attempts set per = sc -> 'per', raw = (sc ->> 'raw')::numeric, pen = v_pen,
    fin = greatest(0, (sc ->> 'raw')::numeric - v_pen)
  where id = r.id returning * into r;
  return r;
end $$;

create or replace function public.pt_open_list(p_class text) returns jsonb
language sql security definer stable set search_path = '' as $$
  select coalesce(jsonb_agg(o.test_id order by o.test_id), '[]')
  from public.pt_open o
  join private.pt_classes c on c.class_id = o.class_id
  join private.pt_tests t on t.test_id = o.test_id
  where o.class_id = p_class and t.grade = c.grade and t.lang = c.lang;
$$;

create or replace function public.pt_save(p_test text, p_class text, p_aid text, p_tok text, p_name text, p_t0 bigint,
  p_viol jsonb, p_ans jsonb, p_perm jsonb, p_cur int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.pt_attempts;
begin
  r := private.pt_upsert(p_test, p_class, p_aid, p_tok, p_name, p_t0, p_viol, p_ans, p_perm, p_cur);
  return jsonb_build_object('stage', r.stage, 'res', case when r.stage = 'done' then private.pt_res(r) end);
end $$;

create or replace function public.pt_finish(p_test text, p_class text, p_aid text, p_tok text, p_name text, p_t0 bigint,
  p_viol jsonb, p_ans jsonb, p_perm jsonb, p_why text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.pt_attempts;
begin
  r := private.pt_upsert(p_test, p_class, p_aid, p_tok, p_name, p_t0, p_viol, p_ans, p_perm, null);
  if r.stage <> 'done' then
    update public.pt_attempts set stage = 'done', finished_at = now(), updated_at = now(),
      why = case when p_why in ('user','time','viol') then p_why else 'user' end
    where id = r.id returning * into r;
    r := private.pt_grade(r);
  end if;
  return jsonb_build_object('stage', r.stage, 'res', private.pt_res(r));
end $$;

create or replace function public.pt_state(p_aid text, p_tok text) returns jsonb
language plpgsql security definer stable set search_path = '' as $$
declare r public.pt_attempts;
begin
  select * into r from public.pt_attempts where aid = p_aid;
  if not found then return jsonb_build_object('stage', 'missing'); end if;
  if r.tok_hash is distinct from encode(extensions.digest(coalesce(p_tok, ''), 'sha256'), 'hex') then
    raise exception 'forbidden' using errcode = '42501'; end if;
  return jsonb_build_object('stage', r.stage, 'res', case when r.stage = 'done' then private.pt_res(r) end);
end $$;

-- мұғалім функциялары (құпиясөзбен)
create or replace function private.pt_auth(p_pass text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_pass is null or not exists (select 1 from private.pt_cfg where teacher_hash = extensions.crypt(p_pass, teacher_hash)) then
    perform pg_sleep(1);
    raise exception 'auth' using errcode = '28P01';
  end if;
end $$;

create or replace function private.pt_meta() returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'open', coalesce((select jsonb_agg(jsonb_build_object('c', class_id, 't', test_id,
        'at', round(extract(epoch from opened_at) * 1000))) from public.pt_open), '[]'),
    'counts', coalesce((select jsonb_agg(jsonb_build_object('t', test_id, 'c', class_id, 'done', d, 'live', l, 'last', m))
        from (select test_id, class_id, count(*) filter (where stage = 'done') d, count(*) filter (where stage = 'test') l,
                round(extract(epoch from max(updated_at)) * 1000) m
              from public.pt_attempts group by 1, 2) q), '[]'));
$$;

create or replace function public.pt_t_list(p_pass text, p_test text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.pt_auth(p_pass);
  return jsonb_build_object('meta', private.pt_meta(), 'rows', case when p_test is null then '[]'::jsonb else
    coalesce((select jsonb_agg(jsonb_build_object(
      'id', a.id, 'test', a.test_id, 'cls', a.class_id, 'name', a.name, 'stage', a.stage,
      't0', round(extract(epoch from coalesce(a.t0, a.started_at)) * 1000),
      'upd', round(extract(epoch from a.updated_at) * 1000),
      'viol', a.viol, 'cur', a.cur,
      'ans', case when a.stage = 'test' then a.ans end,
      'res', case when a.stage = 'done' then private.pt_res(a) end) order by a.id)
    from public.pt_attempts a where a.test_id = p_test), '[]'::jsonb) end);
end $$;

create or replace function public.pt_t_setopen(p_pass text, p_class text, p_test text, p_open boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.pt_auth(p_pass);
  if not exists (select 1 from private.pt_classes c join private.pt_tests t on t.grade = c.grade and t.lang = c.lang
      where c.class_id = p_class and t.test_id = p_test) then raise exception 'bad class or test'; end if;
  if p_open then insert into public.pt_open(class_id, test_id) values (p_class, p_test) on conflict do nothing;
  else delete from public.pt_open where class_id = p_class and test_id = p_test; end if;
  return private.pt_meta();
end $$;

create or replace function public.pt_t_delete(p_pass text, p_ids bigint[]) returns int
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  perform private.pt_auth(p_pass);
  delete from public.pt_attempts where id = any(p_ids);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.pt_t_passwd(p_pass text, p_new text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform private.pt_auth(p_pass);
  if p_new is null or length(p_new) < 8 then raise exception 'short'; end if;
  update private.pt_cfg set teacher_hash = extensions.crypt(p_new, extensions.gen_salt('bf'));
  return 'ok';
end $$;

-- кілт түзетілсе: аяқталған жұмыстарды қайта есептеу
create or replace function public.pt_t_rescore(p_pass text, p_test text) returns int
language plpgsql security definer set search_path = '' as $$
declare r public.pt_attempts; n int := 0;
begin
  perform private.pt_auth(p_pass);
  for r in select * from public.pt_attempts where test_id = p_test and stage = 'done' for update loop
    perform private.pt_grade(r); n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.pt_open_list, public.pt_save, public.pt_finish, public.pt_state,
  public.pt_t_list, public.pt_t_setopen, public.pt_t_delete, public.pt_t_passwd, public.pt_t_rescore from public, authenticated;
grant execute on function public.pt_open_list, public.pt_save, public.pt_finish, public.pt_state,
  public.pt_t_list, public.pt_t_setopen, public.pt_t_delete, public.pt_t_passwd, public.pt_t_rescore to anon;

-- сыныптар
insert into private.pt_classes(class_id, grade, lang, label) values
  ('5b',5,'ru','5 «Б»'),('6a',6,'ru','6 «А»'),('6b',6,'ru','6 «Б»'),
  ('7a',7,'ru','7 «А»'),('7b',7,'ru','7 «Б»'),('7v',7,'kz','7 «В»'),
  ('8a',8,'ru','8 «А»'),('8b',8,'ru','8 «Б»'),
  ('9a',9,'ru','9 «А»'),('9b',9,'ru','9 «Б»'),('9v',9,'kz','9 «В»'),('9e',9,'kz','9 «Е»'),
  ('10a',10,'ru','10 «А»'),('10d',10,'kz','10 «Д»'),('11a',11,'ru','11 «А»'),('11v',11,'kz','11 «В»')
on conflict (class_id) do update set grade = excluded.grade, lang = excluded.lang, label = excluded.label;

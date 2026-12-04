-- 기관 공용 평가 도구 목록: 관리자가 직무별로 고른 도구 '이름'만 둔다 ({"OT": ["MBI", ...], "PT": [...]}).
-- 환자 정보·점수는 없다. 구성원은 읽기만, 관리자만 바꾼다(기존 org_admin_update 정책 + 칸 단위 권한).
alter table public.organizations add column if not exists shared_tools jsonb not null default '{}'::jsonb
  check (jsonb_typeof(shared_tools) = 'object' and pg_column_size(shared_tools) < 8000);
grant select (shared_tools), update (shared_tools) on public.organizations to authenticated;
create or replace function public.audit_org_settings()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare d jsonb := '{}'::jsonb;
begin
  if new.ai_enabled is distinct from old.ai_enabled then d := d || jsonb_build_object('ai_enabled', new.ai_enabled); end if;
  if new.ai_basis is distinct from old.ai_basis then d := d || jsonb_build_object('ai_basis', new.ai_basis); end if;
  if new.ai_tier is distinct from old.ai_tier then d := d || jsonb_build_object('ai_tier', new.ai_tier); end if;
  if new.messaging_enabled is distinct from old.messaging_enabled then d := d || jsonb_build_object('messaging_enabled', new.messaging_enabled); end if;
  if new.patient_retention_days is distinct from old.patient_retention_days then d := d || jsonb_build_object('patient_retention_days', new.patient_retention_days); end if;
  if new.show_names is distinct from old.show_names then d := d || jsonb_build_object('show_names', new.show_names); end if;
  if new.shared_tools is distinct from old.shared_tools then d := d || jsonb_build_object('shared_tools', true); end if;
  if new.name is distinct from old.name then d := d || jsonb_build_object('name', new.name); end if;
  if d <> '{}'::jsonb then
    insert into public.audit_log (org_id, actor, action, target_type, target_id, detail)
    values (new.id, auth.uid(), 'org.settings', 'organization', new.id::text, d);
  end if;
  return new;
end $function$;

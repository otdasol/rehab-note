# DB 변경 기록

Supabase 프로젝트 `orlabcbhnarulribebvy`에 적용된 마이그레이션 목록 (2026-10-26 기준).
원문 SQL은 Supabase에 그대로 남아 있다. 새 PC에서 Supabase 연결 후 아래로 꺼내 볼 수 있다:

```sql
select version, name, statements from supabase_migrations.schema_migrations order by version;
```

| 버전 | 이름 | 내용 |
|---|---|---|
| 20261024134117 | ai_usage_counter | 기기별 하루 AI 사용 횟수 표 `ai_usage(device_id, day, kind, count)`, `ai_usage_take()` |
| 20261024142856 ~ 20261025054016 | ai_usage_*_kind | kind에 record·ideas·summary·review·report 추가 |
| 20261025014142 | ai_usage_retention_30d | 사용 횟수는 30일만 보관 |
| 20261025115546 | institution_core | 기관·구성원·초대(해시)·기기·감사 기록, RLS, 초대/가입/해지 함수 |
| 20261025115629 | institution_patient_data | 환자 토큰·동의·연락처·리포트·추적·월 집계 표와 RLS, 동의 철회·퇴원 함수 |
| 20261025115648 | institution_audit_fix_and_purge | 감사 트리거, 매일 새벽 3시 자동 파기(pg_cron) |
| 20261025115717 | institution_function_grants | 함수 실행 권한 정리 |
| 20261025120710 | institution_app_hardening | 칸 단위 권한, `ai_check()`(서비스 권한 전용) |
| 20261025121306 | institution_org_settings_audit | 기관 설정 변경 감사 기록 |
| 20261025122529 | audit_log_event_internal_only | `log_event`를 사용자가 직접 못 부르게 |

새 마이그레이션을 적용하면 이 표에도 한 줄 추가한다.
| 20261026 | invite_multi_use | `invites.max_uses`(1~50)·`use_count`. `create_invite(p_org, p_role, p_max_uses=1, p_days=7)`: 관리자 초대는 1명만. `accept_invite`는 횟수 안에서 여러 명 허용, 이미 활동 중인 구성원은 횟수 안 깎음. 앱의 "여러 명 · 30일"은 20명·30일 |
| 20261026 | invite_drop_old_signature | 옛 `create_invite(uuid, member_role)` 삭제 (rpc 모호성 방지) |
| 20261026 | pc_relay | PC 받기함 중계 표 `pc_relay`(pair_id, ciphertext), anon 읽기·삭제/로그인 쓰기, realtime 발행, 5분마다 10분 지난 행 삭제(`purge_pc_relay`) |
| 20261026 | pc_relay_insert_policy | 쓰기 정책을 `auth.uid() is not null`로 단순화 |
| 20261026 | org_show_names | `organizations.show_names`(기본 false): 치료사 폰 안에서 환자 이름 표시 허용 여부 |
| 20261026 | org_show_names_update_grant | 관리자가 `organizations.show_names`를 바꿀 수 있게 칸 단위 update 권한 추가 (빠져 있어서 토글이 "권한이 없어요"로 실패했음) |
| 20261026 | audit_org_show_names | 기관 설정 감사 트리거에 show_names 포함 |
| 20261028 | ai_usage_kind_chart | `ai_usage.kind` 허용값에 `chart`(차트 사진 글 정리) 추가 |
| 20261030 | org_ai_tier | `organizations.ai_tier`(basic/pro) + update 권한 + 감사 트리거 + `ai_usage.kind`에 `papers` 허용 — 파일 `20261030_org_ai_tier.sql`, **2026-11-04 적용됨(사용자 "배포 허용")**. 같은 날 실수로 중복 생성된 기관 5개도 삭제 |
| 20261204 | org_shared_tools | `organizations.shared_tools`(jsonb, 직무별 도구 이름 목록 — 기관 공용 평가 도구) + select·update 칸 권한 + 감사 트리거(`shared_tools: true`만 남김) — 파일 `20261204_org_shared_tools.sql`, **2026-12-04 적용됨(사용자 "배포 허용")** |

서버 함수 배포 기록: 2026-12-04 `ai` v28 · `ai-next` v14 (커밋 `6662455` — 무료판 문 `freeGate`, 토큰 없는 요청은 papers만).
서버 함수 배포 기록: 2026-12-05 `ai` v29 · `ai-next` v15 (커밋 `18d0015` — 논문 찾기를 PubMed 서지 검색으로: 최근 10년·대표 학술지 우선, AI 웹 검색 없음). 사용자 "배포 허용". · 2026-12-05 `ai` v30 · `ai-next` v16 (커밋 `e84295b` — papers op에 스터디 방식 `mode:"study"`와 오늘의 문제 `quiz`, 새 kind·마이그레이션 없음). 사용자 "배포 허용". · 2026-12-05 `ai` v31 · `ai-next` v17 (커밋 `ed7f331` — 스터디 요약을 항목마다 2~4문장·해요체로, 지시문만 바뀜). 사용자 "배포 허용".

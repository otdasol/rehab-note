# CLAUDE.md — Rehab노트 / AI Rehab노트 개발 지침

작업치료사가 만드는 재활 기록 앱. **답은 항상 한국어**, 바꾼 것은 두 번 확인한다.
현재 상태·남은 일·대화로만 정한 것은 `PROJECT_HANDOFF.md`에 있다 — 세션을 시작하면 그 문서를 먼저 읽는다.

## 0. 먼저 지킬 규칙

- **코드 수정과 GitHub 푸시는 사용자 승인 뒤에.** 바꿀 내용·파일을 먼저 말하고, "진행해"/"올려" 같은 말을 받은 뒤 한다. 로컬 커밋은 해도 되지만 `git push`는 승인 뒤.
- **운영 서버 배포(edge function `ai`, 마이그레이션)는 사용자가 "배포 허용"이라고 해야 한다.** 시험 함수 `ai-next`는 미리 배포해 점검해도 된다.
- API 키·비밀번호를 대신 정하거나 입력하지 않는다. 로그인은 사용자가 직접.
- 사용자 개인 파일(`design/icon.png`, `design/startpage.png`)은 건드리지 않는다.
- 출처를 지어내지 않는다. 법적 판단은 법률 검토를 권한다. 요금 숫자·수가 코드·운영자 연락처는 앱에 넣지 않는다(비공개 테스트 뒤 정함).

## 1. 목적

- 치료사가 폰으로 회기 기록·평가·SOAP·**입원/중간/퇴원 보고서**를 빨리 쓰게 돕는 앱. 병원판 차별점은 **완성품 흐름**(기록 완료 한 번에 정리→SOAP).
- **주 판매 대상은 물리치료사·병원 구독.** PT 기능은 OT와 같은 수준, 새 기능은 PT를 먼저 생각한다.
- AI는 치료사가 성장하게 돕는 방향: 중재마다 **이론·원리 한 줄**(`theory`), 없는 사실은 `[확인 필요: …]`, 추론은 `(제안)`.
- "AI 버튼을 남발하지 말고 완성품 만들기 식으로. 마이크도 최소화." "설정에 숨겨진 기능처럼 보이면 안 된다."

## 2. 앱 두 개 (절대 섞지 않는다)

| | 개인판 Rehab노트 | 병원판 AI Rehab노트 |
|---|---|---|
| applicationId / flavor | `com.rehabnote.app` / `personal` | `com.rehabnote.ai` / `hospital` |
| AI·서버·인터넷·마이크 | **전혀 없음** | 있음(기관 계약·환자 동의 전제) |
| 용도 | 앱 알리기용 | 실제 판매(기관 구독, 테스트도 병원판만) |

- "개인판에서는 개인정보보호위반이나 동의없이는 법에 위반될만한 사항이 절대 있어서는 안돼." 개인판에 네트워크·AI·마이크를 넣지 않는다. 새 AI 기능은 병원판에만. (개인판 '하루 1회 AI' 안은 검토 중 — 사용자가 결정하기 전에는 구현하지 않는다. `PROJECT_HANDOFF.md` 2절.)
- 판 구분은 `ot-note.html`의 `const EDITION` 한 줄. 빌드(`android/app/build.gradle.kts`의 `webUi`)가 이 줄을 바꾸고, 개인판은 `RELAY_URL`·`RELAY_KEY`·`SB_URL`을 비우고 `cdn.jsdelivr.net` 줄을 지운다. JS에서 `PERSONAL`이면 `inst()`·`instOrg()`는 null, `aiOn()`은 false. **새 외부 자원(CDN·서버)을 쓰면 이 필터를 같이 손본다.**
- `android/app/src/personal/AndroidManifest.xml`이 INTERNET 권한을 제거한다(마이크·알림·녹음 서비스 권한은 0.54부터 두 판 모두 없음, 남는 건 생체인증). 개인판 `Ocr.kt`는 stub.
- **AI가 꺼진 모든 상태에서 AI 버튼은 숨기지 않고 '보이되 비활성'으로 표시한다**(2026-11-04 사용자 지시): `aiLockBtn()`/`data-ailock` — 토스트가 상태별로 다름(개인판 "기관판에서 쓸 수 있어요" / 병원판 미로그인 "기관 로그인하면 · 설정 › 기관판" / 관리자 꺼둠 안내). 호출·네트워크는 전혀 없음. 마이크 FAB는 개인판만 잠금(병원판 미로그인은 폰 내 음성 인식 동작). AI 버튼 아이콘은 spark 대신 `aiIco()`(AI Rehab노트 로고). 새 AI 버튼은 `aiOn() ? 활성 : aiLockBtn(…)` 패턴으로.
- 개인정보처리방침: 병원판 `privacy.html`, 개인판 `privacy-personal.html`. 데이터 흐름이 바뀌면 방침도 같은 커밋에서 고친다.

## 3. 기술 구조

- `ot-note.html` 한 파일: `<style>` → HTML(`#view-*`, 회기 시트 `#sheet`, `dialog`들) → `<script type="module">`. 안드로이드 WebView에 넣고 Kotlin 브리지 `OTNative`(생체·OCR·Vault `seal/open`·파일 선택)로 연결. 웹판은 같은 파일 그대로(`?edition=hospital`).
- 데이터: 기기 IndexedDB `rehabnote` / 스토어 `kv` / 키 `otnote.v1`(실패 시 localStorage). 안드로이드는 저장 글 전체를 Vault(키스토어 AES-GCM, `enc1:`)로 감싼다. 사진은 `photo:<id>` 키. 주요 저장 필드(0.32~): `settings.feeMine`(수가별 내 기본 시간 — 치료사가 고친 값)·`settings.recLen`(치료기록 길이 full/short, 기본 full)·`log.swal.feed`(직접 식이 훈련)·`settings.toolAreas`(평가 영역 틀, **더하기 전용 — 지우지 않는다**)·`myPhrases`(내 문장)·`guideSeen`·`copyTold`, 회기 `log.done`(치료 항목→보조 수준), `tools[].areas[{n,v}]`(영역별 점수), 환자 `cc`(주호소)·`onset`(발병일)·`pmh`(과거력)·`admit`(입원일)·`role`(직무 — 직무를 바꾸면 그 직무의 환자만 보임, 없으면 전 직무 공용인 옛 환자).
- 주요 표(상수): 직무 `ROLE`·`ROLE_ORDER`·`CENTER_ROLES`, 수가 `FEES`, 치료 항목 `LOG_ITEMS`, 평가 `CATALOGS`, 관절 `JOINTS`·`JOINT_SETS`, PT 상세 `PTD`, 문장 `PHRASES`, 보고서 단어 `PB_DOMAINS`·`FOCUS`, 아동 꼬리표 `ACT_TAGS`, ADL `ADL_LEVELS_ITEMS`, 말풍선 `TIPS`. 직무를 추가하면 이 표 전부 + 온보딩 카드 + 설정 `data-r` + 서버 `ROLE_RULES/ROLE_NAME/MENTOR/OBS`에 같이 넣는다.
- 치료기록 글(0.43~): `composeRecord` → 자세히면 `composeFull`(■ 치료 내용 / 수행 수준·반응 / 주의·특이사항, 빈 묶음은 뺌 — '목표 대비'·'다음 회기'는 AI record op가 `detail:"full"`일 때만 씀), 간단이면 예전 몇 줄. 항목별 기본 문장은 `BASE_SENT[직무]`(교수 검수 대상, 없는 항목은 "○○ 시행함"). 연하는 큰 버튼 3개(`data-swalp`) + '상세' 접기. 보조 수준은 지난 회기 값을 기본으로 넣는다.
- 주요 함수: 회기 글 `sessionText`, 완료 `finishWithAi`→`finishExtras`→`doneCard`, 서버 호출 `relay(path, body)`, 평가 해석 `interpret`, PT `vitalFlags`·`ptChange`, 보고서 `renderReports`→`docCard`·`reportAuto`·`draftReport`·`sortReport`·`courseDigest`·`recordDigest`, 차트 사진 `pickChartPhoto`→`maskChart`→`chartApply`, 기관 `paintInst`·`instGate`(서버), 잠금 `lockOn`, 이름 `namesOn`·`pname`.
- 영역 디자인: `data-area="record|eval|soap|report|coach"`가 `--accent`를 바꾼다. 새 화면은 알맞은 영역에 두고 `.area-head`(아이콘·eyebrow·제목·한 줄 설명)를 붙인다. 환자 정보 카드·기록 완료 버튼은 늘 청록.
- 서버: Supabase 프로젝트 `orlabcbhnarulribebvy`(서울). edge function `ai` = `server/functions/ai/index.ts`(ops soap/record/ideas/summary/review/report/stt/chart/papers, 기기별 하루 한도 `LIMITS`, 기관 게이트 `instGate`, 등급별 모델 `MODELS[plan][tier]`: `basic` Haiku/Sonnet, `pro`도 Sonnet — 2026-11-04 Opus 제거(수지타산), 운영 배포 전). 표·함수 목록은 `server/migrations/README.md`. 새 마이그레이션은 README 표에 한 줄 추가.
- `src/<flavor>/assets`는 빌드 때 만들어지므로 git에 없다.

## 4. 설계 원칙·기존 기능 보호

- **환자 이름은 기기 안에만, 서버·AI·PC 전송 금지. 등록번호·주민번호·연락처·주소는 받지 않는다**(0.51, 2026-12-03 지시문 2절). 병원판에서 기관이 '환자 이름 사용'(`show_names`)을 켜고 앱 잠금이 켜졌을 때만 적는다(`namesOn`). 개인판은 이름 없음. 이름은 `nameOf(p)`/`setName(p, v)`로만 읽고 쓴다 — 안드로이드는 `p.name`(Vault가 저장 전체를 잠금), 웹판은 PIN에서 만든 키로 잠근 `settings.namesEnc`(`openNames`·`sealNames`, PIN을 잊으면 이름만 못 엶). 화면 표시는 `nm(x, full)` 하나: 여러 명이 보이는 목록은 가운데 가림(김O수, `maskName`), 환자 한 명 화면·환자용 보고서 그림은 전체, 설정 `nameFull`이면 목록도 전체. 서버·AI·PC·파일 이름에는 숨은 자동 표시 `label`(A·B…)만 — `slotName`·`sessionText`·AI 입력 글은 계속 `label`을 쓴다. `relay`는 보내기 직전 본문 전체를 `scrubDeep`(이름·성 뺀 이름 → "대상자")으로 거르고, `copy`는 PC 받기함 사본을 항상 `scrubNames`, 클립보드는 설정 `copyName`을 켰을 때만 `withNames`. **새 화면에 환자를 보여 줄 때는 `p.label`을 직접 찍지 말고 `nm()`을, 새 전송 경로는 `relay`를 거치게 한다.**
- **음성 기능은 없다(0.54, 2026-12-03 사용자 결정 — "말로 하는 거 안 쓸 것 같아")**: 마이크 버튼·녹음 띠·폰 안 음성 인식·서버 받아쓰기(`stt` 호출)·보고서 '말하기'를 앱에서 모두 없앴고, 안드로이드 매니페스트의 마이크·알림·녹음 서비스 권한도 뺐다. 되살리지 않는다(추후 다시 넣는다면 국내 처리 — AWS 서울·클로바 — 를 전제로 사용자 결정부터). 남은 것: 서버 `stt` op(호출만 없음), 옛 기록의 `s.transcript`('말로 남긴 메모' 칸은 값이 있을 때만 보임), `cloudVoice()`는 이름만 남은 'AI로 보내도 되는지' 검사.
- 차트 사진은 폰 안 OCR → 이름·번호 지움 → 치료사 확인 → 지운 글만 서버로. 사진 파일은 나가지 않는다. 작품 사진은 기록·AI·PC·복사에 안 들어간다.
- 평가도구는 치료실에 실제 있는 것만, 이름과 점수·치료사 해석만(저작권). 설문지·연구용·의사가 매기는 척도는 뺀다.
- 앱이 직접 보내는 외부 전송·"EMR에 붙여 넣으세요" 문구 없음. 복사 알림은 "복사했어요". 보고서 '공유'는 폰의 공유 창까지만 열고(두 번 눌러 확인 문구), 결과물(코치 노트·케이스 상담·논문·안내문)에는 복사 버튼을 둔다.
- 글 줄바꿈: `body`와 `.pr-page`는 `word-break: keep-all`(낱말 단위) — "보고/서"처럼 낱말 중간에서 끊기는 화면을 만들지 않는다.
- 화면 뼈대(0.50, 홈 칸은 묶음 C로 바뀜): 아래 탭은 [오늘][마감] 둘. 홈 칸은 한 줄(시간·이름·진단·상태)이고 바로가기 줄(`.slot-go`)·칸 위 결석 버튼·시트 머리의 '정보 ›' 버튼은 없앴다(되살리지 않는다). 칸을 누르면(`slotTap`) 아래에서 `#dlgGo` 팝업(`renderGo`)이 올라와 치료기록·평가·SOAP·보고서·환자 정보를 상태와 함께 고른다 — 빈 칸은 환자 고르기/새 환자, 결석 처리도 이 팝업 맨 아래. 진단명이 없는 환자는 처음 한 번(`p.infoAsked`) 환자 정보부터 열고, 점수 있는 평가가 없으면(`noEvalYet`) 기록·SOAP 전에 '평가 입력/나중에'를 묻는다(`p.evalLater` → 칸에 '초기 평가 없음'), 보고서는 평가가 있어야 열린다. 평가·환자 정보에서 '저장'하면 홈으로 돌아간다. 환자 카드 순서는 기본 → 목표 → 평가 변화 → 재평가 → 지난 기록 → 케이스 상담(평가 1회+완료 3회부터) → 논문(평가 1회+완료 1회+목표 1개부터) → 안내문·치료 보고서 → AI 동의(맨 아래, 없으면 위에 한 줄 알림).
- 센터 뼈대(2026-12-04, 묶음 ①): **센터 직무(`isCenter()`)만** 아래 탭이 다섯(홈·캘린더·아동·기록·마이) — `csShell()`이 `body.cshell`과 탭을 켜고 끈다. 병원 직무는 [오늘][마감] 그대로. 홈은 빠른 버튼 넷(`#csQuick`: 일지 작성·일정 추가·아동 등록·평가 입력) + 오늘 일정 + '작성할 일지'(`#csPend`, `csPendList` — 오늘/어제/최근 7일, 센터에서는 `pendingCard`를 대신함). 캘린더 탭은 새 화면이 아니라 주간 일정(`openWeek`)을 연다. 아동 탭(`renderKids`)은 목록·검색 → `openCard`, 마이 탭(`renderMy`)은 이번 달 활동 현황(출석 회기·작성 일지·아동 수, 기기 안 계산)과 설정. 구조만 참고했고 색·아이콘·문구·캐릭터는 우리 것. 아동 상세(묶음 ②, 2026-12-04): 센터 직무에서만 환자 카드가 탭 다섯(정보·일지·목표·평가·보고서)으로 나뉜다 — 카드마다 `data-pt`를 달고 `#dlgPatient[data-pt]` CSS로 고른 탭만 보이게(`cardTab`, 탭을 바꿀 때 다시 그리지 않음). 주의사항 상자는 모든 탭에 고정. 정보 탭의 '치료 세부 영역' 칩(`p.areas`, 낱말은 `kidAreas()` = `KID_FOCUS`)은 기기에만 저장하고 AI·서버로 보내지 않는다. 병원 직무는 `data-pt`가 없어 긴 카드 그대로. 남은 묶음: ② 평가기록지 사진(2026-12-04 사용자 결정 — **안드로이드에서만**: `evalPhotoCard`·`addEvalPhoto`, `p.evalPhotos[{id,d}]`, 사진은 `photo:<id>`에 Vault로 잠가(`enc1:`) 저장하고 `photoGc`가 지키며 서버·AI·PC·복사에 넣지 않는다. 웹판(`vaultOn()` 꺼짐)은 안내 한 줄만 보이고 받지 않는다) ③ 일지 한 화면(2026-12-04 — 기존 회기 시트가 이미 한 화면 폼이라 새로 만들지 않고 센터에서 제목을 '일지 작성/일지'로, 보호자 안내 칸을 활동을 고르기 전에도 보이게만 함) ④ 기록 탭(2026-12-04 — 새 화면 없이 기존 마감 화면에 센터에서만 '일지 목록' 칸(`#nmList`·`renderNoteList`)을 더함: 완료한 일지를 날짜 거꾸로·이름으로 찾기·복사(복사 글은 `sessionText` 그대로라 표시만), '서류'는 새 문서를 만들지 않고 아동 상세의 보고서 탭으로 보냄. 머리는 센터에서 '기록'. 달 고르기(`noteM`)와 '열기'(그 날 홈으로 가서 칸 팝업)도 있다). 센터 홈은 빈 시간 칸을 접어 두고(`csEmptyOpen`, '빈 시간 칸 펼치기') 위쪽 톱니는 숨긴다(설정은 마이 탭). **센터에서도 SOAP은 그대로 둔다**(2026-12-04 사용자 — 필요함). 병원 직무에 상세 탭 구조는 적용하지 않았다(튜토리얼이 긴 카드 자리에 맞춰져 있음 — 테스터 의견 뒤 다시 판단). 예상 수당은 마이 탭에 넣었다(2026-12-04 — 새 계산을 만들지 않고 기존 `monthStats`·`centerMonthCards`(회기당 수당 `payRate`·센터별 단가·`tax33`)를 고른 달로 보여 줌). 넣지 않는 것: 음성일지·상담녹음·연락처 칸·서버 파일 올리기·알림.
- 환자·보호자용 치료 보고서(0.50, `prPages`): **앱의 핵심 — 들어가는 카드(`prEntryCard`)는 환자 정보와 보고서 화면(칸 → 보고서) 맨 위 두 곳에 둔다**(2026-12-04 사용자가 못 찾음, 숨기거나 한 곳으로 줄이지 않는다). 폰 안 자료와 안내문 AI 초안으로 짠다. 보고서 안의 AI 버튼(`prAi`)은 이미 있는 안내문 AI(`summary`+`handout`)만 부른다 — 새 서버 기능·새 전송 항목을 더하지 않는다. 색은 앱(청록)과 다른 파란 계열. **쪽마다 치료사 확인 체크 뒤에만** 이미지 저장·인쇄·공유(두 번 눌러 확인 문구). A4 세로 세 장(`p1` 평가 비교표·방사형 `prRadar`/막대 전후 그래프·치료 목표·평가 한 줄 설명(`kindOf` — `CATALOGS` 묶음 이름만, 공식 설명·해석 금지) / `pm` 중재별 수행 수준 변화(`PR_LEVEL` 임상 용어+풀이)·회기별 경과 / `p2` 집에서 이어 가기)이고 화면에서는 줄여 보여 준다(`prFit`). 이름은 `namesOn()`일 때 1쪽에만, 파일 이름·서버·AI에는 표시만. 목표 진행률 같은 없는 숫자는 만들지 않는다. 1쪽 비교표 위 전후 요약 줄(`pr-sum`: 좋아졌어요/비슷해요/살펴볼 점 — 방향을 모르는 도구는 '변화만 기록'으로 따로 센다)과 2쪽 '회차별 점수 흐름'(`prLine`, 세 번 이상 평가한 도구만, 기록한 점수만 잇고 해석 없음)은 2026-12-04 경쟁 앱 분석에서 넣었다. 3쪽 집에서 지킬 것은 일반 요령을 고정 문구로 넣지 않고 AI 초안(치료사 확인)이나 손글씨 줄로 둔다. '완치' 같은 단정 문구 금지. 외부 라이브러리 없이 `prPng`(SVG foreignObject) — CDN을 더하지 않는다. 점수 있는 평가가 세 번 이상이면 보고서 위에서 '비교할 평가' 두 날짜를 고른다(`prView.from/to` → `scoreRows(p, r)` — 비교표·그래프·점수 흐름만 그 구간으로, 저장하지 않고 바꾸면 쪽 확인을 다시 받음). 버튼 '인쇄·PDF'는 안드로이드 인쇄 창(`printPage`)의 'PDF로 저장'을 쓴다 — PDF 라이브러리를 넣지 않는다.
- 주의사항·살펴볼 점 고정 상자(2026-12-04, `keepCard`·`watchList`): 환자 카드 맨 위와 칸 팝업(`#dlgGo`)에 주의사항과 '살펴볼 점'을 한 상자로 보여 준다. 살펴볼 점은 기기 안 기록만으로 세고(서버·AI 없음) **기준 숫자를 새로 만들지 않는다** — 재평가 시기(치료사가 정한 주기)·방향을 아는 도구가 직전 평가보다 나빠진 방향·연속 결석 2회부터. 통증 점수 몇 점 이상 같은 임상 기준은 출처·검수 없이 넣지 않는다.
- 견본 환자(`p.sample`, `addSample`): 가상 자료, '견본' 표시, `relay`가 AI·서버 전송을 막는다. 견본에 실제 환자 정보를 섞지 않는다.
- AI 동의 받는 방법(2026-12-03 사용자 결정): **구두 동의는 새로 받지 않는다**(입증이 어려움 — `METHODS.verbal_recorded`는 옛 기록 표시용). 손서명 그림은 받지 않는다(개인정보가 늘어남, 법률 검토에서 필요하다고 나오면 그때). 방법은 '입원 동의서'(종이 서명, 권장)와 '앱 화면 동의'(`openNotice` — AI 사용·국외 전송을 **항목별로 따로 체크**해야 '동의합니다'가 눌림). 안내문 글을 바꾸면 `NOTICE_VER`를 올린다(현재 v4). 동의는 AI 처리 **전에** 받는다(퇴원 때 받으면 늦음). 사전 공지만으로 충분한지는 법률 검토 대상.
- 첫 로그인 튜토리얼(`tour`, `TOUR`·`TV`·`TD`, `tourStart`/`tourEnd`, 병원판 OT·PT — `TOUR_OK`, 시나리오는 직무별 `TVS[직무]` 한 곳·시작할 때 `tourUse()`가 `TV`·`TOUR`를 그 직무 것으로 바꾼다): 기관 연결+잠금 뒤 홈 첫 진입(`homeHello`)에 `settings.tutorialDone`이 없으면 자동 시작, 설정 '튜토리얼 다시 보기'. 가상 환자 김영수 자료 정의는 `TV` 한 곳(견본 환자 `tourBuild`와 공용, 결과 글은 교수가 준 글 그대로 — 새로 지어내지 않는다). **튜토리얼 중에는 `save()`·`relay()`·PC 사본이 모두 막힌다**(실제 자료는 `tour.keep`에 들고 있다가 끝나면 되돌림, 중간에 끄면 처음부터). AI 단계는 서버를 부르지 않고 적어 둔 글을 보여 준다. 쪽 넘기듯 진행한다(2026-12-03 사용자 지시): 앱을 실제로 쓰게 하는 게 아니라 `다음` 한 번에 한 칸씩 채워지는 모습을 보여 주고, 저절로 넘어가지 않으며, 캐릭터 말풍선이 어디를 누르고 무슨 기능인지 설명하고, `다음` 탭은 말풍선 옆 오른쪽 끝. 튜토리얼 중에는 튜토리얼 버튼(다음·이전·건너뛰기·시작)만 눌린다 — 맨 위 modal dialog만 눌리므로 `#tour`(`tourG`)도 modal `<dialog>`이고, 다른 창이 열릴 때마다 `tourPaint`가 닫았다 다시 띄워 맨 위로 올린다(popover·다른 dialog 안으로 옮기는 방식은 안 눌리거나 번쩍여서 버림). 튜토리얼 중에는 `html.touring`으로 창 열림 애니메이션을 끈다(움직이는 중에 재면 강조 자리가 어긋남). 문서 맨 앞(capture)에서 클릭을 모두 가로채 좌표로 버튼을 찾는다(`tourAct`). 화면이 바뀌는 곳마다 **어디를 눌러 가는지 보여 주는 쪽**을 둔다(홈 칸 → 팝업 `tGo.pick`/`tGo.menu`의 해당 줄 → 화면, 시트 안에서는 위쪽 탭 `data-tab2`) — 새 화면을 설명 없이 바로 띄우지 않는다. 강조 대상은 `data-tour="…"` 속성으로만 찾는다 — 화면을 옮기면 이 속성을 같이 옮긴다. 튜토리얼을 본(건너뛴) 사람에게는 `TIPS` 말풍선을 띄우지 않는다. 견본 이름은 `p.vname`(가상 이름, `nm`이 '김영수(가상)'으로 표시). PT 시나리오(보행·균형, BBS·TUG·10MWT·FAC)는 2026-12-03 초안을 사용자 승인으로 넣었고 임상 글은 검수 대상이다(고칠 때는 `TVS.PT`만). 다른 직무는 `TVS`에 시나리오를 더하면 켜진다 — 센터는 설계안만.
- 첫 화면(2026-12-04, 목업 `design/mockups/onboarding.html`): `#onboard` 안에서 직무(`#onboardRoles` — 병원/센터를 나눠 카드 다섯 장씩, 카드를 누르면 넘어가지 않고 그 직무의 기록 예시 `recExample`와 항목 수를 보여 준 뒤 '시작하기') → 우리 평가 도구(`#onboardTools`) → 병원판만 기관·잠금(`#onboardInst`, 기존 화면 그대로 + 단계 표시 `obSteps`) → 준비 완료(`#onboardDone`, 정한 것 목록 → 튜토리얼 보기/바로 시작) 순서. 준비 완료 화면은 이번에 직무를 고른 사람(`obFirst`)에게만 뜬다. **우리 평가 도구**: 치료사가 고른 도구 이름을 직무별로 이 폰에만 저장(`settings.myTools[직무]`, 좌/우 도구는 `toolBase`로 한 이름)하고 평가 탭 '＋ 평가도구 추가' 맨 앞에 '우리 도구' 묶음으로 보여 준다(`catalogMine` — 나머지 묶음은 숨기지 않는다, 튜토리얼 중에는 끔). 설정 '우리 평가 도구 고르기'가 같은 화면을 다시 연다. 도구 이름만 고르므로 §4-1 정책은 그대로. 기관 공용 목록(관리자가 정해 내려 주기)은 서버 변경이 필요해 만들지 않았다 — 요청이 나오면 사용자 결정부터.
- 이름 입력(0.51): 표시(라벨) 입력 칸·A~E 칩·환자 메모 칸은 없앴다(되살리지 않는다. 저장된 `alias` 값은 지우지 않고 화면에서만 숨김). 환자 추가 첫 칸은 이름이고, 이름을 못 쓰는 상태(잠금 꺼짐·기관 미연결·기관이 끔)에서는 칸을 보이되 비활성(`nameHint`)으로 두고 자동 표시로 만든다. 회기 시트의 칩은 '환자 고르기'(이름 표시, 내부 값은 `label`). 다시 넣을 때 표시가 겹치면 `readmit`이 새 표시를 준다. 서버로 실명을 보내는 B안은 `docs/names-plan-B.md`의 전제(위탁 계약·국내 처리·법률 검토)가 갖춰지기 전에는 구현하지 않는다. 이름 누출 검사는 `scripts/name-leak-check.js`.
- 저장·이동 규칙(0.42): 기록 완료하면 시트를 닫고 홈으로(토스트에 '복사'). 완료된 회기의 '다시 저장'은 제자리에서 "저장됨 ✓ 시각". 저장 버튼은 `saveBtn()` 한 모양. AI 질문이 남으면 [답 없이 완료]/[답하고 완료].
- 재평가(0.42): 평가는 회기 단위 그대로, 날짜는 `s.evalDay`(없으면 회기 날짜). 완료한 회기의 평가는 잠기고 '수정'을 눌러야 고친다. 재평가는 그날 회기 평가 탭의 '재평가 시작'(지난 도구 그대로, 점수 빈칸). 정렬·비교는 `evalsOf(p)`로.
- 빠진 기능은 되살리지 않는다: 실습생 모드, 백업 메뉴, 큰 진행률 카드, 도구별 마이크, "AI로 SOAP 초안" 버튼, 보호자·외래 일정 안내. "AI로 정리" 버튼(2026-12-02 지시문 9절로 전 직무에서 다시 제거 — '기록 완료' 하나가 정리까지 한다).
- 기관판은 앱 잠금 필수(`data-inst="lock"`), 병원판 안드로이드는 `FLAG_SECURE`.
- 기존 저장 데이터 호환: `log.minutes`(합계)·`feeMin`처럼 옛 필드는 남기고 새 필드를 더한다. 저장 구조를 바꾸면 읽기 쪽에 기본값을 둔다.
- 고칠 때는 해당 직무 하나만 보지 말고 OT·PT·POT·PPT·SLPA·센터 직무에서 같이 돌려 본다.
- 소아물리치료(병원, `PPT`, 2026-12-03 사용자 결정 — 새 직무는 이것만, 행동·청능·음악·운동발달·재활심리 직무는 만들지 않는다): 성인 PT 화면을 그대로 쓰고(`isPT()` — 물리치료 상세 카드·`ptChange`) 말만 아동식(`isKid()`). 표는 'PPT' 블록 한 곳(`MCID` 표 바로 위)에서 PT 표를 빌려 쓴다 — 수가·문장은 PT와 같고, 치료 항목·기본 문장·평가 묶음(GMFM-88/66·GMFCS·소아 균형척도·WeeFIM, 총점·단계만)만 따로. 치료 항목과 기본 문장은 초안이라 현직 소아 물리치료사 검수 대상. 아동 직무에는 `interpret()` 해석 한 줄도 붙이지 않는다(성인 기준). 튜토리얼 없음.
- 직무 용어·점수 방향(2026-12-03 시나리오 점검): 점수 방향은 `LOWER_BETTER`가 **낱말 단위**로 판정한다(이름 조각으로 맞추지 않는다 — MASA는 높을수록 좋음). 낮을수록 좋은 도구를 더하면 여기에 넣고, 방향이 불확실한 도구(KPRC·SP2 등)는 넣지 않는다. 아동 어휘 직무(`isKid()`)에는 성인 연구 기준(`MCID`)을 붙이지 않는다(`mcidOf`). 수준 이름은 `assistWord()`(보조/촉구/단서), 활동 칩의 촉구는 `promptWord()`('독립 촉구' 금지), 날짜 칸 이름은 `onsetWord()`·`admitWord()`. 보호자용 보고서 2쪽은 활동마다 적은 촉구만 쓰고 없으면 '기록 없음'(회기 전체 수준을 활동에 복사하지 않는다). 시나리오 시험 자료는 `scripts/scenario-seeds.js`, 점검 결과는 `docs/update-plan-by-role.md`.

## 4-1. 평가도구 저작권 및 라이선스 위험 최소화 정책

모든 평가기능은 FIM·MBI·COPM·MMSE·MoCA·SP2 등 표준화 도구의 저작권·라이선스 분쟁 가능성을 최소화하는 쪽으로 만든다. 도구별로 다르게 구현하지 말고 아래를 기본 정책으로 적용한다.

- **표준화 도구 = 총점만.** 도구 이름·평가일·치료사가 직접 입력한 총점(또는 측정값)·이전 결과 비교·변화 추적·치료사 임상 소견 메모까지만. 공식 문항·하위 영역·항목별 점수 입력 화면·채점 기준·결과 해석표는 넣지 않는다. 총점은 외부에서 적법하게 실시한 뒤 입력하고, 자동 채점보다 입력을 우선한다. 도구 이름은 기록 식별에 필요한 범위에서만 쓰고 공식 인증·제휴·승인 제품처럼 표시하지 않는다.
- **일반 임상 측정은 세부 입력 허용.** 특정 도구의 독점 문항·채점 체계를 재현하지 않는 값은 세분화 가능: 악력·핀치(좌/우), ROM(관절·방향·각도), MMT(부위·결과), 둘레·길이, 보행속도·거리, 통증 NRS, 수행 시간·횟수, 균형 유지 시간, 보조기기 사용 여부, ADL 자유기술 등. 단 특정 도구의 표·설명·이미지·규준·명칭을 차용하면 권리관계를 따로 확인한다.
- **도구별 예외 금지.** 편의나 요구만으로 특정 도구에 세부 문항·자동 채점·영역별 점수를 더하지 않는다. 사용권이 불분명하면 일관되게 총점 직접 입력. 세부 기능이 꼭 필요하면 먼저 필요성·법적 검토사항을 사용자에게 보고하고 승인·사용권 확인 뒤 구현한다.
- **AI.** 입력된 결과로 변화 요약·기능 문제 정리·목표/SOAP/보고서 초안·일반 중재 아이디어는 돕되, 저작권 문항 재생성·공식 채점/해석 문구 복제·총점에서 개별 문항 역추정·공식 규준/판정 기준 재현·권리자 공식 해석으로 오인될 기능은 만들지 않는다. 총점만으로 중증도를 단정하지 않고 최종 판단은 치료사가 한다.
- **신규·수정 시 기본 적용.** 새 도구 요청도 기본은 위 원칙(표준화=총점, 일반측정=항목별, 관찰=자유기술, 공식 문항·채점·해석 미포함). 벗어나야 하면 사전에 이유·위험을 설명하고 승인받는다.
- 총점 방식도 모든 도구에 법적으로 안전하다고 단정할 수 없다. 계약·상표·개인정보 등 쟁점이 보이면 따로 알린다(법적 판단은 법률 검토 권고).

사용자 결정(2026-11-04): **치료사 본인이 영역 이름을 직접 입력하는 '영역별 점수칸'은 허용** — 앱은 빈 틀만 제공하고, 적은 영역명은 도구별로 기기에만 저장(`settings.toolAreas`)해 다음 기록 때 자동 생성. 공식 영역·문항을 앱에 미리 넣는 것은 계속 금지. (영역명 자동 저장도 치료사가 옮긴 공식 구조의 사본이 기기에 남는 것이라 위험이 0은 아님 — 서버 전송은 점수 줄에 합쳐지는 범위만.)

현재 상태(2026-11-04 점검): `CATALOGS`는 이미 이름+총점/단위 위주라 대체로 부합. `K-WAB`은 하위 4검사 분리를 총점 AQ 하나로 바꿨다(0.31). `interpret()`(BBS·TUG·FAC·MAS·10MWT·5xSTS 해석 한 줄)과 `MCID` 표(규준 컷오프)는 도구 해석·규준 재현에 가까운 **최고위험부** — 사용자 지시로 지금은 유지하고 화면에 "일반 참고 기준" 문구만 붙였다(§9와 함께). 제거·전환은 사용자 승인 뒤.

## 5. 테스트·검사 절차 (코드를 바꿀 때마다)

1. 문법: 모듈 스크립트를 꺼내 검사.
   ```bash
   awk '/<script type="module">/{f=1;next} /^<\/script>/{f=0} f' ot-note.html > /tmp/app.mjs && node --check /tmp/app.mjs
   ```
2. 서버: `deno check server/functions/ai/index.ts`(deno가 있으면). 새 kind를 추가하면 `ai_usage.kind` CHECK 마이그레이션도.
3. 브라우저 회귀(**기관 로그인 상태 `opt.inst`로도 반드시 한 번** — AI가 켜지면 동의 창 등 화면이 달라진다. 0.54에서 미로그인으로만 돌려 튜토리얼 멈춤을 놓쳤다): **저장된 하네스 `scripts/preview-harness.js`를 먼저 쓴다**(IndexedDB `kv`에 시드 직접 쓰기 + 숨은 iframe 부팅 + probe). 기관 세션 시드는 `{access, refresh, exp(ms), uid, email}` 모양이어야 하고(아니면 부팅 때 지워져 `aiOn()`이 꺼진다), `deleteDatabase`는 다른 탭이 잡고 있으면 교착하니 쓰지 않는다. Playwright가 필요하면: `python3 -m http.server 8791` 띄우고 `http://127.0.0.1:8791/ot-note.html?edition=hospital`. 시드는 `addInitScript`로 `localStorage.setItem('otnote.v1', JSON.stringify(seed))`(settings.role·joinedAt·instSkipDay·aiConsent·inst.org·inst.session, days:{}, patients:[]). 서버는 `page.route('**supabase.co/**', …)`로 가로채고 `org_members`는 `[{role:'member',active:true}]`, `/functions/v1/ai/<kind>`는 가짜 JSON. `pageerror`·console error가 0이어야 한다. 흐름: 스플래시→온보딩→슬롯 추가→수가·시간·항목·보조→기록 완료→완성 카드→코치 노트→SOAP·평가·보고서 탭. 직무별(OT/PT/POT/SLPA/센터)로 한 번씩.
4. 화면 캡처(412×915, `deviceScaleFactor: 2`)를 보고 영역 색·겹침·빈 상자를 눈으로 확인.
5. 바꾼 뒤 `git diff --stat`으로 의도한 파일만 바뀌었는지 확인.

## 6. 빌드·설치 (안드로이드 SDK가 있는 집 PC)

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
& "C:\Users\user\.gradle\wrapper\dists\gradle-9.6.0-bin\42k10rwplmzkhuboz9kdazi7s\gradle-9.6.0\bin\gradle.bat" -p android assemblePersonalDebug assembleHospitalDebug
adb install -r --user 0 android\app\build\outputs\apk\hospital\debug\app-hospital-debug.apk
```

- 설치는 항상 `--user 0`. 버전은 `android/app/build.gradle.kts`의 versionCode/versionName을 같이 올린다(현재 59 / 0.59). 파일은 UTF-8(BOM 없음).
- SDK 없는 곳(학교 PC): 브라우저 미리보기만. `serve.ps1` → `http://localhost:8791/ot-note.html?edition=hospital`.
- 릴리즈 서명: 키는 두 앱 공용 `rehabnote-release.jks`(git 제외) + `android/keystore.properties`(git 제외, 예시 `.example`). **키를 잃으면 같은 앱으로 다시는 업데이트할 수 없다.** 테스트용 APK도 릴리즈 키로. 폰에 debug 판이 있으면 `adb uninstall com.rehabnote.ai` 뒤 설치. Play는 AAB(`bundleHospitalRelease`).

## 7. 배포

### 7-1. 테스터 APK (GitHub Actions, PC에 SDK 없어도 됨)
```bash
# 시험 빌드(태그 없음, Artifacts 14일)
gh api -X POST repos/otdasol/rehab-note/actions/workflows/release-apk.yml/dispatches -f ref=main -f 'inputs[release]=false'
# 개인판도: -f 'inputs[personal]=true'   /  Releases에 올리기: 'inputs[release]=true' (versionName과 같은 태그 v0.xx를 만든다)
gh run list --workflow=release-apk.yml -L 3
```
- `gh workflow run`은 GraphQL이라 막힐 수 있다 → REST dispatch 사용. 태그 번호와 versionName이 다르면 워크플로가 일부러 멈춘다.
- 받는 곳: Actions › 해당 run › Artifacts `apk-0.xx`, 또는 https://github.com/otdasol/rehab-note/releases/latest.
- 서명 비밀값은 저장소 Secrets(`KEYSTORE_BASE64`·`KEYSTORE_PASSWORD`·`KEY_ALIAS`·`KEY_PASSWORD`).

### 7-2. 아이폰 웹판
- `main` 푸시 → `.github/workflows/pages.yml` → https://otdasol.github.io/rehab-note/ (병원판 고정). 아이폰은 카톡 링크 → Safari로 열기 → 홈 화면에 추가.
- PC에서 쓰기(2026-12-04 사용자 결정 — '앱으로 설치만 먼저'): 같은 웹판을 크롬·엣지 주소창의 설치 버튼으로 깔아 쓴다. 설치 정보 `web/manifest.webmanifest`와 오프라인용 `web/sw.js`(같은 주소의 화면 파일만 담음, 새 파일 먼저·끊겼을 때만 담아 둔 것)는 **`pages.yml`이 웹판에만 붙인다** — `ot-note.html`·안드로이드·개인판에는 넣지 않는다. 기록은 기기마다 따로다(폰↔PC 맞추기는 기록을 서버에 올리는 일이라 위탁 계약·법률 검토·사용자 결정 전에는 만들지 않는다). 윈도우 설치 파일(.exe)·PC 넓은 화면 배치는 만들지 않았다.

### 7-3. 서버 edge function `ai`
1. 서버 파일을 커밋·푸시하고 SHA를 적는다.
2. 배포할 index.ts는 **한 줄 shim**: `import "https://raw.githubusercontent.com/otdasol/rehab-note/<SHA>/server/functions/ai/index.ts";` (파일이 커서 통째로 붙이면 한도에 걸린다. Supabase가 배포 때 묶어 두므로 실행 중 GitHub에 의존하지 않는다.)
3. 순서: `ai-next`에 먼저 → Actions `ai-smoke`(`gh api -X POST repos/otdasol/rehab-note/actions/workflows/ai-smoke.yml/dispatches -f ref=main -f 'inputs[fn]=ai-next' -f 'inputs[kind]=chart'`, 결과는 check-run annotation) → 200이면 **"배포 허용"을 받고** 같은 shim을 `ai`에.
4. 새 kind → `ai_usage.kind` CHECK 마이그레이션 먼저(없으면 502). 앱이 새 kind를 부르기 전에 서버를 먼저 배포(아니면 400 "AI 서버가 아직 이 기능을 몰라요").
5. 배포 뒤 `server/migrations/README.md`와 `PROJECT_HANDOFF.md` 6절의 버전 표를 갱신.

## 8. GitHub 커밋 규칙

- 브랜치 `main` 하나. 작은 단위로 커밋, 메시지는 **한국어 한 줄 요약**(무엇을·왜), 필요하면 본문에 바뀐 함수·표 이름. 예: `PT: MMT·ROM 진단별 기본 세트 · ROM은 AROM/PROM 구분`.
- 버전 올림은 별도 커밋(`0.31`)으로, 태그는 versionName과 같게.
- 커밋 전: 5절 검사 통과, `git status`에 빌드 산출물·비밀 파일(`*.jks`, `keystore.properties`, `.env`)이 없는지 확인.
- 푸시는 사용자 승인 뒤. 푸시하면 `pages.yml`이 웹판을 바로 바꾼다는 점을 기억한다(테스터가 쓰는 중).
- 문서: 설계 결정이 바뀌면 `CLAUDE.md`(지침)와 `PROJECT_HANDOFF.md`(상태)를 같은 커밋에서 갱신.

## 9. 의료·개인정보 주의

- 앱은 의료기기가 아니다. 해석 문구(`interpret`·`vitalFlags`)는 "참고 기준, 기관 지침 우선"을 붙이고, 출처가 확실한 기준만 쓴다(불확실한 MCID 넣지 않음).
- AI 출력은 초안이다. 치료사 확인 단계를 건너뛰는 자동 저장·자동 전송을 만들지 않는다.
- 서버로 가는 것은 라벨·기록 글·평가 점수·지운 차트 글뿐. 이름·사진·연락처·등록번호는 어떤 경로로도 나가지 않게 한다(`maskPII`·`maskChart`, `slotName`은 라벨만).
- 기관 데이터는 해지 시 기기에서 삭제(`leave`), 서버는 자동 파기(pg_cron). 보관 기간·목적을 바꾸면 방침과 동의 화면을 같이 고친다.
- 국외 전송(AI·STT)은 방침에 적혀 있다. 국내 전환(Bedrock 서울·STT 후보)은 `PROJECT_HANDOFF.md` 참고.
- 법적 판단(동의서 문구, 수가 산정, 개인정보 위탁)은 법률 검토를 권하고 단정하지 않는다.

## 10. 개발용 AI 모델 자동 배정 (Claude Code 작업)

개발 작업마다 가장 비싼 모델을 쓰지 않는다. **복잡도 · 코드 수정 범위 · 오류 시 영향 · 환자정보/보안 관련성** 네 가지로 판단해 등급을 고른다. 애매하면 한 단계 낮춰 시작하고, 막히면 올린다.

| 등급 | 쓰는 때 | Rehab노트 예 |
|---|---|---|
| **Haiku** | 단순·국소, 오류 영향 작음 | 버튼 문구·오탈자, 색·아이콘 변경, 간단한 파일 탐색, 문서·주석 정리 |
| **Sonnet** | 일반 개발, 한두 파일 | 화면 레이아웃·UI, 일반 기능 추가, 입력 양식, 단순 데이터 처리, 코드 정리 |
| **Opus** | 복잡·위험·여러 파일 | SOAP·AI 보고서·평가 결과 처리, 환자 데이터 저장 구조, 안드로이드↔서버 연동, 복잡한 원인 분석, 여러 파일에 걸친 수정 |
| **Fable** | 고난도 설계·검토 | 앱 아키텍처 재설계, 개인정보 보호 구조·인증/접근권한 설계, DB 대규모 변경, 개인/병원판 분리 설계, 대규모 리팩터링, 반복 실패한 난해 오류 |

- 적용 방식: 메인 세션 모델은 `/model`로, **위임 에이전트는 `Agent`/`executor`의 `model=`로** 이 표에 맞춰 배정한다. 모델이 혼자 바뀌는 게 아니라 오케스트레이터가 이 규칙대로 고른다.
- 환자정보·보안·인증·동의가 걸리면 복잡도가 낮아 보여도 최소 **Opus**, 설계 결정이면 **Fable**.
- **저작권·라이선스는 모델이 법적으로 확정하지 못한다.** 등급과 무관하게 '위험'으로 분류하고 사람 확인·법률 검토를 권한다(§0·§4-1·§9).
- 이건 **개발용** 모델 선택이다. 앱 **런타임** AI 모델(`MODELS[plan][tier]`, §3)과는 다르다.

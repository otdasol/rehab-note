# PROJECT_HANDOFF — Rehab노트 / AI Rehab노트 인수인계 (2026-11-04)

Cowork(Claude 웹) 세션에서 해 온 개발을 Claude Code에서 그대로 이어받기 위한 문서다.
개발 지침(무엇을 지키고 어떻게 빌드·배포하는가)은 `CLAUDE.md`에 있고, 이 문서는 **지금 어디까지 왔고 무엇이 남았는가**를 적는다.

표기 규칙
- **[확정]** 사용자가 결정했고 코드에 들어간 것. **[검토 중]** 사용자가 말했지만 아직 결정이 안 끝났거나 구현 전인 것.
- **[코드]** 저장소 파일에서 확인한 사실. **[대화]** 대화에서만 결정되었고 코드에 없는 것.
- **[미확인]** 실제 기기·서버에서 돌려 보지 못한 것.
- 아래 줄 번호는 커밋 `9e62dc5` 기준이며 바뀔 수 있다. 이름(함수·상수)으로 찾는 편이 안전하다.

---

## 1. 프로젝트 목적과 목표

- 작업치료사(사용자: 박다솔, 동아대 작업치료학과)가 만드는 **재활 치료 기록 앱**. 치료사가 폰으로 회기 기록·평가·SOAP·입원/중간/퇴원 보고서를 빠르게 쓰고, 병원 전자차트에 옮겨 붙이는 데 걸리는 시간을 줄인다. [확정]
- 핵심 가치는 **보고서 작성 보조**. 병원판 차별점은 **음성**(말로 한꺼번에 → AI가 칸별로 정리)과 **완성품 흐름**(기록 완료 한 번에 문장 정리→SOAP). [확정]
- **주 판매 대상은 물리치료사·병원 구독** (2026-10-26). PT 기능을 OT와 같은 수준으로 유지하고 새 기능은 PT를 먼저 생각한다. [확정]
- AI는 "치료사가 치료하며 성장하게 돕는" 방향: 중재 제안마다 **이론·원리 한 줄**(`theory`), 입력에 없는 사실은 지어내지 않고 `[확인 필요: …]`, 추론은 `(제안)`. [확정]
- 사용자 원칙 몇 가지(그대로 옮김):
  - "개인판에서는 개인정보보호위반이나 동의없이는 법에 위반될만한 사항이 절대 있어서는 안돼."
  - "AI 버튼을 남발하지 말고 완성품 만들기 식으로. 마이크도 최소화."
  - "설정에 숨겨진 기능처럼 보이면 안 된다."
  - "메인 판매 대상자는 물리치료라고 해도 과언이 아니다. 개인보다는 병원 구독 위주."

## 2. 개인판 / 기관판 차이와 사업화 방향

| | 개인판 Rehab노트 | 병원판 AI Rehab노트 |
|---|---|---|
| applicationId | `com.rehabnote.app` | `com.rehabnote.ai` |
| 빌드 flavor | `personal` | `hospital` |
| AI·서버·인터넷·마이크 | **없음**(매니페스트에서 권한 제거, 빌드가 서버 주소를 비움) | 있음(기관 계약·환자 동의 전제) |
| 용도 | 앱 알리기용 | 실제 판매(기관 구독) |
| 테스트 배포 | 하지 않음(2026-10 결정) | 안드로이드 APK + 아이폰 웹판 |

- [코드] 판 구분은 `ot-note.html`의 `const EDITION` 한 줄. `android/app/build.gradle.kts`의 `webUi()`가 flavor별로 이 줄을 바꾸고, 개인판은 `RELAY_URL`·`RELAY_KEY`·`SB_URL`을 비우고 `cdn.jsdelivr.net`이 든 줄을 지운다. JS에서 `PERSONAL`이면 `inst()`·`instOrg()`는 null, `aiOn()`은 false. 웹 미리보기는 `?edition=hospital`.
- [코드] `android/app/src/personal/AndroidManifest.xml`이 INTERNET·RECORD_AUDIO·알림·녹음 서비스 권한을 제거한다(남는 건 생체인증).
- [확정] 병원판은 **기관으로만 판다**: 직무 선택 직후 기관 연결 화면(`#onboardInst`), 기관에 들어가야 시작. 관리자(교수)가 초대 코드를 만들고(코드 하나=한 사람, 7일; "여러 명·30일"은 20명·30일), 테스터는 가입(이메일)→메일 확인→로그인→초대 코드 입력.
- [확정] **AI 등급 두 개**(2026-10-30): `basic`(구독료 포함, 가성비) / `pro`(추가 요금, 보고서 전문가 초안·코치 노트·케이스 상담을 더 깊게). 요금 숫자는 앱에 넣지 않는다("계약서 기준"). → 6절 모델 표. **2026-11-04 수지타산 결정: pro에서도 Opus 제거, Sonnet 통일**(코드만, 운영 미배포).
- [검토 중][대화] 2026-11-02 사용자: "이번 릴리즈에서는 일반버전도 업데이트해서 다운받게 할 거야. 구독버전과 다른 점은 AI 버튼이 비활성화… 내 환자 관련 최신 논문 소개… 비구독버전은 하루에 1개만 AI 사용." → **개인판 원칙(네트워크·AI 전혀 없음)과 충돌**. 아직 결정·구현 전. 제안안(Claude): 개인판 AI는 '논문 찾기' 하나만, 하루 1회, 보내는 내용은 진단명·목표·중재명뿐(기록 원문 없음), 처음 쓸 때 동의 화면, INTERNET 권한 추가, `privacy-personal.html` 갱신. 나머지 AI 버튼은 "병원판 구독" 표시로 비활성. **사용자 결정 필요.**
- [확정][대화] 대학병원처럼 망분리·깐깐한 곳은 초기 고객에서 제외, 재활병원·요양병원·의원 우선. 판매 전 AI 처리를 국내로(→ 6절 Bedrock).
- [확정][대화] iOS 앱(TestFlight·App Store)은 사업화 단계에서. 알림톡·SMTP는 사용자가 준비하면.

## 3. 구현된 기능 / 미구현 기능

### 3-1. 구현됨 [코드]

**2026-11-04 대개편(0.32~0.36, 사용자 지시)** — 자세한 흐름은 4절:
- 시트 4탭(평가·SOAP·치료기록·보고서)·환자 정보/보고서 분리, 환자 기본정보(진단·발병일 `onset`·주호소 `cc`·과거력 `pmh`) + 차트 사진 자동 입력, 보고서 자동에 머리정보·[경과 요약] 추가.
- 기록 흐름: 수가 고르면 기준 시간(`FEES[].min`) 자동, 센터 첫 활동 50분 기본. '새로 한 치료' = 항목 누르면 한글 보조 수준 팝업 → 즉시 기록 고정(`log.done`). ADL/보조·반응/메모 카드 삭제 → '특이사항'. 보조 수준 한글 우선(`koA`).
- 평가: 모든 도구 '영역별 점수'(치료사가 영역명 직접 입력, `settings.toolAreas` **더하기 전용** 틀로 자동 재생성). 센터(SI·PLAY·ART·COG)·언어 도구 확충(COMPS·KPRC·CAT·MIM·DAP·LMT·DAS·K-CTONI-2·스트룹·RCFT모사·STAND·SMST·KONA·KOPLAC).
- SOAP·보고서 단어고르기 '내 문장' 추가/편집(`settings.myPhrases`). 하루 마감 탭(접힌 전체/환자별 복사). 어디서든 첫 복사 때 개인정보 주의 1회 안내(`copyTold`).
- 디자인: 직무 9종 배경 틴트 전부 상이 + 오늘 화면 직무 워터마크(`ROLE_ART`, 인라인 SVG, 1/3 크기·우측 치우침), 파스텔 아바타, 섹션 색 타일, 최초 1회 가이드.
- AI 잠금 표시(`aiLockBtn`, 로고 아이콘 `aiIco`): **AI 꺼진 모든 상태**(개인판/병원판 미로그인/관리자 꺼둠, 상태별 토스트)에서 버튼 노출 — 차트·AI정리·SOAP·코치·케이스상담·목표추천·논문·보호자안내·월간보고·보고서 받아쓰기/초안. 미로그인이면 오늘 화면에 "기관 로그인 전" 배너→설정 이동.
- 직무별 환자 분리: 새 환자에 `p.role` 저장, `activePatients()`가 현재 직무만(없으면 공용=옛 데이터). 오늘 슬롯에 환자별 직무 아이콘(`slot-ico`), 워터마크 2배(62vw)·OT 손/PT 걷기 아이콘, 평가 그룹 칩 8색, 기본정보에 입원일 `admit`, '새로 한 치료'는 누르는 즉시 기록("시행함")+팝업으로 보조 추가.
- AI UI: 환자 정보에 목표 제안·논문 찾기(서버 v20), 논문 링크는 `OTNative.openUrl`(0.35+)/링크 복사 폴백.

공통(두 판)
- 직무: OT·PT·POT(소아작업치료 병원)·SLPA(언어치료 병원·성인)·센터 직무 `CENTER_ROLES = ["SI","SLP","PLAY","ART","COG"]`. `ROLE_ORDER`, 온보딩 직무 카드, 설정에서 직무 전환(`#roleChip`→`#dlgRole`, 회기에 `s.role` 저장).
- 환자: 라벨만(이름·등록번호 받지 않음), 진단 `dx`, 주의사항 `precaution`, 고정 일정(`syncFixed`), 보강 회기(`kind:"보강"`), **오늘만 빼기**(`dropToday`, `s.dropped=pid`, 0.31 작업분).
- 회기 기록: 수가(`FEES`)→시간→치료 항목(`LOG_ITEMS`, 고른 것+앞 8개, `itemsMore`)→보조 수준(`ASSIST`)·반응·메모. 수가별 시간 `log.feeMin[id]`, 합계 `log.minutes`. 지난 회기와 같게 채우기(`.prev-btn`).
- PT 상세 `PTD`: 물리요법 시간·설정, 체중지지 `wb`, 보행 보조 `gaitAssist`, FITT `exd`, 가정운동 `hep`, 통증, `vitalFlags()` 경고(BP/HR/SpO2/Borg/NRS). MMT·ROM 표(`JOINTS`, `JOINT_SETS` 진단별 세트, AROM/PROM `j.kind`). `interpret()`(10MWT·TUG·BBS·5xSTS·FAC·MAS 한 줄 해석), `ptChange()`(보고서 기능 변화).
- OT: ADL 항목별 보조 수준 `adlCard`/`ADL_LEVELS_ITEMS`→"- ADL:" 줄, K-MBI 참고. 수가 `cog_comp`(전산화인지)·`si_tx`(감각통합)·`pub_child`(공공어린이) 추가(0.31 작업분).
- 아동(센터 + POT, `isKid()`): 활동별 정반응/시도 카운터·촉구·난이도·꼬리표(`ACT_TAGS`)·⏱시간 재기(`actTimer`)·보호자 안내 `parentNote`; 미술 작품 사진 `a.photos`(IndexedDB `photo:<id>`에만, `photoGc`).
- 연하·섭식 카드(`showSwal`: OT·SLPA·POT): IDDSI 단계·음식·도구·섭취량·반응(`swalOf`, `swalLines`) — "단계는 바뀌었을 때·나아졌을 때 적어요".
- 평가 탭: 직무별 `CATALOGS`(치료실에 실제 있는 도구만; PT에서 ABC·TIS·PASS·SPADI·LEFS·K-WOMAC·FGA 제외, 5xSTS·TCT 추가; OT에서 CDR·GDS 제외; POT/SI에 SPM-2·MVPT-4·QUEST·Box&Block 등). 도구는 이름·점수·치료사 해석만(저작권). 원내 평가지 안내.
- SOAP 탭, 보고서 탭(`renderReports`→`docCard`: ① 기준/현재 평가 고르기 `evalChoice` ② 자동 채움 `reportAuto` ③ 칸별 작성 `rpWriter`·단어 고르기 `pbHtml`). 종결 보고서용 **전체 경과 요약** `courseDigest(done)`(달별 집계)·`recordDigest`(앞 3·뒤 5·중간 균등 표본).
- 디자인 영역(0.30): `data-area` record/eval/soap/report/coach → `--accent` 색, `.area-head`, `.seg.areas` 탭 아이콘, 홈 슬롯 카드 왼쪽 상태 띠. 환자 정보 카드·기록 완료 버튼은 늘 청록.
- 첫 사용 말풍선 3개(`TIPS`/`tipShow`, home·record·done), 앱 잠금(PIN/생체, `lockOn()`), 통계·정리 탭.
- 저장: IndexedDB `rehabnote`/`kv`/키 `otnote.v1`(실패 시 localStorage). 안드로이드는 Vault(`OTNative.seal/open`, 키스토어 AES-GCM, `enc1:` 머리말; 못 열면 `vaultFailed`로 저장 중단).

병원판만
- 기관 연결·로그인·초대·동의 화면·관리자 모드(첫 화면 🔑→`#onboardAdmin`→`#dlgAdmin`: 초대 코드·AI 사용·AI 등급·이름 표시·구성원·기록·이번 달 AI 사용). 로그아웃(`signout`) vs 이 폰에서 끄기(`leave`, 기관 기록 삭제). 기관판은 **앱 잠금 필수**(`data-inst="lock"`), `FLAG_SECURE`.
- 터치 먹통 수정(0.40): 온보딩 로그인 화면에서 입력칸·버튼이 안 눌리던 회귀 — 직무별 배경(`document.body.dataset.role`)이 `<body>`에 `data-role`을 달아, 역할 선택 리스너 `closest("[data-role]")`가 온보딩 안 **모든 클릭**을 body까지 매칭 → 역할 재선택 → `showOnboardInst`→`paintInst`가 `#obInstBox.innerHTML`을 재렌더해 방금 누른 입력칸을 파괴(포커스·키보드 상실). `closest(".role-card[data-role]")`로 역할 카드만 매칭하도록 수정(5374066 직무별 배경색 커밋의 회귀).
- 관리자 진입(0.39): 설정·온보딩의 기관 카드 모든 상태에 🔑 버튼(`data-inst="adminMode"`→`#onboardAdmin`; 사용 중+관리자는 `data-inst="admin"`→`openAdmin`). 로그인하면 `autoEnterOrg()`가 **초대 코드 없이** 소속 기관으로 자동 입장(owner/admin 기관 우선) — 대표자 이메일을 서버에 owner로 등록해 두면 로그인만으로 관리자 진입. 다른 기관 관리자면 전환 버튼(`fillAdminOrgs`, `data-adm="enter"`). 운영 DB: `동아대학교 작업치료학과`(220f2484…) owner = otdasol@gmail.com·otdasol26@dau.ac.kr(2026-11-05).
- 환자 이름(0.51) `organizations.show_names`(관리 화면 이름 '환자 이름 사용'): 기관 켬+잠금 켜짐일 때만 이름을 적는다(`namesOn()`). 목록은 김O수, 환자 한 명 화면·환자용 보고서는 전체. 서버·AI·PC·파일 이름에는 자동 표시(label)만, 글 속 이름은 보내기 직전 "대상자"로 치환
- 완성품 흐름 `finishWithAi`: 기록 완료 한 번 → AI 문장 정리(`record`) → 확인 질문 없으면 완료 → 평가 점수 있는 날은 SOAP(`needSoap`, `finishExtras`) → `doneCard`(치료기록·SOAP·전체 복사·다음 환자). 실패 시 `s.aiFailed`.
- 코치 노트(`ideasCard`, 치료 아이디어 + theory) · 환자 카드 "코치 노트 · 케이스 상담"(supervise 모드).
- 마이크 2곳: 회기 메모(+홈 가운데 버튼) · 보고서 받아쓰기(끝나면 `sortReport` 자동 칸 나누기). 보고서 "AI로 빈 칸 채우기 · 전문가 초안"(`draftReport`).
- 차트 사진(`pickChartPhoto`→폰 안 OCR(ML Kit 한국어 / 웹 Tesseract.js)→`maskChart`(이름·번호·주민·연락처·주소·5자리 이상 숫자 지움)→치료사 확인 `#dlgChart`→`relay("chart")`→`chartApply`). 사진은 폰 밖으로 안 나감.
- PC 받기함(`web/pc.html`, 12자 코드로 PBKDF2→AES-GCM, `pc_relay` 표, 복사할 때마다 PC로). 망분리 병원에서는 안 됨(알려진 한계), QR 없음.
- 서버(edge function `ai`): soap/record/ideas(supervise·goals)/summary(report_sort·handout·chart)/review/report/stt/chart/papers, 기기별 하루 한도 `LIMITS`, 기관 게이트 `instGate`(x-inst-token→`ai_check` rpc), 등급별 모델 `MODELS[plan][tier]`.

### 3-2. 구현 전·미완

- [구현됨] **AI 목표 제안** — 서버 + 앱 UI(목표 카드 "보호자 목표·평가로 단기·장기 추천" `aiGoals`→`gadd`). 실서버 호출은 폰에서 미확인.
- [구현됨] **내 환자 관련 해외 논문 찾기**(2026-12-01 재개편) — 누를 때마다 **1편**, **초록 기반 10줄 요약**(①대상자 유사성 ②중재 ③용량 ④대조군 ⑤평가도구 ⑥⑦결과 ⑧적용법 ⑨주의·한계 ⑩근거수준; 초록에 없는 항목은 "초록에 없음"), 고르는 기준 1순위 = 내 환자와 같은 진단·연령대, 2순위 = 따라 할 수 있는 치료 프로토콜. 링크는 PubMed/PMC/저널 초록 **공개 페이지만**(구독 PDF 금지). 이미 소개한 논문 제외 목록 전송, 카드에 누적(`p.papers.items`). 서버 v23에 배포·스모크 실응답 확인(PMC 링크·"초록에 없음" 규칙 작동).
- [검토 중] 개인판 AI 하루 1회(2절).
- [대화] 기관 종류(병원/센터) × 대상(성인/아동) 완전 분리 — 지금은 POT·SLPA 직무 추가로 병원 소아OT·병원 언어치료만 해결.
- [대화] 기록 시간 집계(폰→서버, 방침 갱신 필요), 3단계 월 집계·대시보드, 4단계 리포트 링크·퇴원 후 설문, 알림톡, 사용자 지정 SMTP.
- [대화] PC 받기함 QR(안드로이드 WebView 카메라 권한 작업 필요).
- [코드, 로컬 커밋] 음성 기능 전부 제거(2026-12-03 밤 사용자 결정, 직전의 '국내 전환' 안을 뒤집음): 마이크 버튼·녹음·폰 안 음성 인식·서버 받아쓰기 호출·보고서 말하기 삭제, 매니페스트 권한 삭제, `privacy.html`에서 OpenAI·음성·마이크·알림 항목 삭제, 동의 안내문 v5. 병원판·개인판·튜토리얼 45쪽 오류 0(브라우저). **남은 것**: Kotlin 녹음·음성 인식·알림 코드도 삭제함(`RecordingService.kt`·`AudioInbox.kt` 삭제, `MainActivity` 브리지 정리) — 안드로이드 빌드는 CI 시험 빌드로 확인 필요, 서버 `stt` op 삭제는 '배포 허용' 뒤, 사용설명서·스토어 설명에 음성 문구가 있으면 같이 고칠 것, `.fab`·`.recbar` 안 쓰는 CSS.
- [대화] 시간표형 일정(소아 OT 피드백 "시간표 앱") — 고정 일정+오늘만 빼기로 일부 대응, 전용 화면 없음.
- [대화] SOAP는 케이스스터디용으로 쓰이므로 재활병원 흐름에서 덜 강조 — 지금은 평가 점수가 있는 날만 자동 생성하는 정도.

## 4. UI·디자인·메뉴·색

- [코드] 하나의 `ot-note.html`: `<style>`(1~688행 부근) + HTML(`#view-*` 섹션, `#sheet` 회기 시트, `dialog`들) + `<script type="module">`(689행~). 모바일 세로(412px 기준으로 테스트).
- 화면 흐름(0.32~): 스플래시(`#splashStart`) → 온보딩(병원판은 기관 연결 — 초대 코드를 먼저 적으면 로그인 직후 자동 합류) → 최초 1회 가이드(`guideSeen`) → 홈(오늘). 슬롯 누르면 `#sheet` 탭 4개 **평가·SOAP·치료기록·보고서**(기본=치료기록, 보고서 탭은 `openCard(pid, chart, "report")` 전용 화면 — 환자 정보와 분리). 아래 탭: **오늘·보고서·마감** + 우하단 마이크 FAB(개인판은 보이되 비활성). 기록 완료 → 그 환자의 '환자 정보'로 이동.
- 색 토큰(`:root`): 기본 `--primary` 청록. 영역: 기록 `--rec-area` 청록 · 평가 `--eval` 남색 · SOAP `--soap` 바다색 · 보고서 `--report` 보라 · 코치/확인 `--coach` 호박색 · 완료 초록. 코치 카드 호박 그라데이션, 완성 카드 초록, 보고서 카드 보라 그라데이션(`.report-card`, 단계 `.step`).
- 규칙: 환자 정보 카드·기록 완료 버튼은 영역과 무관하게 청록. 설정의 기관판·PC 받기함 카드(`.inst-card`)는 **맨 위**. 실습생 모드·백업 메뉴·큰 진행률 카드는 뺐고 다시 넣지 않는다. AI 버튼은 최소(기록 완료 한 번·보고서 초안·코치 노트·케이스 상담·차트 사진·SOAP 탭 보조 하나).
- 문구: 복사 알림은 "복사했어요". "EMR에 붙여 넣으세요" 류 금지. 말로 남기기 안내 "천천히, 또박또박".
- 로고: 개인판 `design/logo.png`, 병원판 `design/logo-ai.png`(선글라스). `design/icon.png`·`design/startpage.png`는 사용자 파일(그대로 둠; 교체는 사용자가).
- 수동 화면 캡처 `manual-screens/` 13장(0.2x 시절, 최신 아님), 기획 문서 `report/rehab-note-plan.html`.

## 5. 환자·평가·일지·SOAP·보고서·AI 코치 설계

- 환자 `db.patients[]`: `{id, label(자동 A·B…, 숨은 값), name?(안드로이드만 — 웹판은 settings.namesEnc에 암호화), dx, precaution, fixed(요일·시간), role?, notes, evals, rp(보고서 칸), consent…}`. 이름은 `nameOf`/`setName`으로만 읽고 쓴다. `alias`(옛 환자 메모)는 값만 남고 화면에서 빠짐.
- 회기 `db.days[YYYY-MM-DD].sessions[]`: `{id, pid, time, kind('보강'?), status(empty/…/absent), role, log{fees, feeMin, minutes, items, done{항목:보조}, assist(레거시), memo, adl(레거시), pt(PTD), swal, acts[]…}, tools[].areas[{n,v}], soap{S,O,A,P}, transcript, record(정리된 글), finalized, aiFailed, dropped}`.
- 평가 `p.evals[]`: `{date, tool, score, note(치료사 해석), rows(MMT/ROM 표)}`; `interpret()`가 `calc` 한 줄. 출처는 문구에 둔 것만, 불확실한 MCID 넣지 않음.
- 기록 글 생성: `sessionText(s)` → 직무별 줄(`actLine`, `adlLine`, `swalLines`, PT 상세, ⚠vitalFlags). 라벨만, 이름 없음.
- SOAP: 병원판은 완료 때 자동(평가 있는 날), 수동 "지금 SOAP 만들기". S는 주치의·보호자 말 우선(소아 OT 피드백 반영 문구).
- 보고서(입원·중간·퇴원): 평가 두 시점 비교 + 자동 채움 + 칸별 작성; 종결은 **전체 기록 종합**(`courseDigest`). 병원판 AI 초안은 `report` op에 `chartInput`(요약 포함)을 보낸다.
- AI 코치: `ideas`(아이디어, `theory` 필수), `supervise`(케이스 상담), `goals`(미배포). 서버 `ROLE_RULES`·`MENTOR`·`OBS`·`ROLE_NAME` 직무별 규칙, `site(role)`(병원/센터 어휘). 아이디어 응답 `{title, theory, how, why, evidence, record_example}`.
- 아동 어휘 전환 `isKid()`(촉구·보호자·아동), 성인은 보조 수준·대상자.

## 6. 저장·서버·API·인증·개인정보

- 로컬: IndexedDB(`rehabnote`/`kv`/`otnote.v1`), 안드로이드 Vault 암호화. 환자 사진(차트)은 저장 안 함, 작품 사진은 IndexedDB `photo:<id>`만.
- Supabase 프로젝트 `orlabcbhnarulribebvy`(서울). 표·함수는 `server/migrations/README.md`(원문 SQL은 Supabase `supabase_migrations.schema_migrations`). 핵심: `organizations(ai_enabled, ai_basis, show_names, ai_tier*)`, `org_members`, `invites`(해시, max_uses), `devices`, `audit_log`, 환자 토큰·동의·리포트·추적·월 집계 표, `ai_usage`(기기·일·kind 카운터, 30일 보관), `pc_relay`(10분 뒤 삭제), 매일 3시 자동 파기(pg_cron). `ai_tier`는 **2026-11-04 적용됨**(papers kind 포함).
- 인증: Supabase Auth 이메일(가입 비밀번호 10자+영문+숫자, 확인 링크→`web/confirmed.html`). 앱이 `inst.session`(access/refresh) 보관. 서버 호출 헤더 `x-device-id`, `x-inst-token`, `x-org-id`, `x-patient-ref`.
- edge function `ai`(`server/functions/ai/index.ts`): Anthropic API(기본) 또는 Bedrock(`AI_PROVIDER=bedrock`, 서울, 도구 호출 강제로 같은 스키마) — **Bedrock 미확인**(키 없음). STT는 OpenAI `gpt-4o-mini-transcribe`(+임상 약어 힌트)→실패 시 `whisper-1`(미국; 국내 전환 대기).
- 모델 표 `MODELS`: basic — cheap Haiku 5.5 / write Sonnet 5.5 low / think Sonnet 5.5 low; pro — cheap Sonnet 5.5 low / write Sonnet 5.5 medium / think **Sonnet 5.5 medium**(2026-11-04 Opus 제거 — 수지타산, 운영 미배포). `planCtx`(AsyncLocalStorage)로 `instGate`가 읽은 등급을 `askJson`까지 전달.
- 배포 상태(2026-11-04):
  - **2026-12-03 저녁: 운영 `ai` = v26, `ai-next` = v12 (커밋 `282ee1d`: papers 한 줄 한 문장·cite 태그 지우기, "배포 허용" 받음).**
  - **2026-12-03: 운영 `ai` = v25, `ai-next` = v10 (커밋 `8e3bf5a`, 프롬프트만 바뀜 — SOAP 규칙·상담 2개·코치 2개·논문 5줄).** 아래는 그 전 기록.
  - 운영 `ai` = **v23**(커밋 `770e1ac`: papers 10줄·대상자 일치 우선·공개 초록 링크 강제, smoke 200, 2026-12-01 "배포 허용"). 시험 함수 `ai-next` = **v7**(같은 커밋). ※ 2026-12-01 Anthropic API 키 401로 AI 전체 중단됐었음 — 새 키로 교체(secrets `ANTHROPIC_API_KEY`), 키가 채팅에 노출돼 추후 폐기·재발급 권고함.
  - 배포 방식: 한 줄 shim `import "https://raw.githubusercontent.com/otdasol/rehab-note/<SHA>/server/functions/ai/index.ts";` → `ai-next` → Actions `ai-smoke` → `ai`. Claude 세션에서는 사용자가 "배포 허용"이라고 해야 운영 배포.
- 비밀값: AI 키·OpenAI 키·서비스 롤 키는 Supabase 서버 비밀값에만. HTML의 `RELAY_KEY`는 anon 공개 키. 서명 키는 GitHub Secrets(`KEYSTORE_BASE64`·`KEYSTORE_PASSWORD`·`KEY_ALIAS`·`KEY_PASSWORD`) + 사용자가 jks·비밀번호 별도 보관. **키를 잃으면 같은 앱으로 업데이트 불가.**
- 개인정보처리방침: 병원판 `privacy.html`(차트 사진·작품 사진·카메라·Vault·PC 받기함 반영), 개인판 `privacy-personal.html`. 운영자 이름·연락처·방침 URL·수가 코드는 비공개 테스트 뒤 정한다(지금은 자리표시).
- 지키는 것: 환자 세션 녹음 금지(음성은 치료 뒤 메모), 이름·등록번호 안 받음, 카톡 등 외부 전송 없음, 평가도구는 이름·점수만, 차트 사진은 지운 글만 전송, 법적 판단은 법률 검토 권고.

## 7. 그동안의 오류·수정·반복 주의

| 증상 | 원인·수정 | 주의 |
|---|---|---|
| 기관 연결 화면이 빈 상자 | `showOb`가 dialog 열기 전에 그림 | dialog `showModal()` 먼저, 그 다음 `paintInst()` |
| 같은 id 두 곳 | 온보딩·설정 기관 카드 | `paintInst`는 온보딩이 보일 때만 그쪽에 |
| `md(d)` 크래시 | seed에 `aiConsent:true` 같은 비문자열 | 문자열 길이 검사 후 사용 |
| `ADL_ITEMS` 충돌 | 같은 이름 두 번 | 새 목록은 `ADL_LEVELS_ITEMS` |
| 잠금 설정 뒤 시작하기 안 켜짐 | PIN 저장 뒤 repaint 없음 | 잠금 변경 후 `paintInst()` |
| 설정이 온보딩 위로 열림 | `btnLockCancel` | `#onboard` 열려 있으면 건너뜀 |
| 서버 502 "chart Error" | `ai_usage.kind` CHECK에 새 kind 없음 | **새 kind마다 마이그레이션** |
| 서버 400 "AI 서버가 아직 이 기능을 몰라요" | 앱이 서버보다 앞섬 | 앱 배포 전에 서버 먼저 |
| edge function 배포 실패(출력 한도) | 65KB 파일 붙여넣기 | shim import 방식 |
| `gh workflow run` 실패 | GraphQL 막힘 | `gh api -X POST .../dispatches` |
| Playwright에서 서버 가로채기 안 됨 | glob `**/supabase.co/**` | `**supabase.co/**` |
| Playwright 테스트에서 기관 떨어짐 | `org_members` 빈 응답 | `[{role:'member',active:true}]` 스텁 |
| 태그와 versionName 불일치 | 워크플로가 일부러 멈춤 | 둘을 같이 올린다 |
| 듀얼 앱 프로필에 설치 | `adb install` user 95 | 항상 `--user 0` |
| 폰 연결(device bridge) 끊김 | Cowork 쪽 한계 | Actions Artifacts로 APK 전달 |
| Tesseract ESM | `createWorker` 내보내기 차이 | `T.createWorker \|\| T.default?.createWorker` |
| 오래된 테스트 `inst-test.js`·`pc-test.js` | 온보딩 이전 흐름 | 앱 버그 아님, 갱신 필요 |

반복해서 주의할 것: 개인판에 네트워크·AI·마이크 다시 넣지 않기(2절 검토 중 건은 사용자 결정 뒤에만), 새 AI 기능은 병원판에만, 이름·사진·원문이 서버로 가지 않게, 요금 숫자 앱에 넣지 않기, 출처 지어내지 않기, 사용자 파일(`design/icon.png`·`startpage.png`) 건드리지 않기, 빠진 기능(실습생 모드·백업 메뉴·진행률 카드·보호자 일정 안내·카톡 전송) 되살리지 않기.

## 8. 진행 중 작업과 우선순위

현재 상태(2026-11-04 밤): 원격 최신 릴리즈 **v0.36**(병원판+개인판 APK, 웹판 동일 커밋), 운영 서버 `ai` **v20**(smoke 200), `ai_tier`+papers 마이그레이션 적용됨. 로컬 `main`은 origin보다 **여러 커밋 앞섬(미푸시)** — 대개편 후반부(배경 틴트·워터마크·치료시간 자동·언어도구·영역 틀 보존·개인판 잠금 전면·방침 NOTICE v3·회귀 하네스 `scripts/`·문서 정합). 사용자가 **"올려"** 하면 0.37로 버전 올려 푸시+양쪽 APK 릴리즈(방침 v3가 같이 나감).

**2026-12-03 갱신 — 지시문(`ClaudeCode_지시문_2026-12-02_2315.md`, 5단계) 진행 상황.** 원격 최신은 v0.41 / 서버 `ai` v23. 로컬 `main`에 **1단계(버그·동선) = 0.42가 미푸시**로 있다("올려" 대기).
- 1단계에서 한 것: 수가 두 번 찍힘(`ALL_FEES` 중복 제거) · SOAP O "평가:" 중복 · 보고서 [목표] 중복(`reportFull`) · 치료 기간 시작일=입원일 · 평가 1회면 비교 안 함 · 재평가(평가 날짜 `evalDay`·저장된 평가 잠금·'재평가 시작'·지난 점수 회색 표시) · 기록 완료→홈 이동+토스트 '복사' · '다시 저장'은 제자리 "저장됨 ✓ 시각" · 저장 버튼 통일(`saveBtn`) · AI 질문 펼침 + [답 없이 완료]/[답하고 완료] · "AI로 정리" 제거 · 환자 정보 칸 이름표·발병→입원 순서·날짜 역전 경고·입력 다듬기(`tidyField`) · 목표 여러 줄 붙여넣기·눌러 고치기·종류 바꾸기 · 결과물 복사 버튼(코치 노트·케이스 상담·논문·안내문) · 보고서 '공유'(확인 문구 뒤 공유 창) · 홈 날짜 ‹ › 이동 · 환자 카드 '지난 회기 추가' · 퇴원 버튼 분리 · 토스트 위쪽 표시.
- 지시문과 다르게 판단한 것: 버전은 0.42(0.41은 이미 릴리즈). 같은 날 같은 회기에 평가 두 번은 지원하지 않는다(평가 날짜를 바꾸거나 다른 회기에). 안내문 화면의 "보내지 않아요" 문구는 "앱이 직접 보내지 않아요"로 바꾸고 복사 허용.
- 0.42는 2026-12-03 푸시·릴리즈함(이후 탭 순서 치료기록·평가·SOAP·보고서, 평가 탭의 '보고서 쓰기' 버튼 제거 포함).
- **2단계 앱 쪽은 로컬 커밋(미푸시)**: 수가 시간 내 기본값 기억(`feeMine`) · 보조 수준 지난 회기 값 기본 · 기본 문장(`BASE_SENT`, **교수 검수 전 초안**) · 치료기록 자세히 틀(`composeFull`)과 설정 '치료기록 길이' · 연하 큰 버튼 3개+상세. 서버 `recordPrompt(role, full)`도 로컬 수정만 — **ai-next 배포·스모크·"배포 허용" 전**(앱은 `detail` 필드를 보내지만 옛 서버는 무시하고 짧게 쓴다). 미결: OT "ADL 훈련" 큰 항목을 뺄지(식사·옷 입기·위생과 겹침), 아동 활동 카드의 기본+상세.
- **2026-12-03 오후 — 지시문 2~5단계와 6절 A안까지 끝냄, 0.50 릴리즈.** 운영 `ai` = **v25**, `ai-next` = **v10**(둘 다 커밋 `8e3bf5a`).
  - 3단계: 아래 탭은 [오늘][마감]만(보고서 탭 숨김) · 홈 칸마다 바로가기 5개(정보·기록·평가·SOAP·보고서, `.slot-go`) · 세션 맨 위는 "환자 정보 ›" 한 줄 + 접힌 '오늘 칸 수정' · 환자 카드 순서(기본 → 목표 → 평가 변화 → 재평가 → 지난 기록 → 케이스 상담 → 논문 → 안내문·치료 보고서 → AI 동의) · 케이스 상담은 평가 1회+완료 3회, 논문은 평가 1회+완료 1회+목표 1개부터 · 코치 노트 2개·접힘 · 논문 5줄 · AI 입력에 실제 일정(`schedLine`).
  - 4단계: **환자·보호자용 치료 보고서**(`prPages`·`openPatientReport`, 표지/처음과 지금(평가 1회면 '지금 상태 안내')/목표 3개/치료 내용/퇴원 후 안내/집 운동+주간 체크표/연락처 — 중간용은 앞 4쪽, 자료 없는 쪽은 안 만듦). 새 서버 호출 없이 폰 안 자료와 이미 만든 안내문(AI 초안)으로 짠다. 쪽마다 확인 체크 → 이미지 저장(`prPng`, 외부 라이브러리 없음)·인쇄·공유. 안드로이드 브리지 `exportImages`·`printPage` 추가(**실기기 미확인**). **견본 환자**(`addSample`, `p.sample` — relay에서 AI·서버 전송 차단). 방침 두 파일 갱신.
  - 5단계: SOAP 칸 규칙·분량, 근거 등급은 출처를 댈 때만(없으면 "근거 종류: 이론·임상 경험"), 보고서 복사 때 "(제안)" 빼기 선택(`settings.dropSuggest`, `rpOut`).
  - 6절: A안 구현(기관이 이름 표시를 켜면 환자 추가 첫 칸이 이름, 표시는 비우면 A·B… 자동). B안은 `docs/names-plan-B.md`(설계만).
  - 하지 않은 것·확인 못 한 것: 화면에서 "(제안)"을 옅게 칠하기(보고서 칸이 textarea라 부분 색을 못 넣음) · `design/samples/` 정적 견본 파일(앱 안 견본 환자로 대신함) · 기관 로고 올리기(표지에 자리만) · 이미지 저장/공유/인쇄의 안드로이드·아이폰 실기기 동작 · 환자용 자료 문구의 법률 검토.
  - **2026-12-03 밤: 환자용 보고서를 A4 문서 모양으로 다시 짬**(사용자가 준 GPT 도안을 모양만 참고 — 자료 출처·쪽별 확인 흐름은 그대로, 새 서버 호출 없음). 쪽은 A4 세로(794×1123px) 두 장: **1쪽 경과**(`p1`: 머리띠·정보 줄·한눈에 보기·**평가 결과 비교표**(퇴원용은 입원 때/퇴원 때, 중간용은 처음/최근 — 총점과 평가일만)·꺾은선 `prChart`·주요 변화·치료사가 본 현재 상태·**받은 치료와 달라진 모습**(치료별 횟수와 처음→지금 도움 정도, `log.done`/`log.assist`)·목표 3단계 막대 — 퍼센트는 지어내지 않음) / **2쪽 집에서 이어 가기**(`p2`: 집 운동 카드+요일표·이어 가는 요령 `PR_TIPS`(일반 안내 고정 문구, 성인/아동)·우리 집에서 지킬 것·연락할 때·다음에 오실 때·메모). 화면에서는 `prFit`이 폭에 맞춰 줄여 보여 주고(고칠 때는 크게), 그림(`prPng`)은 원래 크기로, 인쇄는 A4보다 길면 한 장에 들어가게 줄인다. 그림·인쇄에는 `PR_CSS`만 들어간다(HO_CSS에 기대지 않음). 쪽 키를 바꿔서 예전에 고쳐 둔 쪽은 쓰이지 않는다. 견본 환자는 `sampleV: 2`(회기 5회·평가 3종·전후 비교 문구, 옛 견본은 다시 누르면 새로 만든다). 견본 내용으로 1쪽이 약 1310px로 A4보다 길다(그림은 길게, 인쇄는 축소). 사진·운동 그림·기관 로고는 없음. **푸시 전(로컬 커밋), APK 미반영, 실기기 미확인.**
  - **2026-12-03 밤(이어서): 환자용 보고서 3쪽으로** — `p1` 평가(비교표 + **전후 비교 그래프**: 만점 있는 평가 3~6개면 방사형 `prRadar`(낮을수록 좋은 평가는 뒤집음) + 전후 막대, 세 번 이상 평가한 도구만 꺾은선) / `pm` 치료 경과(주요 변화·현재 상태·**중재별 수행 수준 변화**: 임상 용어+풀이 `PR_LEVEL`, 수준 목록에서 몇 단계 움직였는지 — 성인 언어치료 단서는 단계 수를 세지 않음·**회기별 경과표**·목표) / `p2` 집에서 이어 가기. 한눈에 보기의 치료 횟수는 결석이 있으면 `완료 / 전체`. 견본 환자 `sampleV: 4`(평가 5종, 직무별 수준 목록). `PR_LEVEL` 풀이 문구와 `PR_TIPS`는 **교수 검수 대상**.
  - **2026-12-03 밤(3차): 환자용 보고서 손봄**(사용자 지시) — 색을 Rehab노트 청록이 아닌 **파란 계열**로(보고서 구역만). 평가 이름 옆·방사형 꼭짓점 아래에 **무엇을 보는 평가인지 한 줄**(`kindOf`: 앱 평가 목록 `CATALOGS`의 묶음 이름 + ' 평가' — 도구의 공식 설명·해석은 넣지 않음). 꺾은선(경과 변화)은 방사형과 겹쳐 뺌(`prChart` 삭제). **치료 목표**를 1쪽 정보 바로 아래로. 3쪽의 일반 생활 요령(`PR_TIPS`)을 빼고 **AI가 그 환자 기록으로 쓴 안내**만 넣음: 보고서 화면 위 [변화 요약 만들기]·[맞춤 가정 안내 만들기] 버튼(`prAi` — 이미 있는 안내문 AI `summary`+`handout: compare|care`를 그대로 부름, **서버 변경·배포 없음**. 중간용은 '퇴원' 표현을 빼 달라는 한 줄을 입력 글에 덧붙여 `handout.home`에 따로 저장). AI가 꺼져 있으면 버튼은 보이되 비활성(`aiLockBtn`), 견본 환자는 눌러도 보내지 않음. AI 초안이 없으면 그 칸은 손으로 적는 줄. `PR_LEVEL` 풀이 문구는 **교수 검수 대상**. 실제 AI 호출(운영 서버)로 3쪽이 채워지는 것은 **미확인**(견본·가짜 자료로만 봄).
  - **2026-12-03 오후: 새 지시문(`ClaudeCode_지시문_2026-12-03_1400.md`) 묶음 A — 환자 실명 1단계(이름은 기기 안에만), 0.51** [코드, 로컬 커밋 · 푸시 전]. 사용자 결정: ① 개인판은 이름 없음 ② 잠금 꺼짐·기관 미연결이면 이름 칸은 보이되 비활성 + 자동 표시 ③ 웹판은 이름만 PIN 키로 암호화(PIN 4자리 유지). 바뀐 것: 환자 추가 첫 칸 이름, 표시 입력·A~E 칩·환자 메모·'이름 적지 마세요' 문구 제거, 목록 가림(김O수)/한 명 화면 전체, 설정 '목록에서도 이름 전체 보기'·'복사하는 글에 이름 넣기'(둘 다 기본 꺼짐), `relay` 본문 전체 치환, PC 사본 치환, 0.50 웹판 평문 이름은 첫 잠금 해제 때 암호화 묶음으로 옮김, `privacy.html`·동의 화면·기관 관리 문구. **검사 결과**(브라우저, 가짜 서버): '김영수' 환자로 ideas·record·goals·supervise·papers·handout×2·soap·보고서 초안(summary)·환자용 보고서 AI(summary) + PC 받기함 평문 → 본문에 '영수' 0건. 복사는 설정 끔 0건/켬 이름 들어감. 저장소에 `"name":"김영수"` 평문 없음. OT·PT·POT·SLPA·SI·개인판 회귀 오류 0. **미확인·남은 것**: 음성 메모(stt)는 소리 파일이라 이름을 못 지움(녹음 안내에 '이름은 말하지 마세요' 한 줄만) · 차트 사진(chart)·월 보고서(report)·보고서 받아쓰기 나누기는 같은 `relay`를 타지만 따로 눌러 보지 않음 · 안드로이드 실기기 미확인 · **기관 `show_names` 기본값 켬은 서버 마이그레이션이라 '배포 허용' 뒤**(지금은 관리자가 직접 켜야 함) · 성 뺀 이름이 흔한 낱말(예: '하나')이면 AI로 가는 글의 그 낱말도 '대상자'로 바뀜 · PIN 4자리는 저장소를 통째로 빼낸 대입 공격에 약함(법률 검토 권고) · 서버 프롬프트는 그대로(이미 '이름은 대상자로'). 다음: 튜토리얼 엔진·김영수 자료(`ClaudeCode_튜토리얼_지시문_2026-12-03_1420.md`, 목업 먼저) → 묶음 C → 단계 연결. 결정: 16번은 실제 보고서, 중간에 끄면 처음부터.
  - **2026-12-03 저녁: 첫 로그인 튜토리얼(OT, 18단계)** [코드, 로컬 커밋 · 푸시 전]. `ClaudeCode_튜토리얼_지시문_2026-12-03_1420.md`. 결정: 순서 A→엔진·자료→C→단계 연결 / 16번은 실제 환자용 보고서 / 중간에 끄면 처음부터. 검사(브라우저 412·360px, 가짜 서버): '다음'만 눌러 18단계 끝까지, 단계마다 대상·말풍선 화면 안·겹침 0, 콘솔 오류 0, 튜토리얼 중 서버 요청 0, 진행 중·끝난 뒤 저장소에 김영수 자료 없음(견본 남기기만 1명), 건너뛰기·이전·뒤로가기(첫 화면 두 번)·새로 고침 뒤 다시 시작·설정 다시 보기 통과, PT·POT·SLPA·tutorialDone 있는 OT는 시작 안 함, 이름 누출 검사 0건. 캡처 `design/mockups/tutorial/built/`. **남은 것**: 묶음 C(홈 팝업) 뒤 6번 단계 등 다시 연결 · PT 결과 글 초안 검수 · 센터 설계안 · 15번(보고서)은 채운 뒤에도 강조가 버튼에 머묾 · 안드로이드 실기기(뒤로가기·popover) 미확인 · 앱 시작 때 기관 확인(`org_members`) 요청은 튜토리얼과 무관하게 그대로 나감.
  - **2026-12-03 밤: 물리치료 튜토리얼** [코드, 로컬 커밋 · 푸시 전]. 시나리오를 직무별 `TVS`로 나누고 PT(김영수, 보행치료 30분·보행/균형 훈련, BBS 28→36→44·TUG 34→24→16초·10MWT 30→21→14초·FAC 2→3→4) 추가. 견본 환자도 PT는 이 자료(`sampleV` 6). 10MWT를 초로 적으면 입력 칸 단위도 `초`로 표시. 검사: 기관 로그인 시드(동의 근거 두 가지)로 OT·PT 45쪽 끝까지 — 멈춤·가려짐·옆 밀림·오류·AI 요청 0. **남은 것: PT 임상 글·말풍선 문구 교수 검수, 실제 폰 확인.**
  - **2026-12-03 밤**: 튜토리얼을 쪽 넘기는 방식으로 개편(36쪽 — '다음' 한 번에 한 칸씩, 자동 넘김 없음, 캐릭터 말풍선, 오른쪽 '다음' 탭. 말풍선 문구는 새로 쓴 것이라 교수 검수 필요). AI 동의: 구두 동의 선택지 제거, 앱 화면 동의는 AI 사용·국외 전송 항목별 체크, 안내문 v4(이름은 기기 안에만 저장한다는 문장으로 고침). 서버 변경 없음. **법률 검토에 넣을 것**: 사전 공지만으로 충분한지 · 동의 시점(처리 전) · 보호자 동의 · 버튼 동의의 입증력. 0.51 APK(v0.51)는 이 변경 전 빌드 — 반영하려면 0.52로 올려 다시 빌드.
  - **2026-12-03 밤(묶음 C)**: 홈 칸 한 줄 + 칸을 누르면 뜨는 팝업(`#dlgGo`, `slotTap`·`renderGo`) [0.53]. 바로가기 5개·칸 위 결석 버튼·시트 '정보 ›' 버튼 제거, 결석은 팝업 안, 빈 칸은 환자 고르기/새 환자, 진단명 없으면 환자 정보 먼저(1회), 초기 평가 없으면 '평가 입력/나중에', 보고서는 평가 뒤, 평가·환자 정보 저장 뒤 홈. 캡처 `design/mockups/bundle-c/built/`. 모의 서버로 확인: 5직무+개인판 오류 0, 이름 누출 0, 튜토리얼 36쪽 정상. **남은 것**: 지시문 3-3·3-4의 나머지(회기 시트 위 긴 정보 카드 옮기기, 환자 정보 맨 아래 저장·퇴원 버튼 분리), 그룹 칸·센터 홈에서의 팝업 확인, 안드로이드 실기기(뒤로 키).
  - **2026-12-03 밤(튜토리얼 손봄)**: 시트·환자 카드가 열린 쪽에서 "다음"이 안 눌리던 것 고침(`#tour`를 열린 dialog 안으로 옮김 + 클릭 가로채기, 튜토리얼 버튼만 눌림). 화면 전환마다 어디를 누르는지 보여 주는 쪽 9개 추가 → **45쪽**(홈 칸 → 팝업 줄 → 화면, 시트 탭). 360×640에서 45쪽 전부 실제 탭 위치로 넘김: 막힘·가림·겹침 0, 오류 0, 서버 요청 0. 실기기 터치는 미확인.
  - **2026-12-03 밤(0.54 뒤 고침)**: ① 튜토리얼 19~22쪽에서 AI 동의 화면이 위로 튀어나와 멈추던 것 — 원인은 화면을 그릴 때 부르는 `cloudVoice()`→`aiGate()`가 `per_patient_consent` 기관에서 동의 없는 환자의 환자 정보(동의 칸)를 **그릴 때마다** 열던 것(튜토리얼 밖에서도 기록 화면만 열어도 튀어나옴). `aiGate(pid, quiet)`로 그릴 때는 조용히, **기록 완료를 눌렀을 때만** 동의 화면을 연다. 튜토리얼 위로 다른 창이 떠도 다음 탭에서 다시 맨 위로 올림(`tourLayer`). ② 화면이 옆으로 밀리던 것 — 일정이 빈 날의 워터마크 `#roleArt`가 화면 오른쪽 밖으로 나가 있었음(`html, body { overflow-x: clip }`), 보고서의 평가 고르기 `.ev-pick`이 창보다 넓었음. 기관 로그인 시드(`inst:true`, 동의 방식 두 가지)로 45쪽 재검사: 막힘·가림·옆 넘침 0. **교훈: 튜토리얼·회귀는 기관 로그인(aiOn) 상태로도 돌린다** — `scripts/preview-harness.js`의 `opt.inst`.
- (옛 메모) 남은 단계: 2단계 마무리(위 검수·서버 배포) · **3단계**(홈 두 줄 카드·탭 정리·환자 카드 순서·논문 5줄 — 360/412px 목업 먼저) · **4단계**(환자·보호자용 치료 보고서 이미지/인쇄/공유, 견본 환자, 방침 갱신 — 목업 3안 먼저) · **5단계**(SOAP·보고서 프롬프트 규칙) · 이름 A안.

우선순위(사용자 확인 필요) — 아래는 2026-11-04 기준 옛 목록
1. "올려" → 0.37 릴리즈 → 폰 실사용 테스트: AI 질문 말풍선·목표 제안·논문 찾기 응답 품질, 새 평가도구 단위(KOPLAC·DAS 등) 실물 대조, 배경 틴트·워터마크 체감.
2. 플레이 스토어: 계정 유형 결정(개인=테스터 12명×14일 vs 사업자 — 교원창업은 유료 계약 2곳 생긴 뒤) + 방침 운영자 연락처 확정 → `store/PLAY_STORE.md` 체크리스트, AAB는 `play-aab` 워크플로.
3. 테스터 피드백 루프. 보류분: 죽은 코드 청소(사용자 승인된 보류), 평가 영역 틀 편집 UI(오타 영구삭제용, 필요 시).
4. Bedrock 키 오면 직접 호출 확인 → `AI_PROVIDER=bedrock`. STT 국내 전환 결정. 기관 종류×대상 분리, 기록 시간 집계, PC 받기함 QR, 3·4단계 기관 기능.

## 9. 저장소 구조·빌드·APK·배포

```
ot-note.html            앱 화면 전체(한 파일). 웹판·안드로이드 WebView 공용
privacy.html / privacy-personal.html
web/pc.html             PC 받기함, web/confirmed.html 가입 확인 안내
design/                 로고·스플래시·마스코트(icon.png·startpage.png는 사용자 파일)
android/                Gradle 프로젝트. app/build.gradle.kts(flavor·webUi·서명), src/main(MainActivity·Vault·RecordingService·AudioInbox),
                        src/hospital(Ocr.kt ML Kit·FileProvider 매니페스트), src/personal(Ocr stub·권한 제거 매니페스트)
server/functions/ai/index.ts   Supabase edge function
server/migrations/      README.md(적용 목록) + 미적용 SQL 파일
.github/workflows/      pages.yml(병원판 웹 배포) · release-apk.yml(서명 APK) · ai-smoke.yml(서버 점검) · play-aab.yml(Play용 AAB)
scripts/                preview-harness.js — 브라우저 회귀 하네스 (CLAUDE.md 5절, 세션마다 새로 만들지 말 것)
store/                  PLAY_STORE.md — 플레이 등록 문구·데이터 안전 양식·체크리스트
serve.ps1               로컬 미리보기(8791)
manual-screens/, report/   화면 캡처·기획 문서
CLAUDE.md, PROJECT_HANDOFF.md
```

- 빌드·설치·서명·태그·시험 빌드 절차는 `CLAUDE.md` 3절. 최근 빌드: apk-0.30(run 40993195971, Artifacts 2026-11-13까지), apk-0.29, apk-0.28.
- 웹판: `main` 푸시 → `pages.yml` → https://otdasol.github.io/rehab-note/ (병원판 고정, index.html + privacy + pc + confirmed + design 일부 + icon-180).
- 테스트: Playwright 스크립트는 Cowork 세션 임시 폴더에 있었고 **저장소에는 없다**(`done-test.js` 등). 새 PC에서는 `CLAUDE.md` 3절의 방식대로 다시 만든다(시드: `localStorage otnote.v1`, 라우트 `**supabase.co/**`).

## 10. 대화에서만 결정되고 코드에 없는 사항 (한눈에)

- 개인판 AI 1일 1회·논문 소개(검토 중, 개인정보 원칙과 충돌) — 2절.
- AI 목표 제안·논문 찾기 **앱 UI** — 서버 코드만 있고 미배포.
- 서버 v20/v21 운영 배포·`org_ai_tier`(+papers kind) 마이그레이션 — "배포 허용" 대기.
- 로컬 커밋 `9e62dc5` 미푸시(사용자 승인 대기).
- 개인판 APK 미빌드(테스트는 병원판만).
- Bedrock 실제 호출 미확인, STT 국내 전환 미결, 알림톡·SMTP·iOS·기관 종류×대상 분리·기록 시간 집계·QR·3/4단계 기관 기능.
- 운영자 이름·연락처·방침 URL·수가 코드·요금 숫자 — 비공개 테스트 뒤.
- 모의 테스터 피드백 문서(Claude Docs, 11개 분야·우선순위·반영 현황): https://claude.ai/artifact/5jd4JNrTk2JYQCJFK2joKF
- 2026-11-02 서울재활병원 소아청소년 OT 피드백: **전부 반영**(2026-11-04) — 유동 일정 수정(오늘만 빼기·결석·빈 칸에 기존 환자 추가·시간 변경), 센터 종결 흐름(`discharge`), SOAP는 케이스 스터디·발표용으로 재포지셔닝(안내문), 자주 쓰는 문장 사용자 편집(`settings.myPhrases` — 직무·칸별 '내 문장' 추가·삭제, 기기에만 저장, SOAP·보고서 단어 고르기 공용). 시간표 '격자' 전용 화면은 만들지 않기로 함(홈 시간순 리스트+주간 일정으로 충분하다고 판단).

- 2026-12-03 파트별 시나리오 점검: 7개 직무(POT·SLPA·SI·SLP·PLAY·ART·COG) 가상 시나리오(`docs/scenarios-by-role.md`, 시험 자료 `scripts/scenario-seeds.js`)를 실제 화면에 넣어 보고 찾은 8가지(점수 방향·성인 기준·센터 머리말·'독립 촉구'·촉구/단서 용어·보호자용 보고서 활동별 촉구·날짜 칸 이름)를 고침. 남은 일(새 직무·도구 추가·센터 완성품)과 결정할 것은 `docs/update-plan-by-role.md`. 푸시 전.
- 2026-12-03 소아물리치료(병원, PPT) 직무 추가(앱+서버 파일, **로컬 커밋·푸시 전**). 순서: 서버 파일 푸시 → `ai-next`에 shim 배포·`ai-smoke` 점검 → "배포 허용" 뒤 `ai` 배포 → 앱 푸시. 그 전에 앱을 올리면 소아PT의 AI 호출이 400으로 거절된다. 새 직무는 이것만 만들기로 함(나머지 후보는 만들지 않음).

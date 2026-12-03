// design/samples/patient-report-sample.html 을 다시 만든다: node scripts/make-sample.js
// 앱의 HO_CSS·PR_CSS를 그대로 꺼내 쓰므로 디자인을 바꾸면 다시 돌린다. 내용은 가상 자료(앱의 '견본 환자'와 같은 글).
const fs = require("fs");
const src = fs.readFileSync("ot-note.html", "utf8");
const css = ["HO_CSS", "PR_CSS"].map((n) => src.match(new RegExp(`const ${n} = \`([^\`]*)\``))[1]).join("\n");
const tag = '<div class="pr-sample">견본 · 가상 자료</div>';
const pages = [
  `<div class="pr-cover"><div class="pr-logo">기관 로고</div><div class="ho-kicker">○○재활병원</div><h1>견본환자님<br>치료 보고서</h1><p>작업치료 · 11/5 ~ 12/2 · 3회 치료</p><p>퇴원 안내 · 12/3</p></div>`,
  `<h2>처음과 지금</h2><div class="ho-score up"><div class="ho-score-top"><b>평가 점수(예)</b><span>처음 <em>12</em> → 지금 <strong>20</strong> / 30 <span class="ho-up">▲ 좋아졌어요</span></span></div><div class="ho-bars"><div class="ho-bar before"><i style="width:40%"></i></div><div class="ho-bar after"><i style="width:66%"></i></div></div></div><p style="font-size:14.5px;color:#3B4D52">점수의 뜻은 담당 선생님이 설명해 드려요.</p>`,
  `<h2>함께 정한 목표</h2><div class="ho-goal"><span class="ho-badge done">이루었어요</span><div><b>2주 안에 지켜보는 가운데 윗옷 혼자 입기</b></div></div><div class="ho-goal"><span class="ho-badge">하는 중이에요</span><div><b>아침 준비를 혼자 마치기</b></div></div>`,
  `<h2>이렇게 치료했어요</h2><p>11/5 ~ 12/2 · 3회 치료</p><div class="pr-tx"><b>식사 훈련</b><span>3회</span></div><div class="pr-tx"><b>옷 입기 훈련</b><span>3회</span></div><div class="pr-tx"><b>위생·몸단장 훈련</b><span>3회</span></div>`,
  `<h2>퇴원 후 안내</h2><p>그동안 연습한 것을 집에서도 이어 가시면 좋아요. (견본 문구)</p><p style="margin-top:12px"><b>생활에서 지켜 주세요</b></p><ul><li>서두르지 않고 한 단계씩 해요</li><li>잘한 점을 먼저 말해 주세요</li></ul><div class="ho-warn"><h2>이럴 때는 바로 연락하세요</h2><ul><li>갑자기 힘이 빠지거나 어지러울 때</li><li>통증이 심해질 때</li></ul></div>`,
  `<h2>집에서 하는 운동 3가지</h2><ol class="ho-prog"><li><b>앉아서 팔 뻗기</b> <span class="ho-amt">하루 10번</span><br>의자에 바르게 앉아 앞의 물건을 천천히 잡아요.</li><li><b>단추 끼우기 연습</b> <span class="ho-amt">하루 5분</span><br>큰 단추부터 시작해요.</li><li><b>일어서기 연습</b> <span class="ho-amt">하루 10번</span><br>식탁을 잡고 천천히 일어났다 앉아요.</li></ol><table class="pr-week"><tr><th>한 날에 ○</th>${[..."월화수목금토일"].map((d) => `<th>${d}</th>`).join("")}</tr>${["앉아서 팔 뻗기", "단추 끼우기 연습", "일어서기 연습"].map((n) => `<tr><td>${n}</td>${"<td></td>".repeat(7)}</tr>`).join("")}</table>`,
  `<h2>궁금한 점이 있으면</h2><p><b>○○재활병원 작업치료실</b></p><p>문의: (기관 연락처 자리)</p><p style="color:#3B4D52">이 보고서는 치료 경과를 쉽게 설명해 드리기 위한 안내 자료예요. 진단·처방은 담당 의사와 상의해 주세요.</p>`,
];
fs.mkdirSync("design/samples", { recursive: true });
fs.writeFileSync("design/samples/patient-report-sample.html", `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>환자·보호자용 치료 보고서 견본 (가상 자료)</title>
<style>body{margin:0;padding:16px;background:#F3F1EC}.wrap{max-width:420px;margin:0 auto;display:grid;gap:16px}.pr-page{box-sizing:border-box;min-height:594px}@media print{body{background:#fff;padding:0}.pr-page{break-after:page;box-shadow:none}}
${css}</style><div class="wrap">
${pages.map((h, i) => `<section class="ho pr-page">${tag}<div class="pr-in">${h}</div><div class="pr-org">○○재활병원</div><div class="pr-no">${i + 1} / ${pages.length}</div></section>`).join("\n")}
</div></html>\n`);
console.log("ok", pages.length);

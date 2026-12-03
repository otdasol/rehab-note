// design/samples/patient-report-sample.html 의 CSS를 앱(HO_CSS·PR_CSS)과 다시 맞춘다: node scripts/make-sample.js [쪽 파일]
// 쪽 내용(<section> 줄)은 견본 파일에 있는 것을 그대로 둔다. 쪽 구성을 바꿨으면 앱의 견본 환자 화면에서 .pr-page를 꺼내 '쪽 파일'로 준다. 내용은 가상 자료.
const fs = require("fs");
const out = "design/samples/patient-report-sample.html";
const src = fs.readFileSync("ot-note.html", "utf8");
const css = ["HO_CSS", "PR_CSS"].map((n) => src.match(new RegExp(`const ${n} = \`([^\`]*)\``))[1]).join("\n");
const pages = fs.readFileSync(process.argv[2] || out, "utf8").split("\n").filter((l) => l.startsWith("<section"));
if (!pages.length) throw new Error("쪽이 없어요");
fs.writeFileSync(out, `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>환자·보호자용 치료 보고서 견본 (가상 자료)</title>
<style>body{margin:0;padding:16px;background:#F3F1EC}.wrap{max-width:420px;margin:0 auto;display:grid;gap:16px}.pr-page{box-sizing:border-box;min-height:594px}@media print{body{background:#fff;padding:0}.pr-page{break-after:page;box-shadow:none}}
${css}</style><div class="wrap">
${pages.join("\n")}
</div></html>\n`);
console.log("ok", pages.length);

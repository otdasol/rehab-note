// 환자 이름 누출 검사 (CLAUDE.md 4절 · 지시문 2026-12-03 2-2) — 이름은 기기 밖으로 나가지 않아야 한다.
// 쓰는 법: serve.ps1로 띄우고 http://localhost:8791/ot-note.html?edition=hospital 을 연 브라우저 콘솔(또는 javascript_tool)에
//   이 파일을 붙여 넣고 `await nameLeakCheck()`. 돌려받은 hits·pcHits·storePlain이 모두 0/false여야 한다.
// 하는 일: 견본 환자를 만들어 실제 환자(이름 김영수, 글 곳곳에 이름을 섞음)로 바꾼 뒤, 가짜 서버로 AI 기능과 PC 받기함을 한 번씩 눌러
//   가로챈 요청 본문 전체에서 "영수"을 센다. PC 받기함은 암호화 직전 평문을 본다. IndexedDB를 덮어쓰므로 시험용 브라우저에서만.
async function nameLeakCheck(name = "김영수") {
  const given = [...name].slice(1).join("");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const kv = (v) => new Promise((res) => { const o = indexedDB.open("rehabnote", 1); o.onupgradeneeded = () => o.result.createObjectStore("kv");
    o.onsuccess = () => { const tx = o.result.transaction("kv", v ? "readwrite" : "readonly"); const q = v ? tx.objectStore("kv").put(v, "otnote.v1") : tx.objectStore("kv").get("otnote.v1");
      tx.oncomplete = () => { o.result.close(); res(q.result); }; }; });
  const hash = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dev1:1234")))));
  const today = new Date().toLocaleDateString("sv-SE");
  const boot = (probe) => new Promise((res) => { const f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-9999px;width:412px;height:915px";
    f.src = "/ot-note.html?edition=hospital&t=" + Math.random(); document.body.appendChild(f);
    const iv = setInterval(async () => { const d = f.contentDocument, w = f.contentWindow; if (typeof w.otBack !== "function") return; d.getElementById("splashStart")?.click(); if (!d.querySelector("#slots .slot-card")) return; clearInterval(iv);
      w.REQ = []; w.PLAIN = []; w.ERR = []; w.addEventListener("unhandledrejection", (e) => w.ERR.push(String(e.reason?.message || e.reason)));
      w.fetch = async (u, o = {}) => { w.REQ.push(String(u) + " " + (typeof o.body === "string" ? o.body : "")); return new Response(JSON.stringify(/org_members/.test(u) ? [{ role: "member", active: true }] : /rest\/v1/.test(u) ? [] : /\/soap$/.test(u) ? { soap: { S: "", O: "", A: "", P: "" } } : {}), { status: 200 }); };
      const enc = w.crypto.subtle.encrypt.bind(w.crypto.subtle); w.crypto.subtle.encrypt = (a, k, data) => { w.PLAIN.push(new TextDecoder().decode(data)); return enc(a, k, data); };
      Object.defineProperty(w.navigator, "clipboard", { value: { writeText: async () => {} }, configurable: true });
      for (const k of "1234") d.querySelector(`#keypad [data-k="${k}"]`).click(); await sleep(1200);
      const click = async (sel, ms = 900) => { const b = d.querySelector(sel); if (b && !b.disabled) { b.click(); await sleep(ms); return true; } return false; };
      let r; try { r = await probe(d, w, click); } catch (e) { r = { err: e.message }; } f.remove(); res(r); }, 30); });
  // 1) 빈 자료 + 잠금 + 기관(이름 사용 켬) → 견본 환자 만들기
  await kv(JSON.stringify({ settings: { role: "OT", joinedAt: "2026-10-01", instSkipDay: today, guideSeen: 1, tutorialDone: 1, rpGuideSeen: true, taTold: 1, aiConsent: true, tips: { home: 1, record: 1, done: 1 }, deviceId: "dev1", lock: { hash }, copyName: true,
    inst: { pc: { code: "TESTCODE1234" }, org: { id: "o1", name: "테스트병원", kind: "hospital", ai_enabled: true, ai_basis: "org_notice", show_names: true, ai_tier: "basic" }, session: { access: "t", refresh: "r", exp: Date.now() + 864e5, uid: "u1", email: "t@t.t" } } }, days: {}, patients: [] }));
  await boot(async (d, w, click) => { await click("[data-sample]", 1200); });
  // 2) 견본 → 실제 환자. 이름을 진단명·주호소·메모에도 섞는다(치료사가 실수로 적은 경우)
  const db = JSON.parse(await kv()); const p = db.patients[0];
  Object.assign(p, { sample: false, label: "A", name, dx: `Lt. hemiplegia (${name})`, cc: `${given} 님이 혼자 밥 먹고 싶다고 함`, slots: [{ wd: new Date().getDay(), time: "09:00" }] }); delete p.sampleV;
  let last; for (const day of Object.keys(db.days).sort()) for (const s of db.days[day].sessions) if (s.pid === p.id) { Object.assign(s, { label: "A", sample: false, dx: p.dx }); s.log.note = `${name} 환자 컨디션 좋음. ${given}이가 웃음`; last = s; }
  db.days[today] = { sessions: [{ ...JSON.parse(JSON.stringify(last)), id: "today1", time: "09:00", status: "empty", finalized: false, tools: [], rec: undefined, draft: undefined, log: { note: `${name} 환자 컨디션 좋음. ${given}이가 웃음`, items: ["식사 훈련"] } }] };
  await kv(JSON.stringify(db));
  // 3) AI 기능·PC 받기함을 한 번씩
  return boot(async (d, w, click) => {
    const ran = {}; const go = async (k) => { await click('#slots .slot-card:not(.empty)', 300); return click(`#dlgGo [data-k="${k}"]`, 500); }; // 홈 칸 → 팝업 → 고른 화면
    const home = d.querySelector("#slots .slot-name")?.textContent.trim().slice(0, 12);
    await go("record");
    ran.copyPc = await click('#sheet [data-x="copySession"]', 2000);
    ran.ideas = await click('#sheet [data-x="aiIdeas"]'); ran.record = await click('#sheet [data-x="complete"]', 1500);
    await go("soap"); ran.soap = await click('#sheet [data-x="aiSoap"]'); await click('#sheet [data-x="close"]', 300);
    await go("info"); const full = d.querySelector('#dlgPatient [data-pf="name"]')?.value;
    for (const c of ["aiGoals", "aiSupervise", "aiPapers"]) ran[c] = await click(`#dlgPatient [data-c="${c}"]`);
    for (const k of ["compare", "care"]) ran["handout_" + k] = await click(`#dlgPatient [data-hoai="${k}"]`);
    const all = w.REQ.join("\n"); const store = await kv();
    return { home, full, ran, kinds: w.REQ.filter((x) => /\/ai\//.test(x)).map((x) => x.split("/ai/")[1].split(" ")[0]),
      hits: all.split(given).length - 1, pcHits: w.PLAIN.filter((x) => x.includes("치료")).join("\n").split(given).length - 1,
      storePlain: store.includes(`"name":"${name}"`), err: w.ERR };
  });
}

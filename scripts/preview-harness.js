// 브라우저 회귀 하네스 (CLAUDE.md 5절용) — 세션마다 다시 만들지 않도록 저장해 둔다.
// 쓰는 법: `serve.ps1`(또는 python -m http.server 8791)로 띄우고,
//   http://127.0.0.1:8791/ot-note.html?edition=hospital 을 연 브라우저 콘솔(또는 preview_eval)에
//   이 파일 전체를 붙여 넣은 뒤 아래 예시처럼 호출한다.
// 원리: IndexedDB(kv/otnote.v1)에 시드를 직접 쓰고(주의: deleteDatabase는 다른 탭이 잡고 있으면 교착),
//   숨은 iframe으로 새로 부팅해 module 완료(window.otBack)를 기다렸다가 probe(d, w)를 실행한다.
// 시드 주의: 기관 세션은 { access, refresh, exp(ms), uid, email } 모양이어야 한다(아니면 boot에서 지워져 aiOn이 꺼진다).

const H = (() => {
  const todayStr = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
  const basePatient = (id, label, time) => { const wd = new Date().getDay();
    return { id, label, active: true, since: "2026-10-01", dx: "", precaution: "", alias: "", slots: [{ wd, time }], notes: [], evals: [], goals: [], consents: [] }; };
  const seedDb = (role, opt = {}) => new Promise((res, rej) => {
    const seed = { settings: { role, joinedAt: "2026-10-01", instSkipDay: todayStr(), guideSeen: 1, tutorialDone: 1, rpGuideSeen: true, taTold: 1, aiConsent: true,
        tips: { home: 1, record: 1, done: 1 }, ...opt.settings,
        ...(opt.inst ? { inst: { org: { id: "o1", name: "테스트병원", kind: "hospital", ai_enabled: true, ai_basis: opt.basis || "org_notice", show_names: false, ai_tier: "basic", ...opt.org },
          session: { access: "t", refresh: "r", exp: Date.now() + 864e5, uid: "u1", email: "t@t.t" } } } : {}) },
      days: opt.days || {}, patients: opt.patients || [basePatient("p1", "A", "09:00")] };
    const o = indexedDB.open("rehabnote", 1); o.onupgradeneeded = () => o.result.createObjectStore("kv");
    o.onsuccess = () => { const d = o.result; const tx = d.transaction("kv", "readwrite");
      tx.objectStore("kv").put(JSON.stringify(seed), "otnote.v1");
      tx.oncomplete = () => { d.close(); res(); }; tx.onerror = () => rej(tx.error); };
    o.onerror = () => rej(o.error); });
  const run = async (role, opt, probe) => { await seedDb(role, opt);
    const f = document.createElement("iframe");
    f.style.cssText = opt.visible ? "position:fixed;left:0;top:0;width:390px;height:800px;z-index:99;background:#fff" : "position:fixed;left:-9999px;width:390px;height:800px";
    f.src = (opt.url || "/ot-note.html") + (opt.edition === null ? "?" : `?edition=${opt.edition || "hospital"}&`) + "t=" + Math.random();
    document.body.appendChild(f);
    const r = await new Promise((res) => { const iv = setInterval(() => {
      try { const d = f.contentDocument; const w = f.contentWindow;
        if (typeof w.otBack !== "function") return; // 모듈 부팅 대기 (undefined로 남으면 최상위 오류/교착)
        d.getElementById("splashStart")?.click();
        if (!d.querySelector("#slots .slot-card")) return;
        clearInterval(iv); res(probe(d, w));
      } catch (e) { clearInterval(iv); res({ err: e.message }); }
    }, 25); setTimeout(() => { clearInterval(iv); res({ timeout: true }); }, 8000); });
    if (!opt.keep) f.remove(); return r;
  };
  return { seedDb, run, basePatient, todayStr };
})();

// 예시 1) 직무별 스모크: 기록 흐름(수가→시간 자동→치료 팝업→기록 글)
// for (const role of ["OT","PT","POT","SLPA","SI"]) console.log(role, await H.run(role, {}, (d) => {
//   d.querySelector('#sheet,[data-open]'); d.querySelector("#slots .slot-card").click();
//   d.querySelector('#sheet [data-log="fees"]')?.click();
//   return { time: d.querySelector('#sheet details[data-acc="time"] .acc-sumtext')?.textContent.trim(),
//            err0: true };
// }));
// 예시 2) 개인판(edition=null → URL에 edition 없음): AI 잠금 버튼 수
// console.log(await H.run("OT", { edition: null }, (d) => ({ locks: d.querySelectorAll("[data-ailock]").length })));
// 예시 3) 눈으로 보기: visible+keep으로 화면에 띄워 두고 스크린샷
// await H.run("OT", { visible: true, keep: true }, () => "shown");

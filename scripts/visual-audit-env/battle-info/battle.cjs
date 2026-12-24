// a battle with the computer, every phase at every viewport:  node battle.cjs 싱글|더블
const { L, capture } = require("./lib.cjs");
const FORMAT = process.argv[2] || "싱글", P = (process.env.PFX || "") + (FORMAT === "더블" ? "dbl" : "sgl");
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
(async () => {
  const b = await L.launch(), ctx = await L.context(b, { w: 1440, h: 900, speed: null }), page = await ctx.newPage();
  page.on("pageerror", e => log("pageerror", e.message));
  await page.goto((process.env.BASE || L.BASE) + "?view=battle", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForSelector("text=배틀 시작", { timeout: 60000 }); await page.waitForTimeout(1500);
  for (const t of ["컴퓨터", FORMAT, "무작위 여섯 마리"]) await page.click(`main label:has-text("${t}")`);
  await page.click("main button:has-text('배틀 시작')");
  await page.waitForSelector(".bt-pick", { timeout: 60000 }); await page.waitForTimeout(2500);
  await capture(page, `${P}-1-preview`);
  await capture(page, `${P}-1-preview`, { theme: "light", vps: [[390, 844], [1440, 900]], fn: p => p.evaluate(() => { document.documentElement.dataset.theme = "light"; }) });
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  // pick and send
  for (let i = 0; i < 8; i++) {
    const s = await page.evaluate(() => { const dock = document.querySelector(".bt-pickdock button"); if (dock && !dock.disabled) { dock.click(); return "sent"; }
      const c = [...document.querySelectorAll(".bt-pick")].find(c => !c.matches(".on, [aria-pressed=true]") && !c.querySelector("[aria-pressed=true], .on")); (c?.querySelector("button:not(.bt-info-key)") || c)?.click(); return "pick"; });
    await page.waitForTimeout(500); if (s === "sent") break;
  }
  const moveReady = () => page.waitForFunction(() => [...document.querySelectorAll(".bt-move, .bt-sw.go")].some(b => !b.disabled && b.getBoundingClientRect().width), null, { timeout: 90000 });
  await moveReady(); await page.waitForTimeout(1200);
  await capture(page, `${P}-2-choose`);
  await capture(page, `${P}-2-choose`, { theme: "light", vps: [[390, 844], [1440, 900]], fn: p => p.evaluate(() => { document.documentElement.dataset.theme = "light"; }) });
  await page.evaluate(() => { document.documentElement.dataset.theme = "dark"; });
  // the long press's card at phone width
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(600);
  await page.click(".bt-move:not([disabled])", { button: "right" }).catch(() => {}); await page.waitForTimeout(800);
  await capture(page, `${P}-3-peek`, { vps: [[360, 740], [390, 844], [844, 390], [1440, 900]] });
  await page.keyboard.press("Escape"); await page.evaluate(() => document.querySelector(".bt-peek-x")?.click()); await page.waitForTimeout(400);
  let turn = 0, gotSwitch = false, gotPlay = false, gotLate = false;
  const pickMove = () => page.evaluate(() => { const vis = b => !b.disabled && b.getBoundingClientRect().width;
    const t = [...document.querySelectorAll(".bt-target")].find(vis); if (t) { t.click(); return "target"; }
    const m = [...document.querySelectorAll(".bt-move")].filter(vis); if (m.length) { m[Math.floor(Math.random() * m.length)].click(); return "move"; }
    const s = [...document.querySelectorAll(".bt-sw.go")].filter(vis); if (s.length) { s[0].click(); return "switch"; } return "wait"; });
  for (let i = 0; i < 400; i++) {
    if (await page.$(".bt-end-head, .bt-end-keys, .bt-result")) break;
    const state = await page.evaluate(() => { const vis = b => !b.disabled && b.getBoundingClientRect().width;
      return { move: [...document.querySelectorAll(".bt-move")].some(vis), sw: [...document.querySelectorAll(".bt-sw.go")].some(vis), tgt: [...document.querySelectorAll(".bt-target")].some(vis), marks: !!document.querySelector(".bt-marks, .bt-fieldchips > span") }; });
    if (!state.move && state.sw && !gotSwitch) { gotSwitch = true; await capture(page, `${P}-5-switch`); }
    if (state.move && state.marks && !gotLate) { gotLate = true; await capture(page, `${P}-6-marks`); }
    if (state.tgt && !gotLate) await capture(page, `${P}-4-target`, { vps: [[390, 844], [844, 390], [1440, 900]] });
    const s = await pickMove();
    if (s === "move" || s === "switch") { turn++;
      if (!gotPlay && s === "move" && !state.tgt) { await page.waitForTimeout(150); if (!(await page.$(".bt-target:not([disabled])"))) { gotPlay = true; await page.waitForTimeout(900); await capture(page, `${P}-7-playing`, { settle: 150 }); } }
    }
    await page.waitForTimeout(s === "wait" ? 600 : 300);
  }
  log("turns", turn, "switch", gotSwitch, "marks", gotLate);
  await page.waitForSelector(".bt-end", { timeout: 120000 }); await page.waitForTimeout(4000);
  await capture(page, `${P}-8-end`);
  // menu sheet on a phone
  await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  await page.click('[aria-label="정보와 메뉴"]').catch(() => {}); await page.waitForTimeout(800);
  await capture(page, `${P}-9-menu`, { vps: [[390, 844], [844, 390]] });
  for (const [t, tag] of [["기록", "9b-log"], ["메뉴", "9c-menu"]]) { await page.click(`.bt-infosheet .chips button:has-text("${t}")`).catch(() => {}); await page.waitForTimeout(600); await capture(page, `${P}-${tag}`, { vps: [[390, 844], [844, 390]] }); }
  const foeTab = await page.$(".bt-infosheet .chips button:nth-child(2)"); if (foeTab) { await foeTab.click(); await page.waitForTimeout(600); await capture(page, `${P}-9d-foe`, { vps: [[390, 844], [844, 390]] }); }
  await page.keyboard.press("Escape"); await page.waitForTimeout(500);
  // the replay in the middle, then the full screen (as a watcher or a replay has it)
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(500);
  for (let i = 0; i < 3; i++) { await page.click("[aria-label='이전 턴'], .bt-rkey >> nth=1").catch(() => {}); await page.waitForTimeout(600); }
  await page.waitForTimeout(1500);
  await capture(page, `${P}-10-replay`);
  await page.click("[aria-label=전체화면]").catch(e => log("no full key", e.message.slice(0, 80))); await page.waitForTimeout(1500);
  await capture(page, `${P}-11-theater`);
  await page.mouse.move(10, 10); await page.waitForTimeout(4500);
  await capture(page, `${P}-12-theater-idle`, { vps: [[390, 844], [844, 390], [1440, 900]], settle: 3500 });
  await b.close();
})().catch(e => { console.log("FAILED", e.message.slice(0, 600)); process.exit(1); });

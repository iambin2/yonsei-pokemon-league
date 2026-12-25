// The tower's scenes on a real run, recorded: 출발, the break after a win and after a loss, 다음 판, the run's end and the tab after it.
//   node t9.cjs <out> <WxH> <theme> <signed 1|0> <plan W,L,L> [cpu throttle]   frames: <out>/<scene>/<ms>.jpg, and long frames per scene
const fs = require("fs"), path = require("path");
const { launch, context, battleId, play, BASE } = require("./lib.cjs");
const [out, size = "390x844", theme = "dark", signed = "1", plan = "W,L,L", rate = "1"] = process.argv.slice(2);
(async () => {
  const [w, h] = size.split("x").map(Number), b = await launch(), ctx = await context(b, { w, h, theme, signed: signed === "1", name: "연세" + w }), page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  const log = (...a) => console.log(new Date().toISOString().slice(14, 19), w, ...a);
  page.on("pageerror", e => log("pageerror", e.message));
  await page.addInitScript(() => { let last = 0; window.__gaps = []; const f = n => { if (last) window.__gaps.push(Math.round(n - last)); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  let rec = null;
  cdp.on("Page.screencastFrame", e => { if (rec) rec.push([e.metadata.timestamp * 1000, e.data]); void cdp.send("Page.screencastFrameAck", { sessionId: e.sessionId }).catch(() => {}); });
  // plays act, films ms of what follows
  const film = async (name, ms, act) => {
    if (rate !== "1") await cdp.send("Emulation.setCPUThrottlingRate", { rate: +rate });
    rec = []; await page.evaluate(() => { window.__gaps = []; }); await cdp.send("Page.startScreencast", { format: "jpeg", quality: 80, everyNthFrame: 1 });
    const t0 = Date.now(); await act(); await page.waitForTimeout(ms); await cdp.send("Page.stopScreencast");
    const gaps = await page.evaluate(() => window.__gaps); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const dir = path.join(out, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    for (const [t, d] of rec) fs.writeFileSync(path.join(dir, String(Math.max(0, Math.round(t - t0))).padStart(5, "0") + ".jpg"), Buffer.from(d, "base64"));
    log(name, "frames", rec.length, "gaps over 34:", JSON.stringify(gaps.filter(g => g > 34))); rec = null;
  };
  const press = re => page.evaluate(re => { const k = [...document.querySelectorAll("button")].find(x => new RegExp(re).test(x.textContent.trim()) && x.getBoundingClientRect().width); k?.click(); return Boolean(k); }, re);
  const shot = name => page.screenshot({ path: path.join(out, name + ".png") });
  fs.mkdirSync(out, { recursive: true });
  await film("tab", 2600, () => page.goto(BASE + "?view=battle&tab=streak", { waitUntil: "domcontentloaded" }));
  await page.waitForSelector(".bt-end-keys button:not([disabled])"); await page.waitForTimeout(600); await shot("tab");
  if (!(await page.$(".streak-draft"))) {
    if (await page.$("#streak-name")) await page.fill("#streak-name", "연세" + w);
    if (await press("^새로 도전$")) { await page.waitForTimeout(500); await page.evaluate(() => [...document.querySelectorAll(".sheet button, [role=dialog] button, [role=alertdialog] button")].find(x => x.textContent.trim() === "새로 도전")?.click()); } else await press("^도전 시작$");
  }
  await page.waitForSelector(".streak-draft"); await page.waitForTimeout(1500);
  for (let k = 0; k < 6; k++) { await page.evaluate(() => { const p = document.querySelector(".streak-draft-row .streak-pick"); (p.querySelector(".streak-pick-stats") || p.querySelector("button")).click(); }); await page.waitForTimeout(1100); }
  let last = null, n = 0; const plans = plan.split(",");
  await film("start", 4200, () => press("^출발$"));
  for (const want of plans) {
    n++;
    await page.waitForFunction(was => { const id = new URL(location.href).searchParams.get("id"); return id && id !== was; }, last, { timeout: 60000 }); last = battleId(page);
    await page.waitForSelector(".bt-pick", { timeout: 60000 }); await page.waitForTimeout(1500);
    if (!(await play(page, { side: want === "W" ? 1 : 0 }))) { log("stuck"); await shot("stuck"); break; }
    await page.waitForTimeout(2200); await shot(`${n}-result`);
    if (await page.$(".streak-tower")) { log("run over"); await film("fell", 3200, () => press("^나가기$")); await shot("tab-after"); break; }
    if (!(await press("^다음$"))) { log("no 다음", want); await shot("stuck"); break; }
    await page.waitForTimeout(900);
    if (await page.$(".streak-break.beat-trade")) await film(`${n}-door`, 2200, () => press("^(바꾸고 다음|바꾸지 않고 다음)$")); else await page.waitForTimeout(1200);
    await shot(`${n}-door`);
    await film(`${n}-dive`, 4200, () => press("^(다음 판|이어서 하기)$"));
  }
  await b.close();
})().catch(e => { console.log("FAILED", e.message.slice(0, 500)); process.exit(1); });

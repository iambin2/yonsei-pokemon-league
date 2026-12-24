// 도전의 탑 on the stand-in, every beat at every viewport:  node tower.cjs   (W,L plan as t2)
const { L, capture } = require("./lib.cjs");
const PLAN = (process.argv[2] || "W,L,W").split(",");
const log = (...a) => console.log(new Date().toISOString().slice(14, 19), ...a);
(async () => {
  const b = await L.launch(), ctx = await L.context(b, { w: 1440, h: 900, speed: "0" }), page = await ctx.newPage();
  page.on("pageerror", e => log("pageerror", e.message));
  await page.goto((process.env.BASE || L.BASE) + "?view=battle&tab=streak", { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForSelector(".bt-end-keys button", { timeout: 60000 }); await page.waitForTimeout(2500);
  await capture(page, "twr-0-board");
  if (!(await page.$(".streak-draft"))) {
    await page.click(".bt-end-keys button:text-matches('^(도전 시작|새로 도전|다시 도전)$')"); await page.waitForTimeout(1200);
    const again = await page.$(".modal button:text-matches('^(새로 도전|다시 도전)$'), [role=dialog] button:text-matches('^(새로 도전|다시 도전)$')"); if (again) await again.click();
  }
  await page.waitForSelector(".streak-draft", { timeout: 60000 }); await page.waitForTimeout(2500);
  await capture(page, "twr-1-draft");
  for (let k = 0; k < 6; k++) {
    await page.evaluate(() => { const p = document.querySelector(".streak-draft-row .streak-pick"); (p.querySelector(".streak-pick-stats") || p.querySelector("button")).click(); });
    await page.waitForTimeout(1500);
    if (k === 0) { const done = await page.evaluate(() => document.querySelector(".streak-trades-title .t12:last-child")?.textContent); if (/^0/.test(done || "")) { await page.evaluate(() => document.querySelector(".streak-draft-row .streak-pick button").click()); await page.waitForTimeout(1500); } }
  }
  await page.waitForTimeout(1200); await capture(page, "twr-2-draft-done");
  await page.click(".bt-end-keys button:has-text('출발')");
  let last = null, n = 0;
  for (const want of PLAN) {
    n++;
    await page.waitForFunction(was => { const id = new URL(location.href).searchParams.get("id"); return id && id !== was; }, last, { timeout: 60000 });
    last = L.battleId(page); log("game", n, want, last);
    await page.waitForSelector(".bt-pick", { timeout: 60000 }); await page.waitForTimeout(3000);
    if (n === 1) await capture(page, "twr-3-preview");
    let shotTurn = n !== 1;
    // speed back to 보통 for the first game's turns so the stage is seen as played
    const ok = await L.play(page, { side: want === "W" ? 1 : 0, log: async s => {} , stop: shotTurn ? "" : "move" });
    if (!shotTurn) { await page.waitForTimeout(1500); await capture(page, "twr-4-choose"); await L.play(page, { side: want === "W" ? 1 : 0 }); }
    await page.waitForTimeout(2600);
    const over = await page.evaluate(() => Boolean(document.querySelector(".streak-tower")));
    if (over) { await capture(page, "twr-9-over"); break; }
    const won = /승리/.test(await page.evaluate(() => document.querySelector(".bt-end")?.innerText || ""));
    await capture(page, `twr-5-result-${won ? "win" : "loss"}`);
    await page.click("button:text-is('다음')").catch(() => log("no 다음")); await page.waitForTimeout(1400);
    const beat = await page.evaluate(() => document.querySelector(".streak-break")?.className || "");
    if (/beat-trade/.test(beat)) {
      await capture(page, "twr-6-trade");
      await page.click("button:text-matches('^(바꾸고 다음|바꾸지 않고 다음)$')"); await page.waitForTimeout(1400);
    }
    await capture(page, `twr-7-door${n}`);
    await page.click("button:text-matches('^(다음 판|이어서 하기)$')");
  }
  await b.close();
})().catch(e => { console.log("FAILED", e.message.slice(0, 600)); process.exit(1); });

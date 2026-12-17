/**
 * 冒烟测试：10 个模块路由零报错 + 关键交互闭环
 * 用法：npm install && npm test   （使用本机 Chrome，无需下载浏览器）
 */
import http from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE = path.join(ROOT, "site");
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };

const server = http.createServer(async (req, res) => {
  try {
    const url = decodeURIComponent(req.url.split("?")[0]);
    let file = path.join(SITE, url === "/" ? "index.html" : url);
    if (!file.startsWith(SITE) || !existsSync(file)) { res.writeHead(404); return res.end("404"); }
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch (e) { res.writeHead(500); res.end(String(e)); }
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;

const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on("pageerror", e => errors.push("pageerror: " + e.message));
page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
page.on("dialog", d => d.accept());

const go = async hash => { await page.goto(BASE + hash); await page.waitForTimeout(220); };
const evalp = fn => page.evaluate(fn);

try {
  // 1) 全部路由渲染 + 零控制台报错
  const routes = ["#overview", "#points?ch=ch1", "#points?ch=ch2", "#points?ch=ch3", "#points?ch=ch4", "#points?ch=ch5", "#cards", "#tables", "#exp", "#concepts", "#plan", "#curve", "#quiz"];
  for (const r of routes) {
    await go(r);
    const len = await evalp(() => document.querySelector("main").textContent.trim().length);
    check(`路由 ${r} 渲染`, len > 200, `正文 ${len} 字`);
  }
  check("所有路由无 JS 报错", errors.length === 0, errors.slice(0, 2).join(" | "));

  // 1b) 知识点配图：带识图的考点展开后能看到 SVG
  await go("#points?ch=ch1");
  const figs = await evalp(() => document.querySelectorAll(".kp-figure svg").length);
  check("知识点页挂配图", figs >= 1, `ch1 共 ${figs} 张`);

  // 1c) 思维导图：全部考点平铺 + 切章节保持导图视图
  await go("#points?ch=ch1&view=map");
  const mm = await evalp(() => ({
    leaf: document.querySelectorAll(".mm-leaf").length,
    branch: document.querySelectorAll(".mm-branch").length,
    expect: BIO.CHAPTERS[0].sections.reduce((s, x) => s + x.points.length, 0),
    expectBranch: BIO.CHAPTERS[0].sections.length,
  }));
  check("思维导图全量平铺", mm.leaf === mm.expect && mm.branch === mm.expectBranch, `ch1 ${mm.leaf}/${mm.expect} 考点 · ${mm.branch} 节`);
  await page.click('[data-pch="ch5"]');
  await page.waitForTimeout(250);
  const mm5 = await evalp(() => ({
    leaf: document.querySelectorAll(".mm-leaf").length,
    expect: BIO.CHAPTERS[4].sections.reduce((s, x) => s + x.points.length, 0),
  }));
  check("导图视图下切章节不失状态", mm5.leaf === mm5.expect, `ch5 ${mm5.leaf}/${mm5.expect} 考点`);

  // 2) 标记掌握 → 刷新仍在
  await go("#points?ch=ch1&view=list");
  await page.click(".kp-check");
  await page.reload();
  await page.waitForTimeout(250);
  const kpSaved = await evalp(() => JSON.parse(localStorage.getItem("bio-progress-v2")).books.g7a.kpSeen.length);
  check("标记掌握刷新后保留", kpSaved === 1, `kpSeen=${kpSaved}`);

  // 3) 考点自测全对自动掌握（细胞膜）
  await go("#points?ch=ch1&view=list");
  await page.click('[data-kpquiz="ch1|细胞膜"]');
  await page.waitForTimeout(200);
  const ans = await evalp(() => {
    const q = BIO.QUIZ.ch1.find(x => x.kp === "细胞膜");
    return { a: q.a };
  });
  await page.click(`#q-body .opt[data-oi="${ans.a}"]`);
  await page.click("#quiz-box [data-next]");
  await page.waitForTimeout(250);
  const autoKp = await evalp(() => JSON.parse(localStorage.getItem("bio-progress-v2")).books.g7a.kpSeen.length);
  const note = await page.textContent(".quiz-result");
  check("考点自测全对自动掌握", autoKp === 2 && note.includes("自动标记掌握"), `kpSeen=${autoKp}`);

  // 4) 14 天打卡
  await go("#plan");
  await page.click(".tl-check");
  await page.waitForTimeout(250);
  const days = await evalp(() => Object.keys(JSON.parse(localStorage.getItem("bio-progress-v2")).books.g7a.days).length);
  check("打卡写入进度", days === 1, `days=${days}`);

  // 5) 速记卡筛选不串章
  await go("#cards");
  await page.click('[data-ch="ch3"]');
  await page.waitForTimeout(200);
  const firstIdx = await page.getAttribute(".fc", "data-i");
  await page.click(".fc");
  await page.waitForTimeout(150);
  await page.click('[data-ch="ch1"]');
  await page.waitForTimeout(200);
  const flippedInCh1 = await evalp(() => document.querySelectorAll(".fc.flipped").length);
  check("速记卡筛选不串进度", firstIdx === "11" && flippedInCh1 === 0, `ch3首卡 idx=${firstIdx}, ch1已翻=${flippedInCh1}`);

  // 6) 答错进错题本 + 薄弱考点归因
  await go("#quiz");
  await page.click('[data-quiz="ch2"]');
  await page.waitForTimeout(200);
  await evalp(() => {
    const q = BIO.QUIZ.ch2[0];
    const wrong = [...document.querySelectorAll("#q-body .opt")].find(b => +b.dataset.oi !== q.a);
    wrong.click();
  });
  await page.click("#quiz-quit");
  await page.waitForTimeout(250);
  const wrongInfo = await evalp(() => {
    const p = JSON.parse(localStorage.getItem("bio-progress-v2")).books.g7a;
    return { n: Object.keys(p.wrong).length, text: document.querySelector(".wrongbook").textContent };
  });
  check("答错进错题本并归因考点", wrongInfo.n === 1 && wrongInfo.text.includes("薄弱考点"), wrongInfo.text.slice(0, 60).replace(/\s+/g, " "));

  // 7) 综合题：未答完拦截 + 答完判分
  await go("#quiz");
  await page.click('[data-quiz="ch1"]');
  await page.waitForTimeout(200);
  await evalp(async () => {
    const sleep = ms => new Promise(r => setTimeout(r, ms));
    const ALL = Object.values(BIO.QUIZ).flat();
    for (let i = 0; i < 30; i++) {
      const t = document.querySelector(".q-text").textContent;
      const q = ALL.find(x => t.includes(x.q));
      if (q.type === "comp") return; // 停在综合题
      if (!q.type || q.type === "choice") [...document.querySelectorAll("#q-body .opt")].find(b => +b.dataset.oi === q.a).click();
      else if (q.type === "blank") { document.querySelector("#blank-input").value = q.accept[0]; document.querySelector("#blank-submit").click(); }
      else { document.querySelectorAll("#q-body .blank-input").forEach(inp => inp.value = q.blanks[+inp.dataset.bi].accept[0]); document.querySelector("#dg-submit").click(); }
      await sleep(40);
      const next = document.querySelector("#quiz-box [data-next]");
      if (!next) return;
      next.click();
      await sleep(60);
    }
  });
  await page.click("#comp-submit");
  await page.waitForTimeout(120);
  const blocked = await evalp(() => !document.querySelector("#comp-submit").disabled);
  check("综合题未答完不允许提交", blocked);
  await evalp(() => {
    document.querySelectorAll("#q-body .comp-sub").forEach(box => {
      const opts = box.querySelectorAll(".opt");
      if (opts.length) opts[0].click();
      else box.querySelector("input").value = "测试";
    });
  });
  await page.click("#comp-submit");
  await page.waitForTimeout(150);
  const judged = await evalp(() => document.querySelectorAll("#q-body .comp-sub-fb .ok, #q-body .comp-sub-fb .no").length);
  check("综合题逐小题判分", judged === 3, `反馈 ${judged} 条`);

  // 8) 导出 → 清空 → 导入还原
  await go("#overview");
  const before = await evalp(() => localStorage.getItem("bio-progress-v2"));
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("[data-export]")]);
  const file = await download.path();
  await page.click("[data-reset]");
  await page.waitForTimeout(350);
  const cleared = await evalp(() => localStorage.getItem("bio-progress-v2"));
  await page.setInputFiles("#import-file", file);
  await page.waitForTimeout(400);
  const restored = await evalp(() => localStorage.getItem("bio-progress-v2"));
  check("导出/导入闭环", cleared === null && restored === before, restored === before ? "进度完整还原" : "内容不一致");

  // 9) 手机宽度无横向溢出
  await page.setViewportSize({ width: 390, height: 760 });
  await go("#overview");
  const overflow = await evalp(() => document.documentElement.scrollWidth > window.innerWidth);
  check("390px 无横向溢出", !overflow);

  check("全流程无 JS 报错", errors.length === 0, errors.slice(0, 2).join(" | "));
} catch (e) {
  check("测试执行异常", false, e.message);
} finally {
  await browser.close();
  server.close();
}

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} 项通过`);
process.exit(failed ? 1 : 0);

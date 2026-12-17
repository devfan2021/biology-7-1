/* ============================================================
   沪教版七年级上册生物学 · 期末复习网站 —— 应用逻辑
   ============================================================ */
(() => {
  const D = window.BIO;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const main = $("#main");
  const nav = $("#nav");
  const toastEl = $("#toast");
  const confetti = $("#confetti");

  /* ---------- 进度存储：按册分桶 + 内容稳定 id ----------
     v2 结构：{ v:2, books: { g7a: {…P} } }
     key 不再用数组下标，改用内容哈希，新增/调序内容不会让旧进度错位 */
  const BOOK_ID = (window.BIO && window.BIO.bookId) || "g7a";
  const LS = "bio-progress-v2";
  const emptyProgress = () => ({ kpSeen: [], fcSeen: [], cncSeen: [], exp: {}, days: {}, quiz: {}, lastCh: "", wrong: {} });
  function hash(str) { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0; return h.toString(36); }
  const kpKey = (c, sec, p) => "kp:" + c.id + ":" + hash(sec.title + "|" + p.k);
  const fcKey = f => "fc:" + hash(f.q);
  const cncKey = c => "cnc:" + hash(c.term);
  const expKey = e => "exp:" + hash(e.name);
  const qKey = (cat, q) => cat + "#" + hash(q.q);

  let store = {};
  try { store = JSON.parse(localStorage.getItem(LS) || "{}") || {}; } catch (e) { store = {}; }
  if (!store.books) store = { v: 2, books: {} };
  let P = Object.assign(emptyProgress(), store.books[BOOK_ID] || {});
  const save = () => { try { store.books[BOOK_ID] = P; localStorage.setItem(LS, JSON.stringify(store)); } catch (e) { /* 无痕/存储满时静默失败，不打断做题 */ } };

  /* ---------- 小工具 ---------- */
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 1800);
  }
  function chTag(id) {
    const c = D.CH[id];
    return `<span class="ch-tag" style="background:${c.color}22;color:${c.color}">${c.icon} ${c.name}</span>`;
  }
  function star(s) { return "★".repeat(s) + "☆".repeat(2 - s); }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function syncTopbarH() {
    const bar = $(".topbar");
    if (bar) document.documentElement.style.setProperty("--topbar-h", bar.offsetHeight + "px");
  }
  // 标记掌握后即时刷新当前章节标签上的进度
  function syncChTabProgress() {
    const tabs = $("#ch-tabs");
    const tab = tabs && tabs.querySelector(".ch-tab.on");
    if (!tab) return;
    const ch = D.CHAPTERS.find(x => x.id === tabs.dataset.ch);
    if (!ch) return;
    const total = ch.sections.reduce((s, sec) => s + sec.points.length, 0);
    const done = P.kpSeen.filter(k => k.startsWith("kp:" + ch.id + ":")).length;
    const small = tab.querySelector("small");
    if (small) small.textContent = `已掌握 ${done}/${total}`;
    const fill = tab.querySelector(".progress-fill");
    if (fill) fill.style.width = (total ? Math.round(done / total * 100) : 0) + "%";
  }
  function confettiBurst(n = 80) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement("i");
      p.className = "cf";
      p.style.left = Math.random() * 100 + "vw";
      p.style.background = `hsl(${Math.random() * 360} 80% 55%)`;
      p.style.animationDelay = Math.random() * .5 + "s";
      p.style.animationDuration = (1.8 + Math.random() * 1.4) + "s";
      p.style.transform = `rotate(${Math.random() * 360}deg)`;
      confetti.appendChild(p);
      setTimeout(() => p.remove(), 3500);
    }
  }

  /* ---------- 模块注册 ---------- */
  const M = {};

  /* ===== 0 总览 ===== */
  M.overview = (back) => `
    <div class="module">
      <div class="page-title">
        <h1>🧬 期末复习总览</h1>
        <p>依据 2026 新教材（上海教育出版社）逐章核对 · 选章节看进度，选工具开始练</p>
      </div>

      ${(() => {
        const ni = D.PLAN.findIndex(d => !P.days[d.day]);
        const today = ni >= 0 ? D.PLAN[ni] : null;
        const wc = wrongCount();
        return `
        <div class="card today-card">
          <h3>📌 今日任务${today ? " · Day " + today.day : ""}</h3>
          ${today ? `
            <p class="today-title">${esc(today.title)}</p>
            <ul class="today-items">${today.items.map(it => `<li>${esc(it)}</li>`).join("")}</ul>
            <div class="today-actions">
              <button class="btn" data-mod="plan">去完成 →</button>
              <button class="btn secondary" data-day="${today.day}">标记今天完成</button>
              ${wc ? `<button class="btn secondary" data-quiz="wrong">先刷错题（${wc}）</button>` : ""}
            </div>`
          : `
            <p>14 天计划已全部完成 🎉 用模拟卷和错题本保持手感。</p>
            <div class="today-actions">
              <button class="btn" data-quiz="final">来一套模拟卷</button>
              ${wc ? `<button class="btn secondary" data-quiz="wrong">重做错题（${wc}）</button>` : ""}
            </div>`}
          ${wc ? `<p class="today-wrong">📕 错题本还有 ${wc} 道题，答对就会自动移出</p>` : ""}
        </div>`;
      })()}

      <h2 class="ov-h">📚 知识点 · 五章考点 <small>点章节卡片进入清单 · 清单页内可随时切换章节</small><button class="mini-btn" data-mod="points">进入知识点 →</button></h2>
      <div class="grid grid-chapters" id="ov-chapters">
        ${D.CHAPTERS.map(c => {
          const total = c.sections.reduce((s, x) => s + x.points.length, 0);
          const done = c.sections.reduce((s, x) => s + x.points.filter(p => P.kpSeen.includes(kpKey(c, x, p))).length, 0);
          return `
          <button class="card clickable module-entry" data-mod="points" data-ch="${c.id}" style="border-top:3px solid ${c.color}">
            <h3>${c.icon} ${c.name}</h3>
            <p class="ov-sub">${c.full}</p>
            <p style="color:var(--muted);font-size:.85rem">${c.sections.length}节 · ${total}考点 · 权重约${c.weight}%（估）</p>
            <span class="progress-bar"><span class="progress-fill" style="width:${total ? Math.round(done / total * 100) : 0}%;background:${c.color}"></span></span>
            <span class="ov-count">已掌握 ${done}/${total}<span class="ov-go">进入本章 →</span></span>
          </button>`;
        }).join("")}
      </div>

      <h2 class="ov-h">🛠️ 练习工具 <small>8 个模块</small></h2>
      <div class="grid" id="ov-tools">
        ${[
          ["cards", "🎴 识图速记卡", P.fcSeen.length + " / " + D.FLASHCARDS.length + " 张已翻"],
          ["tables", "📊 对比表", D.COMPARE.length + " 张（遮住→看答案）"],
          ["exp", "🧪 实验通关", Object.keys(P.exp).length + " / " + D.EXPERIMENTS.length + " 个已通过"],
          ["concepts", "📖 概念速记", D.CONCEPTS.length + " 个概念"],
          ["curve", "📈 曲线图解", "一天 CO₂ 浓度变化"],
          ["mistakes", "⚠️ 易错点", D.PITFALLS.length + " 个高频坑"],
          ["quiz", "📝 模拟卷", Object.keys(P.quiz).length ? "已考 " + Object.keys(P.quiz).length + " 科" : "章节自测 + 期末模拟"],
          ["plan", "📅 14天计划", Object.values(P.days || {}).filter(Boolean).length + " / 14 天完成"],
        ].map(([id, tt, s]) => `
          <button class="card clickable module-entry" data-mod="${id}">
            <h3>${tt}</h3>
            <p style="color:var(--muted);font-size:.85rem">${s}</p>
          </button>`).join("")}
      </div>

      ${(() => {
        const t = Math.round((P.kpSeen.length / D.TOTAL_POINTS * 20) + (P.fcSeen.length / D.FLASHCARDS.length * 15) + (Object.keys(P.exp).length / D.EXPERIMENTS.length * 30) + ((Object.values(P.days || {}).filter(Boolean).length || 0) / 14 * 25) + (Object.keys(P.quiz).length / 6 * 10));
        return `
        <div class="card ov-progress">
          <h3>🏆 整体复习进度</h3>
          <div class="progress-bar" style="height:16px"><span class="progress-fill" style="width:${t}%"></span></div>
          <p style="color:var(--muted);font-size:.85rem">${t}% — 考点、速记卡、实验、打卡、考试五路推进</p>
        </div>`;
      })()}

      <div class="card settings-card">
        <h3>⚙️ 进度管理</h3>
        <p>进度只保存在这台设备的浏览器里；换设备或清理缓存之前，先导出备份。</p>
        <div class="today-actions">
          <button class="btn secondary" data-export>导出进度</button>
          <button class="btn secondary" data-import>导入进度</button>
          <button class="btn secondary danger" data-reset>清空重来</button>
        </div>
        <input type="file" id="import-file" accept=".json,application/json" hidden>
      </div>
    </div>`;

  /* ===== 1 知识点 ===== */
  // 知识点页支持 列表 / 思维导图 两种视图，导图默认全部平铺展开
  let pointsView = "list";
  function renderMindmap(c) {
    return `
    <div class="mindmap">
      <div class="mm-root">${c.icon} ${c.name}<small>${c.full}</small></div>
      <div class="mm-branches" style="--n:${c.sections.length}">
        ${c.sections.map(sec => `
          <div class="mm-branch">
            <div class="mm-sec">${esc(sec.title)}</div>
            ${sec.points.map(p => {
              const done = P.kpSeen.includes(kpKey(c, sec, p));
              const qn = (D.QUIZ[c.id] || []).filter(q => q.kp === p.k).length;
              return `<div class="mm-leaf ${done ? "done" : ""}">
                <span class="star">${star(p.s)}</span><span class="mm-leaf-t">${esc(p.k)}</span>
                ${done ? '<span class="mm-tick">✓</span>' : ""}
                ${qn ? `<button class="mm-quiz" data-kpquiz="${c.id}|${esc(p.k)}">自测${qn}</button>` : ""}
              </div>`;
            }).join("")}
          </div>`).join("")}
      </div>
    </div>`;
  }

  M.points = (back) => {
    const params = new URLSearchParams(location.hash.split("?")[1]);
    if (params.get("view")) pointsView = params.get("view") === "map" ? "map" : "list";
    const cid = params.get("ch") || P.lastCh || D.CHAPTERS[0].id;
    const idx = Math.max(0, D.CHAPTERS.findIndex(x => x.id === cid));
    const c = D.CHAPTERS[idx] || D.CHAPTERS[0];
    if (P.lastCh !== c.id) { P.lastCh = c.id; save(); }
    const prev = D.CHAPTERS[idx - 1], next = D.CHAPTERS[idx + 1];
    const doneOf = ch => ch.sections.reduce((s, sec) => s + sec.points.filter(p => P.kpSeen.includes(kpKey(ch, sec, p))).length, 0);
    const totalOf = ch => ch.sections.reduce((s, sec) => s + sec.points.length, 0);
    // 错题按考点归因：知识点行内直接显示"这个考点还错几道"
    const wrongByKp = {};
    Object.keys(P.wrong || {}).forEach(k => {
      const q = findQuestion(k);
      if (q && q.kp) { const id = q._cat + "|" + q.kp; wrongByKp[id] = (wrongByKp[id] || 0) + 1; }
    });
    return `
    <div class="module">
      <div class="page-title">
        <h1>${c.icon} ${c.name} <small style="color:var(--muted)">· ${c.full}</small></h1>
        <p>第 ${idx + 1}/${D.CHAPTERS.length} 章 · ★ 必考高频 · ☆ 一般考点 · 权重约 ${c.weight}%（估）</p>
      </div>
      <div class="view-toggle" role="tablist" aria-label="视图切换">
        <button class="${pointsView === "list" ? "on" : ""}" data-view="list">☰ 列表</button>
        <button class="${pointsView === "map" ? "on" : ""}" data-view="map">🌳 思维导图</button>
        <span class="view-hint">${pointsView === "map" ? "全部考点平铺展开，✓ 为已掌握，点自测直接练" : "点考点名展开详情，点自测检验掌握"}</span>
      </div>
      <div class="chapter-tabs" id="ch-tabs" data-ch="${c.id}" role="tablist" aria-label="章节切换">
        ${D.CHAPTERS.map(ch => {
          const done = doneOf(ch), total = totalOf(ch);
          return `
          <button class="ch-tab ${ch.id === c.id ? "on" : ""}" role="tab" aria-selected="${ch.id === c.id}" data-pch="${ch.id}">
            <b>${ch.icon} ${ch.name}</b>
            <small>已掌握 ${done}/${total}</small>
            <span class="progress-bar"><span class="progress-fill" style="width:${total ? Math.round(done / total * 100) : 0}%;background:${ch.color}"></span></span>
          </button>`;
        }).join("")}
      </div>
      ${pointsView === "map" ? renderMindmap(c) : c.sections.map((sec, si) => `
        <div class="section-card">
          <h2>${esc(sec.title)}</h2>
          ${sec.points.map((p, pi) => {
            const key = kpKey(c, sec, p);
            const done = P.kpSeen.includes(key);
            const qn = (D.QUIZ[c.id] || []).filter(q => q.kp === p.k).length;
            const wn = wrongByKp[c.id + "|" + p.k] || 0;
            const fig = (D.QUIZ[c.id] || []).find(q => qType(q) === "diagram" && q.kp === p.k); // 有配套识图的考点直接看图
            return `
            <div class="kp ${done ? "done" : ""}" data-key="${key}">
              <div class="kp-head" role="button" tabindex="0" data-kptoggle>
                <span class="star">${star(p.s)}</span>
                <b>${esc(p.k)}</b>
                <span class="kp-arrow">▸</span>
                ${qn ? `<button class="kp-quiz ${wn ? "has-wrong" : ""}" data-kpquiz="${c.id}|${esc(p.k)}">自测 ${qn} 题${wn ? ` · 错${wn}` : ""}</button>` : ""}
                <button class="kp-check" data-keycheck="${key}" aria-pressed="${done}">${done ? "✓ 已掌握" : "标记掌握"}</button>
              </div>
              <div class="kp-body">${fig ? `<div class="kp-figure">${fig.svg}</div>` : ""}<p>${esc(p.v)}</p></div>
            </div>`;
          }).join("")}
        </div>`).join("")}
      <div class="chapter-pager">
        ${prev ? `<button class="btn secondary" data-pch="${prev.id}">← ${prev.name}</button>` : `<span></span>`}
        <button class="btn secondary" data-mod="overview">🏠 返回总览</button>
        ${next ? `<button class="btn" data-pch="${next.id}">${next.name} →</button>` : `<span></span>`}
      </div>
      <div class="hint">💡 ${pointsView === "map" ? "导图把整章考点平铺在一屏里，✓ 是已掌握；点「自测」直接练对应考点，全对会自动标记掌握。" : "上方章节标签随时切换；点考点标题展开/收起答案，记住了点右侧「标记掌握」（自动保存，互不影响）。"}</div>
    </div>`;
  };

  /* ===== 2 识图速记卡 ===== */
  M.cards = (back) => {
    const chs = Object.keys(D.CH);
    return `
    <div class="module">
      <div class="page-title">
        <h1>🎴 识图速记卡</h1>
        <p>点击卡片翻转看答案 · 已翻 ${P.fcSeen.length}/${D.FLASHCARDS.length}</p>
      </div>
      <div class="toolbar">
        <div class="chip-row filter-chips" id="ch-filter" role="tablist" aria-label="按章节筛选速记卡">
          <button class="chip on" data-ch="all">全部</button>
          ${chs.map(id => `<button class="chip" data-ch="${id}">${D.CH[id].name.replace(/\s+.*$/, "")}</button>`).join("")}
        </div>
      </div>
      <div class="grid cards-grid" id="cards-grid"></div>
    </div>`;
  };
  M.cards.render = function (filter = "all") {
    const grid = $("#cards-grid");
    if (!grid) return;
    // 下标必须取 FLASHCARDS 原始下标，否则筛选后进度 key 会串到别的章
    grid.innerHTML = D.FLASHCARDS
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => filter === "all" || f.ch === filter)
      .map(({ f, i }) => {
        const done = P.fcSeen.includes(fcKey(f));
        return `
        <div class="fc ${done ? "flipped" : ""}" data-i="${i}">
          <div class="fc-inner">
            <div class="fc-face fc-front">
              ${chTag(f.ch)}
              <div class="fc-q">${esc(f.q)}</div>
              <div class="fc-hint">点我翻转</div>
            </div>
            <div class="fc-face fc-back">
              <div class="fc-a">${esc(f.a)}</div>
              <div class="fc-hint">再点收起</div>
            </div>
          </div>
        </div>`;
      }).join("");
  };

  /* ===== 3 对比表 ===== */
  M.tables = (back) => `
    <div class="module">
      <div class="page-title">
        <h1>📊 对比表 <small style="color:var(--muted)">· 覆盖考试所有对比类</small></h1>
        <p>先自己写 → 点“看答案”揭晓</p>
      </div>
      ${D.COMPARE.map((t, i) => `
        <div class="section-card" id="cmp-${i}">
          <h2 class="cmp-head">${chTag(t.ch)} ${esc(t.title)} <button class="mini-btn" data-cmp="${i}">看答案</button></h2>
          <div class="tbl-wrap">
          <table class="cmp-table">
            <thead><tr>${t.cols.map((c, ci) => `<th>${esc(c || (ci === 0 ? "项目" : ""))}</th>`).join("")}</tr></thead>
            <tbody>
              ${t.rows.map(r => `
                <tr>
                  <td>${esc(r[0])}</td>
                  ${r.slice(1).map(cell => `<td class="cmp-cell"><span class="masked">${esc(cell)}</span></td>`).join("")}
                </tr>`).join("")}
            </tbody>
          </table>
          </div>
        </div>`).join("")}
    </div>`;

  /* ===== 4 实验通关 ===== */
  M.exp = (back) => {
    const total = D.EXPERIMENTS.length;
    const doneIn = cid => D.EXPERIMENTS.filter(e => P.exp[expKey(e)] && (cid === "all" || e.ch === cid)).length;
    const groups = D.CHAPTERS
      .map(c => ({ c, list: D.EXPERIMENTS.map((e, i) => ({ e, i })).filter(x => x.e.ch === c.id) }))
      .filter(g => g.list.length);
    const rest = D.EXPERIMENTS.map((e, i) => ({ e, i })).filter(x => !D.CHAPTERS.some(c => c.id === x.e.ch));
    if (rest.length) groups.push({ c: { id: "other", icon: "📌", name: "其他", full: "其他实验" }, list: rest });
    return `
    <div class="module">
      <div class="page-title">
        <h1>🧪 实验通关 <small style="color:var(--muted)">· ${total} 个必会实验</small></h1>
        <p>全对才算通关 · 已通关 <b id="exp-count">${doneIn("all")}</b>/${total}</p>
      </div>
      <div class="chip-row filter-chips" id="exp-filter" role="tablist" aria-label="按章节筛选实验">
        <button class="chip on" data-ech="all">全部</button>
        ${groups.map(g => `<button class="chip" data-ech="${g.c.id}">${g.c.name.replace(/\s+.*$/, "")}</button>`).join("")}
      </div>
      ${groups.map(g => `
        <div class="exp-group" data-gch="${g.c.id}">
          <h2 class="exp-group-h">${g.c.icon} ${g.c.name} <small>已通关 ${doneIn(g.c.id)}/${g.list.length}</small></h2>
          ${g.list.map(({ e, i }) => {
            const done = !!P.exp[expKey(e)];
            return `
            <div class="section-card exp-card ${done ? "exp-done" : ""}" id="exp-card-${i}">
              <div class="exp-head">
                <h2>${esc(e.name)} <span class="badge ${done ? "good" : ""}" data-exp-badge>${done ? "✓ 已通关" : "待挑战"}</span></h2>
                <p><b>目的：</b>${esc(e.goal)}<br><b>器材：</b>${e.materials.map(esc).join("；")}</p>
                <button class="btn" data-exp="${i}">${done ? "再考一遍" : "开始挑战"}</button>
              </div>
              <div class="exp-body" id="exp-${i}"></div>
            </div>`;
          }).join("")}
        </div>`).join("")}
    </div>`;
  };

  // 通关后即时更新卡片状态与各层计数（不整页重绘，避免答题区被清空）
  M.exp.markDone = function (i) {
    const e = D.EXPERIMENTS[i];
    if (!e) return;
    P.exp[expKey(e)] = true; save();
    const card = $("#exp-card-" + i);
    if (card) {
      card.classList.add("exp-done");
      const badge = card.querySelector("[data-exp-badge]");
      if (badge) { badge.classList.add("good"); badge.textContent = "✓ 已通关"; }
      const btn = card.querySelector(".exp-head [data-exp]");
      if (btn) btn.textContent = "再考一遍";
    }
    M.exp.refresh();
  };
  M.exp.refresh = function () {
    const doneOf = cid => D.EXPERIMENTS.filter(e => P.exp[expKey(e)] && (cid === "all" || e.ch === cid)).length;
    const count = $("#exp-count");
    if (count) count.textContent = doneOf("all");
    $$(".exp-group").forEach(g => {
      const s = g.querySelector(".exp-group-h small");
      if (s) s.textContent = "已通关 " + doneOf(g.dataset.gch) + "/" + g.querySelectorAll(".exp-card").length;
    });
  };

  M.exp.play = function (i) {
    const e = D.EXPERIMENTS[i];
    const box = $("#exp-" + i);
    if (!box) return;
    let step = 0, wrong = 0;
    const render = () => {
      if (step >= e.steps.length) {
        box.innerHTML = `
          <div class="quiz-result ${wrong ? "warn" : "good"}">
            <div class="score">${wrong ? "差一点！" : "🎉 通关！"}</div>
            <p>${wrong ? `错了 ${wrong} 题，再挑战一遍巩固` : "全对！这个实验你拿下了"}</p>
            <button class="btn" data-exp="${i}">再来一遍</button>
          </div>`;
        if (!wrong) { M.exp.markDone(i); confettiBurst(60); toast("🎉 实验通关！"); }
        return;
      }
      const s = e.steps[step];
      box.innerHTML = `
        <div class="steps">
          <div class="step ${step === 0 ? "current" : "done"}">${step + 1}/${e.steps.length} 第${["一", "二", "三", "四", "五"][step] || step + 1}步</div>
        </div>
        <div class="qbox">
          <div class="q-text"><b>Q${step + 1}.</b> ${esc(s.q)}</div>
          <div class="opts">
            ${s.opts.map((o, oi) => `<button class="opt" data-oi="${oi}">${esc(o)}</button>`).join("")}
          </div>
          <div class="feedback"></div>
        </div>`;
      // 每步重新绑定（innerHTML 会销毁旧节点，绑定必须跟着渲染走）
      box.querySelectorAll(".opt").forEach(b => b.onclick = () => {
        const oi = +b.dataset.oi;
        const fb = box.querySelector(".feedback");
        if (oi === s.a) {
          b.classList.add("correct");
          fb.innerHTML = `<div class="ok">✅ 对！${esc(s.exp)}</div><div style="margin-top:10px"><button class="btn" data-next>下一步 →</button></div>`;
        } else {
          b.classList.add("wrong");
          wrong++;
          box.querySelector(`.opt[data-oi="${s.a}"]`).classList.add("correct");
          fb.innerHTML = `<div class="no">❌ 正确答案：${esc(s.opts[s.a])}。${esc(s.exp)}</div><div style="margin-top:10px"><button class="btn" data-next>继续 →</button></div>`;
        }
        box.querySelectorAll(".opt").forEach(x => x.style.pointerEvents = "none");
        box.querySelector("[data-next]").onclick = () => { step++; render(); };
      });
    };
    render();
  };

  /* ===== 5 概念 ===== */
  M.concepts = (back) => {
    // 按章节顺序展示（同章内保持原顺序）；进度 key 仍用原索引，避免旧数据错位
    const chIdx = id => { const k = D.CHAPTERS.findIndex(x => x.id === id); return k < 0 ? D.CHAPTERS.length : k; };
    const order = D.CONCEPTS.map((c, i) => i)
      .sort((a, b) => (chIdx(D.CONCEPTS[a].ch) - chIdx(D.CONCEPTS[b].ch)) || (a - b));
    return `
    <div class="module">
      <div class="page-title">
        <h1>📖 概念速记</h1>
        <p>填空题的弹药库 · 定义默认盖住，点“显示定义”自测</p>
      </div>
      ${order.map(i => {
        const c = D.CONCEPTS[i];
        return `
        <div class="kp" id="cnc-${i}">
          <div class="kp-head" data-toggle>
            ${chTag(c.ch)} <b>${esc(c.term)}</b>
            <button class="mini-btn" data-cover="${i}">显示定义</button>
          </div>
          <div class="kp-body"><p>${esc(c.def)}</p></div>
        </div>`;
      }).join("")}
    </div>`;
  };

  /* ===== 6 曲线 ===== */
  M.curve = (back) => `
    <div class="module">
      <div class="page-title">
        <h1>📈 曲线图解 <small style="color:var(--muted)">· ${esc(D.CURVES.title)}</small></h1>
        <p>把鼠标/手指移到曲线上看数值 · 点标记看解释</p>
      </div>
      <div class="card curve-card" id="curve-card">
        <div id="curve-svg"></div>
        <div class="curve-points">
          ${D.CURVES.points.map((p, i) => `
            <div class="kp">
              <div class="kp-head" data-toggle><b>${esc(p.label)}</b><span class="kp-arrow">▸</span></div>
              <div class="kp-body open" style="display:block"><p>${esc(p.note)}</p></div>
            </div>`).join("")}
        </div>
      </div>
      <div class="hint">🧠 ${esc(D.CURVES.hint)}<br>📌 考法：问“一天中CO₂浓度最高/最低的时刻”“某时刻植物正在进行什么作用”“10点喷洒水后曲线变化”。</div>
    </div>`;
  M.curve.draw = function () {
    const el = $("#curve-svg");
    if (!el) return;
    const C = D.CURVES, W = 680, H = 340, padL = 52, padB = 34, padT = 16, padR = 14;
    const x = v => padL + (v - C.x.min) / (C.x.max - C.x.min) * (W - padL - padR);
    const y = v => H - padB - (v - C.y.min) / (C.y.max - C.y.min) * (H - padB - padT);
    let grid = "", ticks = "";
    C.x.labels.forEach(v => { ticks += `<line x1="${x(v)}" y1="${H - padB}" x2="${x(v)}" y2="${H - padB + 5}" stroke="var(--muted)"/><text x="${x(v)}" y="${H - padB + 20}" text-anchor="middle" class="ax">${v}</text>`; });
    for (let v = C.y.min; v <= C.y.max; v += 10) { grid += `<line x1="${padL}" y1="${y(v)}" x2="${W - padR}" y2="${y(v)}" class="grid"/>`; ticks += `<text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`; }
    const path = C.pts.map((p, i) => (i ? "L" : "M") + x(p[0]).toFixed(1) + " " + y(p[1]).toFixed(1)).join(" ");
    const area = path + ` L ${x(C.x.max)} ${y(C.y.min)} L ${x(C.x.min)} ${y(C.y.min)} Z`;
    el.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto">
        ${grid}
        <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--muted)"/>
        <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--muted)"/>
        <path d="${area}" fill="rgba(240,161,26,.15)"/>
        <path d="${path}" fill="none" stroke="#f0a11a" stroke-width="2.5" class="curve-path"/>
        ${D.CURVES.points.map(p => `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5" fill="#f0a11a" stroke="#fff" stroke-width="1.5"><title>${p.label}</title></circle>`).join("")}
        ${ticks}
        <text x="${W / 2}" y="${H - 4}" text-anchor="middle" class="ax">${C.x.unit}</text>
        <text x="12" y="${H / 2}" text-anchor="middle" class="ax" transform="rotate(-90 12 ${H / 2})">CO₂浓度 (mg/L)</text>
      </svg>`;
    const dots = el.querySelectorAll("circle");
    const tip = document.createElement("div");
    tip.className = "curve-tip"; tip.style.display = "none";
    document.body.appendChild(tip);
    // 用 pointer 事件统一支持鼠标、手指、触控笔；pan-y 保留页面纵向滚动
    el.style.touchAction = "pan-y";
    const showTip = ev => {
      const r = el.getBoundingClientRect();
      const mx = (ev.clientX - r.left) / r.width * W;
      const best = C.pts.reduce((a, b) => Math.abs(x(a[0]) - mx) < Math.abs(x(b[0]) - mx) ? a : b);
      tip.style.display = "block";
      tip.textContent = `${best[0]}时 · ${best[1]} mg/L`;
      tip.style.left = (ev.clientX + 14) + "px";
      tip.style.top = (ev.clientY - 30) + "px";
    };
    el.onpointermove = showTip;
    el.onpointerdown = showTip;
    el.onpointerleave = () => tip.style.display = "none";
  };

  /* ===== 7 易错点 ===== */
  M.mistakes = (back) => `
    <div class="module">
      <div class="page-title">
        <h1>⚠️ 易错点</h1>
        <p>每次考前扫一遍，专治丢分</p>
      </div>
      <div class="grid">
        ${D.PITFALLS.map(p => `
          <div class="card mistake" data-ch="${p.ch}">
            <h3>${chTag(p.ch)} ${esc(p.p)}</h3>
            <p>${esc(p.d)}</p>
          </div>`).join("")}
      </div>
    </div>`;

  /* ===== 8 模拟卷 + 错题本 ===== */
  const qType = q => q.type || "choice";
  // 按题干哈希找回题目：错题本不再受题目顺序/增删影响
  function findQuestion(key) {
    const [cat, h] = key.split("#");
    const arr = D.QUIZ[cat] || [];
    const i = arr.findIndex(q => hash(q.q) === h);
    return i >= 0 ? { ...arr[i], _cat: cat, _idx: i } : null;
  }
  const wrongCount = () => Object.keys(P.wrong || {}).length;
  const normAns = s => String(s || "").trim().replace(/[\s　]+/g, "").toLowerCase();
  function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
  function chapterOf(q) { return D.CH[q._cat] ? D.CH[q._cat].name : ""; }

  M.quiz = () => {
    const wc = wrongCount();
    return `
    <div class="module">
      <div class="page-title">
        <h1>📝 模拟卷</h1>
        <p>每章自测含单选 + 填空 + 识图；期末模拟卷 = 15 单选（按章配额）+ 5 填空/识图</p>
      </div>
      <div class="grid">
        <button class="card clickable module-entry wrongbook" data-quiz="wrong">
          <h3>📕 错题本</h3>
          <p style="color:var(--muted);font-size:.85rem">${wc ? `待攻克 ${wc} 题 · 答对自动移出` : "暂无错题，做一套卷子试试"}</p>
          ${wc ? `<p class="weak-kp">薄弱考点：${Object.entries(Object.keys(P.wrong || {}).reduce((m, k) => {
            const q = findQuestion(k);
            if (q && q.kp) m[q.kp] = (m[q.kp] || 0) + 1;
            return m;
          }, {})).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => `${esc(k)} ×${n}`).join(" · ")}</p>` : ""}
        </button>
        ${Object.keys(D.QUIZ).map(id => `
          <button class="card clickable module-entry" data-quiz="${id}">
            <h3>${D.CH[id].icon} ${D.CH[id].name} 自测</h3>
            <p style="color:var(--muted);font-size:.85rem">共 ${D.QUIZ[id].length} 题（单选/填空/识图） ${P.quiz[id] !== undefined ? `· 最佳 ${P.quiz[id]}%` : ""}</p>
          </button>`).join("")}
        <button class="card clickable module-entry" data-quiz="final">
          <h3>🎯 期末模拟卷</h3>
          <p style="color:var(--muted);font-size:.85rem">40分钟 · 限时训练 ${P.quiz.final !== undefined ? `· 最佳 ${P.quiz.final}%` : ""}</p>
        </button>
      </div>
    </div>`;
  };

  // 按 7:2:1（易:中:难）从本章题池抽 k 题；某档不够就从其它档补齐
  function pickByDifficulty(pool, k) {
    const byD = { 1: [], 2: [], 3: [] };
    pool.forEach(q => byD[q.d || 1].push(q));
    const easy = Math.round(k * 0.7), mid = Math.round(k * 0.2);
    const want = { 1: easy, 2: mid, 3: k - easy - mid };
    const picked = [];
    [1, 2, 3].forEach(d => picked.push(...byD[d].splice(0, want[d])));
    while (picked.length < k) {
      const rest = [1, 2, 3].flatMap(d => byD[d]);
      if (!rest.length) break;
      picked.push(rest[0]);
      byD[rest[0].d || 1].splice(byD[rest[0].d || 1].indexOf(rest[0]), 1);
    }
    return picked;
  }

  function buildPaper(id) {
    if (id.startsWith("kp|")) { // 考点自测：只出挂在这个考点下的题
      const [, cat, title] = id.split("|");
      return (D.QUIZ[cat] || []).map((q, i) => ({ ...q, _cat: cat, _idx: i })).filter(q => q.kp === title);
    }
    if (id === "wrong") {
      return Object.keys(P.wrong || {}).map(findQuestion).filter(Boolean);
    }
    if (id === "final") {
      const quota = { ch1: 2, ch2: 2, ch3: 3, ch4: 3, ch5: 5 }; // 15 道单选，按复习权重分配
      const choice = [], extra = [], comps = [];
      Object.keys(D.QUIZ).forEach(cat => {
        const cs = [], others = [];
        D.QUIZ[cat].forEach((q, i) => {
          const t = qType(q), item = { ...q, _cat: cat, _idx: i };
          if (t === "choice") cs.push(item);
          else if (t === "comp") comps.push(item);
          else others.push(item);
        });
        shuffle(cs);
        choice.push(...pickByDifficulty(cs, quota[cat] || 2));
        if (others.length) { shuffle(others); extra.push(others[0]); } // 每章再出 1 道填空/识图
      });
      shuffle(comps);
      return [...choice, ...extra, ...comps.slice(0, 2)]; // 最后 2 道综合大题
    }
    return (D.QUIZ[id] || []).map((q, i) => ({ ...q, _cat: id, _idx: i }));
  }

  M.quiz.start = function (id) {
    const qs = buildPaper(id);
    if (!qs.length) { toast(id === "wrong" ? "错题本是空的，先去做套题吧" : "暂无题目"); return; }
    const isFinal = id === "final", isWrong = id === "wrong";
    const kpMode = id.startsWith("kp|");
    const kpCat = kpMode ? id.split("|")[1] : "";
    const kpTitle = kpMode ? id.split("|").slice(2).join("|") : "";
    const title = kpMode ? "🎯 考点自测 · " + kpTitle : isFinal ? "🎯 期末模拟卷" : isWrong ? "📕 错题本" : D.CH[id].icon + " " + D.CH[id].name + " 自测";
    let idx = 0, score = 0, answered = false;
    const wrongThis = [];
    const total = qs.length;
    const timeLimit = isFinal ? 40 * 60 : qs.length * 90; // 秒
    const t0 = Date.now();

    main.innerHTML = `
      <div class="module">
        <div class="page-title">
          <h1>${title}</h1>
          <p>共 ${total} 题 · ${isWrong ? "答对自动移出错题本" : "单选 / 填空 / 识图 / 综合"} · <span id="quiz-timer">${fmtTime(timeLimit)}</span></p>
          <button class="mini-btn" id="quiz-quit">退出</button>
        </div>
        <div id="quiz-box"></div>
      </div>`;
    window.scrollTo(0, 0);

    function fmtTime(s) { s = Math.max(0, s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
    const timer = setInterval(() => {
      const el = $("#quiz-timer");
      if (!el) return clearInterval(timer);
      const left = timeLimit - Math.floor((Date.now() - t0) / 1000);
      el.textContent = fmtTime(left);
      if (left <= 0) { clearInterval(timer); finish(true); }
    }, 1000);

    // 判分并同步错题本：答错记录/累加，答对移出
    function judge(q, ok) {
      const key = qKey(q._cat, q);
      if (ok) { score++; delete P.wrong[key]; }
      else {
        wrongThis.push(q);
        const prev = P.wrong[key] || { n: 0 };
        P.wrong[key] = { n: prev.n + 1, t: Date.now() };
      }
      save();
      $(".q-progress").textContent = `${idx + 1} / ${total}　得分 ${score}`;
    }
    function nextBtn(fb) {
      fb.insertAdjacentHTML("beforeend", `<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-next>下一题 →</button><button class="btn secondary" data-review>回看本章知识点</button></div>`);
      $("#quiz-box [data-next]").onclick = () => { idx++; render(); };
      $("#quiz-box [data-review]").onclick = () => { clearInterval(timer); go("points", "ch=" + qs[idx]._cat); };
    }

    function render() {
      answered = false;
      if (idx >= total) return finish(false);
      const q = qs[idx], type = qType(q);
      const extraStart = qs.findIndex(x => qType(x) !== "choice");
      const compStart = qs.findIndex(x => qType(x) === "comp");
      const secHead = isFinal && idx === 0 ? `<div class="quiz-sec">一、单选题（15 题，按章配额 · 难度约 7:2:1）</div>` : "";
      const sec = isFinal && idx === extraStart ? `<div class="quiz-sec">二、填空与识图（每章 1 题）</div>`
        : isFinal && idx === compStart ? `<div class="quiz-sec">三、综合题（2 题）</div>` : "";
      const tag = type === "choice" ? "单选" : type === "blank" ? "填空" : type === "comp" ? "综合" : "识图";
      $("#quiz-box").innerHTML = `${secHead}${sec}
        <div class="qbox">
          <div class="q-progress">${idx + 1} / ${total}　得分 ${score}</div>
          <div class="q-text"><b>${idx + 1}.</b> <span class="q-type">${tag}·${esc(chapterOf(q))}</span> ${esc(q.q)}</div>
          <div id="q-body"></div>
          <div class="feedback"></div>
        </div>`;
      if (type === "choice") renderChoice(q);
      else if (type === "blank") renderBlank(q);
      else if (type === "comp") renderComp(q);
      else renderDiagram(q);
      window.scrollTo(0, 0);
    }

    function renderChoice(q) {
      if (!q._order) q._order = shuffle(q.opts.map((_, i) => i)); // 选项打乱，避免靠背位置
      $("#q-body").innerHTML = `<div class="opts">${q._order.map(oi => `<button class="opt" data-oi="${oi}">${esc(q.opts[oi])}</button>`).join("")}</div>`;
      $$("#q-body .opt").forEach((b, bi) => {
        b.insertAdjacentText("afterbegin", String.fromCharCode(65 + bi) + ". ");
        b.onclick = () => {
          if (answered) return;
          answered = true;
          const ok = +b.dataset.oi === q.a, fb = $("#quiz-box .feedback");
          judge(q, ok);
          if (ok) { b.classList.add("correct"); fb.innerHTML = `<div class="ok">✅ ${esc(q.exp)}</div>`; }
          else {
            b.classList.add("wrong");
            $$("#q-body .opt").forEach(x => { if (+x.dataset.oi === q.a) x.classList.add("correct"); });
            fb.innerHTML = `<div class="no">❌ 正确答案：${esc(q.opts[q.a])}。${esc(q.exp)}</div><div class="wrong-note">已记入错题本</div>`;
          }
          $$("#q-body .opt").forEach(x => x.style.pointerEvents = "none");
          nextBtn(fb);
        };
      });
    }

    function renderBlank(q) {
      $("#q-body").innerHTML = `
        <div class="blank-row">
          <input class="blank-input" id="blank-input" placeholder="输入答案后点提交" autocomplete="off">
          <button class="btn" id="blank-submit">提交</button>
        </div>`;
      const input = $("#blank-input");
      input.focus();
      const submit = () => {
        if (answered) return;
        if (!normAns(input.value)) { toast("先写上答案再提交"); return; }
        answered = true;
        const ok = q.accept.some(a => normAns(a) === normAns(input.value));
        const fb = $("#quiz-box .feedback");
        judge(q, ok);
        input.classList.add(ok ? "correct" : "wrong");
        input.disabled = true; $("#blank-submit").disabled = true;
        fb.innerHTML = ok
          ? `<div class="ok">✅ 回答正确！${esc(q.exp)}</div>`
          : `<div class="no">❌ 正确答案：${esc(q.accept[0])}。${esc(q.exp)}</div><div class="wrong-note">已记入错题本</div>`;
        nextBtn(fb);
      };
      $("#blank-submit").onclick = submit;
      input.onkeydown = ev => { if (ev.key === "Enter") submit(); };
    }

    // 综合大题：一个情境题干 + 若干小题（单选/填空混合），全部作答后统一判分，逐小题给反馈
    function renderComp(q) {
      $("#q-body").innerHTML = q.subs.map((s, si) => {
        const t = s.type || "choice";
        return `<div class="comp-sub" data-si="${si}">
          <p class="comp-sub-q">（${si + 1}）${esc(s.q)}</p>
          ${t === "choice"
            ? `<div class="opts">${s.opts.map((o, oi) => `<button class="opt" data-sub="${si}" data-oi="${oi}">${String.fromCharCode(65 + oi)}. ${esc(o)}</button>`).join("")}</div>`
            : `<div class="blank-row"><input class="blank-input" data-sub="${si}" placeholder="填写答案" autocomplete="off"></div>`}
          <div class="comp-sub-fb"></div>
        </div>`;
      }).join("") + `<button class="btn" id="comp-submit">提交本题</button>`;

      $$("#q-body .opt").forEach(b => b.onclick = () => {
        if (answered) return;
        $$(`#q-body .opt[data-sub="${b.dataset.sub}"]`).forEach(x => x.classList.remove("picked"));
        b.classList.add("picked");
      });

      $("#comp-submit").onclick = () => {
        if (answered) return;
        for (let si = 0; si < q.subs.length; si++) {
          const s = q.subs[si];
          const done = (s.type || "choice") === "choice"
            ? !!$(`#q-body .opt[data-sub="${si}"].picked`)
            : !!normAns($(`#q-body input[data-sub="${si}"]`).value);
          if (!done) { toast(`第 ${si + 1} 小题还没作答`); return; }
        }
        answered = true;
        let allOk = true;
        q.subs.forEach((s, si) => {
          const t = s.type || "choice";
          const box = $(`#q-body .comp-sub[data-si="${si}"]`);
          let ok;
          if (t === "choice") {
            const picked = box.querySelector(".opt.picked");
            ok = +picked.dataset.oi === s.a;
            box.querySelectorAll(".opt").forEach(x => {
              x.style.pointerEvents = "none";
              if (+x.dataset.oi === s.a) x.classList.add("correct");
            });
            if (!ok) picked.classList.add("wrong");
          } else {
            const inp = box.querySelector("input");
            ok = s.accept.some(a => normAns(a) === normAns(inp.value));
            inp.classList.add(ok ? "correct" : "wrong");
            inp.disabled = true;
          }
          if (!ok) allOk = false;
          box.querySelector(".comp-sub-fb").innerHTML = `<div class="${ok ? "ok" : "no"}">${ok ? "✅ 正确" : "❌ 正确答案：" + esc(t === "choice" ? s.opts[s.a] : s.accept[0])}${s.exp ? "。" + esc(s.exp) : ""}</div>`;
        });
        $("#comp-submit").disabled = true;
        const fb = $("#quiz-box .feedback");
        judge(q, allOk);
        fb.innerHTML = `<div class="${allOk ? "ok" : "no"}">${allOk ? "✅ 本题全对！" : "本题有错，已记入错题本"}${q.exp ? "。" + esc(q.exp) : ""}</div>`;
        nextBtn(fb);
      };
    }

    function renderDiagram(q) {
      $("#q-body").innerHTML = `
        <div class="diagram-wrap">${q.svg}</div>
        <div class="diagram-blanks">
          ${q.blanks.map((b, bi) => `<label class="dg-row"><span class="dg-label">${esc(b.label)}</span><input class="blank-input" data-bi="${bi}" placeholder="填结构名称" autocomplete="off"></label>`).join("")}
        </div>
        <button class="btn" id="dg-submit">提交</button>`;
      $("#dg-submit").onclick = () => {
        if (answered) return;
        const inputs = $$("#q-body .blank-input");
        if (inputs.some(i => !normAns(i.value))) { toast("每个编号都要填哦"); return; }
        answered = true;
        let allOk = true;
        inputs.forEach(inp => {
          const b = q.blanks[+inp.dataset.bi];
          const ok = b.accept.some(a => normAns(a) === normAns(inp.value));
          if (!ok) allOk = false;
          inp.classList.add(ok ? "correct" : "wrong");
          inp.disabled = true;
          if (!ok) inp.insertAdjacentHTML("afterend", `<span class="dg-answer">${esc(b.accept[0])}</span>`);
        });
        $("#dg-submit").disabled = true;
        const fb = $("#quiz-box .feedback");
        judge(q, allOk);
        fb.innerHTML = (allOk ? `<div class="ok">✅ 全部填对！${esc(q.exp)}</div>` : `<div class="no">❌ 有填错的编号，正确名称已标在图上。${esc(q.exp)}</div><div class="wrong-note">已记入错题本</div>`);
        nextBtn(fb);
      };
    }

    function finish(timeup) {
      clearInterval(timer);
      const pct = Math.round(score / total * 100);
      // 考点自测全对 → 自动标记该考点掌握，形成"学-测-掌握"闭环
      let kpNote = "";
      if (kpMode && score === total) {
        const c = D.CHAPTERS.find(x => x.id === kpCat);
        const sec = c && c.sections.find(s => s.points.some(p => p.k === kpTitle));
        const pt = sec && sec.points.find(p => p.k === kpTitle);
        if (pt) {
          const key = kpKey(c, sec, pt);
          if (!P.kpSeen.includes(key)) { P.kpSeen.push(key); save(); }
          kpNote = "✅ 全对！该考点已自动标记掌握";
        }
      }
      let bestLine = "";
      if (!isWrong) {
        const best = P.quiz[id] === undefined ? pct : Math.max(P.quiz[id], pct);
        P.quiz[id] = best; save();
        bestLine = ` · 历史最佳 ${best}%`;
      }
      const wc = wrongCount();
      main.innerHTML = `
        <div class="module">
          <div class="quiz-result ${pct >= 85 ? "good" : pct >= 60 ? "warn" : "bad"}" style="max-width:520px;margin:40px auto;text-align:center;padding:30px">
            <div class="score">${timeup ? "⏰ 时间到！" : ""}<br>${pct}%</div>
            <p>答对 ${score}/${total} 题${bestLine}</p>
            ${kpNote ? `<p style="color:var(--brand);font-weight:700">${kpNote}</p>` : ""}
            <p style="color:var(--muted)">${wrongThis.length ? `本次 ${wrongThis.length} 道错题已收入错题本（共 ${wc} 题）` : "本次没有新增错题，棒！"}</p>
            <p style="color:var(--muted)">${pct >= 85 ? "太棒了，稳得很！💪" : pct >= 60 ? "不错，把错题重做一遍就稳了" : "别灰心，先重做错题，再回「知识点」补概念"}</p>
            <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
              ${wc ? `<button class="btn" id="quiz-wrong">重做错题（${wc}）</button>` : ""}
              <button class="btn secondary" id="quiz-again">再考一次</button>
              <button class="btn secondary" id="quiz-back">返回</button>
            </div>
          </div>
        </div>`;
      if (pct >= 85 && !timeup) confettiBurst(120);
      if ($("#quiz-wrong")) $("#quiz-wrong").onclick = () => M.quiz.start("wrong");
      $("#quiz-again").onclick = () => M.quiz.start(id);
      $("#quiz-back").onclick = () => kpMode ? go("points", "ch=" + kpCat) : go("quiz");
    }
    $("#quiz-quit").onclick = () => { clearInterval(timer); go("quiz"); };
    render();
  };

  /* ===== 9 14天计划 ===== */
  M.plan = (back) => {
    const done = Object.values(P.days || {}).filter(Boolean).length;
    return `
    <div class="module">
      <div class="page-title">
        <h1>📅 14天冲刺计划</h1>
        <p>每天2小时 · 第12-13天重点攻坚第5章（约30%·重点章节） · 完成 ${done}/14 天</p>
      </div>
      <div class="timeline">
        ${D.PLAN.map(d => `
          <div class="tl-item ${P.days[d.day] ? "done" : ""}">
            <button class="tl-check" data-day="${d.day}" aria-label="完成第${d.day}天">${P.days[d.day] ? "✓" : ""}</button>
            <div class="tl-card">
              <div class="tl-day">Day ${d.day}</div>
              <h3>${esc(d.title)}</h3>
              <ul>${d.items.map(t => `<li>${esc(t)}</li>`).join("")}</ul>
              <div class="tl-tip">💡 ${esc(d.tip)}</div>
            </div>
          </div>`).join("")}
      </div>
      ${done === 14 ? `<div class="hint" style="text-align:center;font-size:1.1em">🎓 14天全部完成，期末稳了！</div>` : ""}
    </div>`;
  };

  /* ---------- 路由 ---------- */
  const MODULES = [
    ["overview", "🏠 总览"],
    ["points", "📚 知识点"],
    ["cards", "🎴 速记卡"],
    ["tables", "📊 对比表"],
    ["exp", "🧪 实验"],
    ["concepts", "📖 概念"],
    ["curve", "📈 曲线"],
    ["mistakes", "⚠️ 易错"],
    ["quiz", "📝 模拟卷"],
    ["plan", "📅 14天"],
  ];
  nav.innerHTML = MODULES.map(([id, label]) => `<button class="nav-btn" data-mod="${id}">${label}</button>`).join("");
  const brandEl = $("#brand");
  brandEl.onclick = () => go("overview");
  brandEl.onkeydown = ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); go("overview"); } };

  function go(mod, param) {
    const cur = MODULES.find(m => m[0] === mod) ? mod : "overview";
    const h = cur + (param ? "?" + new URLSearchParams(param) : "");
    const target = "#" + h;
    if (location.hash === target || (location.hash === "" && h === "overview")) { render(); }
    else location.hash = target;
  }
  function render() {
    let h = location.hash.slice(1) || "overview";
    const [mod, query] = h.split("?");
    if (!M[mod]) { location.hash = "overview"; return; }
    $$(".nav-btn").forEach(b => b.classList.toggle("on", b.dataset.mod === mod));
    main.innerHTML = M[mod](go);
    window.scrollTo(0, 0);
    // 章节标签吸顶高度 = 顶栏实际高度（顶栏在手机上会换行变高）
    syncTopbarH();
    // 手机上把当前章节标签滚到可见区域中间
    const curTab = $("#ch-tabs .ch-tab.on");
    if (curTab && curTab.scrollIntoView) curTab.scrollIntoView({ inline: "center", block: "nearest" });
    // 模块后置操作
    if (mod === "cards") M.cards.render();
    if (mod === "curve") M.curve.draw();
    // 事件绑定（事件委托统一处理）
  }
  window.addEventListener("hashchange", render);
  window.addEventListener("resize", syncTopbarH);

  /* ---------- 全局事件委托 ---------- */
  // 导入进度：只接受本站导出的 JSON 结构，导入前二次确认
  document.addEventListener("change", (ev) => {
    if (ev.target.id !== "import-file") return;
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        const prog = data && data.progress;
        if (!prog || !Array.isArray(prog.kpSeen) || !Array.isArray(prog.fcSeen) || typeof prog.wrong !== "object") throw new Error("bad format");
        if (!confirm("导入会覆盖当前进度，确定继续吗？")) return;
        P = Object.assign(emptyProgress(), prog);
        save();
        toast("导入成功，进度已恢复");
        render();
      } catch (e) { toast("导入失败：这不是本站导出的进度文件"); }
    };
    reader.readAsText(file);
    ev.target.value = "";
  });

  document.addEventListener("click", (ev) => {
    const el = ev.target.closest("[data-mod],[data-pch],[data-ch],[data-ech],[data-exp],[data-quiz],[data-kpquiz],[data-cmp],[data-cover],[data-toggle],[data-kptoggle],[data-keycheck],[data-day],[data-oi],[data-export],[data-import],[data-reset],[data-view]");
    if (!el) {
      // 翻卡
      const fc = ev.target.closest(".fc");
      if (fc) {
        fc.classList.toggle("flipped");
        const card = D.FLASHCARDS[+fc.dataset.i];
        if (!card) return;
        const key = fcKey(card);
        if (fc.classList.contains("flipped") && !P.fcSeen.includes(key)) { P.fcSeen.push(key); save(); toast("已记录 🎴"); }
      }
      return;
    }
    if (el.hasAttribute("data-export")) {
      const blob = new Blob([JSON.stringify({ app: "biology-7-1", book: BOOK_ID, exportedAt: new Date().toISOString(), progress: P }, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "生物复习进度-" + new Date().toISOString().slice(0, 10) + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("已导出进度文件");
    }
    else if (el.hasAttribute("data-import")) { $("#import-file").click(); }
    else if (el.hasAttribute("data-reset")) {
      if (confirm("确定清空全部学习进度吗？考点掌握、速记卡、实验、打卡、成绩和错题本都会被清空，且不可恢复。")) {
        localStorage.removeItem(LS);
        location.reload();
      }
    }
    else if (el.dataset.mod) go(el.dataset.mod, el.dataset.ch ? { ch: el.dataset.ch } : null);
    else if (el.dataset.pch) go("points", { ch: el.dataset.pch, view: pointsView });
    else if (el.dataset.view) { pointsView = el.dataset.view === "map" ? "map" : "list"; go("points", { ch: P.lastCh, view: pointsView }); }
    else if (el.dataset.ech !== undefined) {
      // 实验：按章节筛选
      $$("#exp-filter .chip").forEach(c => c.classList.toggle("on", c === el));
      $$(".exp-group").forEach(g => { g.style.display = (el.dataset.ech === "all" || g.dataset.gch === el.dataset.ech) ? "" : "none"; });
    }
    else if (el.dataset.quiz) M.quiz.start(el.dataset.quiz);
    else if (el.dataset.kpquiz) M.quiz.start("kp|" + el.dataset.kpquiz);
    else if (el.dataset.exp !== undefined) M.exp.play(+el.dataset.exp);
    else if (el.dataset.cmp !== undefined) {
      const box = $("#cmp-" + el.dataset.cmp);
      const on = el.textContent.includes("看答案");
      box.querySelectorAll(".masked").forEach(m => { m.style.visibility = on ? "visible" : "hidden"; });
      el.textContent = on ? "遮住答案" : "看答案";
    }
    else if (el.dataset.cover !== undefined) {
      const body = $("#cnc-" + el.dataset.cover + " .kp-body");
      const open = body.classList.toggle("open");
      el.textContent = open ? "盖住定义" : "显示定义";
      if (open) {
        const key = cncKey(D.CONCEPTS[+el.dataset.cover]);
        if (!P.cncSeen.includes(key)) { P.cncSeen.push(key); save(); }
      }
    }
    else if (el.dataset.keycheck !== undefined) {
      // 标记掌握：只切换掌握状态，不影响展开/收起
      const key = el.dataset.keycheck;
      const kp = el.closest(".kp");
      const on = !kp.classList.contains("done");
      kp.classList.toggle("done", on);
      if (on) { if (!P.kpSeen.includes(key)) P.kpSeen.push(key); toast("已标记掌握 ✓"); }
      else P.kpSeen = P.kpSeen.filter(x => x !== key);
      save();
      el.classList.toggle("on", on);
      el.textContent = on ? "✓ 已掌握" : "标记掌握";
      el.setAttribute("aria-pressed", on);
      syncChTabProgress();
    }
    else if (el.hasAttribute("data-kptoggle") || el.hasAttribute("data-toggle")) {
      // 展开/收起：只切换展开，不影响掌握标记
      const head = el.classList.contains("kp-head") ? el : el.closest(".kp-head");
      const body = head ? head.nextElementSibling : null;
      if (body) {
        body.classList.toggle("open");
        const arrow = head.querySelector(".kp-arrow");
        if (arrow) arrow.textContent = body.classList.contains("open") ? "▾" : "▸";
        const cover = head.querySelector("[data-cover]");
        if (cover) cover.textContent = body.classList.contains("open") ? "盖住定义" : "显示定义";
      }
    }
    else if (el.dataset.day !== undefined) {
      const d = +el.dataset.day;
      P.days[d] = !P.days[d];
      if (P.days[d]) { save(); confettiBurst(40); toast(`Day ${d} 完成！`); }
      else save();
      render();
    }
    else if (el.dataset.ch !== undefined && $("#ch-filter")) {
      // 速记卡章节筛选
      $$("#ch-filter .chip").forEach(c => c.classList.toggle("on", c === el));
      M.cards.render(el.dataset.ch);
    }
  });
  // 键盘操作考点展开
  document.addEventListener("keydown", (ev) => {
    if ((ev.key === "Enter" || ev.key === " ") && document.activeElement?.classList.contains("kp-head")) {
      ev.preventDefault();
      document.activeElement.click();
    }
  });

  render();
})();

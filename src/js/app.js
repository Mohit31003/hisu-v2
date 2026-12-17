/* HISU v2 - app shell */
window.FHApp = (() => {
  const view = () => document.getElementById('view');
  const state = {
    tab: 'home',
    page: null,          // null | 'profile' | 'learning' | 'lesson' | 'post' | 'search' | 'tool' | 'saved' | 'settings' | 'privacy' | 'about'
    toolId: null,
    lessonId: null,
    postId: null,
    rateCat: 'fd',
    amount: 500000,
    tenure: 3
  };

  const money = (v) => (window.FHFormat ? window.FHFormat.money(v) : 'Rs ' + Math.round(v || 0).toLocaleString('en-IN'));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function safe(fn, fallback) { try { const v = fn(); return v === undefined || v === null ? fallback : v; } catch (e) { return fallback; } }

  /* ---------------- data helpers ---------------- */
  const lessons = () => safe(() => (window.FHLessons || {}).items, []) || [];
  const posts = () => (safe(() => (window.FHPosts || {}).items, []) || []).filter((p) => p.status !== 'draft');
  const news = () => safe(() => (window.FHNews || {}).items, []) || [];
  const cats = () => safe(() => (window.FHRateBoard || {}).categories, []) || [];
  const tools = () => safe(() => window.FHRegistry, []) || [];

  function nw() {
    const holdings = safe(() => window.FHStore.instruments(), []) || [];
    const loans = safe(() => window.FHStore.liabilities(), []) || [];
    let assets = 0;
    holdings.forEach((h) => { const r = safe(() => window.FHInstruments.compute(h), null); assets += r ? (r.currentValue || 0) : 0; });
    const debt = loans.reduce((n, l) => n + (Number(l.outstanding) || 0), 0);
    return { assets, debt, net: assets - debt, holdings: holdings.length, loans: loans.length };
  }

  function insights() {
    return safe(() => (window.FHInsights.top ? window.FHInsights.top(2) : []), []) || [];
  }

  /* ---------------- toast ---------------- */
  let toastEl = null;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('on'), 1900);
  }

  /* ---------------- shared bits ---------------- */
  function coverStyle(p) {
    if (p.cover) return `background-image:url('${esc(p.cover)}');background-size:cover;background-position:center`;
    const t = p.coverTint || '#2563eb';
    return `background:linear-gradient(135deg, ${t}22, ${t}44)`;
  }

  function postBig(p, idx) {
    return `<button class="post-big" data-post="${idx}">
      <div class="post-cover" style="${coverStyle(p)}">${esc(p.coverEmoji || '📄')}</div>
      <div class="post-body">
        <span class="tag">${esc(p.tag || 'GUIDE')}</span>
        <div class="post-title">${esc(p.title)}</div>
        <div class="post-meta">${esc(p.author || 'HISU Team')} · ${esc(p.readMinutes || 4)} min read</div>
      </div>
    </button>`;
  }

  function postRow(p, idx) {
    return `<button class="post-row" data-post="${idx}">
      <div class="post-thumb" style="${coverStyle(p)}">${esc(p.coverEmoji || '📄')}</div>
      <div>
        <span class="tag">${esc(p.tag || 'GUIDE')}</span>
        <div class="post-row-title">${esc(p.title)}</div>
        <div class="post-meta">${esc(p.readMinutes || 4)} min read</div>
      </div>
    </button>`;
  }

  /* ---------------- HOME ---------------- */
  function home() {
    const n = nw();
    const tips = insights();
    const ps = posts();
    const ns = news();
    const budget = safe(() => window.FHBudget.summary(), null);
    const goals = safe(() => window.FHStore.goals(), []) || [];
    const loans = safe(() => window.FHStore.liabilities(), []) || [];
    const emi = loans.reduce((s, l) => s + (Number(l.emi) || 0), 0);
    const read = safe(() => window.FHStore.reading(), []) || [];
    const total = lessons().length || 60;
    const quick = ['sip', 'fd', 'ppf', 'income-tax', 'loan-emi', 'gst', 'nps', 'swp']
      .map((id) => tools().filter((t) => t.id === id)[0]).filter(Boolean);

    return `
      <div class="hero">
        <div class="hero-kicker">Net worth</div>
        <div class="hero-big">${money(n.net)}</div>
        <div class="hero-sub">Assets ${money(n.assets)} · Loans ${money(n.debt)}</div>
        ${n.net > 0 ? '<span class="hero-pill">You are in the positive</span>' : ''}
        <div class="hero-mm">
          <button class="hero-mm-head" data-go="tools"><span>My money</span><span>›</span></button>
          <div class="hero-mm-row">
            <button class="hero-mm-item" data-go="holdings"><span class="hero-mm-val">${n.holdings}</span><span class="hero-mm-lbl">Holdings</span></button>
            <button class="hero-mm-item" data-go="bills"><span class="hero-mm-val">${budget && budget.rate != null ? Math.round(budget.rate) + '%' : '—'}</span><span class="hero-mm-lbl">Budget</span></button>
            <button class="hero-mm-item" data-go="goals"><span class="hero-mm-val">${goals.length}</span><span class="hero-mm-lbl">Goals</span></button>
            <button class="hero-mm-item" data-go="loans"><span class="hero-mm-val">${emi ? money(emi) : 'Rs 0'}</span><span class="hero-mm-lbl">EMI</span></button>
          </div>
        </div>
      </div>

      <button class="learn-strip" data-go="learning">
        <span><b>Continue learning</b> · ${read.length} of ${total} lessons</span>
        <span>›</span>
      </button>

      ${tips.length ? `<div class="sec-head"><span class="sec-title">For you</span></div>
      <div class="card">${tips.map((t, i) => `
        <div class="tip">
          <div class="tip-title">${esc(t.title)}</div>
          <div class="tip-body">${esc(t.body)}</div>
          ${t.action && t.action.label ? `<div class="tip-actions"><button class="tip-act" data-tip="${i}">${esc(t.action.label)} ›</button></div>` : ''}
        </div>`).join('')}</div>` : ''}

      <div class="sec-head"><span class="sec-title">Quick tools</span><button class="sec-link" data-go="tools">All tools</button></div>
      <div class="qt-grid">
        ${quick.map((t) => `<button class="qt" data-tool="${esc(t.id)}"><span class="qt-ic">${esc((t.shortLabel || t.name || '').slice(0, 2).toUpperCase())}</span><span class="qt-lb">${esc(t.shortLabel || t.name)}</span></button>`).join('')}
      </div>

      ${ps.length ? `<div class="sec-head"><span class="sec-title">Blog</span><button class="sec-link" data-go="blog">See all</button></div>
        ${postBig(ps[0], 0)}
        ${ps.slice(1, 4).map((p, i) => postRow(p, i + 1)).join('')}` : ''}

      ${ns.length ? `<div class="sec-head"><span class="sec-title">News</span></div>
        <div class="card">${ns.slice(0, 3).map((x) => `
          <button class="news-row" data-news="${esc(x.url || '')}">
            <div class="news-title">${esc(x.title)}</div>
            <div class="news-src">${esc(x.source || 'News')}</div>
          </button>`).join('')}</div>` : ''}
    `;
  }

  /* ---------------- BEST RATES ---------------- */
  function bestToday() {
    const out = [];
    cats().forEach((c) => {
      const row = (c.rows || [])[0];
      if (row) out.push({ cat: c, row });
    });
    return out.slice(0, 2);
  }

  function maturity(rate, amount, years) {
    return amount * Math.pow(1 + (rate || 0) / 100, years || 1);
  }

  function rates() {
    const list = cats();
    if (!list.length) return '<div class="card"><div class="empty">No rate data yet.</div></div>';
    const cat = list.filter((c) => c.id === state.rateCat)[0] || list[0];
    const rows = (cat.rows || []).slice();
    const isFd = cat.id === 'fd';
    const top = rows.slice(0, 3);
    const rest = rows.slice(3);

    return `
      <h1 class="page-title">Best Rates</h1>
      <p class="page-sub">Compare top ${esc(list.map((c) => c.name).join(', '))}</p>

      <div class="best-strip">
        <div class="best-head"><span>Best today</span><span>${esc((window.FHRateBoard || {}).updatedOn || '')}</span></div>
        ${bestToday().map((b) => `
          <div class="best-row">
            <div class="best-ic">${esc(b.cat.name.slice(0, 2))}</div>
            <div class="best-main">
              <div class="best-name">${esc(b.cat.name)}</div>
              <div class="best-val">${esc(b.row.highlight || (b.row.rate ? b.row.rate + '%' : ''))}</div>
              <div class="best-name">${esc(b.row.name)}</div>
            </div>
            <button class="best-view" data-cat="${esc(b.cat.id)}">View</button>
          </div>`).join('')}
      </div>

      <div class="cat-tabs">
        ${list.map((c) => `<button class="cat-tab ${c.id === cat.id ? 'on' : ''}" data-cat="${esc(c.id)}">${esc(c.name)}</button>`).join('')}
      </div>

      <div class="inputs">
        <div class="field"><label>${isFd ? 'Amount' : 'Your budget'}</label>
          <input id="rateAmount" type="number" inputmode="numeric" value="${state.amount}" /></div>
        <div class="field"><label>${isFd ? 'Tenure (years)' : 'Tenure'}</label>
          <input id="rateTenure" type="number" inputmode="numeric" value="${state.tenure}" /></div>
      </div>

      <div class="sec-head"><span class="sec-title">Best for you</span></div>
      ${top.map((r, i) => {
        const mat = isFd ? maturity(r.rate, state.amount, state.tenure) : 0;
        return `<div class="rate-card">
          <div class="rate-top">
            <div class="bank-logo">${esc((r.name || '').slice(0, 2).toUpperCase())}</div>
            <div>
              <div class="rate-name">${esc(r.name)}</div>
              <div class="rate-sub">${esc(r.sub || cat.name)}</div>
            </div>
            ${i === 0 ? '<span class="rate-badge">Best rate</span>' : ''}
          </div>
          <div class="rate-mid">
            <div class="rate-big">${esc(r.highlight || (r.rate ? r.rate + '%' : ''))}${isFd ? '<small>p.a.</small>' : ''}</div>
            ${isFd && mat ? `<div class="rate-side"><div class="rate-side-lbl">Maturity value</div><div class="rate-side-val">${money(mat)}</div></div>` : ''}
          </div>
          <div class="rate-bottom">
            <div class="rate-min">${isFd && r.min ? 'Min amount ' + money(r.min) : esc((r.details || [])[0] ? r.details[0].label + ': ' + r.details[0].value : '')}</div>
            <button class="apply" data-apply="${esc(r.id)}">Apply</button>
          </div>
        </div>`;
      }).join('')}

      ${rest.length ? `<div class="sec-head"><span class="sec-title">More options</span></div>
        ${rest.map((r) => `<button class="more-row" data-detail="${esc(r.id)}">
          <span class="bank-logo">${esc((r.name || '').slice(0, 2).toUpperCase())}</span>
          <span class="more-name">${esc(r.name)}</span>
          <span class="more-val">${esc(r.highlight || (r.rate ? r.rate + '%' : ''))}</span>
          <span class="row-arrow">›</span>
        </button>`).join('')}` : ''}

      <p class="note">Ranked by rate only. HISU may earn a commission when you apply.</p>
    `;
  }

  /* ---------------- TOOLS ---------------- */
  const CAT_COLOR = {
    Savings: ['#0f766e', '#e6f4f1'],
    Investment: ['#4f46e5', '#eef0fd'],
    Tax: ['#be123c', '#fdeef2'],
    Planning: ['#2563eb', '#eef3fa'],
    Salary: ['#7c3aed', '#f3f0fb'],
    Loan: ['#b45309', '#fdf3e6'],
    Retirement: ['#6d28d9', '#f0eefb']
  };
  const CAT_ORDER = ['Savings', 'Investment', 'Tax', 'Planning', 'Salary', 'Loan', 'Retirement'];

  function toolTile(t) {
    const col = CAT_COLOR[t.category] || ['#0f766e', '#e6f4f1'];
    return `<button type="button" class="sheet-tile" data-tool="${esc(t.id)}" style="--box-color:${col[0]};--box-soft:${col[1]};">
      <span class="sheet-tile-box">${t.iconSVG || ''}</span>
      <span class="sheet-tile-name">${esc(t.shortLabel || t.name)}</span>
    </button>`;
  }

  function toolsScreen() {
    const q = (state.toolQuery || '').trim().toLowerCase();
    const all = tools();
    let body = '';

    if (q) {
      const list = all.filter((t) => [t.name, t.shortLabel, t.category, (t.keywords || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0);
      body = list.length
        ? `<div class="sheet-section"><div class="sheet-cat">${list.length} result${list.length === 1 ? '' : 's'}</div><div class="sheet-grid">${list.map(toolTile).join('')}</div></div>`
        : '<div class="empty-state"><div class="empty-title">Nothing found</div><div class="empty-text">Try a shorter word.</div></div>';
    } else {
      const cats = CAT_ORDER.filter((c) => all.some((t) => t.category === c));
      body = cats.map((c) => `
        <div class="sheet-section">
          <div class="sheet-cat" style="color:${(CAT_COLOR[c] || ['#0f766e'])[0]}">${esc(c)}</div>
          <div class="sheet-grid">${all.filter((t) => t.category === c).map(toolTile).join('')}</div>
        </div>`).join('');
    }

    return `
      <h1 class="page-title">Tools</h1>
      <p class="page-sub">${all.length} calculators</p>
      <div class="search-wrap"><input class="search-input" id="toolSearch" placeholder="Search tools" value="${esc(state.toolQuery || '')}" /></div>
      ${body}
    `;
  }

  function toolScreen() {
    const t = tools().filter((x) => x.id === state.toolId)[0];
    if (!t) return '<div class="card"><div class="empty">Tool not found.</div></div>';
    const vals = { ...(t.defaults || {}) };
    (t.fields || []).forEach((f) => { if (vals[f.key] === undefined && f.default !== undefined) vals[f.key] = f.default; });

    return `
      <div class="tool-head">
        <button class="back" data-back="1">‹</button>
        <div class="tool-title">${esc(t.name)}</div>
      </div>
      <div class="card">
        ${(t.fields || []).map((f) => `
          <div class="tool-field">
            <label>${esc(f.label || f.key)}</label>
            ${f.type === 'select'
              ? `<select data-field="${esc(f.key)}">${(f.options || []).map((o) => `<option value="${esc(o.value)}" ${String(vals[f.key]) === String(o.value) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}</select>`
              : f.type === 'toggle'
                ? `<select data-field="${esc(f.key)}"><option value="false" ${!vals[f.key] ? 'selected' : ''}>No</option><option value="true" ${vals[f.key] ? 'selected' : ''}>Yes</option></select>`
                : `<input data-field="${esc(f.key)}" type="number" inputmode="decimal" value="${esc(vals[f.key] ?? '')}" />`}
          </div>`).join('')}
      </div>
      <div id="toolOut"></div>
    `;
  }

  function runTool() {
    const t = tools().filter((x) => x.id === state.toolId)[0];
    const out = document.getElementById('toolOut');
    if (!t || !out) return;
    const vals = {};
    document.querySelectorAll('[data-field]').forEach((el) => {
      const k = el.dataset.field;
      const raw = el.value;
      vals[k] = el.type === 'number' ? (Number(raw) || 0) : (raw === 'true' ? true : raw === 'false' ? false : raw);
    });
    const res = safe(() => t.calc(vals), null);
    if (!res) { out.innerHTML = ''; return; }
    out.innerHTML = `
      <div class="hero-result"><div class="lbl">${esc(res.heroLabel || 'Result')}</div><div class="val">${esc(res.heroValue || '')}</div></div>
      ${(res.metrics || []).length ? `<div class="metrics">${res.metrics.map((m) => `<div class="metric"><div class="l">${esc(m.label)}</div><div class="v">${esc(m.value)}</div></div>`).join('')}</div>` : ''}
    `;
  }

  /* ---------------- BILLS ---------------- */
  function billsScreen() {
    const list = safe(() => window.FHBills.list(), []) || [];
    const total = list.reduce((s, b) => s + (Number(b.amount) || 0), 0);
    return `
      <h1 class="page-title">Bills</h1>
      <p class="page-sub">${list.length} bills · ${money(total)} this month</p>
      <div class="card"><h2 style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:0 0 8px;">Add bill</h2>
        <div class="tool-field"><label>Name</label><input id="billName" placeholder="Electricity" /></div>
        <div class="tool-field"><label>Amount</label><input id="billAmt" type="number" inputmode="numeric" /></div>
        <div class="tool-field"><label>Due date</label><input id="billDate" type="date" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-addbill="1">Add bill</button>
      </div>
      ${list.length ? list.map((b) => `
        <div class="row">
          <span class="row-ic">${esc((b.kind || 'B').slice(0, 1).toUpperCase())}</span>
          <span class="row-main">
            <span class="row-title">${esc(b.title || 'Bill')}</span>
            <span class="row-sub">${esc(b.sub || '')} ${b.days != null ? '· ' + (b.days < 0 ? 'overdue' : b.days + ' days left') : ''}</span>
          </span>
          <span class="more-val">${money(b.amount)}</span>
        </div>`).join('') : '<div class="card"><div class="empty">No bills yet.</div></div>'}
    `;
  }

  /* ---------------- PROFILE ---------------- */
  function profile() {
    const p = safe(() => window.FHStore.profile(), {}) || {};
    const read = safe(() => window.FHStore.reading(), []) || [];
    const total = lessons().length || 60;
    const pct = total ? Math.round((read.length / total) * 100) : 0;

    return `
      <div class="identity">
        <div class="identity-av">👤</div>
        <div>
          <div class="identity-name">${esc(p.name || 'Your profile')}</div>
          <div class="identity-sub">${p.age ? 'Age ' + esc(p.age) : 'Add your age'}${p.dependents ? ' · ' + esc(p.dependents) + ' dependents' : ''}</div>
          <span class="level-pill">Level ${1 + Math.floor(read.length / 10)} · ${read.length * 10} XP</span>
        </div>
      </div>

      <div class="stats">
        <div class="stat"><div class="stat-v">${read.length}</div><div class="stat-l">Lessons</div></div>
        <div class="stat"><div class="stat-v">${safe(() => (window.FHStore.favourites() || []).length, 0)}</div><div class="stat-l">Favourites</div></div>
        <div class="stat"><div class="stat-v">${pct}%</div><div class="stat-l">Progress</div></div>
      </div>

      <button class="row" data-go="saved"><span class="row-ic">🔖</span><span class="row-main"><span class="row-title">Saved</span><span class="row-sub">Articles and lessons</span></span><span class="row-arrow">›</span></button>
      <button class="row" data-go="learning"><span class="row-ic">📚</span><span class="row-main"><span class="row-title">Learning</span><span class="row-sub">${read.length} of ${total} lessons</span><div class="progress"><i style="width:${pct}%"></i></div></span><span class="row-arrow">›</span></button>
      <button class="row" data-go="about"><span class="row-ic">👤</span><span class="row-main"><span class="row-title">About you</span><span class="row-sub">Age, dependents, risk, tax slab</span></span><span class="row-arrow">›</span></button>
      <button class="row" data-go="settings"><span class="row-ic">⚙️</span><span class="row-main"><span class="row-title">Settings</span><span class="row-sub">Dark mode, data and backup</span></span><span class="row-arrow">›</span></button>
      <button class="row" data-go="privacy"><span class="row-ic">🛡️</span><span class="row-main"><span class="row-title">Privacy and disclaimer</span><span class="row-sub">How your data is handled</span></span><span class="row-arrow">›</span></button>
      <p class="note">HISU by Fixbit Studio</p>
    `;
  }

  /* ---------------- LEARNING / LESSON ---------------- */
  function learning() {
    const list = lessons();
    const catsList = [...new Set(list.map((l) => l.category).filter(Boolean))];
    const read = safe(() => window.FHStore.reading(), []) || [];
    const pct = list.length ? Math.round((read.length / list.length) * 100) : 0;

    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Learning</div></div>

      <div class="tools-card" style="margin-bottom:10px;">
        <div class="section-label">Your progress</div>
        <div style="font-size:22px;font-weight:800;color:var(--accent-strong,#0f766e);">${read.length} of ${list.length} lessons</div>
        <div class="progress" style="margin-top:8px;"><i style="width:${pct}%"></i></div>
      </div>

      ${catsList.map((c) => {
        const items = list.filter((l) => l.category === c);
        const done = items.filter((l) => read.indexOf(l.id) >= 0).length;
        return `<div class="tools-card" style="margin-bottom:10px;">
          <div class="section-label">${esc(c)} · ${done}/${items.length}</div>
          ${items.map((l) => `<button class="rate-row" data-lesson="${esc(l.id)}" style="width:100%;background:none;border:0;font-family:inherit;text-align:left;cursor:pointer;display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border,#e2eae8);">
            <span style="width:28px;height:28px;border-radius:9px;background:${read.indexOf(l.id) >= 0 ? '#0f766e' : '#e6f4f1'};color:${read.indexOf(l.id) >= 0 ? '#fff' : '#0f766e'};display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;flex:0 0 28px;">${read.indexOf(l.id) >= 0 ? '✓' : ''}</span>
            <span style="flex:1;min-width:0;">
              <span style="display:block;font-size:13px;font-weight:750;">${esc(l.title)}</span>
              <span style="display:block;font-size:11px;color:var(--muted,#6b7c7a);">${esc(l.oneLine || '')}</span>
            </span>
            <span style="color:#6b7c7a;">›</span>
          </button>`).join('')}
        </div>`;
      }).join('')}
    `;
  }

  function lessonPage() {
    const l = lessons().filter((x) => x.id === state.lessonId)[0];
    if (!l) return '<div class="card"><div class="empty">Lesson not found.</div></div>';
    safe(() => window.FHStore.markRead(l.id));
    const blocks = [['How it works', l.how], ['The numbers', l.numbers], ['Good for', l.suits], ['Not for', l.notSuits], ['Watch out', l.watch]];
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">${esc(l.instrument || 'Lesson')}</div></div>
      <div class="card">
        <span class="tag">${esc(l.category || 'LESSON')}</span>
        <div class="post-title" style="font-size:19px;margin:4px 0 6px;">${esc(l.title)}</div>
        <p class="muted" style="font-size:13px;margin:0 0 10px;">${esc(l.oneLine || '')}</p>
        ${blocks.filter((b) => b[1]).map((b) => `<div class="sec-head"><span class="sec-title">${esc(b[0])}</span></div><p style="font-size:13.5px;margin:0 0 10px;">${esc(b[1])}</p>`).join('')}
      </div>
    `;
  }

  /* ---------------- BLOG POST ---------------- */
  function postPage() {
    const p = posts().filter((x) => x.id === state.postId)[0];
    if (!p) return '<div class="card"><div class="empty">Post not found.</div></div>';
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Blog</div></div>
      <div class="card">
        <div class="post-cover" style="${coverStyle(p)};border-radius:14px;margin-bottom:12px;">${esc(p.coverEmoji || '📄')}</div>
        <span class="tag">${esc(p.tag || 'GUIDE')}</span>
        <div class="post-title" style="font-size:21px;margin:4px 0 6px;">${esc(p.title)}</div>
        <div class="post-meta">${esc(p.author || 'HISU Team')} · ${esc(p.readMinutes || 4)} min read · ${esc(p.publishedOn || '')}</div>
        <p style="font-size:13.5px;color:var(--muted);margin:12px 0;">${esc(p.intro || '')}</p>
        ${(p.sections || []).map((s) => `<div class="sec-head"><span class="sec-title">${esc(s.h)}</span></div><p style="font-size:13.5px;margin:0 0 10px;">${esc(s.p)}</p>`).join('')}
        ${p.takeaway ? `<div class="hero-result" style="text-align:left;"><div class="lbl">Key takeaway</div><div style="font-size:13.5px;margin-top:4px;">${esc(p.takeaway)}</div></div>` : ''}
      </div>
    `;
  }

  /* ---------------- SAVED / SETTINGS / PRIVACY / ABOUT ---------------- */
  function savedScreen() {
    const read = safe(() => window.FHStore.reading(), []) || [];
    const savedLessons = read.map((id) => lessons().filter((l) => l.id === id)[0]).filter(Boolean);
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Saved</div></div>
      ${savedLessons.length ? savedLessons.map((l) => `<button class="row" data-lesson="${esc(l.id)}">
        <span class="row-ic">${esc((l.instrument || 'L').slice(0, 1))}</span>
        <span class="row-main"><span class="row-title">${esc(l.title)}</span><span class="row-sub">${esc(l.instrument || '')}</span></span>
        <span class="row-arrow">›</span></button>`).join('') : '<div class="card"><div class="empty">Nothing saved yet.</div></div>'}
    `;
  }

  function settingsScreen() {
    const dark = safe(() => window.FHStore.darkMode(), false);
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Settings</div></div>
      <button class="row" data-dark="1"><span class="row-ic">🌙</span><span class="row-main"><span class="row-title">Dark mode</span><span class="row-sub">${dark ? 'On' : 'Off'}</span></span><span class="row-arrow">›</span></button>
      <button class="row" data-export="1"><span class="row-ic">💾</span><span class="row-main"><span class="row-title">Export data</span><span class="row-sub">Save a backup file</span></span><span class="row-arrow">›</span></button>
      <button class="row" data-clear="1"><span class="row-ic">🗑️</span><span class="row-main"><span class="row-title">Clear all data</span><span class="row-sub">Removes everything on this phone</span></span><span class="row-arrow">›</span></button>
    `;
  }

  function privacyScreen() {
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Privacy</div></div>
      <div class="card">
        <p style="font-size:13.5px;">HISU keeps your data on your phone. Your holdings, goals, bills and profile are stored in the app and are never uploaded to a server.</p>
        <p style="font-size:13.5px;">Rate data is downloaded from HISU content files. No personal information is sent with it.</p>
        <p style="font-size:13.5px;">Rates and calculators are for information only. They are not financial advice. Check the product's own terms before you apply.</p>
        <p style="font-size:13.5px;">HISU may earn a commission when you open a product through a link in the app. It does not change what you pay.</p>
        <p class="note">HISU by Fixbit Studio</p>
      </div>
    `;
  }

  function aboutScreen() {
    const p = safe(() => window.FHStore.profile(), {}) || {};
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">About you</div></div>
      <div class="card">
        <div class="tool-field"><label>Name</label><input id="pfName" value="${esc(p.name || '')}" /></div>
        <div class="tool-field"><label>Age</label><input id="pfAge" type="number" value="${esc(p.age || '')}" /></div>
        <div class="tool-field"><label>Dependents</label><input id="pfDep" type="number" value="${esc(p.dependents || '')}" /></div>
        <div class="tool-field"><label>Monthly income</label><input id="pfIncome" type="number" value="${esc(p.income || '')}" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-saveprofile="1">Save</button>
      </div>
    `;
  }

  /* ---------------- SEARCH ---------------- */
  function searchScreen() {
    const q = (state.q || '').toLowerCase();
    const toolHits = q ? tools().filter((t) => (t.name || '').toLowerCase().includes(q) || (t.keywords || []).some((k) => String(k).toLowerCase().includes(q))).slice(0, 6) : [];
    const lessonHits = q ? lessons().filter((l) => (l.title || '').toLowerCase().includes(q) || (l.oneLine || '').toLowerCase().includes(q)).slice(0, 6) : [];
    const postHits = q ? posts().filter((p) => (p.title || '').toLowerCase().includes(q) || (p.intro || '').toLowerCase().includes(q)).slice(0, 4) : [];
    const rateHits = q ? cats().flatMap((c) => (c.rows || []).filter((r) => (r.name || '').toLowerCase().includes(q)).map((r) => ({ c, r }))).slice(0, 6) : [];

    return `
      <div class="search-wrap"><input class="search-input" id="searchInput" placeholder="Search tools, lessons, rates" value="${esc(state.q || '')}" /></div>
      ${!q ? '<div class="card"><div class="empty">Type a word - PPF, FD, tax, SBI.</div></div>' : ''}
      ${toolHits.length ? `<div class="sec-head"><span class="sec-title">Tools</span></div>${toolHits.map((t) => `<button class="row" data-tool="${esc(t.id)}"><span class="row-ic">${esc((t.shortLabel || t.name).slice(0, 2))}</span><span class="row-main"><span class="row-title">${esc(t.name)}</span></span><span class="row-arrow">›</span></button>`).join('')}` : ''}
      ${rateHits.length ? `<div class="sec-head"><span class="sec-title">Rates</span></div>${rateHits.map((x) => `<button class="row" data-cat="${esc(x.c.id)}"><span class="row-ic">${esc(x.c.name.slice(0, 2))}</span><span class="row-main"><span class="row-title">${esc(x.r.name)}</span><span class="row-sub">${esc(x.c.name)}</span></span><span class="row-arrow">›</span></button>`).join('')}` : ''}
      ${lessonHits.length ? `<div class="sec-head"><span class="sec-title">Lessons</span></div>${lessonHits.map((l) => `<button class="row" data-lesson="${esc(l.id)}"><span class="row-ic">📘</span><span class="row-main"><span class="row-title">${esc(l.title)}</span></span><span class="row-arrow">›</span></button>`).join('')}` : ''}
      ${postHits.length ? `<div class="sec-head"><span class="sec-title">Blog</span></div>${postHits.map((p) => `<button class="row" data-postid="${esc(p.id)}"><span class="row-ic">📰</span><span class="row-main"><span class="row-title">${esc(p.title)}</span></span><span class="row-arrow">›</span></button>`).join('')}` : ''}
    `;
  }

  function blogScreen() {
    const ps = posts();
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Blog</div></div>
      ${ps.length ? postBig(ps[0], 0) + ps.slice(1).map((p, i) => postRow(p, i + 1)).join('') : '<div class="card"><div class="empty">No posts yet.</div></div>'}
    `;
  }


  /* ---------------- MY MONEY SCREENS ---------------- */
  function holdingsScreen() {
    const list = safe(() => window.FHStore.instruments(), []) || [];
    const total = list.reduce((s, h) => { const r = safe(() => window.FHInstruments.compute(h), null); return s + (r ? (r.currentValue || 0) : 0); }, 0);
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Holdings</div></div>
      <p class="page-sub">${list.length} holdings · ${money(total)}</p>
      ${list.map((h) => {
        const r = safe(() => window.FHInstruments.compute(h), null) || {};
        return `<div class="row">
          <span class="row-ic">${esc((h.nickname || r.label || 'H').slice(0, 1).toUpperCase())}</span>
          <span class="row-main"><span class="row-title">${esc(h.nickname || (r.type && r.type.label) || 'Holding')}</span>
            <span class="row-sub">Invested ${money(r.invested || 0)} · Now ${money(r.currentValue || 0)}</span></span>
          <span class="more-val">${r.gain >= 0 ? '+' : ''}${money(r.gain || 0)}</span>
        </div>`;
      }).join('') || '<div class="card"><div class="empty">No holdings yet. Add your first FD, PPF or mutual fund.</div></div>'}
      <div class="card"><h2 style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:0 0 8px;">Add holding</h2>
        <div class="tool-field"><label>Type</label>
          <select id="hType">${['fd','rd','ppf','ssy','nsc','kvp','scss','mis','mutual-fund','stock','etf','gold','property'].map((x) => `<option value="${x}">${x.toUpperCase()}</option>`).join('')}</select></div>
        <div class="tool-field"><label>Name</label><input id="hName" placeholder="HDFC FD" /></div>
        <div class="tool-field"><label>Amount</label><input id="hAmt" type="number" inputmode="numeric" placeholder="100000" /></div>
        <div class="tool-field"><label>Rate (% p.a.)</label><input id="hRate" type="number" step="0.05" placeholder="7.25" /></div>
        <div class="tool-field"><label>Tenure (years)</label><input id="hTen" type="number" step="1" placeholder="3" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-addholding="1">Add</button>
      </div>`;
  }

  function goalsScreen() {
    const list = safe(() => window.FHStore.goals(), []) || [];
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Goals</div></div>
      <p class="page-sub">${list.length} goals</p>
      ${list.map((g) => {
        const pct = g.target ? Math.min(100, Math.round(((g.saved || 0) / g.target) * 100)) : 0;
        return `<div class="row">
          <span class="row-ic">🎯</span>
          <span class="row-main"><span class="row-title">${esc(g.name || 'Goal')}</span>
            <span class="row-sub">${money(g.saved || 0)} of ${money(g.target || 0)}</span>
            <div class="progress"><i style="width:${pct}%"></i></div></span>
          <span class="more-val">${pct}%</span>
        </div>`;
      }).join('') || '<div class="card"><div class="empty">No goals yet.</div></div>'}
      <div class="card">
        <div class="tool-field"><label>Goal name</label><input id="gName" placeholder="Emergency fund" /></div>
        <div class="tool-field"><label>Target amount</label><input id="gTarget" type="number" inputmode="numeric" /></div>
        <div class="tool-field"><label>Saved so far</label><input id="gSaved" type="number" inputmode="numeric" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-addgoal="1">Add goal</button>
      </div>`;
  }

  function loansScreen() {
    const list = safe(() => window.FHStore.liabilities(), []) || [];
    const emi = list.reduce((s, l) => s + (Number(l.emi) || 0), 0);
    const out = list.reduce((s, l) => s + (Number(l.outstanding) || 0), 0);
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Loans</div></div>
      <p class="page-sub">${list.length} loans · EMI ${money(emi)} · Outstanding ${money(out)}</p>
      ${list.map((l) => `<div class="row">
        <span class="row-ic">🏦</span>
        <span class="row-main"><span class="row-title">${esc(l.name || 'Loan')}</span>
          <span class="row-sub">${esc(l.rate || 0)}% · EMI ${money(l.emi || 0)}</span></span>
        <span class="more-val">${money(l.outstanding || 0)}</span>
      </div>`).join('') || '<div class="card"><div class="empty">No loans added.</div></div>'}
      <div class="card">
        <div class="tool-field"><label>Loan name</label><input id="lName" placeholder="Home loan" /></div>
        <div class="tool-field"><label>Outstanding</label><input id="lOut" type="number" inputmode="numeric" /></div>
        <div class="tool-field"><label>EMI</label><input id="lEmi" type="number" inputmode="numeric" /></div>
        <div class="tool-field"><label>Rate (% p.a.)</label><input id="lRate" type="number" step="0.05" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-addloan="1">Add loan</button>
      </div>`;
  }

  function budgetScreen() {
    const lines = safe(() => window.FHStore.lines(), []) || [];
    const income = lines.filter((l) => l.kind === 'income').reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const expense = lines.filter((l) => l.kind !== 'income').reduce((s, l) => s + (Number(l.amount) || 0), 0);
    const rate = income ? Math.round(((income - expense) / income) * 100) : 0;
    return `
      <div class="tool-head"><button class="back" data-back="1">‹</button><div class="tool-title">Budget</div></div>
      <div class="card">
        <div class="metrics">
          <div class="metric"><div class="l">Income</div><div class="v">${money(income)}</div></div>
          <div class="metric"><div class="l">Spending</div><div class="v">${money(expense)}</div></div>
          <div class="metric"><div class="l">Savings rate</div><div class="v">${rate}%</div></div>
          <div class="metric"><div class="l">Left</div><div class="v">${money(income - expense)}</div></div>
        </div>
      </div>
      <div class="card"><h2 style="font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:0 0 8px;">Add line</h2>
        <div class="tool-field"><label>Name</label><input id="bName" placeholder="Rent" /></div>
        <div class="tool-field"><label>Type</label><select id="bKind"><option value="expense">Expense</option><option value="income">Income</option></select></div>
        <div class="tool-field"><label>Amount</label><input id="bAmt" type="number" inputmode="numeric" /></div>
        <button class="apply" style="width:100%;margin-top:6px;" data-addline="1">Add</button>
      </div>`;
  }

  /* ---------------- render ---------------- */
  function screen() {
    if (state.page === 'profile') return profile();
    if (state.page === 'learning') return learning();
    if (state.page === 'lesson') return lessonPage();
    if (state.page === 'blog') return blogScreen();
    if (state.page === 'post') return postPage();
    if (state.page === 'saved') return savedScreen();
    if (state.page === 'settings') return settingsScreen();
    if (state.page === 'privacy') return privacyScreen();
    if (state.page === 'about') return aboutScreen();
    if (state.page === 'search') return searchScreen();
    if (state.page === 'tool') return toolScreen();
    if (state.page === 'holdings') return holdingsScreen();
    if (state.page === 'goals') return goalsScreen();
    if (state.page === 'loans') return loansScreen();
    if (state.page === 'budget') return budgetScreen();

    if (state.tab === 'rates') return rates();
    if (state.tab === 'tools') return toolsScreen();
    if (state.tab === 'bills') return billsScreen();
    return home();
  }

  function render() {
    const el = view();
    el.innerHTML = screen();
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === state.tab && !state.page));
    wire();
    if (state.page === 'tool') runTool();
  }

  function wire() {
    const el = view();

    el.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => { state.page = 'tool'; state.toolId = b.dataset.tool; render(); }));
    el.querySelectorAll('[data-lesson]').forEach((b) => b.addEventListener('click', () => { state.page = 'lesson'; state.lessonId = b.dataset.lesson; render(); }));
    el.querySelectorAll('[data-post]').forEach((b) => b.addEventListener('click', () => { state.page = 'post'; state.postId = posts()[Number(b.dataset.post)].id; render(); }));
    el.querySelectorAll('[data-postid]').forEach((b) => b.addEventListener('click', () => { state.page = 'post'; state.postId = b.dataset.postid; render(); }));
    el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => {
      const go = b.dataset.go;
      if (go === 'tools') { state.page = null; state.tab = 'tools'; }
      else if (go === 'bills') { state.page = null; state.tab = 'bills'; }
      else if (go === 'blog' || go === 'learning' || go === 'saved' || go === 'settings' || go === 'privacy' || go === 'about'
        || go === 'holdings' || go === 'goals' || go === 'loans' || go === 'budget') state.page = go;
      else { toast('Coming soon'); return; }
      render();
    }));
    el.querySelectorAll('[data-back]').forEach((b) => b.addEventListener('click', () => { state.page = null; render(); }));
    el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.rateCat = b.dataset.cat; state.page = null; state.tab = 'rates'; render(); }));
    el.querySelectorAll('[data-detail]').forEach((b) => b.addEventListener('click', () => toast('Details coming soon')));
    el.querySelectorAll('[data-apply]').forEach((b) => b.addEventListener('click', () => toast('Partner link not connected yet')));
    el.querySelectorAll('[data-news]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.news) window.open(b.dataset.news, '_blank'); }));

    const amt = el.querySelector('#rateAmount');
    if (amt) amt.addEventListener('change', () => { state.amount = Number(amt.value) || 0; render(); });
    const ten = el.querySelector('#rateTenure');
    if (ten) ten.addEventListener('change', () => { state.tenure = Number(ten.value) || 1; render(); });

    const ts = el.querySelector('#toolSearch');
    if (ts) ts.addEventListener('input', () => { state.toolQuery = ts.value; const v = el.querySelector('#view'); render(); const n = document.getElementById('toolSearch'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } });
    const ss = el.querySelector('#searchInput');
    if (ss) { ss.addEventListener('input', () => { state.q = ss.value; render(); const n = document.getElementById('searchInput'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }

    el.querySelectorAll('[data-field]').forEach((f) => f.addEventListener('input', runTool));

    const sp = el.querySelector('[data-saveprofile]');
    if (sp) sp.addEventListener('click', () => {
      const val = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      safe(() => window.FHStore.setProfile({ name: val('pfName'), age: Number(val('pfAge')) || 0, dependents: Number(val('pfDep')) || 0, income: Number(val('pfIncome')) || 0 }));
      toast('Saved');
      state.page = 'profile';
      render();
    });

    const ex = el.querySelector('[data-export]');
    if (ex) ex.addEventListener('click', async () => {
      const json = safe(() => window.FHStore.exportAll(), '{}');
      const blob = new Blob([json], { type: 'application/json' });
      const name = 'hisu-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      if (window.FHSaveFile) { const r = await window.FHSaveFile.save(name, blob); toast(r && r.ok ? 'Backup ready' : 'Could not save'); }
      else toast('Export not available');
    });

    const ab = el.querySelector('[data-addbill]');
    if (ab) ab.addEventListener('click', () => {
      const v = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      const list = safe(() => window.FHStore.bills(), []) || [];
      list.push({ id: 'b' + Date.now(), title: v('billName') || 'Bill', amount: Number(v('billAmt')) || 0, due: v('billDate'), kind: 'bill' });
      safe(() => window.FHStore.saveBills(list));
      toast('Bill added'); render();
    });

    const dk = el.querySelector('[data-dark]');
    if (dk) dk.addEventListener('click', () => {
      const on = document.documentElement.getAttribute('data-theme') === 'dark';
      const next = on ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      safe(() => window.FHStore.setTheme(next));
      toast(next === 'dark' ? 'Dark mode on' : 'Dark mode off');
      render();
    });

    const ah = el.querySelector('[data-addholding]');
    if (ah) ah.addEventListener('click', () => {
      const v = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      safe(() => window.FHStore.saveInstrument({
        type: v('hType'), nickname: v('hName') || v('hType').toUpperCase(),
        amount: Number(v('hAmt')) || 0, rate: Number(v('hRate')) || 0,
        tenureYears: Number(v('hTen')) || 1, startDate: new Date().toISOString().slice(0, 10)
      }));
      toast('Holding added'); render();
    });

    const ag = el.querySelector('[data-addgoal]');
    if (ag) ag.addEventListener('click', () => {
      const v = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      safe(() => window.FHStore.saveGoal({ id: 'g' + Date.now(), name: v('gName') || 'Goal', target: Number(v('gTarget')) || 0, saved: Number(v('gSaved')) || 0 }));
      toast('Goal added'); render();
    });

    const al = el.querySelector('[data-addloan]');
    if (al) al.addEventListener('click', () => {
      const v = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      safe(() => window.FHStore.saveLiability({ id: 'l' + Date.now(), name: v('lName') || 'Loan', outstanding: Number(v('lOut')) || 0, emi: Number(v('lEmi')) || 0, rate: Number(v('lRate')) || 0 }));
      toast('Loan added'); render();
    });

    const abl = el.querySelector('[data-addline]');
    if (abl) abl.addEventListener('click', () => {
      const v = (id) => { const x = document.getElementById(id); return x ? x.value : ''; };
      const lines = safe(() => window.FHStore.lines(), []) || [];
      lines.push({ id: 'b' + Date.now(), name: v('bName') || 'Line', kind: v('bKind'), amount: Number(v('bAmt')) || 0 });
      safe(() => window.FHStore.setLines(lines));
      toast('Added'); render();
    });

    const cl = el.querySelector('[data-clear]');
    if (cl) cl.addEventListener('click', () => {
      if (!confirm('Clear all saved data on this phone?')) return;
      safe(() => window.FHStore.clearAll());
      toast('Data cleared');
      render();
    });
  }

  /* ---------------- start ---------------- */
  function start() {
    safe(() => {
      const th = window.FHStore.theme ? window.FHStore.theme() : 'light';
      document.documentElement.setAttribute('data-theme', th === 'dark' ? 'dark' : 'light');
    });
    document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.tab; state.page = null; render(); }));
    document.getElementById('profileBtn').addEventListener('click', () => { state.page = 'profile'; render(); });
    document.getElementById('searchBtn').addEventListener('click', () => { state.page = 'search'; render(); });
    document.getElementById('bellBtn').addEventListener('click', () => { toast('No new notifications'); });
    const name = safe(() => (window.FHStore.profile() || {}).name, '');
    const av = document.getElementById('avatarInitial');
    if (av) av.textContent = (name || 'M').slice(0, 1).toUpperCase();
    render();
  }

  return { start, render, state };
})();

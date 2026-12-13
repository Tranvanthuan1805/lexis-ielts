'use strict';

/* =========================================================
   Lexis IELTS — Application script
   1. Config & utilities
   2. Storage
   3. Learning analytics
   4. UI primitives (toast, modal, confirm)
   5. Shared components (charts, question engine, timers, media)
   6. Views
   7. Router & bootstrap
   ========================================================= */

/* ---------------------------------------------------------
   1. CONFIG & UTILITIES
   --------------------------------------------------------- */
const CONFIG = {
  STORAGE_KEY: 'lexis-ielts:v1',
  /*
   * Chấm điểm AI cho Writing (tùy chọn). Để trống = tắt.
   * Điền URL backend của bạn, ví dụ: 'https://api.your-domain.com/ielts/writing-feedback'
   * Backend nhận POST JSON và trả JSON theo hợp đồng mô tả trong README.md.
   * KHÔNG đặt API key của nhà cung cấp AI trong file này.
   */
  AI_ENDPOINT: '',
  TRACK_INTERVAL_MS: 15000,
};

const SKILLS = {
  listening: { label: 'Listening', icon: 'headphones', route: '#/listening' },
  speaking: { label: 'Speaking', icon: 'mic', route: '#/speaking' },
  reading: { label: 'Reading', icon: 'book-open', route: '#/reading' },
  writing: { label: 'Writing', icon: 'pen-line', route: '#/writing' },
};
const LEVELS = {
  basic: 'Cơ bản · 4.0–5.5',
  intermediate: 'Trung cấp · 5.5–6.5',
  advanced: 'Nâng cao · 6.5+',
};
const LETTERS = 'ABCDEFGHIJ'.split('');
const TF_OPTIONS = { tfng: ['TRUE', 'FALSE', 'NOT GIVEN'], ynng: ['YES', 'NO', 'NOT GIVEN'] };
const BAND_OPTIONS = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
const icon = (name, cls = '') => `<i data-lucide="${name}" class="icon ${cls}" aria-hidden="true"></i>`;
const pad = (n) => String(n).padStart(2, '0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const roundHalf = (x) => Math.round(x * 2) / 2;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function refreshIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}
function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const fmtClock = (sec) => `${pad(Math.floor(sec / 60))}:${pad(Math.floor(sec % 60))}`;
const fmtDate = (iso) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const fmtDateTime = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
const fmtNowTime = () => new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
function fmtMinutes(min) {
  const m = Math.round(min);
  if (m < 60) return `${m} phút`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} giờ ${m % 60} phút` : `${h} giờ`;
}
function fmtBand(b) { return b == null ? '—' : Number(b).toFixed(1); }

/* ---------------------------------------------------------
   2. STORAGE
   --------------------------------------------------------- */
const DEFAULT_STATE = () => ({
  version: 1,
  profile: { name: '', targetBand: 7, examDate: '', weeklyGoal: 300 },
  activity: {},
  attempts: [],
  progress: { listening: {}, reading: {}, writing: {}, speaking: {} },
  lastSession: null,
  vocab: { learned: {} },
  schedule: [],
});

function mergeDeep(base, extra) {
  Object.keys(extra || {}).forEach((key) => {
    const value = extra[key];
    const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
    base[key] = isObj(value) && isObj(base[key]) ? mergeDeep(base[key], value) : value;
  });
  return base;
}

const Store = {
  state: DEFAULT_STATE(),
  available: true,
  load() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      this.state = mergeDeep(DEFAULT_STATE(), raw ? JSON.parse(raw) : {});
    } catch (err) {
      console.warn('Không đọc được LocalStorage:', err);
      this.available = false;
      this.state = DEFAULT_STATE();
    }
  },
  save() {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(this.state));
      return true;
    } catch (err) {
      if (this.available) toast('Không thể lưu dữ liệu vào trình duyệt. Kiểm tra chế độ ẩn danh hoặc dung lượng lưu trữ.', 'error');
      this.available = false;
      return false;
    }
  },
  reset() {
    this.state = DEFAULT_STATE();
    this.save();
  },
};
const S = () => Store.state;

/* ---------------------------------------------------------
   3. LEARNING ANALYTICS
   --------------------------------------------------------- */
function logMinutes(skill, minutes) {
  const key = dateKey();
  const day = S().activity[key] || (S().activity[key] = {});
  day[skill] = Math.round(((day[skill] || 0) + minutes) * 100) / 100;
  Store.save();
  updateChrome();
}

const Tracker = {
  timer: null,
  start(skill) {
    this.stop();
    this.timer = setInterval(() => {
      if (document.visibilityState === 'visible') logMinutes(skill, CONFIG.TRACK_INTERVAL_MS / 60000);
    }, CONFIG.TRACK_INTERVAL_MS);
  },
  stop() { clearInterval(this.timer); this.timer = null; },
};

function dayTotal(key) {
  const d = S().activity[key];
  return d ? Object.values(d).reduce((a, b) => a + b, 0) : 0;
}
function isActiveDay(key) {
  return dayTotal(key) > 0 || S().attempts.some((a) => dateKey(new Date(a.date)) === key);
}
function getStreak() {
  let d = new Date();
  if (!isActiveDay(dateKey(d))) d = addDays(d, -1);
  let streak = 0;
  while (isActiveDay(dateKey(d)) && streak < 3650) { streak += 1; d = addDays(d, -1); }
  return streak;
}
function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = addDays(new Date(), -i);
    out.push({ date: d, key: dateKey(d), min: dayTotal(dateKey(d)) });
  }
  return out;
}
const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

function skillMinutes(skill) {
  return Object.values(S().activity).reduce((sum, d) => sum + (d[skill] || 0), 0);
}
function totalMinutes() {
  return Object.keys(S().activity).reduce((sum, k) => sum + dayTotal(k), 0);
}
function skillBand(skill) {
  const list = S().attempts.filter((a) => a.skill === skill && a.band != null);
  if (!list.length) return null;
  const recent = list.slice(-3);
  return roundHalf(recent.reduce((s, a) => s + a.band, 0) / recent.length);
}
function overallBand() {
  const bands = Object.keys(SKILLS).map(skillBand).filter((b) => b != null);
  if (!bands.length) return null;
  return roundHalf(bands.reduce((a, b) => a + b, 0) / bands.length);
}
/* Quy đổi tỷ lệ đúng sang band ước tính (dựa trên bảng quy đổi 40 câu phổ biến). */
function bandFromRatio(r) {
  const table = [[0.975, 9], [0.925, 8.5], [0.875, 8], [0.8, 7.5], [0.75, 7], [0.65, 6.5], [0.575, 6], [0.475, 5.5], [0.4, 5], [0.325, 4.5], [0.25, 4], [0.15, 3.5]];
  const hit = table.find(([min]) => r >= min);
  return hit ? hit[1] : 3;
}
function recordAttempt(attempt) {
  const entry = { id: uid(), date: new Date().toISOString(), ...attempt };
  S().attempts.push(entry);
  Store.save();
  updateChrome();
  return entry;
}
function setLastSession(skill, id, title, route) {
  S().lastSession = { skill, id, title, route, at: new Date().toISOString() };
  Store.save();
}
function bestAttempt(skill, refId) {
  const list = S().attempts.filter((a) => a.skill === skill && a.refId === refId && a.total);
  if (!list.length) return null;
  return list.reduce((best, a) => (a.score / a.total > best.score / best.total ? a : best));
}

/* ---------------------------------------------------------
   4. UI PRIMITIVES
   --------------------------------------------------------- */
function toast(message, type = 'info') {
  const root = $('#toast-root');
  if (!root) return;
  const el = document.createElement('div');
  const iconName = { success: 'circle-check', error: 'circle-alert', warning: 'triangle-alert', info: 'info' }[type] || 'info';
  el.className = `toast toast-${type}`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.innerHTML = `${icon(iconName)}<span>${esc(message)}</span>`;
  root.appendChild(el);
  refreshIcons();
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); }, 3400);
}

function openModal({ title, body, footer = '', wide = false, onMount, onClose }) {
  const root = $('#modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.innerHTML = `
    <div class="modal ${wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-header">
        <h2 id="modal-title">${esc(title)}</h2>
        <button class="icon-btn" type="button" data-close aria-label="Đóng">${icon('x')}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
    </div>`;
  root.appendChild(wrap);
  const previousFocus = document.activeElement;
  let closed = false;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  function close() {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    wrap.classList.remove('show');
    setTimeout(() => wrap.remove(), 180);
    if (onClose) onClose();
    if (previousFocus && previousFocus.focus) previousFocus.focus();
  }
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) close(); });
  refreshIcons();
  requestAnimationFrame(() => wrap.classList.add('show'));
  if (onMount) onMount(wrap, close);
  const first = wrap.querySelector('.modal-body input, .modal-body select, .modal-body textarea, .modal-footer .btn-primary, .modal-footer .btn-danger');
  if (first) first.focus();
  return { el: wrap, close };
}

function confirmDialog({ title, message, confirmText = 'Xác nhận', danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => { if (!settled) { settled = true; resolve(v); } };
    openModal({
      title,
      body: `<p class="modal-text">${esc(message)}</p>`,
      footer: `<button class="btn btn-ghost" type="button" data-close>Hủy</button>
               <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>${esc(confirmText)}</button>`,
      onMount: (el, close) => {
        $('[data-confirm]', el).addEventListener('click', () => { finish(true); close(); });
      },
      onClose: () => finish(false),
    });
  });
}

function emptyState(iconName, title, text, action = '') {
  return `<div class="empty-state">
    <div class="empty-icon">${icon(iconName)}</div>
    <p class="empty-title">${esc(title)}</p>
    <p class="empty-text">${esc(text)}</p>
    ${action}
  </div>`;
}
function backLink(href, label) {
  return `<a class="back-link" href="${href}">${icon('arrow-left')}<span>${esc(label)}</span></a>`;
}
function bandSelect(name, value, placeholder = 'Chọn band') {
  return `<select class="select" name="${name}" aria-label="${esc(placeholder)}">
    <option value="">${esc(placeholder)}</option>
    ${BAND_OPTIONS.map((b) => `<option value="${b}" ${Number(value) === b ? 'selected' : ''}>${b.toFixed(1)}</option>`).join('')}
  </select>`;
}

function openSettings() {
  const p = S().profile;
  openModal({
    title: 'Mục tiêu học tập',
    body: `<form id="settings-form" class="form-grid" novalidate>
      <label class="field"><span>Tên hiển thị</span><input class="input" name="name" maxlength="40" value="${esc(p.name)}" placeholder="Ví dụ: Thuần"></label>
      <label class="field"><span>Band mục tiêu</span>${bandSelect('targetBand', p.targetBand)}</label>
      <label class="field"><span>Ngày thi dự kiến</span><input class="input" type="date" name="examDate" value="${esc(p.examDate)}"></label>
      <label class="field"><span>Mục tiêu thời gian mỗi tuần (phút)</span><input class="input" type="number" name="weeklyGoal" min="30" max="3000" step="30" value="${esc(p.weeklyGoal)}"></label>
    </form>`,
    footer: `<button class="btn btn-ghost" type="button" data-close>Hủy</button>
             <button class="btn btn-primary" type="button" data-save>${icon('save')}Lưu thay đổi</button>`,
    onMount: (el, close) => {
      $('[data-save]', el).addEventListener('click', () => {
        const f = new FormData($('#settings-form', el));
        const target = Number(f.get('targetBand'));
        const goal = Number(f.get('weeklyGoal'));
        if (!target) { toast('Vui lòng chọn band mục tiêu.', 'warning'); return; }
        if (!goal || goal < 30) { toast('Mục tiêu thời gian tối thiểu là 30 phút/tuần.', 'warning'); return; }
        Object.assign(S().profile, {
          name: String(f.get('name') || '').trim(),
          targetBand: target,
          examDate: String(f.get('examDate') || ''),
          weeklyGoal: goal,
        });
        Store.save();
        close();
        toast('Đã cập nhật mục tiêu học tập.', 'success');
        render();
      });
    },
  });
}

/* ---------------------------------------------------------
   5. SHARED COMPONENTS
   --------------------------------------------------------- */

/* ----- Charts (SVG thuần, không phụ thuộc thư viện) ----- */
const CHART_COLORS = ['#1E3A5F', '#4F7CAC', '#6E9E86', '#C29B62'];
function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  return (Math.ceil((v / p) * 2) / 2) * p;
}
function promptChart(chart) {
  const W = 560; const H = 300;
  const m = { t: 16, r: 16, b: 36, l: 44 };
  const iw = W - m.l - m.r; const ih = H - m.t - m.b;
  const max = chart.max || niceMax(Math.max(...chart.series.flatMap((s) => s.values)));
  const n = chart.categories.length;
  const y = (v) => m.t + ih - (v / max) * ih;
  let grid = '';
  for (let i = 0; i <= 5; i += 1) {
    const v = (max / 5) * i;
    grid += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="#E7EAF0"/>
      <text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="#6B7A8C">${Math.round(v * 10) / 10}</text>`;
  }
  let marks = '';
  let xLabels = '';
  if (chart.type === 'line') {
    const x = (i) => m.l + (iw / (n - 1)) * i;
    chart.series.forEach((s, si) => {
      const pts = s.values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
      marks += `<polyline points="${pts}" fill="none" stroke="${CHART_COLORS[si]}" stroke-width="2.5" stroke-linejoin="round"/>`;
      marks += s.values.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="${CHART_COLORS[si]}" stroke-width="2"><title>${esc(s.name)} ${chart.categories[i]}: ${v}${chart.unit === '%' ? '%' : ''}</title></circle>`).join('');
    });
    xLabels = chart.categories.map((c, i) => `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#6B7A8C">${esc(c)}</text>`).join('');
  } else {
    const gw = iw / n;
    const bw = (gw * 0.72) / chart.series.length;
    chart.categories.forEach((c, ci) => {
      const gx = m.l + gw * ci + gw * 0.14;
      chart.series.forEach((s, si) => {
        const v = s.values[ci];
        marks += `<rect x="${gx + bw * si}" y="${y(v)}" width="${bw - 2}" height="${m.t + ih - y(v)}" rx="2" fill="${CHART_COLORS[si]}"><title>${esc(s.name)} (${esc(c)}): ${v} ${esc(chart.unit)}</title></rect>`;
      });
      xLabels += `<text x="${m.l + gw * ci + gw / 2}" y="${H - 12}" text-anchor="middle" font-size="11" fill="#6B7A8C">${esc(c)}</text>`;
    });
  }
  const legend = chart.series.map((s, si) => `<span class="legend-item"><span class="legend-swatch" style="background:${CHART_COLORS[si]}"></span>${esc(s.name)}</span>`).join('');
  return `<figure class="prompt-chart">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ đề bài">${grid}${marks}${xLabels}
      <text x="12" y="${m.t + 4}" font-size="11" fill="#6B7A8C">${esc(chart.unit)}</text></svg>
    <figcaption class="legend">${legend}</figcaption>
  </figure>`;
}

function barChart(items, { max, format = (v) => v } = {}) {
  const top = max || Math.max(1, ...items.map((i) => i.value));
  return `<div class="bar-chart">${items.map((it) => `
    <div class="bar-col" title="${esc(it.label)}: ${esc(format(it.value))}">
      <span class="bar-value">${it.value > 0 ? esc(format(it.value)) : ''}</span>
      <div class="bar-track"><div class="bar-fill ${it.active ? 'is-active' : ''}" style="height:${it.value > 0 ? Math.max(4, (it.value / top) * 100) : 0}%"></div></div>
      <span class="bar-label ${it.active ? 'is-active' : ''}">${esc(it.label)}</span>
    </div>`).join('')}</div>`;
}

function skillProgressRows() {
  const target = S().profile.targetBand;
  return Object.entries(SKILLS).map(([key, s]) => {
    const band = skillBand(key);
    const count = S().attempts.filter((a) => a.skill === key && a.band != null).length;
    const auto = key === 'listening' || key === 'reading';
    const note = band == null ? 'Chưa có dữ liệu'
      : auto ? `Ước tính từ ${Math.min(count, 3)} bài gần nhất` : 'Theo tự đánh giá';
    return `<div class="skill-row">
      <div class="skill-row-head">
        <span class="skill-name"><span class="skill-dot" style="--c:var(--c-${key})"></span>${s.label}</span>
        <span class="skill-band"><strong>${fmtBand(band)}</strong><span class="muted"> / ${fmtBand(target)}</span></span>
      </div>
      <div class="band-track" role="img" aria-label="${s.label}: ${fmtBand(band)} trên mục tiêu ${fmtBand(target)}">
        <div class="band-fill" style="width:${band ? (band / 9) * 100 : 0}%;background:var(--c-${key})"></div>
        <span class="band-target" style="left:${(target / 9) * 100}%"></span>
      </div>
      <p class="skill-note">${note}</p>
    </div>`;
  }).join('');
}

/* ----- Question engine (Listening & Reading) ----- */
function prepareGroups(groups) {
  let n = 0;
  return groups.map((g, gi) => ({
    ...g,
    items: g.items.map((it, ii) => { n += 1; return { ...it, qid: `q${gi}_${ii}`, num: n }; }),
  }));
}
const allItems = (groups) => groups.flatMap((g) => g.items);
function normalizeAnswer(v) {
  return String(v ?? '').toLowerCase().replace(/[’`]/g, "'").replace(/[.,;:!?"£]/g, '').replace(/\s+/g, ' ').trim();
}
function gradeGroups(groups, answers) {
  const res = {};
  let score = 0;
  allItems(groups).forEach((it) => {
    const user = answers[it.qid] || '';
    const accepted = [].concat(it.answer).map(normalizeAnswer);
    const correct = user !== '' && accepted.includes(normalizeAnswer(user));
    if (correct) score += 1;
    res[it.qid] = { correct, user };
  });
  return { res, score, total: allItems(groups).length };
}
function answerLabel(g, it) {
  const a = Array.isArray(it.answer) ? it.answer[0] : it.answer;
  if (g.type === 'mc') return `${a}. ${it.options[LETTERS.indexOf(a)]}`;
  if (g.type === 'match') { const o = g.options.find(([k]) => k === a); return o ? `${o[0]}. ${o[1]}` : a; }
  return a;
}
function feedbackBlock(g, it, result) {
  if (!result) return '';
  const r = result[it.qid];
  return `<div class="q-feedback ${r.correct ? 'is-correct' : 'is-wrong'}">
    ${icon(r.correct ? 'circle-check' : 'circle-x')}
    <div>
      <p><strong>${r.correct ? 'Chính xác' : r.user ? 'Chưa đúng' : 'Chưa trả lời'}</strong> · Đáp án: <b>${esc(answerLabel(g, it))}</b>${!r.correct && r.user ? ` · Bạn chọn: ${esc(r.user)}` : ''}</p>
      ${it.explain ? `<p class="q-explain">${esc(it.explain)}</p>` : ''}
    </div>
  </div>`;
}
function stateClass(it, result) {
  if (!result) return '';
  return result[it.qid].correct ? 'is-correct' : 'is-wrong';
}
function gapInput(it, answers, result) {
  return `<span class="gap-wrap" id="item-${it.qid}"><span class="gap-num">${it.num}</span><input class="gap-input ${stateClass(it, result)}" type="text" data-qid="${it.qid}" value="${esc(answers[it.qid] || '')}" aria-label="Câu ${it.num}" autocomplete="off" spellcheck="false" ${result ? 'disabled' : ''}></span>`;
}
function choiceItem(g, it, options, answers, result) {
  const user = answers[it.qid];
  const correctVal = Array.isArray(it.answer) ? it.answer[0] : it.answer;
  return `<div class="q-item" id="item-${it.qid}">
    <span class="q-num">${it.num}</span>
    <div class="q-body">
      <p class="q-text">${esc(it.q)}</p>
      <div class="options">${options.map((o) => {
        let cls = '';
        if (result && o.value === correctVal) cls = 'is-answer';
        else if (result && o.value === user) cls = 'is-wrong';
        return `<label class="option ${cls}">
          <input type="radio" name="${it.qid}" value="${esc(o.value)}" data-qid="${it.qid}" ${user === o.value ? 'checked' : ''} ${result ? 'disabled' : ''}>
          ${o.key ? `<span class="option-key">${esc(o.key)}</span>` : ''}<span class="option-label">${esc(o.label)}</span>
        </label>`;
      }).join('')}</div>
      ${feedbackBlock(g, it, result)}
    </div>
  </div>`;
}

function selectItem(g, it, choices, answers, result) {
  const user = answers[it.qid] || '';
  return `<div class="q-item" id="item-${it.qid}">
    <span class="q-num">${it.num}</span>
    <div class="q-body">
      <div class="match-row">
        <p class="q-text">${esc(it.q)}</p>
        <select class="select select-sm ${stateClass(it, result)}" data-qid="${it.qid}" aria-label="Câu ${it.num}" ${result ? 'disabled' : ''}>
          <option value="">Chọn</option>
          ${choices.map((c) => `<option value="${esc(c)}" ${user === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
        </select>
      </div>
      ${feedbackBlock(g, it, result)}
    </div>
  </div>`;
}

function renderGroup(g, answers, result) {
  const first = g.items[0].num;
  const last = g.items[g.items.length - 1].num;
  let body = '';
  switch (g.type) {
    case 'gap':
      body = g.items.map((it) => {
        const parts = it.q.split('___');
        const field = gapInput(it, answers, result);
        const text = parts.length > 1 ? `${esc(parts[0])}${field}${esc(parts.slice(1).join('___'))}` : `${esc(it.q)} ${field}`;
        return `<div class="q-item q-gap"><div class="q-body"><p class="q-text">${text}</p>${feedbackBlock(g, it, result)}</div></div>`;
      }).join('');
      break;
    case 'summary': {
      let html = esc(g.text);
      g.items.forEach((it, ii) => { html = html.replace(`[[${ii}]]`, gapInput(it, answers, result)); });
      body = `<div class="summary-box">${g.title ? `<h4>${esc(g.title)}</h4>` : ''}<p>${html}</p></div>
        ${result ? g.items.map((it) => `<div class="q-item"><span class="q-num">${it.num}</span><div class="q-body">${feedbackBlock(g, it, result)}</div></div>`).join('') : ''}`;
      break;
    }
    case 'mc':
      body = g.items.map((it) => choiceItem(g, it, it.options.map((label, i) => ({ value: LETTERS[i], key: LETTERS[i], label })), answers, result)).join('');
      break;
    case 'tfng':
    case 'ynng':
      body = g.items.map((it) => choiceItem(g, it, TF_OPTIONS[g.type].map((v) => ({ value: v, label: v })), answers, result)).join('');
      break;
    case 'match':
      body = `<div class="option-box"><p class="option-box-title">${esc(g.optionsTitle || 'Lựa chọn')}</p>
        <ul>${g.options.map(([k, l]) => `<li><b>${esc(k)}</b><span>${esc(l)}</span></li>`).join('')}</ul></div>
        ${g.items.map((it) => selectItem(g, it, g.options.map(([k]) => k), answers, result)).join('')}`;
      break;
    case 'map':
      body = `<div class="map-figure">${g.map}</div>${g.items.map((it) => selectItem(g, it, g.letters, answers, result)).join('')}`;
      break;
    default:
      body = '';
  }
  return `<section class="q-group">
    <header class="q-group-head">
      <h3>Questions ${first}${last > first ? `–${last}` : ''}</h3>
      ${g.instruction ? `<p class="q-instruction">${esc(g.instruction)}</p>` : ''}
    </header>
    ${body}
  </section>`;
}
const renderQuestions = (groups, answers, result) => groups.map((g) => renderGroup(g, answers, result)).join('');

function answerNav(groups, answers, result) {
  return allItems(groups).map((it) => {
    let cls = answers[it.qid] ? 'is-answered' : '';
    if (result) cls = result[it.qid].correct ? 'is-correct' : 'is-wrong';
    return `<button type="button" class="nav-num ${cls}" data-jump="${it.qid}" aria-label="Đi tới câu ${it.num}">${it.num}</button>`;
  }).join('');
}
function bindAnswerInputs(container, answers, onChange) {
  const handler = (e) => {
    const t = e.target;
    if (!t.dataset || !t.dataset.qid) return;
    if (t.type === 'radio' && !t.checked) return;
    answers[t.dataset.qid] = t.value.trim() === '' ? '' : t.value;
    if (!answers[t.dataset.qid]) delete answers[t.dataset.qid];
    onChange(t.dataset.qid);
  };
  container.addEventListener('input', handler);
  container.addEventListener('change', handler);
}
function resultSummary(score, total, band, extraActions = '') {
  const pct = Math.round((score / total) * 100);
  return `<div class="result-card">
    <div class="result-score">
      <div class="score-ring" style="--p:${pct}"><span>${score}/${total}</span></div>
      <div>
        <p class="eyebrow">Kết quả bài làm</p>
        <h3>${pct}% câu trả lời đúng</h3>
        <p class="muted">Band ước tính: <strong>${fmtBand(band)}</strong> · quy đổi theo tỷ lệ đúng, chỉ mang tính tham khảo vì bài luyện ngắn hơn đề thi thật (40 câu).</p>
      </div>
    </div>
    <div class="result-actions">${extraActions}</div>
  </div>`;
}

/* ----- Countdown timer ----- */
class Countdown {
  constructor(seconds, { onTick, onEnd } = {}) {
    this.remaining = seconds;
    this.onTick = onTick;
    this.onEnd = onEnd;
    this.id = null;
  }
  get running() { return this.id !== null; }
  start() {
    if (this.running || this.remaining <= 0) return;
    this.last = Date.now();
    this.id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - this.last) / 1000);
      if (elapsed < 1) return;
      this.last += elapsed * 1000;
      this.remaining = Math.max(0, this.remaining - elapsed);
      if (this.onTick) this.onTick(this.remaining);
      if (this.remaining <= 0) { this.pause(); if (this.onEnd) this.onEnd(); }
    }, 250);
    if (this.onTick) this.onTick(this.remaining);
  }
  pause() { clearInterval(this.id); this.id = null; if (this.onTick) this.onTick(this.remaining); }
  set(seconds) { this.pause(); this.remaining = seconds; if (this.onTick) this.onTick(seconds); }
}

/* ----- Text-to-speech audio player (Listening) ----- */
class SpeechPlayer {
  constructor(lines, speakers, onChange) {
    this.lines = lines;
    this.speakerKeys = Object.keys(speakers);
    this.onChange = onChange;
    this.index = 0;
    this.playing = false;
    this.volume = 1;
    this.rate = 1;
    this.gen = 0;
    this.supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    if (this.supported) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => this.emit();
    }
  }
  voices() {
    const all = window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const preferred = all.filter((v) => /GB|AU|IE|NZ/i.test(v.lang));
    return preferred.length >= 2 ? preferred : all;
  }
  emit(event) { if (this.onChange) this.onChange(this, event); }
  speak() {
    const gen = ++this.gen;
    const synth = window.speechSynthesis;
    synth.cancel();
    const [speaker, text] = this.lines[this.index];
    const u = new SpeechSynthesisUtterance(text);
    const pool = this.voices();
    const si = Math.max(0, this.speakerKeys.indexOf(speaker));
    if (pool.length) { u.voice = pool[si % pool.length]; u.lang = u.voice.lang; } else { u.lang = 'en-GB'; }
    u.pitch = pool.length > 1 ? 1 : (si % 2 ? 0.82 : 1.05);
    u.rate = 0.92 * this.rate;
    u.volume = this.volume;
    u.onend = () => {
      if (gen !== this.gen || !this.playing) return;
      if (this.index < this.lines.length - 1) {
        this.index += 1;
        this.emit();
        setTimeout(() => { if (gen === this.gen && this.playing) this.speak(); }, 380);
      } else {
        this.playing = false;
        this.emit('ended');
      }
    };
    u.onerror = (e) => {
      if (gen !== this.gen || e.error === 'interrupted' || e.error === 'canceled') return;
      this.playing = false;
      this.emit('error');
    };
    synth.speak(u);
  }
  play() {
    if (!this.supported) return;
    if (this.index >= this.lines.length) this.index = 0;
    this.playing = true;
    this.speak();
    this.emit();
  }
  pause() {
    this.playing = false;
    this.gen += 1;
    if (this.supported) window.speechSynthesis.cancel();
    this.emit();
  }
  toggle() { if (this.playing) this.pause(); else this.play(); }
  seek(i) {
    this.index = clamp(i, 0, this.lines.length - 1);
    if (this.playing) this.speak();
    this.emit();
  }
  setVolume(v) { this.volume = v; if (this.playing) this.speak(); }
  setRate(r) { this.rate = r; if (this.playing) this.speak(); }
  destroy() {
    this.playing = false;
    this.gen += 1;
    if (this.supported) { window.speechSynthesis.cancel(); window.speechSynthesis.onvoiceschanged = null; }
  }
}
function speakWord(text) {
  if (!('speechSynthesis' in window)) { toast('Trình duyệt không hỗ trợ phát âm.', 'warning'); return; }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = synth.getVoices().find((v) => /^en[-_]GB/i.test(v.lang)) || synth.getVoices().find((v) => /^en/i.test(v.lang));
  if (voice) u.voice = voice;
  u.lang = voice ? voice.lang : 'en-GB';
  u.rate = 0.9;
  synth.speak(u);
}

/* ----- Microphone recorder (Speaking) ----- */
class Recorder {
  static isSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  }
  get active() { return !!this.mr && this.mr.state === 'recording'; }
  async start() {
    if (!Recorder.isSupported()) throw Object.assign(new Error('unsupported'), { name: 'NotSupportedError' });
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.chunks = [];
    this.mr = new MediaRecorder(this.stream);
    this.mr.ondataavailable = (e) => { if (e.data && e.data.size) this.chunks.push(e.data); };
    this.mr.start();
    this.startedAt = Date.now();
  }
  stop() {
    return new Promise((resolve) => {
      if (!this.active) { this.release(); resolve(null); return; }
      this.mr.onstop = () => {
        const type = this.mr.mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type });
        this.release();
        resolve({ blob, type, url: URL.createObjectURL(blob), duration: (Date.now() - this.startedAt) / 1000 });
      };
      this.mr.stop();
    });
  }
  release() {
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    this.stream = null;
  }
  destroy() {
    try { if (this.active) this.mr.stop(); } catch (e) { /* đã dừng */ }
    this.release();
  }
}
function micErrorMessage(err) {
  if (!window.isSecureContext) return 'Ghi âm cần chạy trên HTTPS hoặc localhost. Hãy mở trang qua một máy chủ cục bộ (xem README).';
  switch (err && err.name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Bạn đã từ chối quyền truy cập micro. Hãy bật lại quyền micro cho trang này trong cài đặt trình duyệt.';
    case 'NotFoundError':
      return 'Không tìm thấy micro. Hãy kiểm tra thiết bị thu âm.';
    case 'NotSupportedError':
      return 'Trình duyệt không hỗ trợ ghi âm (MediaRecorder). Hãy dùng Chrome, Edge hoặc Firefox bản mới.';
    default:
      return 'Không thể bắt đầu ghi âm. Hãy thử lại.';
  }
}
/* Bản ghi âm giữ trong bộ nhớ phiên làm việc (blob quá lớn cho LocalStorage). */
const sessionRecordings = {};

/* ----- Writing analysis ----- */
const LINKERS = ['however', 'moreover', 'furthermore', 'in addition', 'therefore', 'consequently', 'as a result', 'for example', 'for instance', 'in contrast', 'on the other hand', 'whereas', 'although', 'despite', 'nevertheless', 'similarly', 'overall', 'in conclusion', 'firstly', 'secondly', 'finally', 'meanwhile', 'in particular', 'while', 'thus', 'hence', 'to sum up', 'by contrast'];
const STOPWORDS = new Set('the a an and or but of to in on at for with by from as is are was were be been being this that these those it its their there they them which who whom what when where while than then also not no can could would should may might will shall do does did have has had more most very such into over under about between people some many much other'.split(' '));
const countWords = (text) => (text.trim() ? text.trim().split(/\s+/).length : 0);

function analyzeEssay(text, task) {
  const words = text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];
  const lower = words.map((w) => w.toLowerCase());
  const wc = countWords(text);
  const paragraphs = text.split(/\n+/).filter((p) => p.trim()).length;
  const sentences = (text.match(/[^.!?]+[.!?]+/g) || []).length || (text.trim() ? 1 : 0);
  const unique = new Set(lower).size;
  const ttr = words.length ? unique / words.length : 0;
  const linkers = LINKERS.filter((l) => new RegExp(`\\b${l}\\b`, 'i').test(text));
  const freq = {};
  lower.forEach((w) => { if (w.length > 3 && !STOPWORDS.has(w)) freq[w] = (freq[w] || 0) + 1; });
  const repeated = Object.entries(freq).filter(([, c]) => c >= 4).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const min = task === 1 ? 150 : 250;
  const minParas = task === 1 ? 3 : 4;
  const avg = sentences ? wc / sentences : 0;
  const checks = [
    { ok: wc >= min, label: `Độ dài: ${wc} từ`, detail: wc >= min ? `Đạt yêu cầu tối thiểu ${min} từ.` : `Thiếu ${min - wc} từ so với yêu cầu ${min} từ — bài dưới mức tối thiểu sẽ bị trừ điểm.` },
    { ok: paragraphs >= minParas, label: `Bố cục: ${paragraphs} đoạn`, detail: paragraphs >= minParas ? 'Số đoạn hợp lý.' : `Nên có ít nhất ${minParas} đoạn (mở bài, ${task === 1 ? 'overview/thân bài' : 'thân bài, kết bài'}).` },
    { ok: linkers.length >= 5, label: `Từ nối: ${linkers.length} loại`, detail: linkers.length ? `Đã dùng: ${linkers.join(', ')}.` : 'Chưa dùng từ nối phổ biến nào.' },
    { ok: avg >= 12 && avg <= 26, label: `Độ dài câu TB: ${avg.toFixed(1)} từ`, detail: avg < 12 ? 'Câu khá ngắn — thử kết hợp mệnh đề phụ, mệnh đề quan hệ.' : avg > 26 ? 'Câu khá dài — kiểm tra lỗi run-on sentence.' : 'Độ dài câu cân đối.' },
    { ok: ttr >= 0.45, label: `Độ đa dạng từ vựng: ${Math.round(ttr * 100)}%`, detail: 'Tỷ lệ từ khác nhau trên tổng số từ. Bài dài tự nhiên sẽ có tỷ lệ thấp hơn.' },
  ];
  return { wc, paragraphs, sentences, linkers, repeated, checks };
}

/* ---------------------------------------------------------
   6. VIEWS
   Mỗi view trả về { title, subtitle, html, mount(root) → cleanup }
   --------------------------------------------------------- */
const VIEWS = {};

/* ===== Dashboard ===== */
function greeting() {
  const h = new Date().getHours();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}
function findContent(skill, id) {
  return (DATA[skill] || []).find((x) => x.id === id) || null;
}
function sessionProgress(session) {
  if (!session) return null;
  const prog = S().progress[session.skill] && S().progress[session.skill][session.id];
  const item = findContent(session.skill, session.id);
  if (!item) return null;
  if (session.skill === 'listening' || session.skill === 'reading') {
    const total = item.groups.reduce((a, g) => a + g.items.length, 0);
    const answered = prog && prog.answers ? Object.keys(prog.answers).length : 0;
    return { label: `${answered}/${total} câu đã trả lời`, pct: Math.round((answered / total) * 100) };
  }
  if (session.skill === 'writing') {
    const wc = prog && prog.text ? countWords(prog.text) : 0;
    const min = item.task === 1 ? 150 : 250;
    return { label: `${wc}/${min} từ`, pct: clamp(Math.round((wc / min) * 100), 0, 100) };
  }
  return { label: `Part ${item.part} · ${item.title}`, pct: null };
}

VIEWS.dashboard = () => {
  const s = S();
  const p = s.profile;
  const streak = getStreak();
  const week = lastDays(7);
  const weekTotal = week.reduce((a, d) => a + d.min, 0);
  const overall = overallBand();
  const session = s.lastSession && findContent(s.lastSession.skill, s.lastSession.id) ? s.lastSession : null;
  const sp = sessionProgress(session);
  const continueHref = session ? session.route : '#/listening/l1-sports-centre';
  const today = new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const daysToExam = p.examDate ? Math.ceil((new Date(`${p.examDate}T00:00:00`) - new Date(dateKey() + 'T00:00:00')) / 86400000) : null;
  const recent = s.attempts.slice(-5).reverse();
  const upcoming = s.schedule
    .filter((e) => new Date(`${e.date}T${e.time || '23:59'}`) >= new Date())
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
    .slice(0, 5);
  const weekPct = clamp(Math.round((weekTotal / p.weeklyGoal) * 100), 0, 100);

  const html = `<div class="page dashboard">
    <section class="hero card">
      <div class="hero-text">
        <p class="eyebrow">${esc(today)}</p>
        <h1>${greeting()}${p.name ? `, ${esc(p.name)}` : ''}</h1>
        <p class="hero-sub">${daysToExam != null && daysToExam >= 0
          ? `Còn <strong>${daysToExam} ngày</strong> đến kỳ thi. Duy trì nhịp học đều để đạt band ${fmtBand(p.targetBand)}.`
          : `Mục tiêu hiện tại: band <strong>${fmtBand(p.targetBand)}</strong>. Mỗi phiên luyện tập ngắn đều giúp bạn tiến gần hơn.`}</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${continueHref}">${icon('play')}Continue Learning</a>
          <button class="btn btn-ghost" type="button" data-action="settings">${icon('target')}Thiết lập mục tiêu</button>
        </div>
      </div>
      <div class="continue-card">
        ${session ? `
          <p class="eyebrow">Đang học dở</p>
          <div class="continue-head">
            <span class="skill-icon skill-${session.skill}">${icon(SKILLS[session.skill].icon)}</span>
            <div><p class="continue-skill">${SKILLS[session.skill].label}</p><p class="continue-title">${esc(session.title)}</p></div>
          </div>
          ${sp && sp.pct != null ? `<div class="progress"><div class="progress-fill" style="width:${sp.pct}%"></div></div>` : ''}
          <p class="continue-meta">${esc(sp ? sp.label : '')} · ${esc(fmtDateTime(session.at))}</p>
          <a class="link-arrow" href="${session.route}">Tiếp tục bài học ${icon('arrow-right')}</a>`
        : `<p class="eyebrow">Bắt đầu</p>
          <p class="continue-title">Chưa có bài đang học</p>
          <p class="continue-meta">Gợi ý: bắt đầu với một bài Listening Part 1 để làm quen định dạng.</p>
          <a class="link-arrow" href="#/listening/l1-sports-centre">Làm bài đầu tiên ${icon('arrow-right')}</a>`}
      </div>
    </section>

    <section class="stat-grid">
      <div class="card stat-card">
        <div class="stat-icon">${icon('target')}</div>
        <p class="stat-label">Band mục tiêu</p>
        <p class="stat-value">${fmtBand(p.targetBand)}</p>
        <p class="stat-foot">Hiện tại (ước tính): <strong>${fmtBand(overall)}</strong></p>
      </div>
      <div class="card stat-card">
        <div class="stat-icon">${icon('flame')}</div>
        <p class="stat-label">Study Streak</p>
        <p class="stat-value">${streak} <span>ngày</span></p>
        <p class="stat-foot">${streak ? 'Học mỗi ngày để giữ chuỗi.' : 'Học hôm nay để bắt đầu chuỗi.'}</p>
      </div>
      <div class="card stat-card">
        <div class="stat-icon">${icon('clock')}</div>
        <p class="stat-label">Thời gian tuần này</p>
        <p class="stat-value">${Math.round(weekTotal)} <span>/ ${p.weeklyGoal} phút</span></p>
        <div class="progress"><div class="progress-fill" style="width:${weekPct}%"></div></div>
      </div>
      <div class="card stat-card">
        <div class="stat-icon">${icon('list-checks')}</div>
        <p class="stat-label">Bài đã hoàn thành</p>
        <p class="stat-value">${s.attempts.length}</p>
        <p class="stat-foot">${s.attempts.filter((a) => dateKey(new Date(a.date)) === dateKey()).length} bài trong hôm nay</p>
      </div>
    </section>

    <section class="skill-tiles">
      ${Object.entries(SKILLS).map(([k, sk]) => `
        <a class="card skill-tile" href="${sk.route}">
          <span class="skill-icon skill-${k}">${icon(sk.icon)}</span>
          <span class="skill-tile-text"><strong>${sk.label}</strong><span>${DATA[k].length} bài luyện</span></span>
          ${icon('chevron-right', 'tile-arrow')}
        </a>`).join('')}
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Thời gian học 7 ngày qua</h2><span class="muted small">${fmtMinutes(weekTotal)}</span></div>
        ${barChart(week.map((d, i) => ({ label: i === 6 ? 'Hôm nay' : WEEKDAYS[d.date.getDay()], value: Math.round(d.min), active: i === 6 })), { max: Math.max(p.weeklyGoal / 7, ...week.map((d) => d.min)), format: (v) => `${v}′` })}
        <p class="chart-note">Thời gian được ghi nhận tự động khi bạn làm bài ở các trang luyện tập.</p>
      </div>
      <div class="card">
        <div class="card-head"><h2>Tiến độ 4 kỹ năng</h2><a class="link-sm" href="#/statistics">Chi tiết</a></div>
        <div class="skill-rows">${skillProgressRows()}</div>
      </div>
    </section>

    <section class="grid-2">
      <div class="card">
        <div class="card-head"><h2>Bài học gần đây</h2><a class="link-sm" href="#/statistics">Lịch sử</a></div>
        ${recent.length ? `<ul class="list">${recent.map((a) => `
          <li class="list-row">
            <span class="skill-icon sm skill-${a.skill}">${icon(SKILLS[a.skill].icon)}</span>
            <div class="list-main"><p class="list-title">${esc(a.title)}</p><p class="list-meta">${SKILLS[a.skill].label} · ${esc(fmtDateTime(a.date))}</p></div>
            <span class="pill">${a.total ? `${a.score}/${a.total}` : a.band != null ? `Band ${fmtBand(a.band)}` : 'Đã nộp'}</span>
          </li>`).join('')}</ul>`
        : emptyState('book-marked', 'Chưa có bài học nào', 'Các bài bạn hoàn thành sẽ xuất hiện tại đây.')}
      </div>
      <div class="card">
        <div class="card-head"><h2>Lịch học sắp tới</h2><button class="btn btn-ghost btn-sm" type="button" data-action="add-schedule">${icon('plus')}Thêm lịch</button></div>
        ${upcoming.length ? `<ul class="list">${upcoming.map((e) => {
          const d = new Date(`${e.date}T00:00:00`);
          return `<li class="list-row">
            <span class="date-chip"><strong>${d.getDate()}</strong><span>Th${d.getMonth() + 1}</span></span>
            <div class="list-main"><p class="list-title">${esc(e.title)}</p><p class="list-meta">${e.skill ? `${SKILLS[e.skill].label} · ` : ''}${WEEKDAYS[d.getDay()]}${e.time ? ` · ${esc(e.time)}` : ''}</p></div>
            <button class="icon-btn" type="button" data-action="delete-schedule" data-id="${e.id}" aria-label="Xóa lịch ${esc(e.title)}">${icon('trash-2')}</button>
          </li>`;
        }).join('')}</ul>`
        : emptyState('calendar', 'Chưa có lịch học', 'Lên lịch các buổi luyện tập để duy trì thói quen học đều đặn.')}
      </div>
    </section>
  </div>`;

  return {
    title: 'Dashboard',
    subtitle: 'Tổng quan tiến độ học tập',
    html,
    mount(root) {
      root.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        if (action === 'settings') openSettings();
        if (action === 'add-schedule') openScheduleForm();
        if (action === 'delete-schedule') {
          const item = S().schedule.find((x) => x.id === btn.dataset.id);
          if (!item) return;
          const ok = await confirmDialog({ title: 'Xóa lịch học?', message: `Lịch "${item.title}" sẽ bị xóa vĩnh viễn.`, confirmText: 'Xóa lịch', danger: true });
          if (!ok) return;
          S().schedule = S().schedule.filter((x) => x.id !== item.id);
          Store.save();
          toast('Đã xóa lịch học.', 'success');
          render();
        }
      });
    },
  };
};

function openScheduleForm() {
  const tomorrow = dateKey(addDays(new Date(), 1));
  openModal({
    title: 'Thêm lịch học',
    body: `<form id="schedule-form" class="form-grid" novalidate>
      <label class="field"><span>Nội dung</span><input class="input" name="title" maxlength="80" placeholder="Ví dụ: Luyện Reading Passage 2" required></label>
      <label class="field"><span>Kỹ năng</span><select class="select" name="skill"><option value="">Tổng hợp</option>${Object.entries(SKILLS).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('')}</select></label>
      <div class="field-row">
        <label class="field"><span>Ngày</span><input class="input" type="date" name="date" value="${tomorrow}" min="${dateKey()}" required></label>
        <label class="field"><span>Giờ</span><input class="input" type="time" name="time" value="20:00"></label>
      </div>
    </form>`,
    footer: `<button class="btn btn-ghost" type="button" data-close>Hủy</button><button class="btn btn-primary" type="button" data-save>${icon('plus')}Thêm lịch</button>`,
    onMount: (el, close) => {
      const submit = () => {
        const f = new FormData($('#schedule-form', el));
        const title = String(f.get('title') || '').trim();
        const date = String(f.get('date') || '');
        if (!title) { toast('Vui lòng nhập nội dung buổi học.', 'warning'); return; }
        if (!date) { toast('Vui lòng chọn ngày.', 'warning'); return; }
        S().schedule.push({ id: uid(), title, date, time: String(f.get('time') || ''), skill: String(f.get('skill') || '') });
        Store.save();
        close();
        toast('Đã thêm lịch học.', 'success');
        render();
      };
      $('[data-save]', el).addEventListener('click', submit);
      $('#schedule-form', el).addEventListener('submit', (e) => { e.preventDefault(); submit(); });
    },
  });
}

/* ===== Listening list ===== */
const listFilters = { listening: { part: 'all', level: 'all' }, reading: { level: 'all' }, writing: { task: 'all' }, speaking: { part: 'all' } };

function chipGroup(name, options, active) {
  return `<div class="chips" role="group">${options.map(([value, label]) => `
    <button type="button" class="chip ${String(active) === String(value) ? 'is-active' : ''}" data-filter="${name}" data-value="${value}">${esc(label)}</button>`).join('')}</div>`;
}
function statusBadge(skill, id) {
  const prog = S().progress[skill][id];
  const best = bestAttempt(skill, id);
  const doneAny = S().attempts.some((a) => a.skill === skill && a.refId === id);
  if (prog && ((prog.answers && Object.keys(prog.answers).length) || (prog.text && prog.text.trim()))) return `<span class="status status-progress">${icon('circle-dashed')}Đang làm</span>`;
  if (best) return `<span class="status status-done">${icon('circle-check')}Cao nhất ${best.score}/${best.total}</span>`;
  if (doneAny) return `<span class="status status-done">${icon('circle-check')}Đã hoàn thành</span>`;
  return `<span class="status">${icon('circle')}Chưa làm</span>`;
}
function bindFilters(root, key, rerender) {
  root.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-filter]');
    if (!chip) return;
    listFilters[key][chip.dataset.filter] = chip.dataset.value;
    rerender();
  });
}

VIEWS.listening = ({ id }) => {
  if (id) return listeningTest(id);
  const f = listFilters.listening;
  const list = DATA.listening.filter((t) => (f.part === 'all' || String(t.part) === f.part) && (f.level === 'all' || t.level === f.level));
  const typesOf = (t) => [...new Set(t.groups.map((g) => ({ gap: 'Form/Note Completion', mc: 'Multiple Choice', match: 'Matching', map: 'Map Labelling', summary: 'Summary' }[g.type])))];
  return {
    title: 'Listening Practice',
    subtitle: 'Luyện nghe theo 4 Part của đề thi',
    html: `<div class="page">
      <div class="page-intro">
        <div><h1>Listening Practice</h1><p class="muted">Nghe audio, trả lời câu hỏi và xem giải thích chi tiết sau khi nộp bài.</p></div>
      </div>
      <div class="toolbar">
        ${chipGroup('part', [['all', 'Tất cả Part'], ['1', 'Part 1'], ['2', 'Part 2'], ['3', 'Part 3'], ['4', 'Part 4']], f.part)}
        <select class="select select-sm" data-level aria-label="Lọc theo trình độ">
          <option value="all">Mọi trình độ</option>
          ${Object.entries(LEVELS).map(([k, l]) => `<option value="${k}" ${f.level === k ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      ${list.length ? `<div class="card-grid">${list.map((t) => `
        <a class="card lesson-card" href="#/listening/${t.id}">
          <div class="lesson-top"><span class="badge badge-listening">Part ${t.part}</span><span class="level">${LEVELS[t.level]}</span></div>
          <h3>${esc(t.title)}</h3>
          <p class="muted small">${esc(t.context)}</p>
          <div class="tags">${typesOf(t).map((x) => `<span class="tag">${x}</span>`).join('')}</div>
          <div class="lesson-foot">
            <span class="meta">${icon('list')} ${t.groups.reduce((a, g) => a + g.items.length, 0)} câu · ${icon('clock')} ~${t.minutes} phút</span>
            ${statusBadge('listening', t.id)}
          </div>
        </a>`).join('')}</div>`
      : emptyState('search-x', 'Không có bài phù hợp', 'Thử chọn Part hoặc trình độ khác.', '<button class="btn btn-ghost" type="button" data-reset-filter>Xóa bộ lọc</button>')}
    </div>`,
    mount(root) {
      bindFilters(root, 'listening', render);
      $('[data-level]', root).addEventListener('change', (e) => { f.level = e.target.value; render(); });
      root.addEventListener('click', (e) => { if (e.target.closest('[data-reset-filter]')) { f.part = 'all'; f.level = 'all'; render(); } });
    },
  };
};

function listeningTest(id) {
  const test = findContent('listening', id);
  if (!test) return VIEWS.notfound();
  const groups = prepareGroups(test.groups);
  const total = allItems(groups).length;
  const saved = S().progress.listening[id];
  const answers = { ...(saved && saved.answers ? saved.answers : {}) };
  setLastSession('listening', id, test.title, `#/listening/${id}`);
  const n = test.transcript.length;

  const html = `<div class="page test-page">
    ${backLink('#/listening', 'Danh sách bài nghe')}
    <div class="test-layout">
      <div class="test-main">
        <section class="card player-card" id="player">
          <div class="player-head">
            <span class="skill-icon skill-listening lg">${icon('headphones')}</span>
            <div><p class="eyebrow">Part ${test.part} · ${LEVELS[test.level]}</p><h1 class="test-title">${esc(test.title)}</h1><p class="muted small">${esc(test.context)}</p></div>
          </div>
          <div class="player-body" id="player-body">
            <div class="player-controls">
              <button class="icon-btn" type="button" data-action="prev" aria-label="Lùi lại một đoạn">${icon('skip-back')}</button>
              <button class="play-btn" type="button" data-action="toggle" aria-label="Phát hoặc tạm dừng">
                <span class="when-paused">${icon('play')}</span><span class="when-playing">${icon('pause')}</span>
              </button>
              <button class="icon-btn" type="button" data-action="next" aria-label="Tới đoạn tiếp theo">${icon('skip-forward')}</button>
              <button class="icon-btn" type="button" data-action="restart" aria-label="Phát lại từ đầu">${icon('rotate-ccw')}</button>
            </div>
            <div class="player-track">
              <div class="segments">${test.transcript.map((_, i) => `<button type="button" class="seg" data-seek="${i}" aria-label="Đoạn ${i + 1}"></button>`).join('')}</div>
              <div class="player-meta"><span id="player-pos">Đoạn 1/${n}</span><span id="player-state">Sẵn sàng</span></div>
            </div>
            <div class="player-settings">
              <label class="volume" title="Âm lượng">${icon('volume-2')}<input type="range" min="0" max="1" step="0.1" value="1" data-role="volume" aria-label="Âm lượng"></label>
              <select class="select select-sm" data-role="rate" aria-label="Tốc độ phát">
                <option value="0.85">0.85×</option><option value="1" selected>1.0×</option><option value="1.15">1.15×</option>
              </select>
            </div>
          </div>
          <p class="player-note">${icon('info')}<span>Audio được tạo bằng giọng đọc của trình duyệt (Web Speech API). Bạn có thể nghe lại hoặc chọn từng đoạn trên thanh tiến trình.</span></p>
        </section>
        <div id="result-slot"></div>
        <section class="card questions-card" id="questions">${renderQuestions(groups, answers, null)}</section>
        <section class="card transcript-card" id="transcript" hidden>
          <div class="card-head"><h2>Transcript</h2><span class="muted small">Nhấp vào một câu để nghe lại đoạn đó</span></div>
          <ol class="transcript">${test.transcript.map(([s, t], i) => `<li data-line="${i}"><button type="button" data-seek="${i}"><span class="speaker">${esc(test.speakers[s])}</span><span>${esc(t)}</span></button></li>`).join('')}</ol>
        </section>
      </div>
      <aside class="test-side">
        <div class="card side-card">
          <h2 class="side-title">Bảng câu trả lời</h2>
          <p class="muted small"><span id="answered-count">${Object.keys(answers).length}</span>/${total} câu đã trả lời</p>
          <div class="answer-nav" id="answer-nav">${answerNav(groups, answers, null)}</div>
          <div class="side-actions" id="side-actions">
            <button class="btn btn-primary btn-block" type="button" data-action="submit">${icon('send')}Nộp bài</button>
            <button class="btn btn-ghost btn-block" type="button" data-action="reset">${icon('rotate-ccw')}Làm lại từ đầu</button>
          </div>
          <p class="save-status" id="save-status">${saved && saved.updatedAt ? `Đã lưu lúc ${esc(fmtDateTime(saved.updatedAt))}` : 'Câu trả lời được tự động lưu'}</p>
        </div>
      </aside>
    </div>
  </div>`;

  return {
    title: 'Listening Practice',
    subtitle: `Part ${test.part} · ${test.title}`,
    html,
    mount(root) {
      Tracker.start('listening');
      let result = null;
      const playerCard = $('#player', root);
      let errorShown = false;
      const updatePlayer = (pl, event) => {
        playerCard.classList.toggle('is-playing', pl.playing);
        $('#player-pos', root).textContent = `Đoạn ${pl.index + 1}/${n}`;
        $('#player-state', root).textContent = pl.playing ? 'Đang phát' : event === 'ended' ? 'Đã phát xong' : 'Tạm dừng';
        $$('.seg', root).forEach((seg, i) => {
          seg.classList.toggle('is-done', i < pl.index);
          seg.classList.toggle('is-current', i === pl.index);
        });
        $$('#transcript li', root).forEach((li, i) => li.classList.toggle('is-current', i === pl.index && pl.playing));
        if (event === 'error' && !errorShown) { errorShown = true; toast('Không phát được audio. Hãy thử lại hoặc dùng trình duyệt khác.', 'error'); }
      };
      const player = new SpeechPlayer(test.transcript, test.speakers, updatePlayer);
      if (!player.supported) {
        $('#player-body', root).innerHTML = `<div class="inline-alert is-error">${icon('circle-alert')}<div><strong>Trình duyệt không hỗ trợ phát audio tổng hợp.</strong><p>Hãy dùng Chrome, Edge hoặc Safari bản mới. Bạn vẫn có thể đọc transcript sau khi nộp bài.</p></div></div>`;
        refreshIcons();
      } else {
        updatePlayer(player);
      }

      const persist = debounce(() => {
        if (result) return;
        S().progress.listening[id] = { answers, updatedAt: new Date().toISOString() };
        Store.save();
        $('#save-status', root).textContent = `Đã tự động lưu lúc ${fmtNowTime()}`;
      }, 500);
      bindAnswerInputs($('#questions', root), answers, (qid) => {
        $(`[data-jump="${qid}"]`, root).classList.toggle('is-answered', !!answers[qid]);
        $('#answered-count', root).textContent = Object.keys(answers).length;
        persist();
      });

      const submit = async () => {
        const unanswered = total - Object.keys(answers).length;
        if (unanswered > 0) {
          const ok = await confirmDialog({ title: 'Nộp bài?', message: `Bạn còn ${unanswered} câu chưa trả lời. Các câu bỏ trống sẽ được tính là sai.`, confirmText: 'Nộp bài' });
          if (!ok) return;
        }
        player.pause();
        const g = gradeGroups(groups, answers);
        result = g.res;
        const band = bandFromRatio(g.score / g.total);
        recordAttempt({ skill: 'listening', refId: id, title: test.title, score: g.score, total: g.total, band, answers: { ...answers } });
        delete S().progress.listening[id];
        Store.save();
        $('#questions', root).innerHTML = renderQuestions(groups, answers, result);
        $('#answer-nav', root).innerHTML = answerNav(groups, answers, result);
        $('#result-slot', root).innerHTML = resultSummary(g.score, g.total, band, `<button class="btn btn-ghost" type="button" data-action="retry">${icon('rotate-ccw')}Làm lại</button><a class="btn btn-ghost" href="#/listening">${icon('list')}Bài khác</a>`);
        $('#side-actions', root).innerHTML = `<button class="btn btn-primary btn-block" type="button" data-action="retry">${icon('rotate-ccw')}Làm lại bài này</button>`;
        $('#save-status', root).textContent = 'Kết quả đã được lưu vào lịch sử.';
        $('#transcript', root).hidden = false;
        refreshIcons();
        $('#result-slot', root).scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast(`Đã nộp bài: ${g.score}/${g.total} câu đúng.`, 'success');
      };

      root.addEventListener('click', async (e) => {
        const seek = e.target.closest('[data-seek]');
        if (seek && player.supported) { player.seek(Number(seek.dataset.seek)); if (!player.playing) player.play(); return; }
        const jump = e.target.closest('[data-jump]');
        if (jump) { const el = $(`#item-${jump.dataset.jump}`, root); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); const input = $('input,select', el); if (input && !input.disabled) input.focus({ preventScroll: true }); } return; }
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        switch (btn.dataset.action) {
          case 'toggle': player.toggle(); break;
          case 'prev': player.seek(player.index - 1); break;
          case 'next': player.seek(player.index + 1); break;
          case 'restart': player.seek(0); if (!player.playing) player.play(); break;
          case 'submit': submit(); break;
          case 'reset': {
            const ok = await confirmDialog({ title: 'Làm lại từ đầu?', message: 'Toàn bộ câu trả lời hiện tại của bài này sẽ bị xóa.', confirmText: 'Xóa và làm lại', danger: true });
            if (!ok) return;
            delete S().progress.listening[id];
            Store.save();
            render();
            toast('Đã xóa câu trả lời. Bắt đầu lại nhé.', 'info');
            break;
          }
          case 'retry': render(); break;
          default: break;
        }
      });
      $('[data-role="volume"]', root).addEventListener('change', (e) => player.setVolume(Number(e.target.value)));
      $('[data-role="rate"]', root).addEventListener('change', (e) => player.setRate(Number(e.target.value)));
      return () => player.destroy();
    },
  };
}

/* ===== Reading ===== */
VIEWS.reading = ({ id }) => {
  if (id) return readingTest(id);
  const f = listFilters.reading;
  const list = DATA.reading.filter((r) => f.level === 'all' || r.level === f.level);
  const typeNames = { tfng: 'True/False/Not Given', ynng: 'Yes/No/Not Given', mc: 'Multiple Choice', match: 'Matching Headings', gap: 'Sentence Completion', summary: 'Summary Completion' };
  return {
    title: 'Reading Practice',
    subtitle: 'Luyện đọc học thuật với đầy đủ dạng câu hỏi',
    html: `<div class="page">
      <div class="page-intro"><div><h1>Reading Practice</h1><p class="muted">Giao diện hai cột như bài thi trên máy, có highlight, đồng hồ và tự động lưu.</p></div></div>
      <div class="toolbar">${chipGroup('level', [['all', 'Tất cả'], ...Object.entries(LEVELS)], f.level)}</div>
      ${list.length ? `<div class="card-grid">${list.map((r) => `
        <a class="card lesson-card" href="#/reading/${r.id}">
          <div class="lesson-top"><span class="badge badge-reading">Passage</span><span class="level">${LEVELS[r.level]}</span></div>
          <h3>${esc(r.title)}</h3>
          <p class="muted small">${esc(r.paragraphs[0][1].slice(0, 120))}…</p>
          <div class="tags">${[...new Set(r.groups.map((g) => typeNames[g.type]))].map((x) => `<span class="tag">${x}</span>`).join('')}</div>
          <div class="lesson-foot"><span class="meta">${icon('list')} ${r.groups.reduce((a, g) => a + g.items.length, 0)} câu · ${icon('timer')} ${r.minutes} phút</span>${statusBadge('reading', r.id)}</div>
        </a>`).join('')}</div>`
      : emptyState('search-x', 'Không có bài phù hợp', 'Thử chọn trình độ khác.')}
    </div>`,
    mount(root) { bindFilters(root, 'reading', render); },
  };
};

function passageHTML(r) {
  return r.paragraphs.map(([k, t]) => `<p data-para="${k}"><span class="para-label">${k}</span>${esc(t)}</p>`).join('');
}

function readingTest(id) {
  const r = findContent('reading', id);
  if (!r) return VIEWS.notfound();
  const groups = prepareGroups(r.groups);
  const total = allItems(groups).length;
  const saved = S().progress.reading[id] || null;
  const answers = { ...(saved && saved.answers ? saved.answers : {}) };
  const remaining0 = saved && typeof saved.remaining === 'number' ? saved.remaining : r.minutes * 60;
  setLastSession('reading', id, r.title, `#/reading/${id}`);

  const html = `<div class="page reading-page">
    <div class="exam-bar card">
      <div class="exam-bar-left">
        <a class="icon-btn" href="#/reading" aria-label="Quay lại danh sách">${icon('arrow-left')}</a>
        <div><p class="eyebrow">Reading · ${LEVELS[r.level]}</p><h1 class="exam-title">${esc(r.title)}</h1></div>
      </div>
      <div class="exam-bar-right">
        <span class="save-status" id="save-status">${saved ? 'Đã khôi phục bài đang làm' : 'Tự động lưu'}</span>
        <div class="timer" id="timer">${icon('timer')}<span id="timer-value">${fmtClock(remaining0)}</span>
          <button class="icon-btn sm" type="button" data-action="timer-toggle" aria-label="Tạm dừng hoặc tiếp tục đồng hồ"><span class="when-running">${icon('pause')}</span><span class="when-paused">${icon('play')}</span></button>
        </div>
        <button class="btn btn-primary" type="button" data-action="submit" id="submit-btn">${icon('send')}Nộp bài</button>
      </div>
    </div>
    <div class="pane-tabs" role="tablist">
      <button type="button" role="tab" class="is-active" data-tab="passage">Bài đọc</button>
      <button type="button" role="tab" data-tab="questions">Câu hỏi (<span id="answered-count">${Object.keys(answers).length}</span>/${total})</button>
    </div>
    <div class="split" id="split" data-active="passage">
      <article class="pane pane-passage">
        <div class="pane-toolbar">
          <span class="muted small">${icon('highlighter')}Bôi đen văn bản để highlight · nhấp vào vùng đã highlight để bỏ</span>
          <button class="btn btn-ghost btn-sm" type="button" data-action="clear-hl">Xóa highlight</button>
        </div>
        <h2 class="passage-title">${esc(r.title)}</h2>
        <div class="passage-body" id="passage-body">${saved && saved.html ? saved.html : passageHTML(r)}</div>
      </article>
      <section class="pane pane-questions">
        <div id="result-slot"></div>
        <div id="questions">${renderQuestions(groups, answers, null)}</div>
        <div class="answer-footer">
          <div class="answer-nav" id="answer-nav">${answerNav(groups, answers, null)}</div>
        </div>
      </section>
    </div>
    <button class="hl-pop" type="button" id="hl-pop" hidden>${icon('highlighter')}Highlight</button>
  </div>`;

  return {
    title: 'Reading Practice',
    subtitle: r.title,
    html,
    mount(root) {
      Tracker.start('reading');
      let result = null;
      const passage = $('#passage-body', root);
      const pop = $('#hl-pop', root);
      const timerEl = $('#timer', root);

      const persist = () => {
        if (result) return;
        S().progress.reading[id] = { answers, remaining: timer.remaining, html: passage.innerHTML, updatedAt: new Date().toISOString() };
        Store.save();
        $('#save-status', root).textContent = `Đã tự động lưu lúc ${fmtNowTime()}`;
      };
      const persistSoon = debounce(persist, 500);

      const timer = new Countdown(remaining0, {
        onTick: (sec) => {
          $('#timer-value', root).textContent = fmtClock(sec);
          timerEl.classList.toggle('is-warning', sec <= 300 && sec > 0);
          timerEl.classList.toggle('is-running', timer.running);
        },
        onEnd: () => { toast('Hết thời gian làm bài. Bài làm đã được nộp tự động.', 'warning'); submit(true); },
      });
      if (remaining0 > 0) timer.start(); else timer.set(0);
      const autosaveTimer = setInterval(() => { if (!result && timer.running) persist(); }, 15000);

      bindAnswerInputs($('#questions', root), answers, (qid) => {
        $(`[data-jump="${qid}"]`, root).classList.toggle('is-answered', !!answers[qid]);
        $('#answered-count', root).textContent = Object.keys(answers).length;
        persistSoon();
      });

      /* Highlight */
      const hidePop = () => { pop.hidden = true; };
      const onSelect = () => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) { hidePop(); return; }
        const range = sel.getRangeAt(0);
        if (!passage.contains(range.commonAncestorContainer)) { hidePop(); return; }
        const rect = range.getBoundingClientRect();
        pop.style.top = `${Math.max(8, rect.top - 44)}px`;
        pop.style.left = `${clamp(rect.left + rect.width / 2 - 52, 8, window.innerWidth - 120)}px`;
        pop.hidden = false;
      };
      passage.addEventListener('mouseup', () => setTimeout(onSelect, 0));
      passage.addEventListener('touchend', () => setTimeout(onSelect, 250));
      pop.addEventListener('mousedown', (e) => e.preventDefault());
      pop.addEventListener('click', () => {
        const sel = window.getSelection();
        if (!sel.rangeCount) return;
        const range = sel.getRangeAt(0);
        const paraOf = (node) => (node.nodeType === 1 ? node : node.parentElement).closest('[data-para]');
        const a = paraOf(range.startContainer);
        const b = paraOf(range.endContainer);
        if (!a || a !== b) { toast('Hãy highlight trong phạm vi một đoạn văn.', 'warning'); hidePop(); return; }
        const mark = document.createElement('mark');
        mark.className = 'hl';
        mark.appendChild(range.extractContents());
        range.insertNode(mark);
        sel.removeAllRanges();
        hidePop();
        persistSoon();
      });
      passage.addEventListener('click', (e) => {
        const mark = e.target.closest('mark.hl');
        if (!mark || !window.getSelection().isCollapsed) return;
        const parent = mark.parentNode;
        while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
        mark.remove();
        parent.normalize();
        persistSoon();
      });
      const onScroll = () => hidePop();
      $$('.pane', root).forEach((p) => p.addEventListener('scroll', onScroll));

      const submit = async (auto = false) => {
        if (result) return;
        const unanswered = total - Object.keys(answers).length;
        if (!auto && unanswered > 0) {
          const ok = await confirmDialog({ title: 'Nộp bài?', message: `Bạn còn ${unanswered} câu chưa trả lời. Các câu bỏ trống sẽ được tính là sai.`, confirmText: 'Nộp bài' });
          if (!ok) return;
        }
        timer.pause();
        const g = gradeGroups(groups, answers);
        result = g.res;
        const band = bandFromRatio(g.score / g.total);
        recordAttempt({ skill: 'reading', refId: id, title: r.title, score: g.score, total: g.total, band, durationSec: r.minutes * 60 - timer.remaining, answers: { ...answers } });
        delete S().progress.reading[id];
        Store.save();
        $('#questions', root).innerHTML = renderQuestions(groups, answers, result);
        $('#answer-nav', root).innerHTML = answerNav(groups, answers, result);
        $('#result-slot', root).innerHTML = resultSummary(g.score, g.total, band, `<button class="btn btn-ghost" type="button" data-action="retry">${icon('rotate-ccw')}Làm lại</button><a class="btn btn-ghost" href="#/reading">${icon('list')}Bài khác</a>`);
        $('#submit-btn', root).outerHTML = `<button class="btn btn-ghost" type="button" data-action="retry">${icon('rotate-ccw')}Làm lại</button>`;
        $('#save-status', root).textContent = `Hoàn thành trong ${fmtClock(r.minutes * 60 - timer.remaining)}`;
        timerEl.classList.add('is-done');
        refreshIcons();
        switchTab('questions');
        $('.pane-questions', root).scrollTop = 0;
        toast(`Đã nộp bài: ${g.score}/${g.total} câu đúng.`, 'success');
      };

      const switchTab = (tab) => {
        $('#split', root).dataset.active = tab;
        $$('[data-tab]', root).forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
      };

      root.addEventListener('click', async (e) => {
        const tab = e.target.closest('[data-tab]');
        if (tab) { switchTab(tab.dataset.tab); return; }
        const jump = e.target.closest('[data-jump]');
        if (jump) { const el = $(`#item-${jump.dataset.jump}`, root); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); const input = $('input,select', el); if (input && !input.disabled) input.focus({ preventScroll: true }); } return; }
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        switch (btn.dataset.action) {
          case 'submit': submit(false); break;
          case 'retry': {
            delete S().progress.reading[id];
            Store.save();
            render();
            break;
          }
          case 'timer-toggle':
            if (result) return;
            if (timer.running) { timer.pause(); toast('Đã tạm dừng đồng hồ.', 'info'); } else { timer.start(); }
            timerEl.classList.toggle('is-running', timer.running);
            persist();
            break;
          case 'clear-hl': {
            if (!$('mark.hl', passage)) { toast('Chưa có highlight nào.', 'info'); return; }
            const ok = await confirmDialog({ title: 'Xóa tất cả highlight?', message: 'Mọi vùng đánh dấu trong bài đọc sẽ bị xóa.', confirmText: 'Xóa highlight', danger: true });
            if (!ok) return;
            passage.innerHTML = passageHTML(r);
            persist();
            toast('Đã xóa highlight.', 'success');
            break;
          }
          default: break;
        }
      });

      return () => {
        if (!result) persist();
        timer.pause();
        clearInterval(autosaveTimer);
      };
    },
  };
}

/* ===== Writing ===== */
VIEWS.writing = ({ id }) => {
  if (id) return writingEditor(id);
  const f = listFilters.writing;
  const list = DATA.writing.filter((w) => f.task === 'all' || String(w.task) === f.task);
  return {
    title: 'Writing Practice',
    subtitle: 'Academic Writing Task 1 & Task 2',
    html: `<div class="page">
      <div class="page-intro"><div><h1>Writing Practice</h1><p class="muted">Viết bài với đồng hồ, bộ đếm từ, lưu nháp tự động và phân tích sau khi nộp.</p></div></div>
      <div class="toolbar">${chipGroup('task', [['all', 'Tất cả'], ['1', 'Task 1 · Biểu đồ'], ['2', 'Task 2 · Essay']], f.task)}</div>
      <div class="card-grid">${list.map((w) => `
        <a class="card lesson-card" href="#/writing/${w.id}">
          <div class="lesson-top"><span class="badge badge-writing">Task ${w.task}</span><span class="level">${w.task === 1 ? '20 phút · 150+ từ' : '40 phút · 250+ từ'}</span></div>
          <h3>${esc(w.title)}</h3>
          <p class="muted small clamp-3">${esc(w.prompt)}</p>
          <div class="lesson-foot"><span class="meta">${icon(w.task === 1 ? 'chart-line' : 'file-text')} ${w.task === 1 ? 'Report' : 'Essay'}</span>${statusBadge('writing', w.id)}</div>
        </a>`).join('')}</div>
    </div>`,
    mount(root) { bindFilters(root, 'writing', render); },
  };
};

function writingEditor(id) {
  const w = findContent('writing', id);
  if (!w) return VIEWS.notfound();
  const minWords = w.task === 1 ? 150 : 250;
  const totalSec = w.task === 1 ? 20 * 60 : 40 * 60;
  const saved = S().progress.writing[id] || {};
  const criteria = w.task === 1 ? CRITERIA.writing1 : CRITERIA.writing2;
  const history = S().attempts.filter((a) => a.skill === 'writing' && a.refId === id).reverse();
  setLastSession('writing', id, w.title, `#/writing/${id}`);

  const html = `<div class="page writing-page">
    ${backLink('#/writing', 'Danh sách đề Writing')}
    <div class="writing-layout">
      <section class="card prompt-card">
        <p class="eyebrow">Academic Writing Task ${w.task}</p>
        <h1 class="test-title">${esc(w.title)}</h1>
        <div class="prompt-box">
          <p>${esc(w.prompt)}</p>
          ${w.chart ? promptChart(w.chart) : ''}
          <p class="prompt-req">Write at least ${minWords} words. Recommended time: ${totalSec / 60} minutes.</p>
        </div>
        <details class="guide" open><summary>${icon('lightbulb')}Hướng dẫn làm bài</summary><ul>${w.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></details>
        <details class="guide"><summary>${icon('list-checks')}Tiêu chí đánh giá</summary>
          <ul class="criteria-list">${criteria.map((c) => `<li><strong>${esc(c.name)}</strong><span>${esc(c.desc)}</span></li>`).join('')}</ul>
        </details>
        <details class="guide"><summary>${icon('history')}Lịch sử nộp bài (${history.length})</summary>
          ${history.length ? `<ul class="list compact">${history.map((a) => `<li class="list-row"><div class="list-main"><p class="list-title">${esc(fmtDateTime(a.date))} · ${a.words} từ</p><p class="list-meta">${a.band != null ? `Tự đánh giá: band ${fmtBand(a.band)}` : 'Chưa tự đánh giá'}</p></div><button class="btn btn-ghost btn-sm" type="button" data-view-attempt="${a.id}">Xem</button></li>`).join('')}</ul>` : '<p class="muted small">Chưa có bài nộp nào cho đề này.</p>'}
        </details>
      </section>
      <section class="card editor-card">
        <div class="editor-toolbar">
          <div class="timer" id="timer">${icon('timer')}<span id="timer-value">${fmtClock(typeof saved.remaining === 'number' ? saved.remaining : totalSec)}</span></div>
          <div class="editor-tools">
            <button class="btn btn-ghost btn-sm" type="button" data-action="timer-toggle"><span class="when-paused">${icon('play')}Bắt đầu giờ</span><span class="when-running">${icon('pause')}Tạm dừng</span></button>
            <button class="icon-btn" type="button" data-action="timer-reset" aria-label="Đặt lại đồng hồ">${icon('rotate-ccw')}</button>
          </div>
          <div class="word-count" id="word-count"><strong id="wc">0</strong> / ${minWords} từ</div>
        </div>
        <div class="wc-bar"><div id="wc-bar"></div></div>
        <textarea id="essay" class="essay" spellcheck="false" placeholder="Bắt đầu viết bài tại đây… (đã tắt kiểm tra chính tả để giống phòng thi)" aria-label="Khung viết bài">${esc(saved.text || '')}</textarea>
        <div class="editor-footer">
          <span class="save-status" id="save-status">${saved.updatedAt ? `Bản nháp lưu lúc ${esc(fmtDateTime(saved.updatedAt))}` : 'Bản nháp được tự động lưu'}</span>
          <div class="editor-actions">
            <button class="btn btn-ghost" type="button" data-action="clear">${icon('trash-2')}Xóa bài</button>
            <button class="btn btn-ghost" type="button" data-action="save">${icon('save')}Lưu nháp</button>
            <button class="btn btn-primary" type="button" data-action="submit">${icon('send')}Nộp & phân tích</button>
          </div>
        </div>
      </section>
    </div>
  </div>`;

  return {
    title: 'Writing Practice',
    subtitle: `Task ${w.task} · ${w.title}`,
    html,
    mount(root) {
      Tracker.start('writing');
      const essay = $('#essay', root);
      const timerEl = $('#timer', root);
      let submitted = false;
      const updateCount = () => {
        const wc = countWords(essay.value);
        $('#wc', root).textContent = wc;
        $('#word-count', root).classList.toggle('is-ok', wc >= minWords);
        $('#wc-bar', root).style.width = `${clamp((wc / minWords) * 100, 0, 100)}%`;
        $('#wc-bar', root).classList.toggle('is-ok', wc >= minWords);
      };
      const persist = (manual = false) => {
        S().progress.writing[id] = { text: essay.value, remaining: timer.remaining, updatedAt: new Date().toISOString() };
        Store.save();
        $('#save-status', root).textContent = `Bản nháp lưu lúc ${fmtNowTime()}`;
        if (manual) toast('Đã lưu bản nháp.', 'success');
      };
      const persistSoon = debounce(() => persist(false), 1200);
      const timer = new Countdown(typeof saved.remaining === 'number' ? saved.remaining : totalSec, {
        onTick: (sec) => {
          $('#timer-value', root).textContent = fmtClock(sec);
          timerEl.classList.toggle('is-warning', sec <= 300 && sec > 0);
          root.classList.toggle('timer-running', timer.running);
        },
        onEnd: () => { toast('Hết giờ làm bài. Bạn vẫn có thể hoàn thiện và nộp bài.', 'warning'); timerEl.classList.add('is-done'); persist(); },
      });
      updateCount();
      essay.addEventListener('input', () => {
        updateCount();
        persistSoon();
        if (!timer.running && timer.remaining === totalSec && essay.value.trim().length === 1) timer.start();
      });
      essay.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); persist(true); }
      });

      root.addEventListener('click', async (e) => {
        const view = e.target.closest('[data-view-attempt]');
        if (view) { const a = S().attempts.find((x) => x.id === view.dataset.viewAttempt); if (a) openWritingReport(w, a, criteria); return; }
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        switch (btn.dataset.action) {
          case 'timer-toggle':
            if (timer.running) timer.pause(); else { if (timer.remaining <= 0) timer.set(totalSec); timer.start(); }
            root.classList.toggle('timer-running', timer.running);
            break;
          case 'timer-reset': {
            const ok = await confirmDialog({ title: 'Đặt lại đồng hồ?', message: `Đồng hồ sẽ quay về ${totalSec / 60}:00.`, confirmText: 'Đặt lại' });
            if (!ok) return;
            timer.set(totalSec);
            timerEl.classList.remove('is-done');
            root.classList.remove('timer-running');
            persist();
            break;
          }
          case 'save': persist(true); break;
          case 'clear': {
            if (!essay.value.trim()) { toast('Bài viết đang trống.', 'info'); return; }
            const ok = await confirmDialog({ title: 'Xóa toàn bộ bài viết?', message: 'Nội dung bản nháp sẽ bị xóa và không thể khôi phục.', confirmText: 'Xóa bài', danger: true });
            if (!ok) return;
            essay.value = '';
            updateCount();
            persist();
            toast('Đã xóa bài viết.', 'success');
            break;
          }
          case 'submit': {
            const text = essay.value.trim();
            if (countWords(text) < 20) { toast('Bài viết quá ngắn để phân tích (tối thiểu 20 từ).', 'warning'); essay.focus(); return; }
            if (countWords(text) < minWords) {
              const ok = await confirmDialog({ title: 'Bài viết chưa đủ số từ', message: `Bài hiện có ${countWords(text)} từ, dưới mức tối thiểu ${minWords} từ. Vẫn nộp bài?`, confirmText: 'Vẫn nộp' });
              if (!ok) return;
            }
            timer.pause();
            submitted = true;
            const attempt = recordAttempt({ skill: 'writing', refId: id, title: w.title, task: w.task, text, words: countWords(text), band: null, durationSec: totalSec - timer.remaining });
            delete S().progress.writing[id];
            Store.save();
            toast('Đã nộp bài. Xem phân tích và tự đánh giá theo tiêu chí.', 'success');
            openWritingReport(w, attempt, criteria, () => render());
            break;
          }
          default: break;
        }
      });
      return () => {
        timer.pause();
        if (!submitted) persist();
      };
    },
  };
}

function openWritingReport(w, attempt, criteria, onDone) {
  const a = analyzeEssay(attempt.text, w.task);
  const scores = attempt.scores || {};
  const aiReady = Boolean(CONFIG.AI_ENDPOINT);
  openModal({
    title: 'Phân tích bài viết',
    wide: true,
    body: `<div class="report">
      <div class="inline-alert">${icon('info')}<div><p>Các chỉ số dưới đây được đo tự động từ văn bản để hỗ trợ tự đánh giá. <strong>Đây không phải band score IELTS.</strong></p></div></div>
      <div class="metric-grid">
        <div class="metric"><span>Số từ</span><strong>${a.wc}</strong></div>
        <div class="metric"><span>Số đoạn</span><strong>${a.paragraphs}</strong></div>
        <div class="metric"><span>Số câu</span><strong>${a.sentences}</strong></div>
        <div class="metric"><span>Từ nối</span><strong>${a.linkers.length}</strong></div>
      </div>
      <ul class="check-list">${a.checks.map((c) => `<li class="${c.ok ? 'is-ok' : 'is-warn'}">${icon(c.ok ? 'circle-check' : 'circle-alert')}<div><strong>${esc(c.label)}</strong><p>${esc(c.detail)}</p></div></li>`).join('')}</ul>
      ${a.repeated.length ? `<div class="repeat-box"><p class="small"><strong>Từ lặp nhiều lần</strong> — cân nhắc dùng từ đồng nghĩa:</p><div class="tags">${a.repeated.map(([word, c]) => `<span class="tag">${esc(word)} ×${c}</span>`).join('')}</div></div>` : ''}

      <h3 class="report-h">Tự đánh giá theo 4 tiêu chí</h3>
      <p class="muted small">Đối chiếu bài viết với mô tả tiêu chí, chọn band phù hợp nhất. Band tổng = trung bình 4 tiêu chí, làm tròn 0.5.</p>
      <form id="self-form" class="criteria-form">
        ${criteria.map((c) => `<label class="criteria-field"><div><strong>${esc(c.name)}</strong><span>${esc(c.desc)}</span></div>${bandSelect(c.key, scores[c.key])}</label>`).join('')}
        <label class="field"><span>Nhận xét của bạn / giáo viên</span><textarea class="input" name="note" rows="3" placeholder="Ví dụ: overview chưa rõ, cần thêm số liệu so sánh…">${esc(attempt.note || '')}</textarea></label>
      </form>
      <p class="overall-line">Band tổng (tự đánh giá): <strong id="overall">${fmtBand(attempt.band)}</strong></p>

      <h3 class="report-h">Chấm điểm bằng AI</h3>
      <div id="ai-slot">${aiReady
        ? `<button class="btn btn-ghost" type="button" data-ai>${icon('send')}Gửi bài tới dịch vụ chấm điểm</button><p class="muted small">Kết quả phụ thuộc vào dịch vụ bạn cấu hình và chỉ mang tính tham khảo.</p>`
        : `<div class="inline-alert is-muted">${icon('plug')}<div><p><strong>Chưa kết nối dịch vụ AI.</strong> Điền <code>CONFIG.AI_ENDPOINT</code> trong <code>script.js</code> trỏ tới backend của bạn để bật tính năng này. Hợp đồng API được mô tả trong README.md.</p></div></div>`}</div>
      <details class="guide"><summary>${icon('file-text')}Xem lại bài đã nộp</summary><div class="essay-preview">${esc(attempt.text).replace(/\n/g, '<br>')}</div></details>
    </div>`,
    footer: `<button class="btn btn-ghost" type="button" data-close>Đóng</button><button class="btn btn-primary" type="button" data-save>${icon('save')}Lưu đánh giá</button>`,
    onClose: onDone,
    onMount: (el, close) => {
      const form = $('#self-form', el);
      const computeOverall = () => {
        const vals = criteria.map((c) => Number(form.elements[c.key].value)).filter(Boolean);
        return vals.length === criteria.length ? roundHalf(vals.reduce((x, y) => x + y, 0) / vals.length) : null;
      };
      form.addEventListener('change', () => { $('#overall', el).textContent = fmtBand(computeOverall()); });
      $('[data-save]', el).addEventListener('click', () => {
        const overall = computeOverall();
        if (overall == null) { toast('Vui lòng chọn band cho cả 4 tiêu chí.', 'warning'); return; }
        const target = S().attempts.find((x) => x.id === attempt.id);
        if (target) {
          target.scores = Object.fromEntries(criteria.map((c) => [c.key, Number(form.elements[c.key].value)]));
          target.band = overall;
          target.note = form.elements.note.value.trim();
          Store.save();
          updateChrome();
        }
        toast(`Đã lưu đánh giá: band ${fmtBand(overall)}.`, 'success');
        close();
      });
      const aiBtn = $('[data-ai]', el);
      if (aiBtn) {
        aiBtn.addEventListener('click', async () => {
          const slot = $('#ai-slot', el);
          slot.innerHTML = `<div class="loading-row"><span class="spinner"></span>Đang gửi bài và chờ phản hồi…</div>`;
          try {
            const res = await fetch(CONFIG.AI_ENDPOINT, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ task: w.task, prompt: w.prompt, essay: attempt.text }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const crit = Array.isArray(data.criteria) ? data.criteria : [];
            slot.innerHTML = `<div class="ai-result">
              <p class="muted small">Phản hồi từ dịch vụ bạn cấu hình — chỉ mang tính tham khảo.</p>
              ${data.overall != null ? `<p class="overall-line">Band tổng: <strong>${esc(fmtBand(data.overall))}</strong></p>` : ''}
              ${crit.length ? `<ul class="criteria-list">${crit.map((c) => `<li><strong>${esc(c.name)}: ${esc(fmtBand(c.band))}</strong><span>${esc(c.comment || '')}</span></li>`).join('')}</ul>` : ''}
              ${data.feedback ? `<p>${esc(data.feedback)}</p>` : ''}
            </div>`;
          } catch (err) {
            slot.innerHTML = `<div class="inline-alert is-error">${icon('circle-alert')}<div><p><strong>Không nhận được kết quả.</strong> ${esc(err.message)}. Kiểm tra AI_ENDPOINT, CORS và trạng thái backend.</p></div></div>`;
          }
          refreshIcons();
        });
      }
    },
  });
}

/* ===== Speaking ===== */
VIEWS.speaking = ({ id }) => {
  if (id) return speakingSession(id);
  const f = listFilters.speaking;
  const list = DATA.speaking.filter((s) => f.part === 'all' || String(s.part) === f.part);
  const partDesc = { 1: 'Câu hỏi ngắn về bản thân · 30 giây/câu', 2: 'Cue card · 1 phút chuẩn bị, 2 phút nói', 3: 'Thảo luận chuyên sâu · 60 giây/câu' };
  return {
    title: 'Speaking Practice',
    subtitle: 'Luyện nói với bộ đếm giờ và ghi âm',
    html: `<div class="page">
      <div class="page-intro"><div><h1>Speaking Practice</h1><p class="muted">Ghi âm câu trả lời bằng micro, nghe lại và tự đánh giá theo 4 tiêu chí IELTS.</p></div></div>
      <div class="toolbar">${chipGroup('part', [['all', 'Tất cả'], ['1', 'Part 1'], ['2', 'Part 2'], ['3', 'Part 3']], f.part)}</div>
      <div class="card-grid">${list.map((s) => `
        <a class="card lesson-card" href="#/speaking/${s.id}">
          <div class="lesson-top"><span class="badge badge-speaking">Part ${s.part}</span><span class="level">${partDesc[s.part]}</span></div>
          <h3>${esc(s.title)}</h3>
          <p class="muted small clamp-3">${esc(s.part === 2 ? s.cue : s.questions[0])}</p>
          <div class="lesson-foot"><span class="meta">${icon('message-square')} ${s.part === 2 ? 'Cue card' : `${s.questions.length} câu hỏi`}</span>${statusBadge('speaking', s.id)}</div>
        </a>`).join('')}</div>
    </div>`,
    mount(root) { bindFilters(root, 'speaking', render); },
  };
};

function speakingSession(id) {
  const set = findContent('speaking', id);
  if (!set) return VIEWS.notfound();
  const questions = set.part === 2 ? [set.cue] : set.questions;
  const saved = S().progress.speaking[id] || {};
  const recs = sessionRecordings[id] || (sessionRecordings[id] = []);
  setLastSession('speaking', id, set.title, `#/speaking/${id}`);

  const html = `<div class="page speaking-page">
    ${backLink('#/speaking', 'Danh sách chủ đề Speaking')}
    <div class="speaking-layout">
      <div class="speaking-main">
        <section class="card stage-card">
          <div class="stage-head">
            <span class="badge badge-speaking">Part ${set.part} · ${esc(set.title)}</span>
            <span class="muted small" id="q-pos"></span>
          </div>
          <div id="q-content" class="q-stage"></div>
          <div class="stage-nav">
            <button class="btn btn-ghost btn-sm" type="button" data-action="prev-q">${icon('chevron-left')}Câu trước</button>
            <button class="btn btn-ghost btn-sm" type="button" data-action="speak-q">${icon('volume-2')}Nghe câu hỏi</button>
            <button class="btn btn-ghost btn-sm" type="button" data-action="next-q">Câu tiếp${icon('chevron-right')}</button>
          </div>
        </section>
        <section class="card timer-card" id="timer-card">
          <div class="timer-display">
            <p class="eyebrow" id="phase-label"></p>
            <p class="timer-big" id="sp-timer">00:00</p>
            <div class="timer-track"><div id="sp-bar"></div></div>
          </div>
          <div class="rec-controls">
            <button class="btn btn-primary" type="button" data-action="start">${icon('play')}<span id="start-label">Bắt đầu</span></button>
            <button class="btn btn-ghost" type="button" data-action="stop">${icon('square')}Dừng</button>
            <button class="btn btn-record" type="button" data-action="record" id="rec-btn">${icon('mic')}<span id="rec-label">Ghi âm</span></button>
          </div>
          <label class="switch"><input type="checkbox" id="auto-rec" ${saved.autoRec === false ? '' : 'checked'}><span class="switch-ui"></span>Tự động ghi âm khi bắt đầu phần nói</label>
          <div class="rec-status" id="rec-status" aria-live="polite"></div>
        </section>
        <section class="card">
          <div class="card-head"><h2>Bản ghi âm</h2><span class="muted small">Lưu trong phiên làm việc · tải xuống để giữ lâu dài</span></div>
          <div id="recordings"></div>
        </section>
      </div>
      <aside class="speaking-side">
        <section class="card">
          <div class="card-head"><h2>Ghi chú ý tưởng</h2></div>
          <textarea class="input notes" id="sp-notes" rows="6" placeholder="Ghi từ khóa, ý chính, ví dụ…">${esc(saved.notes || '')}</textarea>
          <p class="save-status" id="notes-status">Ghi chú được tự động lưu</p>
        </section>
        <section class="card">
          <div class="card-head"><h2>Từ vựng gợi ý</h2></div>
          <ul class="vocab-hints">${set.vocab.map(([w, m]) => `<li><button type="button" class="icon-btn sm" data-say="${esc(w)}" aria-label="Phát âm ${esc(w)}">${icon('volume-2')}</button><strong>${esc(w)}</strong><span>${esc(m)}</span></li>`).join('')}</ul>
        </section>
        <section class="card">
          <div class="card-head"><h2>Cấu trúc câu</h2></div>
          <ul class="structure-list">${set.structures.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </section>
        <section class="card">
          <div class="card-head"><h2>Tự đánh giá</h2></div>
          <p class="muted small">Nghe lại bản ghi và chọn band cho từng tiêu chí.</p>
          <form id="sp-assess" class="criteria-form compact">
            ${CRITERIA.speaking.map((c) => `<label class="criteria-field"><div><strong>${esc(c.name)}</strong><span>${esc(c.desc)}</span></div>${bandSelect(c.key, (saved.scores || {})[c.key])}</label>`).join('')}
          </form>
          <p class="overall-line">Band tổng: <strong id="sp-overall">—</strong></p>
          <button class="btn btn-primary btn-block" type="button" data-action="save-assess">${icon('save')}Lưu kết quả</button>
        </section>
      </aside>
    </div>
  </div>`;

  return {
    title: 'Speaking Practice',
    subtitle: `Part ${set.part} · ${set.title}`,
    html,
    mount(root) {
      Tracker.start('speaking');
      let qIndex = 0;
      let phase = 'idle';
      const recorder = new Recorder();
      let recTick = null;
      const timerCard = $('#timer-card', root);
      const statusEl = $('#rec-status', root);
      const phaseSeconds = () => (phase === 'prep' ? set.prepTime : set.answerTime);

      const setStatus = (html, cls = '') => { statusEl.className = `rec-status ${cls}`; statusEl.innerHTML = html; refreshIcons(); };
      const renderQuestion = () => {
        $('#q-pos', root).textContent = questions.length > 1 ? `Câu ${qIndex + 1}/${questions.length}` : 'Cue card';
        $('#q-content', root).innerHTML = set.part === 2
          ? `<div class="cue-card"><p class="cue-title">${esc(set.cue)}</p><p class="cue-sub">You should say:</p><ul>${set.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></div>`
          : `<p class="q-big">${esc(questions[qIndex])}</p>`;
        $('[data-action="prev-q"]', root).disabled = qIndex === 0;
        $('[data-action="next-q"]', root).disabled = qIndex === questions.length - 1;
      };
      const renderPhase = () => {
        const label = { idle: set.prepTime ? `Sẵn sàng · ${set.prepTime}s chuẩn bị + ${set.answerTime}s nói` : `Sẵn sàng · ${set.answerTime} giây trả lời`, prep: 'Thời gian chuẩn bị', speak: 'Thời gian trả lời', done: 'Đã hết giờ' }[phase];
        $('#phase-label', root).textContent = label;
        timerCard.dataset.phase = phase;
        $('#start-label', root).textContent = phase === 'prep' ? 'Bắt đầu nói ngay' : phase === 'speak' ? 'Đang nói…' : 'Bắt đầu';
        $('[data-action="start"]', root).disabled = phase === 'speak';
      };
      const onTick = (sec) => {
        const totalPhase = phase === 'idle' || phase === 'done' ? (set.prepTime || set.answerTime) : phaseSeconds();
        $('#sp-timer', root).textContent = fmtClock(sec);
        $('#sp-bar', root).style.width = `${totalPhase ? (1 - sec / totalPhase) * 100 : 0}%`;
      };
      const timer = new Countdown(set.prepTime || set.answerTime, { onTick, onEnd: () => onPhaseEnd() });

      const renderRecordings = () => {
        const box = $('#recordings', root);
        if (!recs.length) {
          box.innerHTML = emptyState('mic-off', 'Chưa có bản ghi', 'Nhấn "Ghi âm" hoặc "Bắt đầu" để thu câu trả lời của bạn.');
        } else {
          box.innerHTML = `<ul class="rec-list">${recs.map((r, i) => `
            <li class="rec-item">
              <div class="rec-info"><strong>${set.part === 2 ? 'Cue card' : `Câu ${r.q + 1}`}</strong><span class="muted small">${fmtClock(r.duration)} · ${esc(fmtDateTime(r.at))}</span></div>
              <audio controls preload="metadata" src="${r.url}"></audio>
              <div class="rec-actions">
                <a class="icon-btn" href="${r.url}" download="speaking-${esc(id)}-${i + 1}.${r.type.includes('ogg') ? 'ogg' : r.type.includes('mp4') ? 'm4a' : 'webm'}" aria-label="Tải bản ghi">${icon('download')}</a>
                <button class="icon-btn" type="button" data-del-rec="${i}" aria-label="Xóa bản ghi">${icon('trash-2')}</button>
              </div>
            </li>`).join('')}</ul>`;
        }
        refreshIcons();
      };

      const startRecording = async () => {
        if (recorder.active) return true;
        setStatus(`<span class="spinner"></span>Đang yêu cầu quyền truy cập micro…`, 'is-loading');
        try {
          await recorder.start();
          const t0 = Date.now();
          root.classList.add('is-recording');
          $('#rec-label', root).textContent = 'Dừng ghi âm';
          const tick = () => setStatus(`<span class="rec-dot"></span>Đang ghi âm · ${fmtClock((Date.now() - t0) / 1000)}`, 'is-recording');
          tick();
          recTick = setInterval(tick, 500);
          return true;
        } catch (err) {
          setStatus(`${icon('circle-alert')}<span>${esc(micErrorMessage(err))}</span>`, 'is-error');
          return false;
        }
      };
      const stopRecording = async () => {
        clearInterval(recTick);
        root.classList.remove('is-recording');
        $('#rec-label', root).textContent = 'Ghi âm';
        if (!recorder.active) return;
        const rec = await recorder.stop();
        if (rec && rec.blob.size > 0) {
          recs.unshift({ ...rec, q: qIndex, at: new Date().toISOString() });
          renderRecordings();
          setStatus(`${icon('circle-check')}<span>Đã lưu bản ghi ${fmtClock(rec.duration)}. Nghe lại bên dưới.</span>`, 'is-success');
        } else {
          setStatus(`${icon('circle-alert')}<span>Bản ghi trống. Hãy kiểm tra micro.</span>`, 'is-error');
        }
      };

      const startSpeak = async () => {
        phase = 'speak';
        timer.set(set.answerTime);
        renderPhase();
        if ($('#auto-rec', root).checked) await startRecording();
        if (phase === 'speak') timer.start();
      };
      const onPhaseEnd = async () => {
        if (phase === 'prep') { toast('Hết thời gian chuẩn bị. Bắt đầu nói!', 'info'); await startSpeak(); return; }
        if (phase === 'speak') {
          phase = 'done';
          renderPhase();
          await stopRecording();
          toast('Hết thời gian trả lời.', 'info');
        }
      };
      const resetTimer = () => {
        timer.pause();
        phase = 'idle';
        timer.set(set.prepTime || set.answerTime);
        renderPhase();
      };
      const stopAll = async () => {
        resetTimer();
        await stopRecording();
      };

      renderQuestion();
      renderPhase();
      onTick(timer.remaining);
      renderRecordings();
      if (!Recorder.isSupported()) setStatus(`${icon('circle-alert')}<span>${esc(micErrorMessage({ name: 'NotSupportedError' }))}</span>`, 'is-error');

      const saveNotes = debounce(() => {
        S().progress.speaking[id] = { ...(S().progress.speaking[id] || {}), notes: $('#sp-notes', root).value };
        Store.save();
        $('#notes-status', root).textContent = `Đã lưu lúc ${fmtNowTime()}`;
      }, 600);
      $('#sp-notes', root).addEventListener('input', saveNotes);
      $('#auto-rec', root).addEventListener('change', (e) => {
        S().progress.speaking[id] = { ...(S().progress.speaking[id] || {}), autoRec: e.target.checked };
        Store.save();
      });

      const assess = $('#sp-assess', root);
      const computeOverall = () => {
        const vals = CRITERIA.speaking.map((c) => Number(assess.elements[c.key].value)).filter(Boolean);
        return vals.length === 4 ? roundHalf(vals.reduce((a, b) => a + b, 0) / 4) : null;
      };
      assess.addEventListener('change', () => { $('#sp-overall', root).textContent = fmtBand(computeOverall()); });
      $('#sp-overall', root).textContent = fmtBand(computeOverall());

      root.addEventListener('click', async (e) => {
        const say = e.target.closest('[data-say]');
        if (say) { speakWord(say.dataset.say); return; }
        const del = e.target.closest('[data-del-rec]');
        if (del) {
          const ok = await confirmDialog({ title: 'Xóa bản ghi?', message: 'Bản ghi âm này sẽ bị xóa khỏi phiên làm việc.', confirmText: 'Xóa', danger: true });
          if (!ok) return;
          const [removed] = recs.splice(Number(del.dataset.delRec), 1);
          if (removed) URL.revokeObjectURL(removed.url);
          renderRecordings();
          toast('Đã xóa bản ghi.', 'success');
          return;
        }
        const btn = e.target.closest('[data-action]');
        if (!btn || btn.disabled) return;
        switch (btn.dataset.action) {
          case 'prev-q': await stopAll(); qIndex = Math.max(0, qIndex - 1); renderQuestion(); break;
          case 'next-q': await stopAll(); qIndex = Math.min(questions.length - 1, qIndex + 1); renderQuestion(); break;
          case 'speak-q': speakWord(questions[qIndex]); break;
          case 'start':
            if (phase === 'prep') { timer.pause(); await startSpeak(); break; }
            if (set.prepTime) { phase = 'prep'; timer.set(set.prepTime); renderPhase(); timer.start(); } else { await startSpeak(); }
            break;
          case 'stop': await stopAll(); break;
          case 'record':
            if (recorder.active) await stopRecording(); else await startRecording();
            break;
          case 'save-assess': {
            const overall = computeOverall();
            if (overall == null) { toast('Vui lòng chọn band cho cả 4 tiêu chí.', 'warning'); return; }
            const scores = Object.fromEntries(CRITERIA.speaking.map((c) => [c.key, Number(assess.elements[c.key].value)]));
            S().progress.speaking[id] = { ...(S().progress.speaking[id] || {}), scores };
            recordAttempt({ skill: 'speaking', refId: id, title: `Part ${set.part}: ${set.title}`, band: overall, scores, recordings: recs.length });
            toast(`Đã lưu kết quả Speaking: band ${fmtBand(overall)}.`, 'success');
            break;
          }
          default: break;
        }
      });

      return () => {
        timer.pause();
        clearInterval(recTick);
        if (recorder.active) {
          recorder.stop().then((rec) => { if (rec && rec.blob.size) recs.unshift({ ...rec, q: qIndex, at: new Date().toISOString() }); });
        }
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      };
    },
  };
}

/* ===== Vocabulary ===== */
const vocabState = { topic: 'all', mode: 'cards', hideLearned: false, index: 0, query: '' };

VIEWS.vocabulary = () => {
  const learned = S().vocab.learned;
  const topics = [...new Set(DATA.vocabulary.map((v) => v.topic))];
  const q = vocabState.query.trim().toLowerCase();
  const list = DATA.vocabulary.filter((v) => (vocabState.topic === 'all' || v.topic === vocabState.topic)
    && (!vocabState.hideLearned || !learned[v.id])
    && (!q || v.word.toLowerCase().includes(q) || v.vi.toLowerCase().includes(q)));
  vocabState.index = clamp(vocabState.index, 0, Math.max(0, list.length - 1));
  const learnedCount = DATA.vocabulary.filter((v) => learned[v.id]).length;
  const topicCount = (t) => DATA.vocabulary.filter((v) => v.topic === t).length;
  const topicLearned = (t) => DATA.vocabulary.filter((v) => v.topic === t && learned[v.id]).length;
  const card = list[vocabState.index];

  const cardsHTML = card ? `
    <div class="flash-wrap">
      <div class="flashcard" id="flashcard" tabindex="0" role="button" aria-label="Thẻ từ vựng ${esc(card.word)}. Nhấn để lật thẻ.">
        <div class="flash-inner">
          <div class="flash-face flash-front">
            <span class="tag">${esc(card.topic)}</span>
            <p class="flash-word">${esc(card.word)}</p>
            <p class="flash-ipa">${esc(card.ipa)} · <em>${esc(card.pos)}</em></p>
            <p class="flash-hint">${icon('rotate-3d')}Nhấn để xem nghĩa</p>
          </div>
          <div class="flash-face flash-back">
            <p class="flash-meaning">${esc(card.vi)}</p>
            <p class="flash-syn"><span>Đồng nghĩa</span>${card.syn.map((s) => `<span class="tag">${esc(s)}</span>`).join('')}</p>
            <p class="flash-ex">“${esc(card.ex)}”</p>
          </div>
        </div>
      </div>
      <div class="flash-controls">
        <button class="icon-btn" type="button" data-action="prev" aria-label="Thẻ trước" ${vocabState.index === 0 ? 'disabled' : ''}>${icon('chevron-left')}</button>
        <span class="muted small">${vocabState.index + 1} / ${list.length}</span>
        <button class="icon-btn" type="button" data-action="next" aria-label="Thẻ tiếp" ${vocabState.index >= list.length - 1 ? 'disabled' : ''}>${icon('chevron-right')}</button>
      </div>
      <div class="flash-actions">
        <button class="btn btn-ghost" type="button" data-say="${esc(card.word)}">${icon('volume-2')}Phát âm</button>
        <button class="btn ${learned[card.id] ? 'btn-ghost' : 'btn-primary'}" type="button" data-toggle-learned="${card.id}">${icon(learned[card.id] ? 'rotate-ccw' : 'check')}${learned[card.id] ? 'Đánh dấu cần ôn' : 'Đã thuộc từ này'}</button>
      </div>
      <p class="kbd-hint">Phím tắt: <kbd>Space</kbd> lật thẻ · <kbd>←</kbd> <kbd>→</kbd> chuyển thẻ · <kbd>K</kbd> đánh dấu đã thuộc</p>
    </div>` : '';

  const listHTML = `<div class="vocab-list">${list.map((v) => `
    <article class="card vocab-item ${learned[v.id] ? 'is-learned' : ''}">
      <div class="vocab-item-head">
        <div><h3>${esc(v.word)} <span class="muted small">${esc(v.pos)}</span></h3><p class="flash-ipa">${esc(v.ipa)}</p></div>
        <div class="vocab-item-actions">
          <button class="icon-btn" type="button" data-say="${esc(v.word)}" aria-label="Phát âm ${esc(v.word)}">${icon('volume-2')}</button>
          <button class="icon-btn ${learned[v.id] ? 'is-on' : ''}" type="button" data-toggle-learned="${v.id}" aria-label="${learned[v.id] ? 'Bỏ đánh dấu đã thuộc' : 'Đánh dấu đã thuộc'}">${icon(learned[v.id] ? 'circle-check' : 'circle')}</button>
        </div>
      </div>
      <p class="vocab-meaning">${esc(v.vi)}</p>
      <p class="small"><span class="muted">Đồng nghĩa:</span> ${esc(v.syn.join(', '))}</p>
      <p class="small vocab-ex">“${esc(v.ex)}”</p>
    </article>`).join('')}</div>`;

  return {
    title: 'Vocabulary',
    subtitle: 'Flashcards từ vựng IELTS theo chủ đề',
    html: `<div class="page vocab-page">
      <div class="page-intro">
        <div><h1>Vocabulary</h1><p class="muted">Ôn từ vựng học thuật theo chủ đề thường gặp trong IELTS.</p></div>
        <div class="vocab-progress card">
          <p class="small muted">Đã thuộc</p>
          <p class="stat-value">${learnedCount}<span> / ${DATA.vocabulary.length}</span></p>
          <div class="progress"><div class="progress-fill" style="width:${(learnedCount / DATA.vocabulary.length) * 100}%"></div></div>
        </div>
      </div>
      <div class="toolbar">
        <div class="chips" role="group">
          <button type="button" class="chip ${vocabState.topic === 'all' ? 'is-active' : ''}" data-topic="all">Tất cả</button>
          ${topics.map((t) => `<button type="button" class="chip ${vocabState.topic === t ? 'is-active' : ''}" data-topic="${esc(t)}">${esc(t)} <span class="chip-count">${topicLearned(t)}/${topicCount(t)}</span></button>`).join('')}
        </div>
      </div>
      <div class="toolbar">
        <label class="search">${icon('search')}<input class="input" type="search" placeholder="Tìm từ hoặc nghĩa…" value="${esc(vocabState.query)}" data-search aria-label="Tìm từ vựng"></label>
        <label class="switch"><input type="checkbox" data-hide ${vocabState.hideLearned ? 'checked' : ''}><span class="switch-ui"></span>Ẩn từ đã thuộc</label>
        <div class="segmented" role="group" aria-label="Chế độ hiển thị">
          <button type="button" class="${vocabState.mode === 'cards' ? 'is-active' : ''}" data-mode="cards">${icon('layers')}Flashcard</button>
          <button type="button" class="${vocabState.mode === 'list' ? 'is-active' : ''}" data-mode="list">${icon('list')}Danh sách</button>
        </div>
      </div>
      ${list.length ? (vocabState.mode === 'cards' ? cardsHTML : listHTML)
        : emptyState(vocabState.hideLearned ? 'party-popper' : 'search-x', vocabState.hideLearned && !q ? 'Bạn đã thuộc hết từ trong chủ đề này' : 'Không tìm thấy từ phù hợp', vocabState.hideLearned ? 'Tắt "Ẩn từ đã thuộc" để ôn lại.' : 'Thử từ khóa hoặc chủ đề khác.')}
    </div>`,
    mount(root) {
      const flip = () => { const fc = $('#flashcard', root); if (fc) fc.classList.toggle('is-flipped'); };
      const toggleLearned = (vid) => {
        if (S().vocab.learned[vid]) delete S().vocab.learned[vid]; else S().vocab.learned[vid] = new Date().toISOString();
        Store.save();
        const nowLearned = !!S().vocab.learned[vid];
        if (vocabState.mode === 'cards' && nowLearned && !vocabState.hideLearned && vocabState.index < list.length - 1) vocabState.index += 1;
        toast(nowLearned ? 'Đã đánh dấu là đã thuộc.' : 'Đã chuyển về danh sách cần ôn.', 'success');
        render();
      };
      root.addEventListener('click', (e) => {
        const t = e.target;
        const topic = t.closest('[data-topic]');
        if (topic) { vocabState.topic = topic.dataset.topic; vocabState.index = 0; render(); return; }
        const mode = t.closest('[data-mode]');
        if (mode) { vocabState.mode = mode.dataset.mode; render(); return; }
        const say = t.closest('[data-say]');
        if (say) { speakWord(say.dataset.say); return; }
        const tl = t.closest('[data-toggle-learned]');
        if (tl) { toggleLearned(tl.dataset.toggleLearned); return; }
        const act = t.closest('[data-action]');
        if (act && !act.disabled) { vocabState.index += act.dataset.action === 'next' ? 1 : -1; render(); return; }
        if (t.closest('#flashcard')) flip();
      });
      const search = $('[data-search]', root);
      search.addEventListener('input', debounce(() => {
        vocabState.query = search.value;
        vocabState.index = 0;
        render();
        const s2 = $('#view [data-search]');
        if (s2) { s2.focus(); s2.setSelectionRange(s2.value.length, s2.value.length); }
      }, 300));
      $('[data-hide]', root).addEventListener('change', (e) => { vocabState.hideLearned = e.target.checked; vocabState.index = 0; render(); });
      const onKey = (e) => {
        if (vocabState.mode !== 'cards' || !card) return;
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || $('.modal-backdrop')) return;
        if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
        if (e.key === 'ArrowRight' && vocabState.index < list.length - 1) { vocabState.index += 1; render(); }
        if (e.key === 'ArrowLeft' && vocabState.index > 0) { vocabState.index -= 1; render(); }
        if (e.key.toLowerCase() === 'k') toggleLearned(card.id);
      };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    },
  };
};

/* ===== Statistics ===== */
const statsState = { skill: 'all' };

VIEWS.statistics = () => {
  const s = S();
  const total = totalMinutes();
  const days14 = lastDays(14);
  const overall = overallBand();
  const target = s.profile.targetBand;
  const history = s.attempts.filter((a) => statsState.skill === 'all' || a.skill === statsState.skill).slice().reverse();
  const skillMins = Object.keys(SKILLS).map((k) => ({ k, min: skillMinutes(k) }));
  const maxSkillMin = Math.max(1, ...skillMins.map((x) => x.min));
  const activeDays = Object.keys(s.activity).filter((k) => dayTotal(k) > 0).length;
  const gap = overall != null ? target - overall : null;

  return {
    title: 'Statistics & Progress',
    subtitle: 'Theo dõi thời gian, kết quả và lịch sử luyện tập',
    html: `<div class="page">
      <div class="page-intro">
        <div><h1>Statistics & Progress</h1><p class="muted">Dữ liệu được lưu cục bộ trên trình duyệt này.</p></div>
        <div class="intro-actions">
          <button class="btn btn-ghost" type="button" data-action="export">${icon('download')}Xuất dữ liệu</button>
          <button class="btn btn-ghost btn-danger-text" type="button" data-action="reset">${icon('trash-2')}Xóa dữ liệu</button>
        </div>
      </div>
      <section class="stat-grid">
        <div class="card stat-card"><div class="stat-icon">${icon('clock')}</div><p class="stat-label">Tổng thời gian học</p><p class="stat-value">${fmtMinutes(total)}</p><p class="stat-foot">${activeDays} ngày có hoạt động</p></div>
        <div class="card stat-card"><div class="stat-icon">${icon('list-checks')}</div><p class="stat-label">Bài đã hoàn thành</p><p class="stat-value">${s.attempts.length}</p><p class="stat-foot">${Object.keys(SKILLS).map((k) => `${SKILLS[k].label[0]}: ${s.attempts.filter((a) => a.skill === k).length}`).join(' · ')}</p></div>
        <div class="card stat-card"><div class="stat-icon">${icon('flame')}</div><p class="stat-label">Chuỗi ngày học</p><p class="stat-value">${getStreak()} <span>ngày</span></p><p class="stat-foot">Tính cả hôm nay nếu đã học</p></div>
        <div class="card stat-card"><div class="stat-icon">${icon('target')}</div><p class="stat-label">Band hiện tại / mục tiêu</p><p class="stat-value">${fmtBand(overall)} <span>/ ${fmtBand(target)}</span></p><p class="stat-foot">${gap == null ? 'Hoàn thành bài để có ước tính' : gap <= 0 ? 'Đã đạt mục tiêu — hãy duy trì!' : `Cần thêm ${gap.toFixed(1)} band`}</p></div>
      </section>
      <section class="grid-2">
        <div class="card">
          <div class="card-head"><h2>Thời gian học 14 ngày</h2><span class="muted small">phút/ngày</span></div>
          ${barChart(days14.map((d, i) => ({ label: `${d.date.getDate()}/${d.date.getMonth() + 1}`, value: Math.round(d.min), active: i === 13 })), { format: (v) => `${v}` })}
        </div>
        <div class="card">
          <div class="card-head"><h2>Band theo kỹ năng</h2><span class="muted small">Vạch dọc = mục tiêu</span></div>
          <div class="skill-rows">${skillProgressRows()}</div>
        </div>
      </section>
      <section class="grid-2">
        <div class="card">
          <div class="card-head"><h2>Phân bổ thời gian</h2></div>
          <div class="hbars">${skillMins.map(({ k, min }) => `
            <div class="hbar-row">
              <span class="hbar-label"><span class="skill-dot" style="--c:var(--c-${k})"></span>${SKILLS[k].label}</span>
              <div class="hbar-track"><div class="hbar-fill" style="width:${(min / maxSkillMin) * 100}%;background:var(--c-${k})"></div></div>
              <span class="hbar-value">${fmtMinutes(min)}</span>
            </div>`).join('')}</div>
        </div>
        <div class="card">
          <div class="card-head"><h2>Tiến độ tới mục tiêu</h2></div>
          ${overall == null ? emptyState('chart-no-axes-column', 'Chưa có dữ liệu band', 'Hoàn thành ít nhất một bài Listening hoặc Reading, hoặc tự đánh giá Writing/Speaking.')
          : `<div class="goal-meter">
              <div class="goal-scale">${[4, 5, 6, 7, 8, 9].map((b) => `<span style="left:${((b - 4) / 5) * 100}%">${b}</span>`).join('')}</div>
              <div class="goal-track">
                <div class="goal-fill" style="width:${clamp(((overall - 4) / 5) * 100, 0, 100)}%"></div>
                <span class="goal-target" style="left:${clamp(((target - 4) / 5) * 100, 0, 100)}%"><span>Mục tiêu ${fmtBand(target)}</span></span>
              </div>
              <p class="muted small">Band tổng ước tính ${fmtBand(overall)} = trung bình các kỹ năng đã có dữ liệu (Listening/Reading quy đổi tự động, Writing/Speaking theo tự đánh giá).</p>
            </div>`}
        </div>
      </section>
      <section class="card">
        <div class="card-head">
          <h2>Lịch sử luyện tập</h2>
          <select class="select select-sm" data-skill-filter aria-label="Lọc theo kỹ năng">
            <option value="all">Tất cả kỹ năng</option>
            ${Object.entries(SKILLS).map(([k, sk]) => `<option value="${k}" ${statsState.skill === k ? 'selected' : ''}>${sk.label}</option>`).join('')}
          </select>
        </div>
        ${history.length ? `<div class="table-wrap"><table class="table">
          <thead><tr><th>Thời gian</th><th>Kỹ năng</th><th>Bài luyện</th><th>Kết quả</th><th>Band</th><th><span class="sr-only">Thao tác</span></th></tr></thead>
          <tbody>${history.map((a) => `<tr>
            <td>${esc(fmtDateTime(a.date))}</td>
            <td><span class="skill-dot" style="--c:var(--c-${a.skill})"></span>${SKILLS[a.skill].label}</td>
            <td>${esc(a.title)}</td>
            <td>${a.total ? `${a.score}/${a.total}` : a.words ? `${a.words} từ` : a.recordings != null ? `${a.recordings} bản ghi` : '—'}</td>
            <td><span class="pill">${fmtBand(a.band)}</span></td>
            <td class="td-actions"><button class="icon-btn" type="button" data-del="${a.id}" aria-label="Xóa bản ghi lịch sử">${icon('trash-2')}</button></td>
          </tr>`).join('')}</tbody></table></div>`
        : emptyState('history', 'Chưa có lịch sử', 'Kết quả các bài luyện tập sẽ hiển thị tại đây.')}
      </section>
    </div>`,
    mount(root) {
      $('[data-skill-filter]', root).addEventListener('change', (e) => { statsState.skill = e.target.value; render(); });
      root.addEventListener('click', async (e) => {
        const del = e.target.closest('[data-del]');
        if (del) {
          const ok = await confirmDialog({ title: 'Xóa kết quả này?', message: 'Kết quả sẽ bị xóa khỏi lịch sử và thống kê.', confirmText: 'Xóa', danger: true });
          if (!ok) return;
          S().attempts = S().attempts.filter((a) => a.id !== del.dataset.del);
          Store.save();
          toast('Đã xóa kết quả.', 'success');
          render();
          return;
        }
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        if (btn.dataset.action === 'export') {
          const blob = new Blob([JSON.stringify(S(), null, 2)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `lexis-ielts-data-${dateKey()}.json`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          toast('Đã xuất dữ liệu học tập.', 'success');
        }
        if (btn.dataset.action === 'reset') {
          const ok = await confirmDialog({ title: 'Xóa toàn bộ dữ liệu?', message: 'Tiến độ, lịch sử, bản nháp, lịch học và từ vựng đã thuộc sẽ bị xóa vĩnh viễn khỏi trình duyệt này. Nên xuất dữ liệu trước khi xóa.', confirmText: 'Xóa toàn bộ', danger: true });
          if (!ok) return;
          Store.reset();
          toast('Đã xóa toàn bộ dữ liệu.', 'success');
          render();
        }
      });
    },
  };
};

VIEWS.notfound = () => ({
  title: 'Không tìm thấy trang',
  subtitle: '',
  html: `<div class="page">${emptyState('compass', 'Không tìm thấy nội dung', 'Đường dẫn không tồn tại hoặc bài luyện đã bị gỡ.', '<a class="btn btn-primary" href="#/dashboard">Về Dashboard</a>')}</div>`,
});

/* ---------------------------------------------------------
   7. ROUTER & BOOTSTRAP
   --------------------------------------------------------- */
let currentCleanup = null;
/* Theme màu theo từng khu vực (xem style.css → THEMES) */
const ROUTE_THEMES = { listening: 'green' };

/* Hiệu ứng gợn sóng khi bấm nút (chỉ trong khu vực có theme) */
function attachRipple() {
  document.addEventListener('pointerdown', (e) => {
    if (!document.body.dataset.theme) return;
    const el = e.target.closest('.btn, .chip, .play-btn, .nav-num');
    if (!el || el.disabled) return;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.6;
    const r = document.createElement('span');
    r.className = 'ripple';
    r.style.width = r.style.height = `${size}px`;
    r.style.left = `${e.clientX - rect.left - size / 2}px`;
    r.style.top = `${e.clientY - rect.top - size / 2}px`;
    el.appendChild(r);
    r.addEventListener('animationend', () => r.remove());
  });
}

function parseRoute() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  return { name: parts[0] || 'dashboard', id: parts[1] ? decodeURIComponent(parts[1]) : null };
}

function updateChrome() {
  const streakEl = $('#streak-count');
  if (streakEl) streakEl.textContent = getStreak();
  const targetEl = $('#side-target');
  if (targetEl) targetEl.textContent = fmtBand(S().profile.targetBand);
  const currentEl = $('#side-current');
  if (currentEl) currentEl.textContent = fmtBand(overallBand());
  const name = S().profile.name;
  const avatar = $('#avatar');
  if (avatar) avatar.textContent = name ? name.trim().charAt(0).toUpperCase() : 'L';
}

function render() {
  if (currentCleanup) {
    try { currentCleanup(); } catch (err) { console.error(err); }
    currentCleanup = null;
  }
  Tracker.stop();
  const { name, id } = parseRoute();
  const factory = VIEWS[name] || VIEWS.notfound;
  const viewEl = $('#view');
  let view;
  try {
    view = factory({ id });
  } catch (err) {
    console.error(err);
    view = {
      title: 'Đã xảy ra lỗi',
      subtitle: '',
      html: `<div class="page">${emptyState('circle-alert', 'Không thể hiển thị trang', 'Đã xảy ra lỗi khi tải nội dung. Hãy tải lại trang.', '<button class="btn btn-primary" type="button" onclick="location.reload()">Tải lại</button>')}</div>`,
    };
  }
  $('#page-title').textContent = view.title;
  $('#page-subtitle').textContent = view.subtitle || '';
  document.title = `${view.title} · Lexis IELTS`;
  $$('.nav-link').forEach((a) => {
    const active = a.dataset.route === (VIEWS[name] ? name : '');
    a.classList.toggle('is-active', active);
    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  document.body.dataset.theme = ROUTE_THEMES[name] || '';
  viewEl.innerHTML = view.html;
  refreshIcons();
  if (view.mount) {
    const cleanup = view.mount(viewEl.firstElementChild);
    currentCleanup = typeof cleanup === 'function' ? cleanup : null;
  }
  updateChrome();
  closeSidebar();
  window.scrollTo(0, 0);
  viewEl.focus({ preventScroll: true });
}

function openSidebar() { document.body.classList.add('sidebar-open'); }
function closeSidebar() { document.body.classList.remove('sidebar-open'); }

function init() {
  Store.load();
  $('#menu-btn').addEventListener('click', () => (document.body.classList.contains('sidebar-open') ? closeSidebar() : openSidebar()));
  $('#overlay').addEventListener('click', closeSidebar);
  $('#settings-btn').addEventListener('click', openSettings);
  $('#side-goal').addEventListener('click', openSettings);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSidebar(); });
  window.addEventListener('hashchange', render);
  attachRipple();
  window.addEventListener('beforeunload', () => { if (currentCleanup) { try { currentCleanup(); } catch (e) { /* bỏ qua */ } } });
  if (!location.hash) history.replaceState(null, '', '#/dashboard');
  render();
  document.body.classList.remove('is-loading');
  if (!Store.available) toast('Trình duyệt đang chặn LocalStorage — tiến độ sẽ không được lưu sau khi đóng trang.', 'warning');
}

document.addEventListener('DOMContentLoaded', init);

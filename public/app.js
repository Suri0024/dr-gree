/* Dr Gree – MBBS Study Buddy. Vanilla JS single-page app; all data lives in localStorage. */
(() => {
  'use strict';

  const D = window.DG_DATA;
  const KEY = 'drgree.v1';
  const DUR = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };
  const MODE_LABEL = { focus: 'Focus Time', short: 'Short Break', long: 'Long Break' };
  const MODE_TAB = { focus: 'Pomodoro', short: 'Short Break', long: 'Long Break' };
  const STATUS = { todo: 'Not Started', studying: 'Studying', done: 'Completed' };
  const PETALS = ['#F48FB1', '#CE93D8', '#F8BBD0', '#B39DDB', '#FFA6C9', '#F7A1C4', '#E1BEE7'];

  /* ---------- utilities ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parseDay = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseDay(k); d.setDate(d.getDate() + n); return dayKey(d); };
  const dayDiff = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
  const img = (file, w) => `/.netlify/images?url=/img/${file}&w=${w}&fm=webp`;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const fmtDate = (k, opts) => parseDay(k).toLocaleDateString('en-GB', opts);
  const mmss = (sec) => `${pad(Math.floor(sec / 60))}:${pad(sec % 60)}`;
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  const ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.8 12h2.4M18.8 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7"/></svg>',
    play: '<svg viewBox="0 0 24 24" class="fill"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" class="fill"><rect x="6.5" y="5" width="4" height="14" rx="1.5"/><rect x="13.5" y="5" width="4" height="14" rx="1.5"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>',
    skip: '<svg viewBox="0 0 24 24"><path d="M6 5.5l9 6.5-9 6.5zM18 5v14"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>',
    edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
    bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4"/></svg>',
    chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  };

  /* ---------- state ---------- */
  function defaultExams() {
    return D.exams.map((e) => ({ id: e.id, topics: e.topics.map((t) => ({ id: uid(), name: t, status: 'todo' })) }));
  }
  function defaultState() {
    return {
      v: 1,
      createdAt: Date.now(),
      dailyGoal: 3,
      goalByDay: {},
      sessions: [],
      rewards: { stars: 0, flowers: 0, flowerDays: {}, milestones: [], streakBadges: [], bestStreak: 0 },
      exams: defaultExams(),
      notes: [{
        id: uid(), subject: 'General', title: 'Welcome to your diary 💗', updated: Date.now(),
        body: 'Write quick revision points, mnemonics or little reminders here.\nTap a note to edit it, and use the subject chips to keep things tidy.',
      }],
      routine: { day: '', done: {} },
      settings: { sound: true, vibrate: true, keepAwake: true, wakeReminder: true, bedReminder: false },
      reminderFired: {},
      timer: { mode: 'focus', status: 'idle', endAt: 0, remaining: DUR.focus, examId: 'oph', cycle: 0 },
      gardenSeen: 0,
      pendingCelebration: null,
    };
  }
  function load() {
    const base = defaultState();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!raw || typeof raw !== 'object') return base;
      return normalize(raw, base);
    } catch { return base; }
  }
  function normalize(raw, base = defaultState()) {
    const s = { ...base, ...raw };
    s.rewards = { ...base.rewards, ...(raw.rewards || {}) };
    s.settings = { ...base.settings, ...(raw.settings || {}) };
    s.timer = { ...base.timer, ...(raw.timer || {}) };
    s.routine = { ...base.routine, ...(raw.routine || {}) };
    s.sessions = Array.isArray(raw.sessions) ? raw.sessions : [];
    s.notes = Array.isArray(raw.notes) ? raw.notes : base.notes;
    const saved = Array.isArray(raw.exams) ? raw.exams : [];
    s.exams = base.exams.map((e) => saved.find((x) => x.id === e.id && Array.isArray(x.topics)) || e);
    return s;
  }
  let S = load();
  let saveFailed = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; }
    catch { if (!saveFailed) toast('Hmm, this device couldn’t save just now. Free up a little space and try again 💗'); saveFailed = true; }
  }

  /* ---------- derived data ---------- */
  const today = () => dayKey();
  const goalFor = (k) => S.goalByDay[k] ?? S.dailyGoal;
  const countOn = (k) => S.sessions.filter((s) => s.day === k).length;
  const activeDays = () => new Set(S.sessions.map((s) => s.day)).size;
  function streak() {
    const days = new Set(S.sessions.map((s) => s.day));
    let k = today();
    if (!days.has(k)) k = addDays(k, -1); // today isn't over yet – keep yesterday's streak alive
    let n = 0;
    while (days.has(k)) { n++; k = addDays(k, -1); }
    return n;
  }
  const examMeta = (id) => D.exams.find((e) => e.id === id);
  const examState = (id) => S.exams.find((e) => e.id === id);
  const subjectLabel = (id) => (id === 'general' ? 'General revision' : examMeta(id)?.short || 'Study');
  function examTimes(e) {
    const s = parseDay(e.date); s.setHours(D.examStart[0], D.examStart[1], 0, 0);
    const end = parseDay(e.date); end.setHours(D.examEnd[0], D.examEnd[1], 0, 0);
    return { start: s.getTime(), end: end.getTime() };
  }
  function examStatus(e, now = Date.now()) {
    const { start, end } = examTimes(e);
    if (now >= end) return 'done';
    if (now >= start) return 'live';
    if (dayKey(new Date(now)) === e.date) return 'today';
    return 'upcoming';
  }
  const nextExam = () => D.exams.find((e) => examStatus(e) !== 'done');
  function daysPill(e) {
    const st = examStatus(e);
    if (st === 'done') return { big: '✓', small: 'Done', cls: 'done' };
    if (st === 'live') return { big: '✍️', small: 'Now', cls: 'live' };
    const n = dayDiff(today(), e.date);
    if (n === 0) return { big: '0', small: 'Today', cls: 'soon' };
    if (n === 1) return { big: '1', small: 'Day Left', cls: 'soon' };
    return { big: String(n), small: 'Days Left', cls: n <= 3 ? 'soon' : '' };
  }
  function examProgress(id) {
    const t = examState(id)?.topics || [];
    const done = t.filter((x) => x.status === 'done').length;
    const studying = t.filter((x) => x.status === 'studying').length;
    const pct = t.length ? Math.round(((done + studying * 0.5) / t.length) * 100) : 0;
    return { total: t.length, done, studying, pct };
  }
  function countdownText(e) {
    const st = examStatus(e);
    if (st === 'done') return 'Completed – well done, Doctor! 💗';
    if (st === 'live') return 'In progress – you’ve got this! 🍀';
    let diff = Math.max(0, Math.floor((examTimes(e).start - Date.now()) / 1000));
    const d = Math.floor(diff / 86400); diff %= 86400;
    const h = Math.floor(diff / 3600); diff %= 3600;
    const m = Math.floor(diff / 60); const s = diff % 60;
    return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  }
  function countdownBoxes(e) {
    const st = examStatus(e);
    if (st === 'done' || st === 'live') return `<p class="cd-msg">${countdownText(e)}</p>`;
    let diff = Math.max(0, Math.floor((examTimes(e).start - Date.now()) / 1000));
    const parts = [[Math.floor(diff / 86400), 'days'], [Math.floor((diff %= 86400) / 3600), 'hrs'], [Math.floor((diff %= 3600) / 60), 'mins'], [diff % 60, 'secs']];
    return parts.map(([n, l]) => `<div class="cd-box"><b>${pad(n)}</b><span>${l}</span></div>`).join('');
  }
  const quoteOfDay = () => D.quotes[Math.abs(dayDiff('2026-01-01', today())) % D.quotes.length];

  /* ---------- rewards ---------- */
  function checkFlower(k) {
    if (countOn(k) >= goalFor(k) && countOn(k) > 0 && !S.rewards.flowerDays[k]) {
      S.rewards.flowerDays[k] = true;
      S.rewards.flowers += 1;
      return true;
    }
    return false;
  }
  function recordSession(at, examId) {
    const day = dayKey(new Date(at));
    S.sessions.push({ id: uid(), at, day, examId, min: 25 });
    S.rewards.stars += 1;
    const flower = checkFlower(day);
    const total = S.sessions.length;
    const newMilestones = D.milestones.filter((m) => m.n <= total && !S.rewards.milestones.includes(m.n));
    newMilestones.forEach((m) => S.rewards.milestones.push(m.n));
    const st = streak();
    S.rewards.bestStreak = Math.max(S.rewards.bestStreak, st);
    const newBadges = D.streakBadges.filter((b) => b.n <= S.rewards.bestStreak && !S.rewards.streakBadges.includes(b.n));
    newBadges.forEach((b) => { S.rewards.streakBadges.push(b.n); S.rewards.flowers += 1; });
    return {
      day, count: countOn(day), goal: goalFor(day), flower, total,
      milestone: newMilestones.pop() || null, badge: newBadges.pop() || null,
      cheer: pick(D.cheers), cat: pick(D.catMessages), subject: subjectLabel(examId),
    };
  }
  function setGoal(n) {
    const g = clamp(n, 1, 12);
    S.dailyGoal = g;
    S.goalByDay[today()] = g;
    ensureRoutineDay();
    S.routine.done.goal = true;
    const flower = checkFlower(today());
    save();
    if (flower) toast('Daily goal reached – a new flower for your garden! 🌸');
  }

  /* ---------- routine ---------- */
  function ensureRoutineDay() {
    if (S.routine.day !== today()) S.routine = { day: today(), done: {} };
  }

  /* ---------- sound, vibration, wake lock ---------- */
  let audioCtx = null;
  function unlockAudio() {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
    } catch { /* audio not available */ }
  }
  function chime() {
    if (!S.settings.sound || !audioCtx) return;
    try {
      const t0 = audioCtx.currentTime;
      [659.25, 783.99, 1046.5].forEach((f, i) => {
        const o = audioCtx.createOscillator(); const g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.18);
        g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.18 + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.18 + 0.9);
        o.connect(g).connect(audioCtx.destination);
        o.start(t0 + i * 0.18); o.stop(t0 + i * 0.18 + 1);
      });
    } catch { /* ignore */ }
  }
  const buzz = () => { if (S.settings.vibrate && navigator.vibrate) navigator.vibrate([160, 80, 160]); };
  let wakeLock = null;
  async function acquireWakeLock() {
    if (!S.settings.keepAwake || !('wakeLock' in navigator) || S.timer.status !== 'running' || document.hidden) return;
    try { wakeLock = await navigator.wakeLock.request('screen'); } catch { wakeLock = null; }
  }
  function releaseWakeLock() { try { wakeLock?.release(); } catch { /* ignore */ } wakeLock = null; }

  /* ---------- notifications ---------- */
  const notifSupported = () => 'Notification' in window;
  const notifPerm = () => (notifSupported() ? Notification.permission : 'unsupported');
  const triggersSupported = () => notifSupported() && 'showTrigger' in Notification.prototype && 'TimestampTrigger' in window;
  async function notify(title, body, opts = {}) {
    if (notifPerm() !== 'granted') return false;
    const options = { body, icon: '/img/icon-192.png', badge: '/img/icon-192.png', tag: opts.tag, data: { url: opts.url || '/#/home' }, vibrate: [120, 60, 120], ...opts.extra };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg) { await reg.showNotification(title, options); return true; }
      new Notification(title, options); return true;
    } catch { return false; }
  }
  async function cancelScheduled(tag) {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      const list = await reg?.getNotifications({ tag, includeTriggered: false });
      list?.forEach((n) => n.close());
    } catch { /* ignore */ }
  }
  function nextAt(h, m) {
    const d = new Date(); d.setHours(h, m, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  // Experimental: Notification Triggers let Chrome show a notification while the app is closed. Most devices
  // don't support it, so the in-app reminder check below is the main mechanism.
  async function scheduleReminders() {
    if (!triggersSupported() || notifPerm() !== 'granted') return;
    await cancelScheduled('wake'); await cancelScheduled('bed');
    if (S.settings.wakeReminder) notify('Good morning, Dr. Gree! ☀️', 'It’s 5:45 – drink some water, freshen up and set today’s goal 💗', { tag: 'wake', url: '/#/routine', extra: { showTrigger: new window.TimestampTrigger(nextAt(5, 45)) } });
    if (S.settings.bedReminder) notify('Bedtime, Doctor 🌙', 'You worked hard today. Rest well – your brain consolidates memories while you sleep.', { tag: 'bed', url: '/#/home', extra: { showTrigger: new window.TimestampTrigger(nextAt(21, 30)) } });
  }
  function checkReminders() {
    const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes(); const k = today();
    const fire = (id, start, title, body, url) => {
      if (mins >= start && mins < start + 30 && S.reminderFired[id] !== k) {
        S.reminderFired[id] = k; save();
        toast(`${title} ${body}`, 6000);
        if (document.hidden) notify(title, body, { tag: id, url });
      }
    };
    if (S.settings.wakeReminder) fire('wake', 5 * 60 + 45, 'Good morning, Dr. Gree! ☀️', 'Time for water, freshen up and today’s goal 💗', '/#/routine');
    if (S.settings.bedReminder) fire('bed', 21 * 60 + 30, 'Bedtime, Doctor 🌙', 'Rest well – you did enough for today.', '/#/home');
  }

  /* ---------- timer engine ---------- */
  let endTimeout = null;
  function timerRemaining() {
    const t = S.timer;
    return t.status === 'running' ? Math.max(0, Math.ceil((t.endAt - Date.now()) / 1000)) : t.remaining;
  }
  function scheduleEnd() {
    clearTimeout(endTimeout);
    if (S.timer.status === 'running') endTimeout = setTimeout(tick, Math.max(0, S.timer.endAt - Date.now()) + 50);
  }
  function startTimer() {
    const t = S.timer;
    if (t.status === 'running') return;
    unlockAudio();
    if (t.remaining <= 0) t.remaining = DUR[t.mode];
    t.status = 'running';
    t.endAt = Date.now() + t.remaining * 1000;
    if (t.mode === 'focus') { ensureRoutineDay(); S.routine.done.first = true; }
    save(); scheduleEnd(); acquireWakeLock();
    if (triggersSupported() && notifPerm() === 'granted') {
      notify(t.mode === 'focus' ? 'Focus session complete! ⭐' : 'Break finished 🌸', t.mode === 'focus' ? 'You did it, Doctor! Open Dr Gree to collect your star.' : 'Ready for the next session when you are.', { tag: 'timer', url: '/#/timer', extra: { showTrigger: new window.TimestampTrigger(t.endAt) } });
    }
  }
  function pauseTimer() {
    const t = S.timer;
    if (t.status !== 'running') return;
    t.remaining = timerRemaining(); t.status = 'paused'; t.endAt = 0;
    save(); clearTimeout(endTimeout); releaseWakeLock(); cancelScheduled('timer');
  }
  function resetTimer(mode = S.timer.mode) {
    const t = S.timer;
    t.mode = mode; t.status = 'idle'; t.remaining = DUR[mode]; t.endAt = 0;
    save(); clearTimeout(endTimeout); releaseWakeLock(); cancelScheduled('timer');
  }
  function completeTimer() {
    const t = S.timer;
    const mode = t.mode; const endedAt = t.endAt || Date.now();
    let result = null; let next = 'focus';
    if (mode === 'focus') {
      result = recordSession(endedAt, t.examId);
      t.cycle = (t.cycle || 0) + 1;
      next = t.cycle % 4 === 0 ? 'long' : 'short';
      S.pendingCelebration = result;
    }
    t.mode = next; t.status = 'idle'; t.remaining = DUR[next]; t.endAt = 0;
    save(); clearTimeout(endTimeout); releaseWakeLock();
    chime(); buzz();
    if (document.hidden && !triggersSupported()) {
      if (mode === 'focus') notify('Focus session complete! ⭐', `${result.cheer} +1 study star for ${result.subject}.`, { tag: 'timer', url: '/#/timer' });
      else notify('Break finished 🌸', 'Ready for the next focus session when you are.', { tag: 'timer', url: '/#/timer' });
    }
    if (mode === 'focus') showCelebration();
    else toast('Break finished! Ready when you are, Doctor 🌸');
    render();
  }

  /* ---------- live ticker ---------- */
  let lastDay = today(); let lastMinute = -1; let lastSig = '';
  const examSig = () => D.exams.map((e) => examStatus(e)).join();
  function tick() {
    if (S.timer.status === 'running' && timerRemaining() <= 0) { completeTimer(); return; }
    updateTimerUI();
    $$('[data-cd]').forEach((el) => { const e = examMeta(el.dataset.cd); if (e) el.textContent = countdownText(e); });
    $$('[data-cdbox]').forEach((el) => { const e = examMeta(el.dataset.cdbox); if (e) el.innerHTML = countdownBoxes(e); });
    const m = new Date().getMinutes();
    if (m !== lastMinute) {
      lastMinute = m;
      checkReminders();
      const sig = examSig();
      if (today() !== lastDay || sig !== lastSig) {
        const first = lastSig === '';
        lastDay = today(); lastSig = sig;
        if (!first && !isTyping()) render();
      }
    }
  }
  const isTyping = () => ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);

  function updateTimerUI() {
    const t = S.timer; const rem = timerRemaining();
    const mini = $('#miniTimer');
    const onTimer = route().name === 'timer';
    mini.hidden = onTimer || t.status === 'idle';
    if (!mini.hidden) {
      $('#miniTimerText').textContent = `${t.status === 'paused' ? '⏸ ' : ''}${mmss(rem)} · ${t.mode === 'focus' ? 'Focus' : 'Break'}`;
      mini.classList.toggle('paused', t.status === 'paused');
    }
    if (onTimer) {
      const time = $('#tTime'); if (time) time.textContent = mmss(rem);
      const ring = $('#tRing');
      if (ring) { const C = Number(ring.dataset.c); ring.style.strokeDashoffset = String(C * (1 - rem / DUR[t.mode])); }
    }
    document.title = t.status === 'running' ? `${mmss(rem)} · Dr Gree` : 'Dr Gree – MBBS Study Buddy';
  }

  /* ---------- UI helpers ---------- */
  function toast(msg, ms = 3200) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('#toastRoot').appendChild(el);
    setTimeout(() => el.classList.add('out'), ms);
    setTimeout(() => el.remove(), ms + 400);
  }
  let modalClose = null;
  function openModal(html, { onClose, cls = '' } = {}) {
    closeModal(true);
    const root = $('#modalRoot');
    root.innerHTML = `<div class="backdrop" data-action="close-modal"></div><div class="sheet ${cls}" role="dialog" aria-modal="true">${html}</div>`;
    root.classList.add('open');
    modalClose = onClose || null;
    setTimeout(() => $('.sheet [autofocus]', root)?.focus(), 60);
  }
  function closeModal(silent) {
    const root = $('#modalRoot');
    if (!root.classList.contains('open')) return;
    root.classList.remove('open'); root.innerHTML = '';
    const cb = modalClose; modalClose = null;
    if (!silent && cb) cb();
  }
  function confirmModal({ title, body, ok = 'Yes', cancel = 'Not now' }) {
    return new Promise((resolve) => {
      openModal(`<h2 class="hand">${title}</h2><p class="muted">${body}</p>
        <div class="row-btns"><button class="btn ghost" data-action="modal-no">${cancel}</button><button class="btn primary" data-action="modal-yes">${ok}</button></div>`,
        { onClose: () => resolve(false) });
      modalResolve = (v) => { modalClose = null; closeModal(); resolve(v); };
    });
  }
  let modalResolve = null;
  function promptModal({ title, value = '', placeholder = '', ok = 'Save' }) {
    return new Promise((resolve) => {
      openModal(`<form data-submit="prompt"><h2 class="hand">${title}</h2>
        <input class="input" name="v" value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="120" autofocus required />
        <div class="row-btns"><button type="button" class="btn ghost" data-action="modal-no">Cancel</button><button class="btn primary">${ok}</button></div></form>`,
        { onClose: () => resolve(null) });
      modalResolve = (v) => { modalClose = null; closeModal(); resolve(v); };
    });
  }

  const topbar = (title, { back = false, right = '' } = {}) => `<header class="topbar">
      ${back ? `<button class="icon-btn" data-action="back" aria-label="Back">${ICON.back}</button>` : '<span class="icon-btn ghost"></span>'}
      <h1 class="hand">${title}</h1>${right || '<span class="icon-btn ghost"></span>'}</header>`;
  const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${clamp(pct, 0, 100)}%"></i></div>`;
  const toggle = (key, label, sub = '') => `<label class="toggle-row"><span><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</span>
      <input type="checkbox" data-change="setting" data-key="${key}" ${S.settings[key] ? 'checked' : ''}/><i class="switch"></i></label>`;

  function flowerSVG(stage, color = PETALS[0]) {
    const stem = '<path d="M20 58V30" stroke="#7FB069" stroke-width="3" fill="none" stroke-linecap="round"/>';
    const leaves = '<path d="M20 44c-8 0-12-5-12-11 7 0 12 4 12 11z" fill="#A5D38F"/><path d="M20 40c7 0 11-5 11-10-6 0-11 4-11 10z" fill="#8BC47A"/>';
    if (stage === 'sprout') return `<svg viewBox="0 0 40 60" class="plant">${'<path d="M20 58V44" stroke="#7FB069" stroke-width="3" fill="none" stroke-linecap="round"/>'}<path d="M20 48c-7 0-10-4-10-9 6 0 10 3 10 9z" fill="#A5D38F"/><path d="M20 46c6 0 9-4 9-8-5 0-9 3-9 8z" fill="#8BC47A"/></svg>`;
    const petals = Array.from({ length: 5 }, (_, i) => {
      const a = ((i * 72 - 90) * Math.PI) / 180;
      return `<circle cx="${(20 + 7 * Math.cos(a)).toFixed(1)}" cy="${(18 + 7 * Math.sin(a)).toFixed(1)}" r="6.2" fill="${color}"/>`;
    }).join('');
    return `<svg viewBox="0 0 40 60" class="plant">${stem}${leaves}${petals}<circle cx="20" cy="18" r="4.6" fill="#FFD96A"/></svg>`;
  }
  const pot = (inner, cls = '') => `<div class="pot-wrap ${cls}"><div class="pot-plant">${inner}</div><div class="pot"><span></span></div></div>`;

  /* ---------- routing ---------- */
  function route() {
    const h = (location.hash || '#/home').replace(/^#\/?/, '');
    const [name, ...params] = h.split('/').map(decodeURIComponent);
    return { name: name || 'home', params };
  }
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
  const TAB_OF = { home: 'home', exams: 'exams', exam: 'exams', timer: 'timer', garden: 'garden' };
  let lastHash = '';

  function render() {
    const { name, params } = route();
    const screen = SCREENS[name] || SCREENS.home;
    const same = lastHash === location.hash;
    const y = same ? window.scrollY : 0;
    const view = $('#view');
    view.innerHTML = screen(...params);
    if (!same) { view.style.animation = 'none'; void view.offsetWidth; view.style.animation = ''; }
    lastHash = location.hash;
    window.scrollTo(0, y);
    const tab = TAB_OF[name] || 'more';
    $$('.tabbar a').forEach((a) => a.classList.toggle('active', a.dataset.tab === tab));
    tick();
  }

  /* ---------- screens ---------- */
  let examFilter = 'all';
  let noteSearch = '';
  let deferredInstall = null;
  const SCREENS = {};

  SCREENS.home = () => {
    const ne = nextExam();
    const k = today(); const done = countOn(k); const goal = goalFor(k);
    const st = streak();
    ensureRoutineDay();
    const routineDone = D.routine.filter((r) => S.routine.done[r.id]).length;
    const hour = new Date().getHours();
    const pill = ne ? daysPill(ne) : null;
    return `
      <header class="hello">
        <img class="avatar" src="/img/icon-192.png" alt="" width="52" height="52" />
        <div class="hello-text">
          <p class="brand">Dr Gree <span>· Greeshma's Little Doctor Diary</span></p>
          <h1 class="hand">Hi Dr. Gree! <span class="heart">♡</span></h1>
          <p class="muted">Hi Doctor! One step at a time, you'll get there!</p>
        </div>
        <button class="icon-btn" data-go="#/settings" aria-label="Settings">${ICON.gear}</button>
      </header>

      ${ne ? `<button class="card next-exam pop" data-go="#/exam/${ne.id}">
        <span class="cal">📅</span>
        <span class="ne-text"><small>Next Exam</small><b>${esc(ne.short)}</b>
          <small>${fmtDate(ne.date, { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' })} · 10:00 AM</small>
          <span class="cd-line" data-cd="${ne.id}">${countdownText(ne)}</span></span>
        <span class="days-pill ${pill.cls}"><b>${pill.big}</b><small>${pill.small}</small></span>
      </button>` : `<div class="card next-exam"><span class="cal">🎓</span><span class="ne-text"><b>All exams completed!</b><small>So proud of you, Doctor. Rest and celebrate 💗</small></span></div>`}

      <section class="hero-row">
        <div class="hero-art"><img src="${img('hero.png', 520)}" alt="Dr Gree hugging her cat" width="260" height="260" /></div>
        <div class="card goal-card">
          <p class="goal-title">🎯 Today's Goal</p>
          <p class="goal-num"><b>${done}</b> / ${goal}</p>
          <p class="muted small">study sessions</p>
          ${bar((done / goal) * 100)}
          <div class="stepper" aria-label="Change today's goal">
            <button data-action="goal" data-d="-1" aria-label="Fewer sessions">−</button>
            <span>goal</span>
            <button data-action="goal" data-d="1" aria-label="More sessions">+</button>
          </div>
        </div>
      </section>

      <div class="quick">
        <button class="btn primary big" data-action="start-study">${ICON.play}<span>Start Study<small>(Pomodoro)</small></span></button>
        <button class="card tile-wide" data-go="#/exams"><span class="emo">🗓️</span><b>My Exams</b></button>
      </div>

      <div class="tiles">
        <button class="card tile" data-go="#/garden"><span class="emo">🌱</span><span>Progress Garden</span></button>
        <button class="card tile" data-go="#/rewards"><span class="emo">🏆</span><span>Rewards</span></button>
        <button class="card tile" data-go="#/notes"><span class="emo">📖</span><span>Notes</span></button>
      </div>

      <div class="stats-row">
        <div class="card stat"><span class="emo">🔥</span><b>${st}</b><small>day streak</small></div>
        <div class="card stat"><span class="emo">⭐</span><b>${S.rewards.stars}</b><small>study stars</small></div>
        <div class="card stat"><span class="emo">🌸</span><b>${S.rewards.flowers}</b><small>flowers</small></div>
      </div>

      <blockquote class="card quote">
        <span class="q-flower">🌸</span>
        <p>“${esc(quoteOfDay())}” <span class="heart">♡</span></p>
        <span class="q-flower r">🌸</span>
      </blockquote>

      ${routineDone < D.routine.length && hour < 12 ? `<button class="card routine-teaser" data-go="#/routine">
        <span class="emo">☀️</span><span><b>Morning routine</b><small>${routineDone} of ${D.routine.length} done – gentle start to the day</small></span>${ICON.chev}</button>` : ''}

      ${deferredInstall ? `<button class="card install" data-action="install"><span class="emo">📲</span><span><b>Install Dr Gree</b><small>Add to your home screen for quick, offline access</small></span>${ICON.chev}</button>` : ''}
    `;
  };

  SCREENS.exams = () => {
    const counts = { all: D.exams.length, upcoming: 0, done: 0 };
    D.exams.forEach((e) => { examStatus(e) === 'done' ? counts.done++ : counts.upcoming++; });
    const list = D.exams.filter((e) => examFilter === 'all' || (examFilter === 'done' ? examStatus(e) === 'done' : examStatus(e) !== 'done'));
    const seg = (id, label) => `<button class="${examFilter === id ? 'on' : ''}" data-action="exam-filter" data-f="${id}">${label} (${counts[id]})</button>`;
    return `${topbar('Exam Schedule <span class="heart">♡</span>')}
      <p class="info-chip">⏰ Exam 10:00 AM – 1:00 PM · Reporting ${D.reporting}</p>
      <div class="segmented">${seg('all', 'All')}${seg('upcoming', 'Upcoming')}${seg('done', 'Completed')}</div>
      <ul class="exam-list">
        ${list.map((e) => {
          const p = daysPill(e); const pr = examProgress(e.id); const d = parseDay(e.date);
          return `<li><button class="card exam-row ${examStatus(e) === 'done' ? 'is-done' : ''}" data-go="#/exam/${e.id}">
            <span class="date-block"><b>${pad(d.getDate())}</b><small>${d.toLocaleDateString('en-GB', { month: 'short' })}</small></span>
            <span class="er-main"><b>${e.icon} ${esc(e.name)}</b>
              <small>${d.toLocaleDateString('en-GB', { weekday: 'long' })} · ${pr.pct}% prepared</small>${bar(pr.pct, 'thin')}</span>
            <span class="days-chip ${p.cls}">${p.cls === 'done' ? 'Done ✓' : p.cls === 'live' ? 'Now' : p.small === 'Today' ? 'Today' : `${p.big} ${p.big === '1' ? 'day' : 'days'}`}</span>
          </button></li>`;
        }).join('') || '<li class="empty">Nothing here yet 🌸</li>'}
      </ul>`;
  };

  SCREENS.exam = (id) => {
    const e = examMeta(id);
    if (!e) return SCREENS.exams();
    const es = examState(id); const pr = examProgress(id);
    const notes = S.notes.filter((n) => n.subject === e.subject).length;
    const statusBtn = (t, s) => `<button class="st-${s} ${t.status === s ? 'on' : ''}" data-action="topic-status" data-exam="${id}" data-topic="${t.id}" data-s="${s}">${STATUS[s]}</button>`;
    return `${topbar(esc(e.short), { back: true })}
      <section class="card exam-hero">
        <div class="eh-top"><span class="eh-icon">${e.icon}</span><div><h2>${esc(e.name)}</h2>
          <p class="muted">${fmtDate(e.date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p></div></div>
        <div class="eh-times"><span>📝 Exam <b>10:00 AM – 1:00 PM</b></span><span>🚶‍♀️ Reporting <b>${D.reporting}</b></span></div>
        <div class="cd-boxes" data-cdbox="${id}">${countdownBoxes(e)}</div>
      </section>

      <section class="card prep">
        <div class="prep-head"><b>Preparation</b><span class="pct">${pr.pct}%</span></div>
        ${bar(pr.pct)}
        <p class="muted small">${pr.done} completed · ${pr.studying} studying · ${pr.total - pr.done - pr.studying} not started</p>
      </section>

      <h3 class="section-title">Topics</h3>
      <ul class="topic-list">
        ${es.topics.map((t) => `<li class="card topic st-${t.status}">
          <div class="topic-top"><button class="topic-name" data-action="topic-rename" data-exam="${id}" data-topic="${t.id}">${esc(t.name)} <i>${ICON.edit}</i></button>
            <button class="icon-btn sm" data-action="topic-delete" data-exam="${id}" data-topic="${t.id}" aria-label="Delete topic">${ICON.trash}</button></div>
          <div class="status-seg">${statusBtn(t, 'todo')}${statusBtn(t, 'studying')}${statusBtn(t, 'done')}</div>
        </li>`).join('') || '<li class="empty">No topics yet – add your first one below 🌱</li>'}
      </ul>
      <form class="add-row" data-submit="add-topic" data-exam="${id}">
        <input class="input" name="topic" placeholder="Add a topic…" maxlength="120" required />
        <button class="btn primary">${ICON.plus}<span>Add</span></button>
      </form>

      <div class="row-btns stack">
        <button class="btn primary" data-action="study-exam" data-exam="${id}">${ICON.play}<span>Study ${esc(e.short)} now</span></button>
        <button class="btn ghost" data-go="#/notes/${encodeURIComponent(e.subject)}">📖 ${esc(e.subject)} notes (${notes})</button>
      </div>`;
  };

  SCREENS.timer = (arg) => {
    if (arg === 'start') { history.replaceState(null, '', '#/timer'); if (S.timer.status === 'idle') { if (S.timer.mode !== 'focus') resetTimer('focus'); startTimer(); } }
    const t = S.timer; const rem = timerRemaining();
    const R = 112; const C = +(2 * Math.PI * R).toFixed(2);
    const k = today(); const done = countOn(k); const goal = goalFor(k);
    const mainBtn = t.status === 'running'
      ? `<button class="play-btn" data-action="timer-pause" aria-label="Pause">${ICON.pause}</button>`
      : `<button class="play-btn" data-action="timer-start" aria-label="${t.status === 'paused' ? 'Resume' : 'Start'}">${ICON.play}</button>`;
    const modeTab = (m) => `<button class="${t.mode === m ? 'on' : ''}" data-action="timer-mode" data-m="${m}">${MODE_TAB[m]}</button>`;
    const options = [...D.exams.map((e) => [e.id, `${e.icon} ${e.short}`]), ['general', '📚 General revision']];
    const cycleDots = Array.from({ length: 4 }, (_, i) => `<i class="${i < (t.cycle || 0) % 4 ? 'on' : ''}"></i>`).join('');
    return `${topbar('Study Timer <span class="heart">♡</span>', { right: `<button class="icon-btn" data-go="#/settings" aria-label="Settings">${ICON.gear}</button>` })}
      <div class="segmented">${modeTab('focus')}${modeTab('short')}${modeTab('long')}</div>
      <section class="timer-wrap mode-${t.mode} ${t.status}">
        <svg class="ring" viewBox="0 0 260 260" aria-hidden="true">
          <circle cx="130" cy="130" r="${R}" class="ring-bg"/>
          <circle id="tRing" cx="130" cy="130" r="${R}" class="ring-fg" data-c="${C}" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - rem / DUR[t.mode])}"/>
        </svg>
        <div class="timer-center">
          <span class="t-emo">${t.mode === 'focus' ? '🌱' : '☕'}</span>
          <span class="t-label">${MODE_LABEL[t.mode]}${t.status === 'paused' ? ' · paused' : ''}</span>
          <span id="tTime" class="t-time">${mmss(rem)}</span>
          <span class="t-cat">🐱📚</span>
        </div>
      </section>
      <div class="cycle" aria-label="Pomodoro cycle">${cycleDots}<small>long break after 4</small></div>
      <div class="controls">
        <button class="ctl" data-action="timer-reset" aria-label="Reset">${ICON.reset}</button>
        ${mainBtn}
        <button class="ctl" data-action="timer-skip" aria-label="Skip to next">${ICON.skip}</button>
      </div>
      <p class="ctl-labels"><span>Reset</span><span>${t.status === 'running' ? 'Pause' : t.status === 'paused' ? 'Resume' : 'Start'}</span><span>Skip</span></p>

      <label class="card subject-pick"><span class="emo">📚</span><span class="sp-text"><small>Use this session for:</small>
        <select data-change="timer-exam" aria-label="Exam or subject">${options.map(([v, l]) => `<option value="${v}" ${t.examId === v ? 'selected' : ''}>${l}</option>`).join('')}</select></span></label>

      <section class="card reward-strip">
        <p class="rs-title">🌸 Study Session Rewards <span class="muted small">· today ${done}/${goal}</span></p>
        <div class="rs-items">
          <span><small>1 session</small><b>⭐ +1 Star</b></span>
          <span><small>${goal} sessions</small><b>🌸 Flower</b></span>
          <span><small>${(D.milestones.find((m) => m.n > S.sessions.length) || D.milestones[3]).n} total</small><b>🎁 Surprise</b></span>
        </div>
      </section>
      <div class="card settings-mini">${toggle('keepAwake', 'Keep screen awake while studying', 'Most accurate – phones may pause apps in the background')}${toggle('sound', 'Gentle chime when done')}</div>`;
  };

  SCREENS.garden = () => {
    const k = today(); const done = countOn(k); const goal = goalFor(k); const total = S.sessions.length;
    const seen = Math.min(S.gardenSeen || 0, total);
    const firstTodayIdx = total - done; // index of today's first session in S.sessions (sessions are chronological)
    const pots = Math.max(goal, done);
    const potsHtml = Array.from({ length: pots }, (_, i) => {
      if (i < done) {
        const isNew = firstTodayIdx + i >= seen;
        return pot(flowerSVG('bloom', PETALS[(firstTodayIdx + i) % PETALS.length]), isNew ? 'grow-new' : '');
      }
      return pot(i === done ? flowerSVG('sprout') : '<span class="soil-dot"></span>', 'waiting');
    }).join('');
    const field = S.sessions.slice(-60).map((s, i, arr) => {
      const idx = total - arr.length + i;
      return `<span class="mini-flower ${idx >= seen ? 'grow-new' : ''}" style="--d:${(i % 12) * 40}ms" title="${esc(subjectLabel(s.examId))}">${flowerSVG('bloom', PETALS[idx % PETALS.length])}</span>`;
    }).join('');
    const stages = D.gardenStages.slice(1);
    const stageIdx = stages.reduce((acc, s, i) => (total >= s.n ? i : acc), -1);
    S.gardenSeen = total; save();
    const recent = S.sessions.slice(-5).reverse();
    return `${topbar('🌿 Progress Garden <span class="heart">♡</span>')}
      <div class="garden-hero"><img src="${img('garden.png', 800)}" alt="Dr Gree watering her flower pots with her cat" width="800" height="436" /></div>
      <h2 class="hand center">Your Study Garden</h2>
      <p class="muted center">Each focus session grows a flower! ♡</p>
      <section class="card shelf-card">
        <div class="shelf">${potsHtml}</div>
        <div class="shelf-plank"></div>
        <p class="center"><b>${done} / ${goal}</b> sessions today ${done >= goal ? '· goal reached 🌸' : ''}</p>
      </section>
      <section class="card stats4">
        <p class="s4-title">This Exam Season</p>
        <div><span>⭐</span><b>${total}</b><small>Total Sessions</small></div>
        <div><span>🌱</span><b>${activeDays()}</b><small>Days Active</small></div>
        <div><span>🎯</span><b>${streak()}</b><small>Day Streak</small></div>
        <div><span>🌸</span><b>${done}</b><small>Today</small></div>
      </section>
      <section class="card stages">
        ${stages.map((s, i) => `<div class="stage ${i <= stageIdx ? 'on' : ''} ${i === stageIdx ? 'cur' : ''}"><span>${s.emoji}</span><b>${s.name}</b><small>${s.n}</small></div>`).join('<i class="arrow">→</i>')}
      </section>
      ${total ? `<h3 class="section-title">Flower field <span class="muted small">(${total} blooms)</span></h3><section class="card flower-field">${field}</section>` : `<p class="card empty">Your first flower is waiting! Start a focus session and watch it grow 🌱<br/><button class="btn primary" data-action="start-study">${ICON.play}<span>Start Study</span></button></p>`}
      ${recent.length ? `<h3 class="section-title">Recent blooms</h3><ul class="card recent">${recent.map((s) => `<li><span>🌸 ${esc(subjectLabel(s.examId))}</span><small>${new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></li>`).join('')}</ul>` : ''}`;
  };

  SCREENS.rewards = () => {
    const total = S.sessions.length; const r = S.rewards;
    const next = D.milestones.find((m) => !r.milestones.includes(m.n));
    return `${topbar('Rewards <span class="heart">♡</span>', { back: true })}
      <section class="card cat-card">
        <img src="${img('celebrate.png', 480)}" alt="Dr Gree and her cat cheering" width="140" height="140" />
        <button class="bubble" data-action="cat-talk" aria-label="Hear another message from the cat">${esc(pick(D.catMessages))}<small>tap for more 🐾</small></button>
      </section>
      <div class="stats-row">
        <div class="card stat"><span class="emo">⭐</span><b>${r.stars}</b><small>study stars</small></div>
        <div class="card stat"><span class="emo">🌸</span><b>${r.flowers}</b><small>flowers</small></div>
        <div class="card stat"><span class="emo">🔥</span><b>${r.bestStreak}</b><small>best streak</small></div>
      </div>
      ${next ? `<section class="card next-ms"><p><b>Next milestone:</b> ${next.emoji} ${next.title}</p>${bar((total / next.n) * 100)}<p class="muted small">${total} / ${next.n} sessions · ${plural(next.n - total, 'more session')} to go – one more step towards your dream!</p></section>` : '<section class="card next-ms"><p><b>Every milestone unlocked!</b> 🌳 You are amazing, Doctor.</p></section>'}
      <h3 class="section-title">Milestones</h3>
      <div class="badges">${D.milestones.map((m) => { const got = r.milestones.includes(m.n); return `<div class="card badge ${got ? 'got' : ''}"><span class="emo">${got ? m.emoji : '🔒'}</span><b>${m.title}</b><small>${m.n} sessions</small></div>`; }).join('')}</div>
      <h3 class="section-title">Consistency flowers</h3>
      <div class="badges">${D.streakBadges.map((b) => { const got = r.streakBadges.includes(b.n); return `<div class="card badge ${got ? 'got' : ''}"><span class="emo">${got ? b.emoji : '🔒'}</span><b>${b.title}</b><small>${b.n}-day streak</small></div>`; }).join('')}</div>
      <section class="card how">
        <p class="hand">How rewards work</p>
        <ul><li>⭐ Every finished 25-minute focus session = 1 study star</li><li>🌸 Reaching your daily goal = 1 flower</li><li>💐 Study streaks of 3, 7 and 14 days = bonus flowers</li><li>🎁 Celebrations at 5, 10, 25 and 50 sessions</li></ul>
        <p class="muted small">Earned rewards are yours forever – missing a day never takes anything away 💗</p>
      </section>`;
  };

  SCREENS.notes = (subject = '') => {
    const subj = D.subjects.includes(subject) ? subject : '';
    const q = noteSearch.trim().toLowerCase();
    const list = S.notes
      .filter((n) => !subj || n.subject === subj)
      .filter((n) => !q || `${n.title} ${n.body}`.toLowerCase().includes(q))
      .sort((a, b) => b.updated - a.updated);
    const chip = (s, label) => `<button class="chip ${subj === s ? 'on' : ''}" data-go="#/notes${s ? `/${encodeURIComponent(s)}` : ''}">${label} <small>${s ? S.notes.filter((n) => n.subject === s).length : S.notes.length}</small></button>`;
    return `${topbar('My Notes <span class="heart">♡</span>', { back: true })}
      <div class="chips">${chip('', 'All')}${D.subjects.map((s) => chip(s, esc(s))).join('')}</div>
      <input class="input search" type="search" placeholder="Search notes…" value="${esc(noteSearch)}" data-input="note-search" aria-label="Search notes" />
      <ul class="note-list">
        ${list.map((n) => `<li><button class="card note" data-action="note-edit" data-id="${n.id}">
          <span class="note-tag">${esc(n.subject)}</span><b>${esc(n.title || 'Untitled')}</b>
          <p>${esc(n.body).slice(0, 140)}${n.body.length > 140 ? '…' : ''}</p>
          <small>${new Date(n.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small></button></li>`).join('')
          || `<li class="card empty">No notes ${subj ? `for ${esc(subj)} ` : ''}yet. Tap “New note” to write your first one ✏️</li>`}
      </ul>
      <button class="fab" data-action="note-new" data-subject="${esc(subj)}">${ICON.plus}<span>New note</span></button>`;
  };

  SCREENS.routine = () => {
    ensureRoutineDay();
    const perm = notifPerm();
    return `${topbar('Morning Routine ☀️', { back: true })}
      <p class="muted center">${fmtDate(today(), { weekday: 'long', day: 'numeric', month: 'long' })} · a gentle start, no pressure 💗</p>
      <ul class="routine">
        ${D.routine.map((r) => {
          const on = !!S.routine.done[r.id];
          let extra = '';
          if (r.id === 'goal') extra = `<div class="stepper inline"><button data-action="goal" data-d="-1" aria-label="Fewer sessions">−</button><span>${goalFor(today())} sessions</span><button data-action="goal" data-d="1" aria-label="More sessions">+</button></div>`;
          if (r.id === 'first') extra = `<button class="btn primary sm" data-action="start-study">${ICON.play}<span>Start</span></button>`;
          return `<li class="card r-item ${on ? 'on' : ''}">
            <button class="check" data-action="routine-toggle" data-id="${r.id}" aria-pressed="${on}" aria-label="Mark ${esc(r.label)}">${on ? '✓' : ''}</button>
            <span class="r-text"><b>${r.emoji} ${r.label}</b>${r.time ? `<small>${r.time}</small>` : ''}</span>${extra}</li>`;
        }).join('')}
      </ul>
      <h3 class="section-title">Gentle reminders</h3>
      <div class="card">
        ${toggle('wakeReminder', 'Wake-up reminder · 5:45 AM', 'Good-morning nudge with your routine')}
        ${toggle('bedReminder', 'Bedtime reminder · 9:30 PM', 'Optional – rest is part of studying')}
        ${notifBlock(perm)}
      </div>
      ${notifExplainer()}`;
  };

  function notifBlock(perm) {
    if (perm === 'unsupported') return '<p class="notice">This browser doesn’t support notifications. Reminders will appear inside the app while it’s open.</p>';
    if (perm === 'granted') return `<p class="notice ok">🔔 Notifications are allowed. <button class="link" data-action="notif-test">Send a test</button></p>`;
    if (perm === 'denied') return '<p class="notice">Notifications are blocked for this site. To turn them on, open your browser’s site settings for Dr Gree and allow notifications.</p>';
    return `<button class="btn primary full" data-action="notif-ask">${ICON.bell}<span>Allow notifications</span></button>`;
  }
  const notifExplainer = () => `<section class="card explainer"><p><b>About reminders 💡</b></p>
      <ul><li>Your browser asks for permission before Dr Gree can send notifications.</li>
      <li>Reminders are most reliable while Dr Gree is open or recently used. Android battery saving, closing the browser, or “Do not disturb” can delay or stop them.</li>
      <li>${triggersSupported() ? 'This device supports scheduled notifications, so Dr Gree also books them ahead of time.' : 'This browser can’t schedule notifications in advance, so for a guaranteed 5:45 AM wake-up please also set a phone alarm ⏰.'}</li></ul></section>`;

  SCREENS.settings = () => {
    const perm = notifPerm();
    const standalone = matchMedia('(display-mode: standalone)').matches;
    return `${topbar('Settings', { back: true })}
      <h3 class="section-title">Study</h3>
      <div class="card">
        <div class="toggle-row"><span><b>Daily goal</b><small>Focus sessions per day</small></span>
          <div class="stepper inline"><button data-action="goal" data-d="-1" aria-label="Fewer sessions">−</button><span>${S.dailyGoal}</span><button data-action="goal" data-d="1" aria-label="More sessions">+</button></div></div>
        ${toggle('sound', 'Gentle chime', 'Plays when a session or break ends')}
        ${toggle('vibrate', 'Vibration', 'Short buzz when a session ends')}
        ${toggle('keepAwake', 'Keep screen awake during focus', 'Keeps the timer most accurate')}
        <p class="muted small">Timer: focus 25 min · short break 5 min · long break 15 min (after every 4 sessions).</p>
      </div>
      <h3 class="section-title">Notifications & reminders</h3>
      <div class="card">
        ${notifBlock(perm)}
        ${toggle('wakeReminder', 'Wake-up reminder · 5:45 AM')}
        ${toggle('bedReminder', 'Bedtime reminder · 9:30 PM')}
      </div>
      ${notifExplainer()}
      <h3 class="section-title">App</h3>
      <div class="card">
        ${standalone ? '<p class="notice ok">📲 Dr Gree is installed on this device.</p>' : deferredInstall
          ? `<button class="btn primary full" data-action="install">📲 <span>Install Dr Gree</span></button>`
          : '<p class="notice">To install: open the browser menu (⋮) and tap <b>Add to Home screen</b> or <b>Install app</b>.</p>'}
        <p class="muted small">Works offline after the first visit. Your progress is saved only on this device.</p>
        <div class="row-btns"><button class="btn ghost" data-action="export">⬇️ <span>Back up</span></button><button class="btn ghost" data-action="import">⬆️ <span>Restore</span></button></div>
        <input type="file" id="importFile" accept="application/json,.json" hidden />
      </div>
      <h3 class="section-title">Start fresh</h3>
      <div class="card">
        <p class="muted small">Only if you really want a clean slate – these can’t be undone.</p>
        <div class="row-btns stack">
          <button class="btn soft" data-action="reset-progress">Reset study progress & rewards</button>
          <button class="btn soft" data-action="reset-all">Reset everything (incl. notes & topics)</button>
        </div>
      </div>
      <p class="muted center small foot">Dr Gree · Greeshma's Little Doctor Diary 💗</p>`;
  };

  SCREENS.more = () => `${topbar('More <span class="heart">♡</span>')}
      <div class="more-grid">
        ${[['#/rewards', '🏆', 'Rewards', `${S.rewards.stars} stars · ${S.rewards.flowers} flowers`],
          ['#/notes', '📖', 'Notes', `${plural(S.notes.length, 'note')}`],
          ['#/routine', '☀️', 'Daily Routine', '5:45 AM gentle start'],
          ['#/garden', '🌱', 'Progress Garden', `${plural(S.sessions.length, 'flower')}`],
          ['#/exams', '🗓️', 'Exam Schedule', '9 exams'],
          ['#/settings', '⚙️', 'Settings', 'Goal, reminders, reset']]
          .map(([h, e, t, s]) => `<button class="card more-item" data-go="${h}"><span class="emo">${e}</span><b>${t}</b><small>${s}</small></button>`).join('')}
      </div>
      <blockquote class="card quote"><p>“${esc(quoteOfDay())}” <span class="heart">♡</span></p></blockquote>`;

  /* ---------- celebration ---------- */
  function showCelebration() {
    const r = S.pendingCelebration;
    if (!r) return;
    const confetti = Array.from({ length: 26 }, (_, i) => `<i style="--x:${Math.random() * 100}%;--d:${(Math.random() * 1.2).toFixed(2)}s;--c:${PETALS[i % PETALS.length]};--r:${Math.round(Math.random() * 360)}deg"></i>`).join('');
    const breakMode = S.timer.mode;
    openModal(`<div class="confetti">${confetti}</div>
      <button class="icon-btn close" data-action="close-modal" aria-label="Close">${ICON.close}</button>
      <p class="ribbon">🎉 Study Session Completed! 🎉</p>
      <img class="celebrate-img" src="${img('celebrate.png', 480)}" alt="Dr Gree and her cat cheering" width="220" height="220" />
      <h2 class="hand big">${esc(r.cheer)} <span class="heart">♡</span></h2>
      <p class="star-pill">⭐ +1 Study Star</p>
      ${r.flower ? '<p class="win">🌸 Daily goal reached – a new flower bloomed in your garden!</p>' : `<p class="muted">${r.count} / ${r.goal} sessions today · ${esc(r.subject)}</p>`}
      ${r.milestone ? `<div class="ms-win"><span>${r.milestone.emoji}</span><b>${r.milestone.title}</b><small>${r.milestone.msg}</small></div>` : ''}
      ${r.badge ? `<div class="ms-win"><span>${r.badge.emoji}</span><b>${r.badge.title}</b><small>Your consistency earned a bonus flower!</small></div>` : ''}
      <p class="cat-say">🐱 ${esc(r.cat)}</p>
      <div class="row-btns stack">
        <button class="btn primary" data-action="cele-break">☕ <span>Start ${MODE_TAB[breakMode].toLowerCase()} (${DUR[breakMode] / 60} min)</span></button>
        <button class="btn ghost" data-action="cele-garden">🌱 <span>See my garden</span></button>
      </div>`, { cls: 'celebrate', onClose: () => { S.pendingCelebration = null; save(); } });
  }

  /* ---------- notes editor ---------- */
  function openNote(note, presetSubject = '') {
    const n = note || { id: '', subject: presetSubject || 'General', title: '', body: '' };
    openModal(`<form data-submit="note" data-id="${n.id}">
      <h2 class="hand">${n.id ? 'Edit note' : 'New note'} ✏️</h2>
      <label class="field"><small>Subject</small><select class="input" name="subject">${D.subjects.map((s) => `<option ${s === n.subject ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
      <label class="field"><small>Title</small><input class="input" name="title" value="${esc(n.title)}" maxlength="120" placeholder="e.g. Glaucoma – key points" ${n.id ? '' : 'autofocus'} /></label>
      <label class="field"><small>Note</small><textarea class="input" name="body" rows="8" placeholder="Write anything that helps you remember…">${esc(n.body)}</textarea></label>
      <div class="row-btns">${n.id ? `<button type="button" class="btn soft" data-action="note-delete" data-id="${n.id}">${ICON.trash}<span>Delete</span></button>` : '<button type="button" class="btn ghost" data-action="close-modal">Cancel</button>'}
        <button class="btn primary">Save 💗</button></div></form>`, { cls: 'tall' });
  }

  /* ---------- event handling ---------- */
  const ACTIONS = {
    'close-modal': () => closeModal(),
    'modal-yes': () => modalResolve?.(true),
    'modal-no': () => modalResolve?.(null) ?? closeModal(),
    back: () => {
      if (navStack.length > 1) history.back();
      else { const r = route(); location.replace(r.name === 'exam' ? '#/exams' : '#/home'); }
    },
    goal: (el) => { setGoal(goalFor(today()) + Number(el.dataset.d)); render(); },
    'start-study': () => {
      if (S.timer.status === 'idle') { if (S.timer.mode !== 'focus') resetTimer('focus'); startTimer(); }
      else if (S.timer.status === 'paused') startTimer();
      go('#/timer');
    },
    'study-exam': (el) => {
      S.timer.examId = el.dataset.exam; save();
      if (S.timer.status === 'idle') { if (S.timer.mode !== 'focus') resetTimer('focus'); startTimer(); }
      go('#/timer');
    },
    'exam-filter': (el) => { examFilter = el.dataset.f; render(); },
    'topic-status': (el) => {
      const t = examState(el.dataset.exam).topics.find((x) => x.id === el.dataset.topic);
      if (!t) return;
      const was = t.status; t.status = el.dataset.s; save(); render();
      if (t.status === 'done' && was !== 'done') toast(`${pick(['Topic completed! 🌸', 'Ticked off – proud of you! 💗', 'One more step towards your dream! ✨'])}`);
    },
    'topic-rename': async (el) => {
      const t = examState(el.dataset.exam).topics.find((x) => x.id === el.dataset.topic);
      const v = await promptModal({ title: 'Rename topic', value: t.name });
      if (v && v.trim()) { t.name = v.trim(); save(); render(); }
    },
    'topic-delete': async (el) => {
      const es = examState(el.dataset.exam); const t = es.topics.find((x) => x.id === el.dataset.topic);
      if (await confirmModal({ title: 'Remove topic?', body: `“${esc(t.name)}” will be removed from this exam.`, ok: 'Remove' })) {
        es.topics = es.topics.filter((x) => x.id !== t.id); save(); render();
      }
    },
    'timer-start': () => { startTimer(); render(); },
    'timer-pause': () => { pauseTimer(); render(); },
    'timer-reset': () => { resetTimer(); render(); },
    'timer-skip': async () => {
      const t = S.timer;
      if (t.mode === 'focus' && t.status !== 'idle') {
        const ok = await confirmModal({ title: 'Skip this session?', body: 'No worries at all – it just won’t count as a star. You can always start a fresh one 💗', ok: 'Skip to break' });
        if (!ok) return;
      }
      resetTimer(t.mode === 'focus' ? ((t.cycle || 0) % 4 === 3 ? 'long' : 'short') : 'focus'); render();
    },
    'timer-mode': async (el) => {
      const m = el.dataset.m; const t = S.timer;
      if (m === t.mode) return;
      if (t.status !== 'idle') {
        const ok = await confirmModal({ title: `Switch to ${MODE_TAB[m]}?`, body: 'The current timer will be reset.', ok: 'Switch' });
        if (!ok) return;
      }
      resetTimer(m); render();
    },
    'cele-break': () => { closeModal(); startTimer(); go('#/timer'); },
    'cele-garden': () => { closeModal(); go('#/garden'); },
    'cat-talk': (el) => { el.firstChild.textContent = pick(D.catMessages); el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle'); },
    'routine-toggle': (el) => { ensureRoutineDay(); const id = el.dataset.id; S.routine.done[id] = !S.routine.done[id]; save(); render(); if (Object.keys(S.routine.done).filter((k) => S.routine.done[k]).length === D.routine.length) toast('Morning routine complete! Lovely start, Doctor ☀️'); },
    'note-new': (el) => openNote(null, el.dataset.subject),
    'note-edit': (el) => openNote(S.notes.find((n) => n.id === el.dataset.id)),
    'note-delete': async (el) => {
      const id = el.dataset.id;
      if (await confirmModal({ title: 'Delete note?', body: 'This note will be removed from your diary.', ok: 'Delete' })) {
        S.notes = S.notes.filter((n) => n.id !== id); save(); render(); toast('Note deleted');
      } else openNote(S.notes.find((n) => n.id === id));
    },
    'notif-ask': async () => {
      if (!notifSupported()) return;
      const p = await Notification.requestPermission();
      if (p === 'granted') { toast('Notifications allowed 🔔'); scheduleReminders(); notify('Dr Gree is all set 💗', 'Gentle reminders are on. You’ve got this, Doctor!'); }
      else toast('No problem – reminders will show inside the app 💗');
      render();
    },
    'notif-test': () => notify('Hello Dr. Gree! 🐱', 'This is how your gentle reminders will look.'),
    install: async () => {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      await deferredInstall.userChoice.catch(() => {});
      deferredInstall = null; render();
    },
    export: () => {
      const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = `dr-gree-backup-${today()}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      toast('Backup saved to your downloads 💾');
    },
    import: () => $('#importFile')?.click(),
    'reset-progress': async () => {
      if (!(await confirmModal({ title: 'Reset study progress?', body: 'This clears sessions, stars, flowers, streaks and your garden. Notes and topics stay. Rewards are normally kept forever, so only do this if you want a fresh start.', ok: 'Reset progress', cancel: 'Keep everything' }))) return;
      const base = defaultState();
      Object.assign(S, { sessions: [], rewards: base.rewards, goalByDay: {}, gardenSeen: 0, pendingCelebration: null, timer: base.timer, routine: base.routine });
      save(); render(); toast('Fresh start! Every expert was once a beginner 🌱');
    },
    'reset-all': async () => {
      if (!(await confirmModal({ title: 'Reset everything?', body: 'This clears all progress, rewards, notes, topic status and settings on this device.', ok: 'Reset everything', cancel: 'Keep everything' }))) return;
      S = defaultState(); save(); go('#/home'); toast('All fresh and new 🌸');
    },
  };

  document.addEventListener('click', (ev) => {
    const actionEl = ev.target.closest('[data-action]');
    if (actionEl) {
      const fn = ACTIONS[actionEl.dataset.action];
      if (fn) { ev.preventDefault(); fn(actionEl, ev); }
      return;
    }
    const goEl = ev.target.closest('[data-go]');
    if (goEl) { ev.preventDefault(); go(goEl.dataset.go); }
  });

  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.id === 'importFile' && el.files?.[0]) {
      el.files[0].text().then(async (txt) => {
        let data;
        try { data = JSON.parse(txt); } catch { toast('That file doesn’t look like a Dr Gree backup 🤔'); return; }
        if (!data || !Array.isArray(data.sessions)) { toast('That file doesn’t look like a Dr Gree backup 🤔'); return; }
        if (await confirmModal({ title: 'Restore backup?', body: 'This replaces what’s on this device with the backup.', ok: 'Restore' })) {
          S = normalize(data); save(); render(); toast('Backup restored 💗');
        }
      });
      return;
    }
    if (el.dataset.change === 'setting') {
      S.settings[el.dataset.key] = el.checked; save();
      if (el.dataset.key === 'keepAwake') el.checked ? acquireWakeLock() : releaseWakeLock();
      if (el.dataset.key === 'wakeReminder' || el.dataset.key === 'bedReminder') {
        scheduleReminders();
        if (el.checked && notifPerm() === 'default') toast('Tip: tap “Allow notifications” so reminders can reach you 🔔', 4500);
      }
      return;
    }
    if (el.dataset.change === 'timer-exam') { S.timer.examId = el.value; save(); }
  });

  document.addEventListener('input', (ev) => {
    if (ev.target.dataset.input === 'note-search') {
      noteSearch = ev.target.value;
      const pos = ev.target.selectionStart;
      render();
      const input = $('[data-input="note-search"]');
      input.focus(); input.setSelectionRange(pos, pos);
    }
  });

  document.addEventListener('submit', (ev) => {
    const form = ev.target; const kind = form.dataset.submit;
    if (!kind) return;
    ev.preventDefault();
    const fd = new FormData(form);
    if (kind === 'prompt') modalResolve?.(String(fd.get('v') || ''));
    if (kind === 'add-topic') {
      const name = String(fd.get('topic') || '').trim();
      if (!name) return;
      examState(form.dataset.exam).topics.push({ id: uid(), name, status: 'todo' });
      save(); render();
      $('form[data-submit="add-topic"] input')?.focus();
    }
    if (kind === 'note') {
      const data = { subject: String(fd.get('subject')), title: String(fd.get('title') || '').trim() || 'Untitled', body: String(fd.get('body') || ''), updated: Date.now() };
      const id = form.dataset.id;
      if (id) Object.assign(S.notes.find((n) => n.id === id), data);
      else S.notes.push({ id: uid(), ...data });
      save(); closeModal(); render(); toast('Note saved 💗');
    }
  });

  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') closeModal(); });
  // In-app history so the on-screen back button never leaves the app.
  const navStack = [location.hash || '#/home'];
  window.addEventListener('hashchange', () => {
    const h = location.hash || '#/home';
    if (navStack[navStack.length - 2] === h) navStack.pop(); else navStack.push(h);
    if (navStack.length > 50) navStack.splice(0, navStack.length - 50);
    closeModal(); render();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { tick(); acquireWakeLock(); if (S.pendingCelebration && !$('#modalRoot').classList.contains('open')) showCelebration(); }
  });
  window.addEventListener('storage', (ev) => { if (ev.key === KEY) { S = load(); render(); } });
  window.addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); deferredInstall = ev; if (['home', 'settings'].includes(route().name)) render(); });
  window.addEventListener('appinstalled', () => { deferredInstall = null; toast('Dr Gree is on your home screen! 📲'); });

  /* ---------- boot ---------- */
  ensureRoutineDay();
  const ne0 = nextExam();
  if (S.timer.status === 'idle' && ne0 && examMeta(S.timer.examId) && examStatus(examMeta(S.timer.examId)) === 'done') S.timer.examId = ne0.id;
  save();
  render();
  scheduleEnd();
  setInterval(tick, 500);
  if (S.pendingCelebration) showCelebration();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').then(() => scheduleReminders()).catch(() => {}));
  }
  navigator.storage?.persist?.().catch(() => {});
})();

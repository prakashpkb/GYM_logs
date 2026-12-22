(() => {
  'use strict';

  // --------------------------------------------------
  // Constants & state
  // --------------------------------------------------
  const STORAGE_KEY = 'ironlog.v1';

  const state = {
    store: {
      version: 1,
      settings: { unit: 'kg' },
      workouts: []
    },
    activeView: 'dashboard',
    editingId: null,
    progressExercise: '',
    confirmAction: null
  };

  // --------------------------------------------------
  // DOM helpers
  // --------------------------------------------------
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const dom = {
    // nav
    navItems: $$('.nav-item[data-view]'),
    mobileNavItems: $$('.mobile-nav-item[data-view]'),
    mobileNav: $('mobile-nav'),
    mobileNavBackdrop: $('mobile-nav-backdrop'),
    mobileMenuBtn: $('mobile-menu-btn'),
    mobileNavClose: $('mobile-nav-close'),

    // views
    views: $$('.view[id^="view-"]'),

    // header / dashboard
    greeting: $('greeting'),
    statWeek: $('stat-week'),
    statWeekMeta: $('stat-week-meta'),
    statMonth: $('stat-month'),
    statMonthMeta: $('stat-month-meta'),
    statTotal: $('stat-total'),
    statLast: $('stat-last'),
    statLastMeta: $('stat-last-meta'),
    dashboardRecent: $('dashboard-recent'),
    dashboardPrs: $('dashboard-prs'),
    btnQuickLog: $('btn-quick-log'),
    btnSeeAllHistory: $('btn-see-all-history'),
    btnSeeProgress: $('btn-see-progress'),

    // log form
    logTitle: $('log-title'),
    logSubtitle: $('log-subtitle'),
    workoutDate: $('workout-date'),
    workoutName: $('workout-name'),
    workoutNotes: $('workout-notes'),
    exerciseList: $('exercise-list'),
    exerciseEmpty: $('exercise-empty'),
    btnAddExercise: $('btn-add-exercise'),
    btnAddExerciseEmpty: $('btn-add-exercise-empty'),
    btnSaveWorkout: $('btn-save-workout'),
    btnDiscardWorkout: $('btn-discard-workout'),
    btnCancelEdit: $('btn-cancel-edit'),
    logFormNote: $('log-form-note'),
    recentExerciseChips: $('recent-exercise-chips'),
    recentExercisesEmpty: $('recent-exercises-empty'),

    // history
    historySearch: $('history-search'),
    historySort: $('history-sort'),
    historyCount: $('history-count'),
    historyList: $('history-list'),

    // progress
    progressExercise: $('progress-exercise'),
    exercisePickerList: $('exercise-picker-list'),
    progressTitle: $('progress-title'),
    progressSubtitle: $('progress-subtitle'),
    progressPrBadge: $('progress-pr-badge'),
    progressPrValue: $('progress-pr-value'),
    progressSessions: $('progress-sessions'),
    progressBest: $('progress-best'),
    progressBestVolume: $('progress-best-volume'),
    progressLast: $('progress-last'),
    progressChart: $('progress-chart'),
    progressChartSvg: $('progress-chart-svg'),
    chartEmpty: $('chart-empty'),
    progressHistoryBody: $('progress-history-body'),
    progressHistoryEmpty: $('progress-history-empty'),
    progressHistoryCount: $('progress-history-count'),

    // data / settings
    btnExport: $('btn-export'),
    btnExportMobile: $('btn-export-mobile'),
    btnExportFooter: $('btn-export-footer'),
    btnImportTrigger: $('btn-import-trigger'),
    btnImportTriggerMobile: $('btn-import-trigger-mobile'),
    importFile: $('import-file'),
    unitSelect: $('unit-select'),
    unitSelectMobile: $('unit-select-mobile'),
    saveStatus: $('save-status'),

    // modal
    confirmModal: $('confirm-modal'),
    confirmModalBackdrop: $('confirm-modal-backdrop'),
    confirmModalTitle: $('confirm-modal-title'),
    confirmModalMessage: $('confirm-modal-message'),
    confirmModalCancel: $('confirm-modal-cancel'),
    confirmModalConfirm: $('confirm-modal-confirm'),

    // toast
    toastWrap: $('toast-wrap')
  };

  // --------------------------------------------------
  // Utilities
  // --------------------------------------------------
  function uid(prefix) {
    return (
      prefix +
      '_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 9)
    );
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseISODate(iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (Number.isNaN(d.getTime())) return null;
    // Guard against rollover (e.g. 2026-02-31)
    if (
      d.getFullYear() !== Number(m[1]) ||
      d.getMonth() !== Number(m[2]) - 1 ||
      d.getDate() !== Number(m[3])
    ) {
      return null;
    }
    return d;
  }

  function formatDateLong(iso) {
    const d = parseISODate(iso);
    if (!d) return 'Unknown date';
    return d.toLocaleDateString(undefined, {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  function formatDateMedium(iso) {
    const d = parseISODate(iso);
    if (!d) return 'Unknown date';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function formatDateShort(iso) {
    const d = parseISODate(iso);
    if (!d) return '—';
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric'
    });
  }

  function relativeDayLabel(iso) {
    const d = parseISODate(iso);
    if (!d) return '';
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((today - target) / 86400000);
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return '';
  }

  function formatDateSmart(iso) {
    const rel = relativeDayLabel(iso);
    const medium = formatDateMedium(iso);
    return rel ? `${rel} · ${medium}` : medium;
  }

  function toNumber(value) {
    if (value === '' || value === null || value === undefined) return null;
    const n = Number(value);
    if (!Number.isFinite(n)) return null;
    return n;
  }

  function formatNumber(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '—';
    // show up to 2 decimals, but trim trailing zeros
    const fixed = Math.round(n * 100) / 100;
    if (Number.isInteger(fixed)) return String(fixed);
    return fixed.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    });
  }

  function formatInputNumber(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '';
    const fixed = Math.round(n * 100) / 100;
    if (Number.isInteger(fixed)) return String(fixed);
    // Plain dot decimal for input[type=number] values
    return String(fixed);
  }

  function weightLabel() {
    return state.store.settings.unit === 'lb' ? 'lb' : 'kg';
  }

  function formatWeight(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '—';
    return `${formatNumber(n)} ${weightLabel()}`;
  }

  function formatVolume(n) {
    if (n === null || n === undefined || !Number.isFinite(n)) return '—';
    return `${formatNumber(n)} ${weightLabel()}`;
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/`/g, '&#96;');
  }

  function debounce(fn, delay) {
    let t = null;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), delay);
    };
  }

  function clamp(n, min, max) {
    return Math.min(max, Math.max(min, n));
  }

  function monthKey(iso) {
    const d = parseISODate(iso);
    if (!d) return 'unknown';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function monthLabel(key) {
    const m = key.match(/^(\d{4})-(\d{2})$/);
    if (!m) return 'Unknown';
    const d = new Date(Number(m[1]), Number(m[2]) - 1, 1);
    return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  }

  function isSameWeek(iso, referenceDate) {
    const d = parseISODate(iso);
    if (!d) return false;
    const ref = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate());
    const day = ref.getDay(); // 0 Sun
    // Make Monday the start of week
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const monday = new Date(ref);
    monday.setDate(ref.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);
    const sundayEnd = new Date(monday);
    sundayEnd.setDate(monday.getDate() + 7);
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return target >= monday && target < sundayEnd;
  }

  function isSameMonth(iso, referenceDate) {
    const d = parseISODate(iso);
    if (!d) return false;
    return d.getFullYear() === referenceDate.getFullYear() && d.getMonth() === referenceDate.getMonth();
  }

  // --------------------------------------------------
  // Storage
  // --------------------------------------------------
  function normalizeStore(raw) {
    const base = {
      version: 1,
      settings: { unit: 'kg' },
      workouts: []
    };
    if (!raw || typeof raw !== 'object') return base;

    const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    const unit = settings.unit === 'lb' ? 'lb' : 'kg';

    const workouts = Array.isArray(raw.workouts) ? raw.workouts : [];
    const cleanWorkouts = workouts
      .map(normalizeWorkout)
      .filter(Boolean);

    return {
      version: 1,
      settings: { unit },
      workouts: cleanWorkouts
    };
  }

  function normalizeWorkout(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = typeof raw.id === 'string' ? raw.id : uid('w');
    const date = typeof raw.date === 'string' && parseISODate(raw.date) ? raw.date : todayISO();
    const name = typeof raw.name === 'string' ? raw.name.slice(0, 60) : '';
    const notes = typeof raw.notes === 'string' ? raw.notes.slice(0, 500) : '';
    const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString();
    const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;
    const exercises = Array.isArray(raw.exercises)
      ? raw.exercises.map(normalizeExercise).filter(Boolean)
      : [];

    return { id, date, name, notes, exercises, createdAt, updatedAt };
  }

  function normalizeExercise(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = typeof raw.id === 'string' ? raw.id : uid('e');
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
    const sets = Array.isArray(raw.sets)
      ? raw.sets.map(normalizeSet).filter(Boolean)
      : [];
    return { id, name, sets };
  }

  function normalizeSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const reps = toNumber(raw.reps);
    const weight = toNumber(raw.weight);
    return {
      reps: reps !== null && reps >= 0 ? reps : null,
      weight: weight !== null && weight >= 0 ? weight : null
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return normalizeStore(null);
      return normalizeStore(JSON.parse(raw));
    } catch (err) {
      console.warn('Iron Log: could not load data, starting fresh.', err);
      return normalizeStore(null);
    }
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.store));
      showSaveStatus('All changes saved locally');
      return true;
    } catch (err) {
      console.error('Iron Log: could not save data.', err);
      showSaveStatus('Could not save (storage full or unavailable)', true);
      showToast('Could not save to browser storage.', true);
      return false;
    }
  }

  let saveStatusTimer = null;
  function showSaveStatus(message, isError) {
    dom.saveStatus.textContent = message;
    dom.saveStatus.style.color = isError ? '#B85C5C' : '';
    clearTimeout(saveStatusTimer);
    if (isError) {
      saveStatusTimer = setTimeout(() => {
        dom.saveStatus.textContent = 'All changes saved locally';
        dom.saveStatus.style.color = '';
      }, 3000);
    }
  }

  function persistAndRender(renderOpts) {
    saveStore();
    renderAll(renderOpts);
  }

  // --------------------------------------------------
  // Data helpers
  // --------------------------------------------------
  function getWorkoutsSorted(direction) {
    const dir = direction === 'oldest' ? 1 : -1;
    return state.store.workouts.slice().sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 * dir : 1 * dir;
      // tie-break by updatedAt/createdAt
      const at = a.updatedAt || a.createdAt || '';
      const bt = b.updatedAt || b.createdAt || '';
      if (at === bt) return 0;
      return at < bt ? -1 * dir : 1 * dir;
    });
  }

  function getWorkoutById(id) {
    return state.store.workouts.find((w) => w.id === id) || null;
  }

  function getExerciseVolume(exercise) {
    let total = 0;
    let hasAny = false;
    for (const set of exercise.sets || []) {
      const reps = toNumber(set.reps);
      const weight = toNumber(set.weight);
      if (reps !== null && weight !== null) {
        total += reps * weight;
        hasAny = true;
      }
    }
    return hasAny ? total : 0;
  }

  function getWorkoutVolume(workout) {
    let total = 0;
    for (const ex of workout.exercises || []) {
      total += getExerciseVolume(ex);
    }
    return total;
  }

  function getWorkoutSetCount(workout) {
    let count = 0;
    for (const ex of workout.exercises || []) {
      count += (ex.sets || []).length;
    }
    return count;
  }

  function getWorkoutExerciseNames(workout) {
    return (workout.exercises || [])
      .map((ex) => (ex.name || '').trim())
      .filter(Boolean);
  }

  function getTopSet(exercise) {
    // "Top" = highest weight; tie-break by reps, then by volume
    let best = null;
    for (const set of exercise.sets || []) {
      const weight = toNumber(set.weight);
      const reps = toNumber(set.reps);
      if (weight === null && reps === null) continue;
      const candidate = {
        weight: weight !== null ? weight : 0,
        reps: reps !== null ? reps : 0
      };
      if (!best) {
        best = candidate;
        continue;
      }
      if (candidate.weight > best.weight) {
        best = candidate;
      } else if (candidate.weight === best.weight && candidate.reps > best.reps) {
        best = candidate;
      }
    }
    return best;
  }

  function formatSet(set) {
    const weight = toNumber(set.weight);
    const reps = toNumber(set.reps);
    if (weight !== null && reps !== null) return `${formatNumber(weight)} × ${formatNumber(reps)}`;
    if (weight !== null) return `${formatNumber(weight)} ${weightLabel()}`;
    if (reps !== null) return `${formatNumber(reps)} reps`;
    return '—';
  }

  function formatTopSet(set) {
    if (!set) return '—';
    if (set.weight > 0 || set.reps > 0) return `${formatNumber(set.weight)} ${weightLabel()} × ${formatNumber(set.reps)}`;
    return '—';
  }

  function getExerciseNames() {
    // Unique names, ordered by most recently used
    const seen = new Set();
    const names = [];
    const workouts = getWorkoutsSorted('newest');
    for (const w of workouts) {
      for (const ex of w.exercises || []) {
        const name = (ex.name || '').trim();
        if (!name) continue;
        const key = name.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        names.push(name);
      }
    }
    return names;
  }

  function getPRsByExercise() {
    // Map lowercased name -> { name, weight, reps, date, volume }
    const map = new Map();
    for (const w of state.store.workouts) {
      for (const ex of w.exercises || []) {
        const name = (ex.name || '').trim();
        if (!name) continue;
        const key = name.toLowerCase();
        const top = getTopSet(ex);
        if (!top) continue;
        const volume = getExerciseVolume(ex);
        const current = map.get(key);
        const candidate = {
          name,
          weight: top.weight,
          reps: top.reps,
          date: w.date,
          volume
        };
        if (!current) {
          map.set(key, candidate);
          continue;
        }
        // PR by top weight, then reps
        if (
          candidate.weight > current.weight ||
          (candidate.weight === current.weight && candidate.reps > current.reps)
        ) {
          map.set(key, {
            ...candidate,
            // keep best volume too if it's higher
            volume: Math.max(candidate.volume, current.volume)
          });
        } else {
          // keep existing PR but maybe update best volume
          if (candidate.volume > current.volume) {
            current.volume = candidate.volume;
          }
          // keep most recent name casing
        }
      }
    }
    return map;
  }

  function getExerciseHistory(name) {
    const key = (name || '').trim().toLowerCase();
    if (!key) return [];
    const sessions = [];
    for (const w of state.store.workouts) {
      for (const ex of w.exercises || []) {
        const exName = (ex.name || '').trim().toLowerCase();
        if (exName !== key) continue;
        const top = getTopSet(ex);
        sessions.push({
          workoutId: w.id,
          date: w.date,
          sets: (ex.sets || []).length,
          topSet: top,
          topWeight: top ? top.weight : 0,
          volume: getExerciseVolume(ex),
          exercise: ex
        });
      }
    }
    sessions.sort((a, b) => {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return 0;
    });
    return sessions;
  }

  function getRecentExerciseNames(limit) {
    return getExerciseNames().slice(0, limit || 10);
  }

  // --------------------------------------------------
  // Navigation / view
  // --------------------------------------------------
  function switchView(viewName, options) {
    const opts = options || {};
    const allowed = ['dashboard', 'log', 'history', 'progress'];
    const target = allowed.includes(viewName) ? viewName : 'dashboard';
    state.activeView = target;

    for (const view of dom.views) {
      const isMatch = view.id === `view-${target}`;
      view.hidden = !isMatch;
    }

    for (const btn of dom.navItems) {
      btn.classList.toggle('is-active', btn.dataset.view === target);
    }
    for (const btn of dom.mobileNavItems) {
      btn.classList.toggle('is-active', btn.dataset.view === target);
    }

    closeMobileNav();

    if (opts.scrollTop) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    // When entering log view fresh (not editing), default date
    if (target === 'log' && !state.editingId && !opts.keepForm) {
      // nothing: keep form as is (user might be mid-entry)
    }

    renderView(target);
  }

  function renderView(viewName) {
    if (viewName === 'dashboard') renderDashboard();
    if (viewName === 'history') renderHistory();
    if (viewName === 'progress') renderProgress();
    if (viewName === 'log') {
      renderRecentExerciseChips();
      syncLogFormNote();
    }
  }

  function renderAll() {
    renderDashboard();
    renderHistory();
    renderProgress();
    renderRecentExerciseChips();
    syncUnitControls();
    ensureExerciseDatalist();
  }

  function openMobileNav() {
    dom.mobileNav.classList.add('open');
    dom.mobileNav.setAttribute('aria-hidden', 'false');
    dom.mobileMenuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileNav() {
    dom.mobileNav.classList.remove('open');
    dom.mobileNav.setAttribute('aria-hidden', 'true');
    dom.mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }

  // --------------------------------------------------
  // Dashboard
  // --------------------------------------------------
  function renderDashboard() {
    const workouts = state.store.workouts;
    const now = new Date();

    // Greeting
    const hour = now.getHours();
    let greeting = 'Welcome back';
    if (hour < 12) greeting = 'Good morning';
    else if (hour < 18) greeting = 'Good afternoon';
    else greeting = 'Good evening';
    dom.greeting.textContent = greeting;

    // Stats
    const weekCount = workouts.filter((w) => isSameWeek(w.date, now)).length;
    const monthCount = workouts.filter((w) => isSameMonth(w.date, now)).length;
    const total = workouts.length;

    dom.statWeek.textContent = String(weekCount);
    dom.statWeekMeta.textContent = weekCount === 1 ? 'workout' : 'workouts';
    dom.statMonth.textContent = String(monthCount);
    dom.statMonthMeta.textContent = monthCount === 1 ? 'workout' : 'workouts';
    dom.statTotal.textContent = String(total);

    const sorted = getWorkoutsSorted('newest');
    if (sorted.length === 0) {
      dom.statLast.textContent = '—';
      dom.statLastMeta.textContent = 'no workouts yet';
    } else {
      const last = sorted[0];
      const rel = relativeDayLabel(last.date);
      dom.statLast.textContent = rel || formatDateShort(last.date);
      dom.statLastMeta.textContent = rel ? formatDateMedium(last.date) : formatDateMedium(last.date);
    }

    renderDashboardRecent(sorted);
    renderDashboardPRs();
  }

  function renderDashboardRecent(sorted) {
    const recent = sorted.slice(0, 4);
    if (recent.length === 0) {
      dom.dashboardRecent.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none"/></svg>
          </div>
          <p class="empty-state-title">No workouts yet</p>
          <p class="empty-state-text">Your log is empty. Start with your first session and build from there.</p>
          <div class="empty-state-actions">
            <button class="btn-primary" type="button" id="dash-empty-log-btn">Log your first workout</button>
          </div>
        </div>
      `;
      const btn = $('dash-empty-log-btn');
      if (btn) btn.addEventListener('click', () => startNewWorkout());
      return;
    }

    dom.dashboardRecent.innerHTML = `
      <div class="recent-list">
        ${recent.map((w) => renderRecentItem(w)).join('')}
      </div>
    `;

    dom.dashboardRecent.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-id');
        if (id) editWorkout(id);
      });
    });
  }

  function renderRecentItem(workout) {
    const name = workout.name ? escapeHtml(workout.name) : 'Workout';
    const date = formatDateSmart(workout.date);
    const exerciseNames = getWorkoutExerciseNames(workout);
    const exerciseCount = exerciseNames.length;
    const setCount = getWorkoutSetCount(workout);
    const metaParts = [];
    metaParts.push(`${exerciseCount} ${exerciseCount === 1 ? 'exercise' : 'exercises'}`);
    metaParts.push(`${setCount} ${setCount === 1 ? 'set' : 'sets'}`);
    const volume = getWorkoutVolume(workout);
    if (volume > 0) metaParts.push(`${formatVolume(volume)} volume`);

    const exercisesPreview = exerciseNames.length
      ? escapeHtml(exerciseNames.slice(0, 4).join(', ')) + (exerciseNames.length > 4 ? ` +${exerciseNames.length - 4} more` : '')
      : 'No exercises';

    return `
      <div class="recent-item">
        <div class="recent-item-main">
          <div class="recent-item-top">
            <p class="recent-item-name">${name}</p>
            <p class="recent-item-date">${escapeHtml(date)}</p>
          </div>
          <p class="recent-item-meta">${escapeHtml(metaParts.join(' · '))}</p>
          <p class="recent-item-exercises">${exercisesPreview}</p>
        </div>
        <div class="recent-item-action">
          <button class="btn-link" type="button" data-edit-id="${escapeAttr(workout.id)}">Open</button>
        </div>
      </div>
    `;
  }

  function renderDashboardPRs() {
    const prs = Array.from(getPRsByExercise().values())
      .sort((a, b) => {
        // sort by date desc, then weight desc
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return b.weight - a.weight;
      })
      .slice(0, 6);

    if (prs.length === 0) {
      dom.dashboardPrs.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M7 16V9"/><path d="M12 16V5"/><path d="M17 16v-7"/></svg>
          </div>
          <p class="empty-state-title">No records yet</p>
          <p class="empty-state-text">When you log workouts, your best lifts will show up here.</p>
        </div>
      `;
      return;
    }

    dom.dashboardPrs.innerHTML = `
      <div class="pr-list">
        ${prs.map((pr) => `
          <div class="pr-item">
            <p class="pr-name" title="${escapeAttr(pr.name)}">${escapeHtml(pr.name)}</p>
            <p class="pr-value">${escapeHtml(formatNumber(pr.weight))} ${escapeHtml(weightLabel())}<span class="pr-meta">× ${escapeHtml(formatNumber(pr.reps))}</span></p>
          </div>
        `).join('')}
      </div>
    `;
  }

  // --------------------------------------------------
  // History
  // --------------------------------------------------
  function renderHistory() {
    const query = (dom.historySearch.value || '').trim().toLowerCase();
    const sort = dom.historySort.value === 'oldest' ? 'oldest' : 'newest';
    let workouts = getWorkoutsSorted(sort);

    if (query) {
      workouts = workouts.filter((w) => {
        if ((w.name || '').toLowerCase().includes(query)) return true;
        if ((w.notes || '').toLowerCase().includes(query)) return true;
        return (w.exercises || []).some((ex) => (ex.name || '').toLowerCase().includes(query));
      });
    }

    const total = state.store.workouts.length;
    const shown = workouts.length;
    dom.historyCount.textContent =
      query
        ? `${shown} ${shown === 1 ? 'workout' : 'workouts'} (of ${total})`
        : `${total} ${total === 1 ? 'workout' : 'workouts'}`;

    if (workouts.length === 0) {
      const hasAny = total > 0;
      dom.historyList.innerHTML = `
        <div class="history-empty">
          <p class="history-empty-title">${hasAny ? 'No matches' : 'No workouts logged yet'}</p>
          <p class="history-empty-text">${
            hasAny
              ? 'Try a different search term.'
              : 'When you save a workout, it will appear here.'
          }</p>
        </div>
      `;
      return;
    }

    // Group by month (in display order)
    const groups = [];
    const groupMap = new Map();
    for (const w of workouts) {
      const key = monthKey(w.date);
      if (!groupMap.has(key)) {
        const group = { key, label: monthLabel(key), workouts: [] };
        groupMap.set(key, group);
        groups.push(group);
      }
      groupMap.get(key).workouts.push(w);
    }

    dom.historyList.innerHTML = groups.map((group) => `
      <div class="history-group">
        <div class="history-group-header">
          <p class="history-group-title">${escapeHtml(group.label)}</p>
          <p class="history-group-meta">${group.workouts.length} ${group.workouts.length === 1 ? 'session' : 'sessions'}</p>
        </div>
        ${group.workouts.map((w) => renderHistoryItem(w)).join('')}
      </div>
    `).join('');

    dom.historyList.querySelectorAll('[data-edit-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-edit-id');
        if (id) editWorkout(id);
      });
    });
    dom.historyList.querySelectorAll('[data-delete-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-delete-id');
        if (id) confirmDeleteWorkout(id);
      });
    });
  }

  function renderHistoryItem(workout) {
    const name = workout.name ? escapeHtml(workout.name) : 'Workout';
    const date = formatDateSmart(workout.date);
    const exerciseCount = (workout.exercises || []).length;
    const setCount = getWorkoutSetCount(workout);
    const volume = getWorkoutVolume(workout);
    const summaryParts = [
      `${exerciseCount} ${exerciseCount === 1 ? 'exercise' : 'exercises'}`,
      `${setCount} ${setCount === 1 ? 'set' : 'sets'}`
    ];
    if (volume > 0) summaryParts.push(`${formatVolume(volume)} volume`);

    const exercisesHtml = (workout.exercises || []).map((ex) => {
      const exName = escapeHtml((ex.name || '').trim() || 'Unnamed exercise');
      const sets = ex.sets || [];
      const setSummary = summarizeSets(sets);
      return `
        <div class="history-exercise-row">
          <span class="history-exercise-name">${exName}</span>
          <span class="history-exercise-sets">${escapeHtml(setSummary)}</span>
        </div>
      `;
    }).join('');

    const notesHtml = (workout.notes || '').trim()
      ? `<div class="history-notes">${escapeHtml(workout.notes.trim())}</div>`
      : '';

    return `
      <article class="history-item">
        <div class="history-item-main">
          <div class="history-item-top">
            <p class="history-item-name">${name}</p>
            <p class="history-item-date">${escapeHtml(date)}</p>
          </div>
          <p class="history-item-summary">${escapeHtml(summaryParts.join(' · '))}</p>
          <div class="history-exercise-list">
            ${exercisesHtml || '<div class="history-exercise-row"><span class="history-exercise-sets">No exercises recorded.</span></div>'}
          </div>
          ${notesHtml}
        </div>
        <div class="history-item-actions">
          <button class="btn-icon" type="button" data-edit-id="${escapeAttr(workout.id)}" aria-label="Edit workout" title="Edit">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button class="btn-icon btn-icon-danger" type="button" data-delete-id="${escapeAttr(workout.id)}" aria-label="Delete workout" title="Delete">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M7 6l1 13h8l1-13"/><path d="M10 11v5M14 11v5"/></svg>
          </button>
        </div>
      </article>
    `;
  }

  function summarizeSets(sets) {
    if (!sets || sets.length === 0) return 'No sets';
    // Compact summary like "3 sets · 60×8, 60×8, 55×10"
    const parts = sets.map((s) => {
      const w = toNumber(s.weight);
      const r = toNumber(s.reps);
      if (w !== null && r !== null) return `${formatNumber(w)}×${formatNumber(r)}`;
      if (w !== null) return `${formatNumber(w)}${weightLabel()}`;
      if (r !== null) return `${formatNumber(r)} reps`;
      return '—';
    });
    const prefix = `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`;
    // keep it short
    const shown = parts.slice(0, 5);
    const rest = parts.length - shown.length;
    return prefix + ' · ' + shown.join(', ') + (rest > 0 ? ` +${rest}` : '');
  }

  // --------------------------------------------------
  // Progress
  // --------------------------------------------------
  function renderProgress() {
    const names = getExerciseNames();
    // Keep selection valid
    if (state.progressExercise) {
      const exists = names.some((n) => n.toLowerCase() === state.progressExercise.toLowerCase());
      if (!exists) state.progressExercise = '';
    }
    // Default to first exercise if none selected
    if (!state.progressExercise && names.length > 0) {
      state.progressExercise = names[0];
    }

    renderExercisePicker(names);
    renderProgressDetail();
  }

  function renderExercisePicker(names) {
    // dropdown
    const current = state.progressExercise;
    dom.progressExercise.innerHTML =
      '<option value="">Select an exercise...</option>' +
      names
        .map((name) => {
          const selected = name.toLowerCase() === (current || '').toLowerCase() ? ' selected' : '';
          return `<option value="${escapeAttr(name)}"${selected}>${escapeHtml(name)}</option>`;
        })
        .join('');

    // list
    if (names.length === 0) {
      dom.exercisePickerList.innerHTML = `
        <p class="muted-note">No exercises logged yet. Your list will appear here after your first workout.</p>
      `;
      return;
    }

    // show counts
    const counts = new Map();
    for (const w of state.store.workouts) {
      const seenInWorkout = new Set();
      for (const ex of w.exercises || []) {
        const key = (ex.name || '').trim().toLowerCase();
        if (!key) continue;
        // count sessions (workouts containing exercise) rather than total entries
        if (seenInWorkout.has(key)) continue;
        seenInWorkout.add(key);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }

    dom.exercisePickerList.innerHTML = names
      .map((name) => {
        const key = name.toLowerCase();
        const active = key === (current || '').toLowerCase();
        const count = counts.get(key) || 0;
        return `
          <button type="button" class="exercise-picker-item ${active ? 'is-active' : ''}" data-exercise="${escapeAttr(name)}">
            <span class="exercise-picker-name">${escapeHtml(name)}</span>
            <span class="exercise-picker-count">${count}</span>
          </button>
        `;
      })
      .join('');

    dom.exercisePickerList.querySelectorAll('[data-exercise]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-exercise') || '';
        state.progressExercise = name;
        renderExercisePicker(getExerciseNames());
        renderProgressDetail();
      });
    });
  }

  function renderProgressDetail() {
    const name = state.progressExercise;
    if (!name) {
      dom.progressTitle.textContent = 'No exercise selected';
      dom.progressSubtitle.textContent = 'Select an exercise to see your progress.';
      dom.progressPrBadge.hidden = true;
      dom.progressSessions.textContent = '0';
      dom.progressBest.textContent = '—';
      dom.progressBestVolume.textContent = '—';
      dom.progressLast.textContent = '—';
      dom.progressHistoryBody.innerHTML = '';
      dom.progressHistoryEmpty.hidden = false;
      dom.progressHistoryCount.textContent = '0 sessions';
      renderChart([]);
      return;
    }

    const history = getExerciseHistory(name);
    dom.progressTitle.textContent = name;
    dom.progressSubtitle.textContent = history.length
      ? `Tracking ${history.length} ${history.length === 1 ? 'session' : 'sessions'}`
      : 'No sessions recorded for this exercise yet.';

    // Stats
    dom.progressSessions.textContent = String(history.length);

    let bestWeight = 0;
    let bestVolume = 0;
    let lastDate = null;
    for (const s of history) {
      if (s.topWeight > bestWeight) bestWeight = s.topWeight;
      if (s.volume > bestVolume) bestVolume = s.volume;
      if (!lastDate || s.date > lastDate) lastDate = s.date;
    }

    dom.progressBest.textContent = bestWeight > 0 ? formatWeight(bestWeight) : '—';
    dom.progressBestVolume.textContent = bestVolume > 0 ? formatVolume(bestVolume) : '—';
    dom.progressLast.textContent = lastDate ? formatDateMedium(lastDate) : '—';

    if (bestWeight > 0) {
      dom.progressPrBadge.hidden = false;
      dom.progressPrValue.textContent = formatWeight(bestWeight);
    } else {
      dom.progressPrBadge.hidden = true;
    }

    // Chart data (one point per session date; if multiple entries same day, take max)
    const byDate = new Map();
    for (const s of history) {
      const prev = byDate.get(s.date);
      if (!prev || s.topWeight > prev) byDate.set(s.date, s.topWeight);
    }
    const chartData = Array.from(byDate.entries())
      .map(([date, weight]) => ({ date, weight }))
      .sort((a, b) => (a.date < b.date ? -1 : 1));

    renderChart(chartData);

    // Table (newest first)
    const rows = history.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
    dom.progressHistoryCount.textContent = `${rows.length} ${rows.length === 1 ? 'session' : 'sessions'}`;

    if (rows.length === 0) {
      dom.progressHistoryBody.innerHTML = '';
      dom.progressHistoryEmpty.hidden = false;
    } else {
      dom.progressHistoryEmpty.hidden = true;
      dom.progressHistoryBody.innerHTML = rows
        .map((s) => `
          <tr>
            <td class="td-primary">${escapeHtml(formatDateMedium(s.date))}</td>
            <td>${escapeHtml(String(s.sets))}</td>
            <td>${escapeHtml(formatTopSet(s.topSet))}</td>
            <td>${escapeHtml(s.volume > 0 ? formatVolume(s.volume) : '—')}</td>
          </tr>
        `)
        .join('');
    }
  }

  function renderChart(data) {
    const svg = dom.progressChartSvg;
    const empty = dom.chartEmpty;

    if (!data || data.length === 0) {
      svg.innerHTML = '';
      empty.hidden = false;
      return;
    }

    // If only 1 point, we still show it nicely.
    empty.hidden = true;

    const width = 720;
    const height = 280;
    const pad = { top: 20, right: 24, bottom: 34, left: 52 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    const values = data.map((d) => d.weight);
    let minV = Math.min(...values);
    let maxV = Math.max(...values);

    // Make range nice
    if (minV === maxV) {
      const bump = maxV === 0 ? 5 : Math.max(1, maxV * 0.15);
      minV = Math.max(0, minV - bump);
      maxV = maxV + bump;
    } else {
      const range = maxV - minV;
      const padRange = range * 0.2;
      minV = Math.max(0, minV - padRange);
      maxV = maxV + padRange;
      if (maxV === minV) maxV = minV + 1;
    }

    // Nice ticks
    const tickCount = 4;
    const rawStep = (maxV - minV) / tickCount;
    const step = niceStep(rawStep);
    const yMin = Math.floor(minV / step) * step;
    const yMax = Math.ceil(maxV / step) * step;
    const safeYMax = yMax === yMin ? yMin + step : yMax;

    const xForIndex = (i) => {
      if (data.length === 1) return pad.left + innerW / 2;
      return pad.left + (i / (data.length - 1)) * innerW;
    };
    const yForValue = (v) => {
      const ratio = (v - yMin) / (safeYMax - yMin);
      return pad.top + innerH - ratio * innerH;
    };

    const points = data.map((d, i) => ({
      x: xForIndex(i),
      y: yForValue(d.weight),
      date: d.date,
      weight: d.weight
    }));

    // Gridlines
    const ticks = [];
    for (let v = yMin; v <= safeYMax + step * 0.001; v += step) {
      ticks.push(Math.round(v * 1000) / 1000);
    }

    const gridLines = ticks
      .map((t) => {
        const y = yForValue(t);
        return `
          <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${(width - pad.right).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#E8E3DB" stroke-width="1" />
          <text x="${(pad.left - 10).toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#8A948F" font-family="DM Sans, sans-serif">${escapeHtml(formatNumber(t))}</text>
        `;
      })
      .join('');

    // X labels (max ~5)
    const xLabelEvery = data.length <= 6 ? 1 : Math.ceil(data.length / 5);
    const xLabels = points
      .map((p, i) => {
        if (i !== 0 && i !== points.length - 1 && i % xLabelEvery !== 0) return '';
        const label = formatDateShort(p.date);
        return `<text x="${p.x.toFixed(1)}" y="${(height - 8).toFixed(1)}" text-anchor="middle" font-size="11" fill="#8A948F" font-family="DM Sans, sans-serif">${escapeHtml(label)}</text>`;
      })
      .join('');

    let pathD = '';
    let areaD = '';
    if (points.length === 1) {
      // single point: draw a short horizontal line + point
      const p = points[0];
      const x1 = Math.max(pad.left, p.x - 40);
      const x2 = Math.min(width - pad.right, p.x + 40);
      pathD = `M ${x1.toFixed(1)} ${p.y.toFixed(1)} L ${x2.toFixed(1)} ${p.y.toFixed(1)}`;
      areaD = `M ${x1.toFixed(1)} ${p.y.toFixed(1)} L ${x2.toFixed(1)} ${p.y.toFixed(1)} L ${x2.toFixed(1)} ${(pad.top + innerH).toFixed(1)} L ${x1.toFixed(1)} ${(pad.top + innerH).toFixed(1)} Z`;
    } else {
      pathD = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
      const baseline = (pad.top + innerH).toFixed(1);
      areaD = pathD + ` L ${points[points.length - 1].x.toFixed(1)} ${baseline} L ${points[0].x.toFixed(1)} ${baseline} Z`;
    }

    const circles = points
      .map((p) => {
        return `
          <g>
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.5" fill="#2F5D4E" />
            <circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="transparent">
              <title>${escapeHtml(formatDateMedium(p.date))}: ${escapeHtml(formatWeight(p.weight))}</title>
            </circle>
          </g>
        `;
      })
      .join('');

    // y-axis unit label
    const unit = escapeHtml(weightLabel());

    svg.innerHTML = `
      <defs>
        <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#2F5D4E" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#2F5D4E" stop-opacity="0.01" />
        </linearGradient>
      </defs>
      <g>
        ${gridLines}
        <line x1="${pad.left}" y1="${(pad.top + innerH).toFixed(1)}" x2="${(width - pad.right).toFixed(1)}" y2="${(pad.top + innerH).toFixed(1)}" stroke="#DCD7CE" stroke-width="1" />
        <text x="${(pad.left - 10).toFixed(1)}" y="${(pad.top - 6).toFixed(1)}" text-anchor="end" font-size="10" fill="#9AA5A0" font-family="DM Sans, sans-serif">${unit}</text>
        ${xLabels}
        <path d="${areaD}" fill="url(#lineFill)" />
        <path d="${pathD}" fill="none" stroke="#2F5D4E" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${circles}
      </g>
    `;
  }

  function niceStep(raw) {
    if (!Number.isFinite(raw) || raw <= 0) return 1;
    const exponent = Math.floor(Math.log10(raw));
    const base = Math.pow(10, exponent);
    const f = raw / base;
    let niceF;
    if (f <= 1) niceF = 1;
    else if (f <= 2) niceF = 2;
    else if (f <= 2.5) niceF = 2.5;
    else if (f <= 5) niceF = 5;
    else niceF = 10;
    return niceF * base;
  }

  // --------------------------------------------------
  // Log form
  // --------------------------------------------------
  function startNewWorkout() {
    state.editingId = null;
    clearForm();
    dom.workoutDate.value = todayISO();
    addExerciseCard('', [{ weight: null, reps: null }]);
    setLogMode('new');
    ensureExerciseDatalist();
    switchView('log', { scrollTop: true, keepForm: true });
    // focus the name field a bit later
    setTimeout(() => {
      dom.workoutName.focus({ preventScroll: true });
    }, 50);
  }

  function setLogMode(mode) {
    if (mode === 'edit') {
      dom.logTitle.textContent = 'Edit workout';
      dom.logSubtitle.textContent = 'Update the details and save your changes.';
      dom.btnCancelEdit.hidden = false;
      dom.btnSaveWorkout.innerHTML = '<span>Save changes</span>';
      dom.btnDiscardWorkout.textContent = 'Reset';
    } else {
      dom.logTitle.textContent = 'Log a workout';
      dom.logSubtitle.textContent = 'Record what you did. Future you will thank you.';
      dom.btnCancelEdit.hidden = true;
      dom.btnSaveWorkout.innerHTML = '<span>Save workout</span>';
      dom.btnDiscardWorkout.textContent = 'Clear';
    }
    syncLogFormNote();
  }

  function syncLogFormNote() {
    if (state.editingId) {
      const w = getWorkoutById(state.editingId);
      if (w) {
        dom.logFormNote.textContent = `Editing workout from ${formatDateMedium(w.date)}.`;
        dom.logFormNote.classList.remove('is-error');
        return;
      }
    }
    dom.logFormNote.textContent = 'Your workout is saved to this browser.';
    dom.logFormNote.classList.remove('is-error');
  }

  function clearForm() {
    dom.workoutDate.value = todayISO();
    dom.workoutName.value = '';
    dom.workoutNotes.value = '';
    dom.exerciseList.innerHTML = '';
    syncExerciseEmptyState();
    dom.logFormNote.textContent = 'Your workout is saved to this browser.';
    dom.logFormNote.classList.remove('is-error');
  }

  function syncExerciseEmptyState() {
    const hasExercises = dom.exerciseList.querySelectorAll('.exercise-card').length > 0;
    dom.exerciseEmpty.hidden = hasExercises;
  }

  function addExerciseCard(name, sets) {
    const card = document.createElement('div');
    card.className = 'exercise-card';
    card.dataset.exerciseId = uid('ex');

    const exName = typeof name === 'string' ? name : '';
    const initialSets = Array.isArray(sets) && sets.length > 0 ? sets : [{ reps: null, weight: null }];

    card.innerHTML = `
      <div class="exercise-card-header">
        <div class="exercise-card-index">1</div>
        <div class="exercise-card-name-wrap">
          <label class="field-label" style="margin-bottom:6px;">Exercise name</label>
          <input type="text" class="input exercise-name-input" placeholder="e.g. Bench press, Squat, Row" maxlength="60" value="${escapeAttr(exName)}" list="exercise-name-suggestions">
        </div>
        <div class="exercise-card-actions">
          <button type="button" class="btn-icon btn-icon-danger exercise-remove-btn" aria-label="Remove exercise" title="Remove exercise">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
      </div>
      <div class="exercise-card-body">
        <div class="sets-header">
          <span class="sets-header-label center">Set</span>
          <span class="sets-header-label">Weight (${escapeHtml(weightLabel())})</span>
          <span class="sets-header-label">Reps</span>
          <span class="sets-header-label center" aria-hidden="true"></span>
        </div>
        <div class="sets-rows"></div>
        <div class="exercise-card-footer">
          <button type="button" class="btn-add-set">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            <span>Add set</span>
          </button>
          <span class="exercise-volume">Volume: 0</span>
        </div>
      </div>
    `;

    const rowsContainer = card.querySelector('.sets-rows');
    initialSets.forEach((s) => addSetRow(rowsContainer, s));

    // wire events
    card.querySelector('.exercise-remove-btn').addEventListener('click', () => {
      card.remove();
      renumberExercises();
      syncExerciseEmptyState();
    });

    card.querySelector('.btn-add-set').addEventListener('click', () => {
      // Copy last set's values for convenience
      const last = rowsContainer.querySelector('.set-row:last-child');
      let preset = { weight: null, reps: null };
      if (last) {
        preset = {
          weight: toNumber(last.querySelector('.set-weight').value),
          reps: toNumber(last.querySelector('.set-reps').value)
        };
      }
      addSetRow(rowsContainer, preset);
      renumberSets(rowsContainer);
      updateExerciseVolume(card);
      // focus new weight input
      const newRow = rowsContainer.querySelector('.set-row:last-child');
      if (newRow) {
        const input = newRow.querySelector('.set-weight');
        if (input) input.focus({ preventScroll: true });
      }
    });

    // volume updates
    card.addEventListener('input', (e) => {
      if (e.target && (e.target.classList.contains('set-weight') || e.target.classList.contains('set-reps'))) {
        updateExerciseVolume(card);
      }
    });

    dom.exerciseList.appendChild(card);
    renumberExercises();
    syncExerciseEmptyState();
    updateExerciseVolume(card);
    return card;
  }

  function addSetRow(container, setData) {
    const row = document.createElement('div');
    row.className = 'set-row';

    const weightVal = setData && toNumber(setData.weight) !== null ? formatInputNumber(toNumber(setData.weight)) : '';
    const repsVal = setData && toNumber(setData.reps) !== null ? formatInputNumber(toNumber(setData.reps)) : '';

    row.innerHTML = `
      <span class="set-num">1</span>
      <input type="number" class="input input-compact input-number set-weight" min="0" step="any" inputmode="decimal" placeholder="0" value="${escapeAttr(weightVal)}" aria-label="Weight">
      <input type="number" class="input input-compact input-number set-reps" min="0" step="1" inputmode="numeric" placeholder="0" value="${escapeAttr(repsVal)}" aria-label="Reps">
      <button type="button" class="set-remove" aria-label="Remove set" title="Remove set">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    `;

    row.querySelector('.set-remove').addEventListener('click', () => {
      const card = container.closest('.exercise-card');
      // don't remove the last row
      const rows = container.querySelectorAll('.set-row');
      if (rows.length <= 1) {
        // just clear it
        row.querySelector('.set-weight').value = '';
        row.querySelector('.set-reps').value = '';
        if (card) updateExerciseVolume(card);
        return;
      }
      row.remove();
      renumberSets(container);
      if (card) updateExerciseVolume(card);
    });

    container.appendChild(row);
  }

  function renumberExercises() {
    const cards = dom.exerciseList.querySelectorAll('.exercise-card');
    cards.forEach((card, i) => {
      const index = card.querySelector('.exercise-card-index');
      if (index) index.textContent = String(i + 1);
    });
  }

  function renumberSets(container) {
    const rows = container.querySelectorAll('.set-row');
    rows.forEach((row, i) => {
      const num = row.querySelector('.set-num');
      if (num) num.textContent = String(i + 1);
      const removeBtn = row.querySelector('.set-remove');
      // allow removing last row (it clears) but visually keep enabled
      if (removeBtn) removeBtn.disabled = false;
    });
  }

  function updateExerciseVolume(card) {
    const rows = card.querySelectorAll('.set-row');
    let volume = 0;
    let has = false;
    rows.forEach((row) => {
      const w = toNumber(row.querySelector('.set-weight').value);
      const r = toNumber(row.querySelector('.set-reps').value);
      if (w !== null && r !== null) {
        volume += w * r;
        has = true;
      }
    });
    const el = card.querySelector('.exercise-volume');
    if (el) {
      el.textContent = has ? `Volume: ${formatVolume(volume)}` : 'Volume: —';
    }
  }

  function collectFormData() {
    const date = dom.workoutDate.value;
    const name = dom.workoutName.value.trim();
    const notes = dom.workoutNotes.value.trim();
    const exerciseCards = Array.from(dom.exerciseList.querySelectorAll('.exercise-card'));

    const errors = [];
    if (!date || !parseISODate(date)) {
      errors.push('Please pick a valid date.');
    }

    const exercises = [];
    for (let i = 0; i < exerciseCards.length; i++) {
      const card = exerciseCards[i];
      const exName = card.querySelector('.exercise-name-input').value.trim();
      const rows = Array.from(card.querySelectorAll('.set-row'));
      const sets = rows.map((row) => {
        const weightRaw = row.querySelector('.set-weight').value;
        const repsRaw = row.querySelector('.set-reps').value;
        const weight = weightRaw === '' ? null : toNumber(weightRaw);
        const reps = repsRaw === '' ? null : toNumber(repsRaw);
        return { weight, reps };
      }).filter((s) => !(s.weight === null && s.reps === null));

      // skip completely empty cards
      if (!exName && sets.length === 0) continue;

      if (!exName) {
        errors.push(`Exercise ${i + 1} needs a name.`);
      }
      if (sets.length === 0) {
        errors.push(`${exName || `Exercise ${i + 1}`} needs at least one set.`);
      }

      // validate numbers
      for (const s of sets) {
        if (s.weight !== null && (s.weight < 0 || s.weight > 9999)) {
          errors.push(`Weight for "${exName || `Exercise ${i + 1}`}" looks off.`);
          break;
        }
        if (s.reps !== null && (s.reps < 0 || s.reps > 9999)) {
          errors.push(`Reps for "${exName || `Exercise ${i + 1}`}" look off.`);
          break;
        }
      }

      exercises.push({
        id: uid('e'),
        name: exName,
        sets
      });
    }

    if (exercises.length === 0) {
      errors.push('Add at least one exercise with a set.');
    }

    return {
      ok: errors.length === 0,
      errors,
      data: { date, name, notes, exercises }
    };
  }

  function saveWorkout() {
    const result = collectFormData();
    if (!result.ok) {
      dom.logFormNote.textContent = result.errors[0];
      dom.logFormNote.classList.add('is-error');
      showToast(result.errors[0], true);
      return;
    }

    const { date, name, notes, exercises } = result.data;
    const now = new Date().toISOString();

    if (state.editingId) {
      const existing = getWorkoutById(state.editingId);
      if (!existing) {
        // fallback: create new
        state.editingId = null;
      } else {
        existing.date = date;
        existing.name = name;
        existing.notes = notes;
        existing.exercises = exercises;
        existing.updatedAt = now;
        saveStore();
        showToast('Workout updated.');
        state.editingId = null;
        clearForm();
        addExerciseCard('', [{ weight: null, reps: null }]);
        setLogMode('new');
        renderAll();
        switchView('history', { scrollTop: true });
        return;
      }
    }

    const workout = {
      id: uid('w'),
      date,
      name,
      notes,
      exercises,
      createdAt: now,
      updatedAt: now
    };

    state.store.workouts.push(workout);
    saveStore();
    showToast('Workout saved.');
    clearForm();
    addExerciseCard('', [{ weight: null, reps: null }]);
    setLogMode('new');
    renderAll();
    switchView('dashboard', { scrollTop: true });
  }

  function editWorkout(id) {
    const workout = getWorkoutById(id);
    if (!workout) {
      showToast('Workout not found.', true);
      return;
    }

    state.editingId = id;
    setLogMode('edit');

    dom.workoutDate.value = workout.date || todayISO();
    dom.workoutName.value = workout.name || '';
    dom.workoutNotes.value = workout.notes || '';
    dom.exerciseList.innerHTML = '';

    const exercises = (workout.exercises || []).length
      ? workout.exercises
      : [{ name: '', sets: [{ reps: null, weight: null }] }];

    exercises.forEach((ex) => {
      addExerciseCard(ex.name || '', (ex.sets || []).map((s) => ({ ...s })));
    });

    syncExerciseEmptyState();
    switchView('log', { scrollTop: true, keepForm: true });
  }

  function confirmDeleteWorkout(id) {
    const workout = getWorkoutById(id);
    if (!workout) return;
    const label = workout.name ? `"${workout.name}"` : 'this workout';
    const dateLabel = formatDateMedium(workout.date);
    openConfirm({
      title: 'Delete workout?',
      message: `Delete ${label} from ${dateLabel}? This cannot be undone.`,
      confirmLabel: 'Delete workout',
      onConfirm: () => deleteWorkout(id)
    });
  }

  function deleteWorkout(id) {
    const before = state.store.workouts.length;
    state.store.workouts = state.store.workouts.filter((w) => w.id !== id);
    if (state.store.workouts.length === before) return;

    // if we were editing it, reset form
    if (state.editingId === id) {
      state.editingId = null;
      clearForm();
      setLogMode('new');
    }

    saveStore();
    renderAll();
    showToast('Workout deleted.');
  }

  function renderRecentExerciseChips() {
    const names = getRecentExerciseNames(12);
    if (names.length === 0) {
      dom.recentExerciseChips.innerHTML = '';
      dom.recentExercisesEmpty.hidden = false;
      return;
    }
    dom.recentExercisesEmpty.hidden = true;
    dom.recentExerciseChips.innerHTML = names
      .map((name) => `<button type="button" class="exercise-chip" data-chip-exercise="${escapeAttr(name)}">${escapeHtml(name)}</button>`)
      .join('');

    dom.recentExerciseChips.querySelectorAll('[data-chip-exercise]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const name = btn.getAttribute('data-chip-exercise') || '';
        addExerciseCard(name, [{ weight: null, reps: null }]);
        // scroll to bottom of exercise list a bit
        const cards = dom.exerciseList.querySelectorAll('.exercise-card');
        const last = cards[cards.length - 1];
        if (last) last.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    });
  }

  function refreshWeightLabelsInForm() {
    // Update column headers
    dom.exerciseList.querySelectorAll('.sets-header').forEach((header) => {
      const labels = header.querySelectorAll('.sets-header-label');
      // order: Set, Weight (kg), Reps, (empty)
      if (labels[1]) labels[1].textContent = `Weight (${weightLabel()})`;
    });
    // update volume labels (they use weightLabel())
    dom.exerciseList.querySelectorAll('.exercise-card').forEach((card) => updateExerciseVolume(card));
  }

  // --------------------------------------------------
  // Settings (unit)
  // --------------------------------------------------
  function syncUnitControls() {
    const unit = state.store.settings.unit || 'kg';
    dom.unitSelect.value = unit;
    dom.unitSelectMobile.value = unit;
  }

  function setUnit(unit) {
    const next = unit === 'lb' ? 'lb' : 'kg';
    if (state.store.settings.unit === next) return;
    state.store.settings.unit = next;
    saveStore();
    syncUnitControls();
    refreshWeightLabelsInForm();
    renderAll();
  }

  // --------------------------------------------------
  // Export / Import
  // --------------------------------------------------
  function exportData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'iron-log',
      version: 1,
      settings: state.store.settings,
      workouts: state.store.workouts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const stamp = todayISO();
    a.href = url;
    a.download = `iron-log-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Backup exported.');
  }

  function triggerImport() {
    dom.importFile.click();
  }

  async function handleImportFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        showToast('That file is not valid JSON.', true);
        return;
      }

      // Accept either { workouts: [...] } or just an array
      let incoming;
      if (Array.isArray(parsed)) {
        incoming = { workouts: parsed, settings: state.store.settings };
      } else if (parsed && typeof parsed === 'object') {
        incoming = parsed;
      } else {
        showToast('Could not read that backup file.', true);
        return;
      }

      const normalized = normalizeStore(incoming);
      if (normalized.workouts.length === 0) {
        // Maybe the file was in wrong shape but had no workouts
        // confirm anyway only if it truly looks empty
        openConfirm({
          title: 'Import backup?',
          message: 'This backup contains 0 workouts. Importing it will replace your current data. Continue?',
          confirmLabel: 'Import anyway',
          onConfirm: () => applyImportedStore(normalized)
        });
        return;
      }

      const count = normalized.workouts.length;
      openConfirm({
        title: 'Import backup?',
        message: `This backup contains ${count} ${count === 1 ? 'workout' : 'workouts'}. Importing will replace your current data on this device. If you want to keep your current data, cancel and export a backup first.`,
        confirmLabel: 'Import backup',
        onConfirm: () => applyImportedStore(normalized)
      });
    } finally {
      // reset so same file can be chosen again
      dom.importFile.value = '';
    }
  }

  function applyImportedStore(normalized) {
    state.store = normalized;
    state.editingId = null;
    clearForm();
    addExerciseCard('', [{ weight: null, reps: null }]);
    setLogMode('new');
    saveStore();
    renderAll();
    switchView('dashboard', { scrollTop: true });
    showToast('Backup imported.');
  }

  // --------------------------------------------------
  // Confirm modal
  // --------------------------------------------------
  function openConfirm({ title, message, confirmLabel, onConfirm }) {
    dom.confirmModalTitle.textContent = title || 'Are you sure?';
    dom.confirmModalMessage.textContent = message || '';
    dom.confirmModalConfirm.textContent = confirmLabel || 'Confirm';
    state.confirmAction = typeof onConfirm === 'function' ? onConfirm : null;
    dom.confirmModal.classList.add('open');
    dom.confirmModal.setAttribute('aria-hidden', 'false');
    // focus confirm button
    setTimeout(() => dom.confirmModalConfirm.focus({ preventScroll: true }), 0);
  }

  function closeConfirm() {
    dom.confirmModal.classList.remove('open');
    dom.confirmModal.setAttribute('aria-hidden', 'true');
    state.confirmAction = null;
  }

  function runConfirmAction() {
    const action = state.confirmAction;
    closeConfirm();
    if (action) action();
  }

  // --------------------------------------------------
  // Toast
  // --------------------------------------------------
  function showToast(message, isError) {
    const el = document.createElement('div');
    el.className = 'toast' + (isError ? ' is-error' : '');
    el.textContent = message;
    dom.toastWrap.appendChild(el);
    setTimeout(() => {
      el.classList.add('is-leaving');
      el.addEventListener('animationend', () => el.remove(), { once: true });
    }, 2400);
  }

  // --------------------------------------------------
  // Exercise name suggestions
  // --------------------------------------------------
  function ensureExerciseDatalist() {
    let list = document.getElementById('exercise-name-suggestions');
    if (!list) {
      list = document.createElement('datalist');
      list.id = 'exercise-name-suggestions';
      document.body.appendChild(list);
    }
    const names = getExerciseNames();
    list.innerHTML = names.map((n) => `<option value="${escapeAttr(n)}"></option>`).join('');
  }

  // --------------------------------------------------
  // Events
  // --------------------------------------------------
  function bindEvents() {
    // Nav
    dom.navItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view === 'log' && !state.editingId) {
          // if going to log tab manually, just show it (keep form)
          switchView('log', { scrollTop: true, keepForm: true });
        } else if (view === 'log' && state.editingId) {
          switchView('log', { scrollTop: true, keepForm: true });
        } else {
          // leaving log view does not destroy form, but we keep editing state
          switchView(view, { scrollTop: true });
        }
      });
    });

    dom.mobileNavItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        switchView(view, { scrollTop: true, keepForm: true });
      });
    });

    dom.mobileMenuBtn.addEventListener('click', openMobileNav);
    dom.mobileNavClose.addEventListener('click', closeMobileNav);
    dom.mobileNavBackdrop.addEventListener('click', closeMobileNav);

    // Dashboard actions
    dom.btnQuickLog.addEventListener('click', startNewWorkout);
    dom.btnSeeAllHistory.addEventListener('click', () => switchView('history', { scrollTop: true }));
    dom.btnSeeProgress.addEventListener('click', () => switchView('progress', { scrollTop: true }));

    // Log form
    dom.btnAddExercise.addEventListener('click', () => {
      const card = addExerciseCard('', [{ weight: null, reps: null }]);
      ensureExerciseDatalist();
      const input = card.querySelector('.exercise-name-input');
      if (input) input.focus({ preventScroll: true });
    });
    dom.btnAddExerciseEmpty.addEventListener('click', () => {
      const card = addExerciseCard('', [{ weight: null, reps: null }]);
      ensureExerciseDatalist();
      const input = card.querySelector('.exercise-name-input');
      if (input) input.focus({ preventScroll: true });
    });

    dom.btnSaveWorkout.addEventListener('click', saveWorkout);

    dom.btnDiscardWorkout.addEventListener('click', () => {
      if (state.editingId) {
        // When editing, reset the form back to the saved version of this workout.
        openConfirm({
          title: 'Discard changes?',
          message: 'This will reset the form back to the saved version of this workout.',
          confirmLabel: 'Discard changes',
          onConfirm: () => {
            const id = state.editingId;
            state.editingId = null;
            clearForm();
            setLogMode('new');
            if (id) editWorkout(id); // reload original
            showToast('Changes discarded.');
          }
        });
        return;
      }
      const hasContent = formHasContent();
      if (!hasContent) {
        clearForm();
        addExerciseCard('', [{ weight: null, reps: null }]);
        syncExerciseEmptyState();
        return;
      }
      openConfirm({
        title: 'Clear form?',
        message: 'This will clear the workout form. It will not affect any saved workouts.',
        confirmLabel: 'Clear form',
        onConfirm: () => {
          clearForm();
          addExerciseCard('', [{ weight: null, reps: null }]);
          setLogMode('new');
          state.editingId = null;
          syncExerciseEmptyState();
          showToast('Form cleared.');
        }
      });
    });

    dom.btnCancelEdit.addEventListener('click', () => {
      openConfirm({
        title: 'Stop editing?',
        message: 'Any unsaved changes to this workout will be lost.',
        confirmLabel: 'Stop editing',
        onConfirm: () => {
          state.editingId = null;
          clearForm();
          addExerciseCard('', [{ weight: null, reps: null }]);
          setLogMode('new');
          switchView('history', { scrollTop: true });
        }
      });
    });

    // History
    dom.historySearch.addEventListener('input', debounce(renderHistory, 120));
    dom.historySort.addEventListener('change', renderHistory);

    // Progress
    dom.progressExercise.addEventListener('change', () => {
      state.progressExercise = dom.progressExercise.value;
      renderExercisePicker(getExerciseNames());
      renderProgressDetail();
    });

    // Export / import
    dom.btnExport.addEventListener('click', exportData);
    dom.btnExportMobile.addEventListener('click', exportData);
    dom.btnExportFooter.addEventListener('click', exportData);
    dom.btnImportTrigger.addEventListener('click', triggerImport);
    dom.btnImportTriggerMobile.addEventListener('click', triggerImport);
    dom.importFile.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      handleImportFile(file);
    });

    // Units
    dom.unitSelect.addEventListener('change', () => setUnit(dom.unitSelect.value));
    dom.unitSelectMobile.addEventListener('change', () => setUnit(dom.unitSelectMobile.value));

    // Modal
    dom.confirmModalBackdrop.addEventListener('click', closeConfirm);
    dom.confirmModalCancel.addEventListener('click', closeConfirm);
    dom.confirmModalConfirm.addEventListener('click', runConfirmAction);

    // Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.confirmModal.classList.contains('open')) {
          closeConfirm();
          return;
        }
        if (dom.mobileNav.classList.contains('open')) {
          closeMobileNav();
          dom.mobileMenuBtn.focus();
          return;
        }
      }
    });

    // Keep save status fresh on visibility? not necessary.
  }

  function formHasContent() {
    if ((dom.workoutName.value || '').trim()) return true;
    if ((dom.workoutNotes.value || '').trim()) return true;
    const cards = dom.exerciseList.querySelectorAll('.exercise-card');
    for (const card of cards) {
      const name = card.querySelector('.exercise-name-input').value.trim();
      if (name) return true;
      const rows = card.querySelectorAll('.set-row');
      for (const row of rows) {
        if (row.querySelector('.set-weight').value !== '') return true;
        if (row.querySelector('.set-reps').value !== '') return true;
      }
    }
    return false;
  }

  // --------------------------------------------------
  // Init
  // --------------------------------------------------
  function init() {
    state.store = loadStore();
    syncUnitControls();

    // Set default date
    dom.workoutDate.value = todayISO();

    // Start with one empty exercise card for convenience
    addExerciseCard('', [{ weight: null, reps: null }]);

    ensureExerciseDatalist();
    bindEvents();
    renderAll();
    switchView('dashboard');

    // expose for debugging (optional, harmless)
    window.IronLog = {
      getStore: () => JSON.parse(JSON.stringify(state.store)),
      getStats: () => ({
        workouts: state.store.workouts.length,
        exercises: getExerciseNames().length
      })
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

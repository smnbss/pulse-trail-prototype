(() => {
  'use strict';
  const root = document.getElementById('prototype');
  const screenEl = root.querySelector('.screen');
  const dock = root.querySelector('.dock');
  const layer = root.querySelector('.sheet-layer');
  const toastEl = root.querySelector('.toast');
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const esc = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const svg = (body, extra = '') => '<svg viewBox="0 0 24 24" aria-hidden="true" ' + extra + '>' + body + '</svg>';
  const ICON = {
    run: svg('<circle cx="14.5" cy="4.6" r="1.8"/><path d="M12.8 9.2L9.6 12l3 2.6-1.2 5.2M9.6 12L5.8 13M12.8 9.2l3.2 3h3.2M12.6 14.6l3.6 1.6 1 3.4"/>'),
    ride: svg('<circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16l4-8h5l3 8M10 8L12 16M9 6h3"/>'),
    strength: svg('<path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/>'),
    check: svg('<path d="M5 12.5l4.2 4.2L19 7"/>'),
    left: svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
    right: svg('<path d="M9.5 5.5L16 12l-6.5 6.5"/>'),
    gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.4M12 18.6V21M3 12h2.4M18.6 12H21M5.6 5.6l1.7 1.7M16.7 16.7l1.7 1.7M5.6 18.4l1.7-1.7M16.7 7.3l1.7-1.7"/>'),
    spark: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>'),
    cal: svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'),
    google: '<svg viewBox="0 0 24 24" aria-hidden="true" class="g"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.300 3-7.200z"/><path fill="#34A853" d="M12 22c2.700 0 5-.9 6.600-2.400l-3.200-2.500c-.9.600-2 1-3.400 1-2.600 0-4.800-1.800-5.600-4.100H3.100v2.600A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.400 14c-.2-.6-.3-1.300-.3-2s.1-1.400.3-2V7.400H3.100a10 10 0 0 0 0 9.200z"/><path fill="#EA4335" d="M12 5.900c1.500 0 2.800.5 3.800 1.500l2.800-2.800A10 10 0 0 0 3.100 7.400L6.400 10c.8-2.300 3-4.100 5.600-4.100z"/></svg>'
  };

  // ---- Goals and plan engine -------------------------------------------------
  const GOALS = [
    { id: 'run-regular', sport: 'run', group: 'Running', label: 'Run regularly', sub: 'Build a habit', weeks: 8, days: ['Mon', 'Wed', 'Sat'], minutes: 30 },
    { id: '5k', sport: 'run', group: 'Running', label: '5K', sub: 'Run 5 km', weeks: 8, days: ['Tue', 'Thu', 'Sun'], minutes: 45 },
    { id: '10k', sport: 'run', group: 'Running', label: '10K', sub: 'Run 10 km', weeks: 10, days: ['Tue', 'Thu', 'Sat'], minutes: 45 },
    { id: 'half', sport: 'run', group: 'Running', label: 'Half marathon', sub: '21.1 km', weeks: 12, days: ['Tue', 'Thu', 'Sat', 'Sun'], minutes: 60 },
    { id: 'marathon', sport: 'run', group: 'Running', label: 'Marathon', sub: '42.2 km', weeks: 16, days: ['Tue', 'Thu', 'Sat', 'Sun'], minutes: 60 },
    { id: 'ride-regular', sport: 'ride', group: 'Cycling', label: 'Ride regularly', sub: 'Build a habit', weeks: 8, days: ['Tue', 'Thu', 'Sat'], minutes: 60 },
    { id: 'fondo', sport: 'ride', group: 'Cycling', label: 'Gran fondo', sub: '100+ km', weeks: 12, days: ['Tue', 'Thu', 'Sat', 'Sun'], minutes: 60 },
    { id: 'ride-fast', sport: 'ride', group: 'Cycling', label: 'Get faster', sub: 'Power and speed', weeks: 8, days: ['Tue', 'Thu', 'Sat'], minutes: 60 }
  ];
  const PRESETS = { 2: ['Tue', 'Sat'], 3: ['Mon', 'Wed', 'Sat'], 4: ['Tue', 'Thu', 'Sat', 'Sun'], 5: ['Tue', 'Wed', 'Thu', 'Sat', 'Sun'] };
  // Fictional Health profile. In the real app these come from HealthKit (date of birth, biological sex, workouts), never from questions.
  let HEALTH = { age: 38, sex: 'Male', days: { run: ['Tue', 'Thu', 'Sat', 'Sun'], ride: ['Tue', 'Thu', 'Sat', 'Sun'] }, minutes: { run: 45, ride: 60 }, level: 'regular' };
  const LEVEL_F = { new: .85, regular: 1, experienced: 1.1 };
  const MINUTE_CHOICES = [30, 45, 60, 90];
  const LONG = { 'run-regular': 1.3, '5k': 1.4, '10k': 1.6, half: 1.9, marathon: 2.4, 'ride-regular': 1.8, fondo: 2.6, 'ride-fast': 2.0 };
  const EFFORT = { easy: 'Easy', steady: 'Steady', hard: 'Hard', strength: 'Strength' };
  const BASE_FACTOR = {
    run: { easy: .8, key: 1, long: 1.45, recovery: .5 },
    ride: { easy: 1, key: 1, long: 2, recovery: .5 }
  };
  const PLAN_START = Date.UTC(2026, 11, 7); // Monday 7 Dec 2026

  const blank = () => ({
    page: 'welcome', tab: 'week', goalId: null, dateMode: 'weeks', weeks: null, raceDate: '',
    days: null, minutes: null, calendar: false, invite: false,
    level: 'regular', more: false, where: 'mixed', envPref: {}, envLearn: {}, health: false, injury: false, timeOfDay: null, targetTime: null, strength: { enabled: false },
    planStart: PLAN_START, todayWeek: 1, todayDay: null, viewWeek: 1, selectedDay: null,
    overrides: {}, review: null, undo: null, scenario: 'setup', sheet: null, firstRun: false
  });
  let state = blank();

  const goal = () => GOALS.find(g => g.id === state.goalId) || GOALS[4];
  const totalWeeks = () => state.weeks || goal().weeks;
  const planDays = () => sortDays(state.days || goal().days);
  const planMinutes = () => Number(state.minutes || (state.level === 'new' ? 30 : goal().minutes));
  const sortDays = list => [...list].sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b));
  const round5 = n => Math.max(15, Math.round(n / 5) * 5);

  function phaseOf(week) {
    const n = totalWeeks();
    if (week > n - (n >= 10 ? 2 : 1)) return 'Taper';
    const p = (week - 1) / Math.max(1, n - 3);
    return p < .35 ? 'Base' : p < .75 ? 'Build' : 'Peak';
  }
  function loadFactor(week) {
    const n = totalWeeks();
    if (phaseOf(week) === 'Taper') return .7;
    let f = .75 + .3 * Math.min(1, (week - 1) / Math.max(1, n - 3));
    if (week % 4 === 0) f *= .8;
    return f;
  }
  function keyName(week) {
    const g = goal(), phase = phaseOf(week);
    if (g.sport === 'ride') return { Base: 'Tempo ride', Build: 'Sweet spot intervals', Peak: 'VO2 intervals', Taper: 'Openers' }[phase];
    if (state.level === 'new' && g.sport === 'run') return { Base: 'Run-walk intervals', Build: 'Run-walk intervals', Peak: 'Steady run', Taper: 'Easy run' }[phase];
    const long = g.id === 'marathon' || g.id === 'half';
    return { Base: 'Fartlek run', Build: long ? 'Marathon-pace run' : 'Tempo run', Peak: long ? 'Marathon-pace run' : 'Interval run', Taper: 'Race-pace run' }[phase];
  }
  function slotTime(day, strength) {
    const weekend = DAYS.indexOf(day) >= 5;
    if (state.timeOfDay === 'morning') return weekend ? '8:00 AM' : strength ? '6:45 AM' : '6:30 AM';
    return weekend ? '8:30 AM' : strength ? '7:00 PM' : '6:00 PM';
  }
  const RACE_MIN = { '5k': 28, '10k': 55, half: 120, marathon: 225 };
  function raceInfo() {
    if (state.dateMode !== 'date' || !state.raceDate) return null;
    const diff = Math.round((Date.parse(state.raceDate) - state.planStart) / 864e5);
    if (diff < 0) return null;
    const g = goal(), tt = state.targetTime && state.targetTime.split(':').map(Number);
    return { week: Math.floor(diff / 7) + 1, day: DAYS[diff % 7], minutes: tt ? tt[0] * 60 + tt[1] : RACE_MIN[g.id] || 60 };
  }
  function baseSessions(week) {
    const race = raceInfo();
    const rows = trainingSessions(week);
    if (!race || week !== race.week || !RACE_MIN[goal().id]) return rows;
    const ri = DAYS.indexOf(race.day), g = goal();
    const kept = rows.filter(r => DAYS.indexOf(r.day) < ri - 1 && r.type !== 'long');
    kept.push({ id: week + '-race', week, day: race.day, type: 'race', sport: g.sport, name: g.label + ' race', minutes: race.minutes, env: 'outdoor', time: '9:00 AM', status: 'planned' });
    return kept;
  }
  function trainingSessions(week) {
    const g = goal(), days = planDays(), f = loadFactor(week), mins = planMinutes();
    const pref = g.sport === 'ride' ? ['Sat', 'Sun'] : ['Sun', 'Sat'];
    const longDay = days.includes(pref[0]) ? pref[0] : days.includes(pref[1]) ? pref[1] : days[days.length - 1];
    const rest = days.filter(d => d !== longDay);
    const keyDay = rest.length ? rest[rest.length > 1 ? Math.ceil((rest.length - 1) / 2) : 0] : null;
    const keyIdx = rest.indexOf(keyDay);
    const rows = days.map((day, index) => {
      let type = 'easy';
      if (day === longDay) type = 'long';
      else if (day === keyDay) type = 'key';
      else if (rest.length >= 3 && rest.indexOf(day) > keyIdx) type = 'recovery';
      const factor = type === 'long' ? LONG[g.id] : BASE_FACTOR[g.sport][type];
      if (state.injury && type === 'key') type = 'easy';
      const care = state.injury ? (week <= 3 ? .7 : .85) : 1;
      const minutes = Math.min(type === 'long' ? (state.injury ? 90 : 210) : 120, round5(mins * factor * f * LEVEL_F[state.level] * care));
      const names = g.sport === 'ride'
        ? { easy: 'Endurance ride', recovery: 'Recovery spin', long: 'Long ride', key: keyName(week) }
        : { easy: 'Easy run', recovery: 'Recovery run', long: 'Long run', key: keyName(week) };
      return {
        id: week + '-' + index, week, day, type, sport: g.sport, name: names[type], minutes,
        env: g.sport === 'ride' ? (state.envPref[day] || (state.where === 'indoor' ? 'indoor' : state.where === 'outdoor' ? 'outdoor' : DAYS.indexOf(day) < 5 ? 'indoor' : 'outdoor')) : 'outdoor',
        time: slotTime(day), status: 'planned'
      };
    });
    if (state.strength.enabled) {
      const free = DAYS.filter(d => !days.includes(d));
      const easy = rows.filter(r => r.type === 'easy' || r.type === 'recovery').map(r => r.day);
      const picks = [...free.filter(d => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].includes(d)), ...easy].slice(0, 2);
      picks.forEach((day, i) => rows.push({ id: week + '-s' + i, week, day, type: 'strength', sport: g.sport, name: 'Strength', minutes: 30, env: 'indoor', time: slotTime(day, true), status: 'planned' }));
    }
    return rows;
  }
  function repeats(main, work, rec, label, cue, effort = 'hard') {
    const reps = Math.max(2, Math.min(8, Math.floor((main + rec) / (work + rec))));
    const out = [];
    for (let i = 0; i < reps; i++) {
      out.push({ label, minutes: work, effort, cue });
      if (i < reps - 1) out.push({ label: 'Recovery', minutes: rec, effort: 'easy', cue: 'Walk or jog, breathe down' });
    }
    return out;
  }
  function blocksFor(s) {
    const m = s.minutes, ride = s.sport === 'ride';
    if (s.type === 'strength') return [{ label: 'Strength work', minutes: m, effort: 'strength', cue: 'Controlled reps, stop 2 short of failure' }];
    if (s.type === 'race') return [{ label: 'Race', minutes: m, effort: 'hard', cue: 'Start easy, finish strong' }];
    if (s.type === 'recovery') return [{ label: ride ? 'Easy spin' : 'Easy jog', minutes: m, effort: 'easy', cue: 'You can talk in full sentences' }];
    if (/run-walk/i.test(s.name)) return [{ label: 'Brisk walk', minutes: 5, effort: 'easy', cue: 'Warm up your legs' }, ...repeats(Math.max(5, m - 10), 1, 2, '1 min easy run', 'Slow enough to chat', 'steady').map(b => b.label === 'Recovery' ? { ...b, label: '2 min walk', cue: 'Walk, breathe down' } : b), { label: 'Cool-down walk', minutes: 5, effort: 'easy', cue: 'Easy' }];
    const warm = Math.max(5, Math.round(m * .12 / 5) * 5), main = Math.max(5, m - 2 * warm);
    const wrap = body => {
      const used = body.reduce((t, b) => t + b.minutes, 0);
      return [{ label: 'Warm-up', minutes: warm, effort: 'easy', cue: 'Easy, build gradually' }, ...body, { label: 'Cool-down', minutes: Math.max(3, m - warm - used), effort: 'easy', cue: 'Easy until your breathing settles' }];
    };
    if (s.type === 'key') {
      const n = s.name;
      if (/vo2/i.test(n)) return wrap(repeats(main, 3, 3, '3 min hard', 'Hard, about 8 out of 10'));
      if (/sweet/i.test(n)) return wrap(repeats(main, Math.min(12, Math.max(8, Math.round(main / 3))), 5, 'Sweet spot', 'Hard but steady, about 7 out of 10', 'steady'));
      if (/interval run/i.test(n)) return wrap(repeats(main, 3, 2, '3 min hard', 'Hard, about 8 out of 10'));
      if (/fartlek/i.test(n)) return wrap(repeats(main, 1, 2, '1 min surge', 'Quick, about 7 out of 10'));
      if (/run-walk/i.test(n)) return [{ label: 'Brisk walk', minutes: 5, effort: 'easy', cue: 'Warm up your legs' }, ...repeats(Math.max(10, m - 10), 1, 2, '1 min easy run', 'Slow enough to chat', 'steady').map(b => b.label === 'Recovery' ? { ...b, label: '2 min walk', cue: 'Walk, breathe down' } : b), { label: 'Cool-down walk', minutes: 5, effort: 'easy', cue: 'Easy' }];
      if (/marathon-pace|race-pace/i.test(n)) return wrap([{ label: /race-pace/i.test(n) ? 'Race pace' : 'Marathon pace', minutes: main, effort: 'steady', cue: 'Goal race effort, controlled' }]);
      if (/tempo/i.test(n)) return wrap([{ label: 'Tempo', minutes: main, effort: 'hard', cue: 'Comfortably hard, about 7 out of 10' }]);
      if (/opener/i.test(n)) return wrap(repeats(main, 2, 2, '2 min opener', 'Smooth and quick, about 7 out of 10'));
      return wrap(repeats(main, 3, 2, '3 min hard', 'Hard, about 8 out of 10'));
    }
    return wrap([{ label: s.type === 'long' ? 'Steady endurance' : 'Easy effort', minutes: main, effort: s.type === 'long' ? 'steady' : 'easy', cue: s.type === 'long' ? (m >= 75 ? 'Conversational, fuel every 40 min' : 'Conversational pace') : 'You can talk in full sentences' }]);
  }
  function prescription(s) {
    if (s.type !== 'key') return '';
    const work = s.blocks.filter(b => b.effort === 'hard' || (b.effort === 'steady' && b.label !== 'Warm-up'));
    if (!work.length) return '';
    if (work.length === 1) return work[0].minutes + ' min ' + work[0].label.toLowerCase();
    const w = work[0];
    return work.length + ' × ' + (/^\d/.test(w.label) ? w.label : w.minutes + ' min ' + w.label.toLowerCase());
  }
  function weekSessions(week) {
    const patch = state.overrides[week] || {};
    const pastWeek = week < state.todayWeek;
    const todayIdx = state.todayDay ? DAYS.indexOf(state.todayDay) : -1;
    const rows = baseSessions(week).map(s => {
      const o = patch[s.id] || {};
      const row = { ...s, ...o };
      if (!o.status) {
        if (pastWeek) row.status = 'done';
        else if (week === state.todayWeek && DAYS.indexOf(row.day) < todayIdx && !o.day) row.status = 'done';
      }
      row.blocks = blocksFor(row);
      row.moved = !!o.day && o.day !== s.day;
      return row;
    });
    return rows.sort((a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.time.localeCompare(b.time));
  }
  const live = rows => rows.filter(r => r.status !== 'skipped');
  const sum = rows => live(rows).reduce((t, r) => t + r.minutes, 0);
  const timeLabel = m => m < 60 ? m + ' min' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') + 'm' : '');
  function dateOf(week, day) { return new Date(state.planStart + ((week - 1) * 7 + DAYS.indexOf(day)) * 864e5); }
  const fmt = (d, opts) => d.toLocaleDateString('en-GB', { timeZone: 'UTC', ...opts });
  const dayLabel = (week, day) => fmt(dateOf(week, day), { weekday: 'short', day: 'numeric', month: 'short' });

  function patchWeek(week, id, patch) {
    state.overrides[week] ??= {};
    state.overrides[week][id] = { ...(state.overrides[week][id] || {}), ...patch };
  }
  const snapshot = () => { state.undo = JSON.stringify(state.overrides); };

  // ---- Small view helpers ------------------------------------------------------
  const profile = (blocks, big = false) => '<div class="profile' + (big ? ' big' : '') + '" role="img" aria-label="' +
    esc(blocks.map(b => b.label + ' ' + b.minutes + ' minutes').join(', ')) + '">' +
    blocks.map(b => '<span class="e-' + b.effort + '" style="flex-grow:' + b.minutes + '"></span>').join('') + '</div>';
  const sportIcon = s => s.type === 'strength' ? ICON.strength : ICON[s.sport];
  const cta = (label, act, disabled = false) => '<div class="cta-bar"><button class="cta" data-act="' + act + '"' + (disabled ? ' disabled' : '') + '>' + label + '</button></div>';
  const steps = (n, total) => '<div class="steps" role="img" aria-label="Step ' + n + ' of ' + total + '">' +
    Array.from({ length: total }, (_, i) => '<i class="' + (i < n ? 'on' : '') + '"></i>').join('') + '</div>';

  // ---- Screens -----------------------------------------------------------------
  function viewWelcome() {
    return '<section class="welcome">' +
      '<div class="hero-art" aria-hidden="true"><svg viewBox="0 0 320 180" preserveAspectRatio="none"><defs><linearGradient id="tr" x1="0" x2="1"><stop offset="0" stop-color="#7FB0E0" stop-opacity="0"/><stop offset=".6" stop-color="#7FB0E0"/><stop offset="1" stop-color="#F08A5D"/></linearGradient></defs>' +
      '<path class="trail" d="M0 140C40 140 50 70 90 80s50 70 90 40 40-90 80-80 40 30 60 20" fill="none" stroke="url(#tr)" stroke-width="4" stroke-linecap="round"/><circle cx="320" cy="60" r="6" fill="#F08A5D"/></svg></div>' +
      '<div class="welcome-copy"><p class="eyebrow">Pulse Trail</p><h1>Your week,<br>planned.</h1></div>' +
      '<div class="welcome-actions"><button class="google-btn" data-act="signin">' + ICON.google + 'Continue with Google</button><p class="fine">Your plan is backed up to your Google Drive.</p></div></section>';
  }

  function viewGoal() {
    const groups = ['Running', 'Cycling'].map(name => '<h2 class="group gh"><span class="gi">' + ICON[name === 'Running' ? 'run' : 'ride'] + '</span>' + name + '</h2><div class="goal-grid">' +
      GOALS.filter(x => x.group === name).map(x => '<button class="goal-card" data-act="goal" data-id="' + x.id + '" aria-pressed="' + (state.goalId === x.id) + '">' +
        '<strong>' + x.label + '</strong></button>').join('') + '</div>').join('');
    return '<section class="onboard">' + steps(1, 2) + '<h1>What are you<br>training for?</h1>' + groups + '</section>';
  }

  function whenBlock() {
    const g = goal();
    const options = [g.weeks - 4, g.weeks, g.weeks + 4].filter(n => n >= 4);
    return '<h2 class="group">When is it?</h2><div class="chips" role="group" aria-label="Target timeframe">' +
      options.map(n => '<button class="chip" data-act="weeks" data-v="' + n + '" aria-pressed="' + (state.dateMode === 'weeks' && totalWeeks() === n) + '">' + n + ' weeks' + (n === g.weeks ? '<em>Recommended</em>' : '') + '</button>').join('') +
      '<button class="chip" data-act="no-date" aria-pressed="' + (state.dateMode === 'none') + '">No date</button>' +
      '<button class="chip" data-act="pick-date" aria-pressed="' + (state.dateMode === 'date') + '">' + (state.dateMode === 'date' && state.raceDate ? fmt(new Date(state.raceDate), { weekday: 'short', day: 'numeric', month: 'short' }) : 'Pick a date') + '</button></div>' +
      (state.dateMode === 'date' ? '<label class="date-field">Event date<input type="date" name="raceDate" value="' + esc(state.raceDate) + '" min="2026-12-14"></label>' : '');
  }

  function weekPreview() {
    const days = planDays(), rows = baseSessions(1);
    const max = Math.max(...rows.map(r => r.minutes), 1);
    return '<div class="preview" aria-hidden="true">' + DAYS.map(d => {
      const r = rows.find(x => x.day === d);
      return '<span class="pv"><i class="pv-bar' + (r ? ' on e-' + (r.type === 'key' ? 'hard' : r.type === 'long' ? 'steady' : 'easy') : '') + '" style="height:' + (r ? 12 + r.minutes / max * 52 : 6) + 'px"></i><b>' + d.slice(0, 1) + '</b></span>';
    }).join('') + '</div>' + (days.length ? '' : '');
  }
  function weekSummary() {
    const rows = baseSessions(1);
    const lg = rows.find(r => r.type === 'long');
    return rows.length ? rows.length + ' session' + (rows.length === 1 ? '' : 's') + ' · about ' + timeLabel(sum(rows)) + ' a week' + (lg ? ' · long session ' + lg.day : '') : 'Pick at least one day';
  }

  const TARGETS = { marathon: ['3:30', '3:45', '4:00', '4:30'], half: ['1:45', '2:00', '2:15'] };
  function targetBlock() {
    return !TARGETS[state.goalId] ? '' : '<h2 class="group">Finish time</h2><div class="chips" role="group" aria-label="Finish time">' + TARGETS[state.goalId].map(t => '<button class="chip" data-act="target" data-v="' + t + '" aria-pressed="' + (state.targetTime === t) + '">' + t + '</button>').join('') + '</div>';
  }
  function injuryRow() {
    return '<label class="switch-row"><span><strong>Coming back from an injury</strong></span><input type="checkbox" role="switch" name="injury"' + (state.injury ? ' checked' : '') + '></label>';
  }
  function whereRow() {
    return goal().sport !== 'ride' ? '' : '<h2 class="group">Where you ride</h2><div class="segment" role="group" aria-label="Where you ride">' + [['mixed', 'Mixed'], ['indoor', 'Indoor'], ['outdoor', 'Outdoor']].map(([v, l]) => '<button data-act="where" data-v="' + v + '" aria-pressed="' + (state.where === v) + '">' + l + '</button>').join('') + '</div>';
  }
  function optionRows(inSchedule) {
    return '<h2 class="group">Time of day</h2><div class="segment" role="group" aria-label="Time of day">' + [['morning', 'Morning'], ['evening', 'Evening']].map(([v, l]) => '<button data-act="tod" data-v="' + v + '" aria-pressed="' + (state.timeOfDay === v) + '">' + l + '</button>').join('') + '</div>' +
      (inSchedule ? whereRow() : '') +
      '<label class="switch-row"><span><strong>Add strength sessions</strong></span><input type="checkbox" role="switch" name="strength"' + (state.strength.enabled ? ' checked' : '') + '></label>';
  }
  function moreBlock() {
    const body = !state.more ? '' : optionRows();
    return '<button class="more-btn" data-act="more" aria-expanded="' + state.more + '">More options<span aria-hidden="true">' + (state.more ? '−' : '+') + '</span></button>' + body;
  }
  function healthRow() {
    return '<label class="switch-row health"><span><strong>Use Apple Health</strong>' + (state.health ? '<small>Age ' + HEALTH.age + ', ' + HEALTH.sex.toLowerCase() + ', usual days and length</small>' : '') + '</span><input type="checkbox" role="switch" name="health"' + (state.health ? ' checked' : '') + '></label>';
  }
  function viewWeekSetup() {
    return '<section class="onboard"><button class="back" data-act="to-goal" aria-label="Back">' + ICON.left + '</button>' + steps(2, 2) +
      '<h1>Plan your<br>week</h1>' + healthRow() +
      '<div class="chips presets" role="group" aria-label="Sessions per week">' + [3, 4, 5].map(n => '<button class="chip" data-act="preset" data-n="' + n + '" aria-pressed="' + (planDays().join() === PRESETS[n].join()) + '">' + n + ' days</button>').join('') + '</div>' +
      '<div class="day-pills" role="group" aria-label="Training days">' + DAYS.map(d => '<button class="day-pill" data-act="day" data-day="' + d + '" aria-pressed="' + planDays().includes(d) + '">' + d + '</button>').join('') + '</div>' +
      weekPreview() + '<p class="summary" data-summary>' + weekSummary() + '</p>' +
      '<h2 class="group">Experience</h2><div class="segment" role="group" aria-label="Experience">' +
      [['new', 'New'], ['regular', 'Regular'], ['experienced', 'Experienced']].map(([v, l]) => '<button data-act="level" data-v="' + v + '" aria-pressed="' + (state.level === v) + '">' + l + '</button>').join('') + '</div>' + injuryRow() +
      '<h2 class="group">Session length</h2><div class="segment" role="group" aria-label="Usual session length">' +
      MINUTE_CHOICES.map(m => '<button data-act="minutes" data-v="' + m + '" aria-pressed="' + (planMinutes() === m) + '">' + m + ' min</button>').join('') + '</div>' +
      whereRow() + whenBlock() + targetBlock() + moreBlock() + '</section>' + cta('Build my plan', 'build', planDays().length === 0);
  }

  function viewBuilding() {
    const lines = ['Matching your goal', 'Fitting your week', 'Balancing hard and easy days'];
    return '<section class="building"><div class="orb" aria-hidden="true"></div><h1>Building your plan</h1><ul>' +
      lines.map((l, i) => '<li style="animation-delay:' + (i * .35) + 's">' + ICON.check + l + '</li>').join('') + '</ul></section>';
  }

  function loadChart(current) {
    const n = totalWeeks(), totals = Array.from({ length: n }, (_, i) => sum(weekSessions(i + 1)));
    const max = Math.max(...totals);
    return '<div class="load-chart" role="group" aria-label="Weekly training time across ' + n + ' weeks. Tap a bar to open that week">' + totals.map((t, i) =>
      '<button class="lc ph-' + phaseOf(i + 1).toLowerCase() + (i + 1 === current ? ' now' : '') + '" data-act="goto-week" data-w="' + (i + 1) + '" aria-label="Week ' + (i + 1) + ', ' + timeLabel(t) + '" style="height:' + (14 + t / max * 66) + 'px"></button>').join('') + '</div>' +
      '<div class="phases"><span>Base</span><span>Build</span><span>Peak</span><span>Taper</span></div>';
  }

  function readyCard() {
    return '<div class="ready-card"><p class="eyebrow">Plan ready</p><strong class="rc-title">' + (raceInfo() ? totalWeeks() + ' weeks to your ' + esc(goal().label.toLowerCase()) : 'Your ' + totalWeeks() + '-week plan') + '</strong>' + (raceInfo() ? '<small class="rc-sub">Race day ' + dayLabel(raceInfo().week, raceInfo().day) + '</small>' : state.dateMode === 'none' ? '<small class="rc-sub">' + esc(goal().label) + ' · no fixed date</small>' : '') +
      '<label class="switch-row"><span><strong>Add to Google Calendar</strong></span><input type="checkbox" role="switch" name="calendar"' + (state.calendar ? ' checked' : '') + '></label>' +
      (state.calendar ? '<label class="switch-row"><span><strong>Invite my work calendar</strong><small>Adds it as a guest, so meetings stay clear</small></span><input type="checkbox" role="switch" name="s-invite"' + (state.invite ? ' checked' : '') + '></label>' : '') + '</div>';
  }

  // ---- App: Week tab -----------------------------------------------------------
  function weekStrip(week, rows) {
    const todayIdx = week === state.todayWeek && state.todayDay ? DAYS.indexOf(state.todayDay) : -1;
    return '<div class="strip" role="group" aria-label="Days of the week">' + DAYS.map((d, i) => {
      const day = rows.filter(r => r.day === d);
      const dots = day.map(r => '<i class="dot e-' + (r.type === 'key' || r.type === 'race' ? 'hard' : r.type === 'long' ? 'steady' : r.type === 'strength' ? 'strength' : 'easy') + (r.status === 'done' ? ' done' : r.status === 'skipped' ? ' skip' : '') + '"></i>').join('');
      return '<button class="strip-day' + (i === todayIdx ? ' today' : '') + '" data-act="select-day" data-day="' + d + '" aria-pressed="' + (state.selectedDay === d) + '" aria-label="' + FULL[i] + ', ' + (day.length ? day.map(r => r.name).join(', ') : 'rest day') + '">' +
        '<span>' + d.slice(0, 1) + '</span><b>' + dateOf(week, d).getUTCDate() + '</b><span class="dots">' + (dots || '<i class="dot none"></i>') + '</span></button>';
    }).join('') + '</div>';
  }

  function sessionCard(s) {
    const state_ = s.status === 'done' ? '<span class="badge ok">' + ICON.check + 'Done</span>' : s.status === 'skipped' ? '<span class="badge">Skipped</span>' : s.moved ? '<span class="badge moved">Moved</span>' : s.type === 'key' ? '<span class="badge key">Key</span>' : '';
    return '<button class="session ' + s.status + '" data-act="open" data-id="' + s.id + '" aria-label="' + esc(s.name + ', ' + dayLabel(s.week, s.day) + ', ' + s.minutes + ' minutes') + '">' +
      '<span class="s-ico e-' + (s.type === 'key' || s.type === 'race' ? 'hard' : s.type === 'long' ? 'steady' : s.type === 'strength' ? 'strength' : 'easy') + '">' + sportIcon(s) + '</span>' +
      '<span class="s-main"><strong>' + esc(s.name) + '</strong>' + (prescription(s) ? '<small class="rx">' + prescription(s) + '</small>' : '') + '<small>' + fmt(dateOf(s.week, s.day), { weekday: 'short', day: 'numeric' }) + ' · ' + s.time + ' · ' + (s.sport === 'ride' ? (s.env === 'indoor' ? 'Indoor' : 'Outdoor') : 'Outdoor') + '</small></span>' +
      '<span class="s-side"><b>' + s.minutes + ' min</b>' + state_ + '</span>' + profile(s.blocks) + '</button>';
  }

  function reviewBanner() {
    const r = state.review;
    if (!r) return '';
    if (r.status === 'approved') return '<div class="banner ok">' + ICON.check + '<span><strong>Next week approved</strong><small>Calendar updated</small></span></div>';
    if (r.status === 'kept') return '<div class="banner"><span><strong>Next week kept as planned</strong></span></div>';
    return '<div class="banner review"><span class="b-text"><small>Sunday 6:00 PM review</small><strong>Next week is ready</strong><em>' + (r.changes.length === 1 ? esc(r.changes[0].title) : r.changes.length + ' small changes to fit your calendar') + '</em></span>' +
      '<span class="b-actions"><button class="ghost" data-act="review">Review</button><button class="solid" data-act="approve">Approve</button></span></div>';
  }

  function viewWeek() {
    const w = state.viewWeek, rows = weekSessions(w), n = totalWeeks();
    const current = w === state.todayWeek, label = current ? 'This week' : w === state.todayWeek + 1 ? 'Next week' : w < state.todayWeek ? 'Last week' : 'Week ' + w;
    const todayIdx = current && state.todayDay ? DAYS.indexOf(state.todayDay) : -1;
    const upNext = rows.find(r => r.status === 'planned' && (!current || DAYS.indexOf(r.day) >= todayIdx));
    const filter = state.selectedDay;
    const shown = filter ? rows.filter(r => r.day === filter) : rows;
    const done = sum(rows.filter(r => r.status === 'done')), planned = sum(rows);
    const hero = upNext && !filter ? '<button class="hero-card" data-act="open" data-id="' + upNext.id + '"><span class="hc-top"><span>' + (current && upNext.day === state.todayDay ? 'Today' : current || w === state.todayWeek + 1 ? 'Up next' : 'First session') + ' · ' + dayLabel(w, upNext.day) + '</span><span>' + upNext.time + '</span></span>' +
      '<strong>' + esc(upNext.name) + '</strong><span class="hc-meta">' + (prescription(upNext) ? prescription(upNext) + ' · ' + upNext.minutes + ' min' : upNext.minutes + ' min · ' + phaseOf(w) + ' phase') + '</span>' + profile(upNext.blocks, true) + '</button>' : '';
    const list = shown.length ? '<div class="session-list">' + shown.map(sessionCard).join('') + '</div>' : '<p class="rest-note">Rest day. Recovery counts as training.</p>';
    return '<section class="week"><header class="top"><div><p class="eyebrow">Week ' + w + ' of ' + n + ' · ' + phaseOf(w) + '</p><h1>' + label + '</h1></div>' +
      '<div class="top-actions"><button class="icon-btn" data-act="prev-week" aria-label="Previous week"' + (w <= 1 ? ' disabled' : '') + '>' + ICON.left + '</button><button class="icon-btn" data-act="next-week" aria-label="Next week"' + (w >= n ? ' disabled' : '') + '>' + ICON.right + '</button><button class="icon-btn" data-act="settings" aria-label="Settings">' + ICON.gear + '</button></div></header>' +
      (state.firstRun ? readyCard() : '') + (current ? reviewBanner() : '') +
      (raceInfo() && raceInfo().week !== w && !state.firstRun ? '<div class="race-row"><span>Race day ' + dayLabel(raceInfo().week, raceInfo().day) + '</span><button class="link" data-act="goto-week" data-w="' + raceInfo().week + '">Go to race week</button></div>' : '') +
      '<div class="totals"><div><small>Planned</small><b>' + timeLabel(planned) + '</b></div><div><small>Done</small><b>' + timeLabel(done) + '</b></div><div><small>Sessions</small><b>' + live(rows).length + '</b></div></div>' +
      weekStrip(w, rows) + hero + (filter ? '<div class="filter-row"><strong>' + FULL[DAYS.indexOf(filter)] + '</strong><button class="link" data-act="select-day" data-day="' + filter + '">Show whole week</button></div>' : '<h2 class="group">Sessions</h2>') + list + '</section>';
  }

  // ---- App: Plan and Progress tabs ---------------------------------------------
  function viewPlan() {
    const g = goal(), n = totalWeeks();
    return '<section class="week"><header class="top"><div><p class="eyebrow">' + esc(g.label) + '</p><h1>Your plan</h1></div><div class="top-actions"><button class="icon-btn" data-act="settings" aria-label="Settings">' + ICON.gear + '</button></div></header>' +
      '<div class="card">' + loadChart(state.todayWeek) + '<p class="meta">Week ' + state.todayWeek + ' of ' + n + ' · ' + phaseOf(state.todayWeek) + ' phase</p></div>' +
      '<h2 class="group">Your schedule</h2><div class="card kv"><div><span>Training days</span><b>' + planDays().join(' · ') + '</b></div><div><span>Usual session</span><b>' + planMinutes() + ' min</b></div></div>' +
      '<button class="secondary-btn" data-act="edit-schedule">Edit days and length</button></section>';
  }
  function viewProgress() {
    const rows = weekSessions(state.todayWeek), done = rows.filter(r => r.status === 'done').length, total = live(rows).length;
    const history = [3, 4, 5, 6].map((x, i) => ({ w: state.todayWeek - 3 + i, mins: i === 3 ? sum(rows.filter(r => r.status === 'done')) : sum(weekSessions(state.todayWeek - 3 + i)) }));
    const max = Math.max(...history.map(h => h.mins), 1);
    const pct = total ? Math.round(done / total * 100) : 0;
    return '<section class="week"><header class="top"><div><p class="eyebrow">Week ' + state.todayWeek + '</p><h1>Progress</h1></div></header>' +
      '<div class="card ring-card"><div class="ring" style="--p:' + pct + '"><b>' + done + '/' + total + '</b><small>sessions</small></div><div><strong>' + timeLabel(sum(rows.filter(r => r.status === 'done'))) + ' done</strong><p class="meta">of ' + timeLabel(sum(rows)) + ' planned this week</p></div></div>' +
      '<h2 class="group">Last four weeks</h2><div class="card"><div class="hist">' + history.map(h => '<span><i style="height:' + (10 + h.mins / max * 70) + 'px"></i><b>W' + h.w + '</b></span>').join('') + '</div></div></section>';
  }

  // ---- Sheets ------------------------------------------------------------------
  function openSheet(html, cls = '') {
    layer.innerHTML = '<div class="scrim" data-act="close"></div><section class="sheet ' + cls + '" role="dialog" aria-modal="true"><span class="grabber" aria-hidden="true"></span>' + html + '</section>';
    layer.hidden = false;
    layer.querySelector('button')?.focus({ preventScroll: true });
  }
  function closeSheet() { layer.hidden = true; layer.innerHTML = ''; state.sheet = null; }
  let toastTimer;
  function toast(message, undo = false) {
    toastEl.innerHTML = '<span>' + esc(message) + '</span>' + (undo ? '<button data-act="undo">Undo</button>' : '');
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 4500);
  }

  function findSession(id) {
    const week = Number(id.split('-')[0]);
    return weekSessions(week).find(s => s.id === id);
  }
  function paceNote(s) {
    if (!state.targetTime || !/pace/i.test(s.name)) return '';
    const [h, m] = state.targetTime.split(':').map(Number), km = state.goalId === 'half' ? 21.0975 : 42.195;
    const sec = Math.round((h * 3600 + m * 60) / km);
    return ' · ' + Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0') + ' /km';
  }
  function openSession(id) {
    const s = findSession(id);
    if (!s) return;
    state.sheet = { type: 'session', id };
    const readonly = s.status === 'done';
    openSheet('<header class="sheet-head"><div><p class="eyebrow">' + dayLabel(s.week, s.day) + ' · ' + s.time + '</p><h2>' + esc(s.name) + '</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></header>' +
      '<p class="meta">' + s.minutes + ' min · ' + (s.sport === 'ride' ? (s.env === 'indoor' ? 'Indoor' : 'Outdoor') : 'Outdoor') + paceNote(s) + '</p>' +
      (s.type === 'key' ? '<p class="meta key-note"><strong>Key session.</strong> The one to keep if your week gets busy.</p>' : '') +
      (readonly ? '<p class="done-note">' + ICON.check + 'Completed</p>' :
        '<div class="action-row"><button class="act" data-act="move-open" data-id="' + s.id + '">Move</button><button class="act" data-act="easier" data-id="' + s.id + '">Shorter</button><button class="act danger" data-act="skip" data-id="' + s.id + '">Skip</button></div><div data-slot></div>') +
      profile(s.blocks, true) +
      '<ol class="blocks">' + s.blocks.map(b => '<li><i class="e-' + b.effort + '"></i><span>' + b.label + (b.cue ? '<small>' + b.cue + '</small>' : '') + '</span><b>' + b.minutes + ' min</b></li>').join('') + '</ol>');
  }
  function moveChips(id) {
    const s = findSession(id), rows = weekSessions(s.week);
    const slot = layer.querySelector('[data-slot]');
    slot.innerHTML = '<p class="meta">Move to</p><div class="chips" role="group" aria-label="Move to day">' +
      DAYS.filter(d => d !== s.day && !(s.week === state.todayWeek && state.todayDay && DAYS.indexOf(d) < DAYS.indexOf(state.todayDay))).map(d => '<button class="chip" data-act="move-to" data-id="' + id + '" data-day="' + d + '">' + d + (rows.find(r => r.day === d && r.status !== 'skipped') ? '<em>' + rows.find(r => r.day === d && r.status !== 'skipped').minutes + ' min</em>' : '') + '</button>').join('') + '</div>';
  }

  function previewStrip(rows) {
    const max = Math.max(...rows.map(r => r.minutes), 1);
    return '<div class="preview small" aria-hidden="true">' + DAYS.map(d => {
      const r = rows.find(x => x.day === d && x.status !== 'skipped');
      return '<span class="pv"><i class="pv-bar' + (r ? ' on e-' + (r.type === 'key' ? 'hard' : r.type === 'long' ? 'steady' : 'easy') : '') + '" style="height:' + (r ? 10 + r.minutes / max * 36 : 5) + 'px"></i><b>' + d.slice(0, 1) + '</b></span>';
    }).join('') + '</div>';
  }

  function buildProposal(text) {
    const w = state.viewWeek, rows = weekSessions(w);
    const todayIdx = w === state.todayWeek && state.todayDay ? DAYS.indexOf(state.todayDay) : -1;
    const open = rows.filter(r => r.status === 'planned' && DAYS.indexOf(r.day) >= todayIdx);
    const t = text.toLowerCase();
    let title, why, patches = [];
    const away = (t.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*/g) || []).map(x => DAYS.find(d => d.toLowerCase() === x.slice(0, 3)));
    const dn = [...t.matchAll(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*/g)].map(x => DAYS.find(d => d.toLowerCase() === x[1]));
    const mv = /move|swap|shift/.test(t) && /\bto\b/.test(t) && dn.length >= 2 ? { from: dn[0], to: dn[dn.length - 1] } : null;
    const cap = /only|just|max|at most|no more than|less than|under|have/.test(t) && t.match(/(\d+)\s*min/);
    const capDay = cap && (t.match(/\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*/) || [])[1];
    if (mv && mv.from !== mv.to) {
      const target = open.find(r => r.day === mv.from);
      if (target) patches.push({ id: target.id, patch: { day: mv.to } });
      title = target ? 'Move ' + FULL[DAYS.indexOf(mv.from)] + ' ' + target.name.toLowerCase() + ' to ' + FULL[DAYS.indexOf(mv.to)] : 'Nothing to move on ' + FULL[DAYS.indexOf(mv.from)];
      why = target ? (rows.some(r => r.day === mv.to && r.status !== 'skipped') ? FULL[DAYS.indexOf(mv.to)] + ' already has a session. You would train twice that day.' : 'Everything else stays where it is.') : 'There is no open session that day.';
    } else if (cap && capDay) {
      const day = DAYS.find(d => d.toLowerCase() === capDay), limit = Number(cap[1]);
      open.filter(r => r.day === day && r.minutes > limit).forEach(r => patches.push({ id: r.id, patch: { minutes: limit, type: r.type === 'key' && limit < 40 ? 'easy' : r.type, name: r.type === 'key' && limit < 40 ? (r.sport === 'ride' ? 'Endurance ride' : 'Easy run') : r.name } }));
      title = 'Cap ' + FULL[DAYS.indexOf(day)] + ' at ' + limit + ' min';
      why = patches.length ? 'This week only. Your usual ' + FULL[DAYS.indexOf(day)] + ' stays the same in later weeks.' : 'Nothing planned that day is longer than ' + limit + ' min.';
    } else if (/away|travel|trip|holiday|vacation|abroad|out of town|conference/.test(t) && away.length) {
      const a = DAYS.indexOf(away[0]), b = DAYS.indexOf(away[away.length - 1]), gone = d => DAYS.indexOf(d) >= a && DAYS.indexOf(d) <= Math.max(a, b);
      const taken = new Set(rows.filter(r => r.status !== 'skipped' && !gone(r.day)).map(r => r.day));
      const affected = open.filter(r => gone(r.day));
      affected.forEach(r => {
        const cands = DAYS.filter((d, i) => i >= Math.max(todayIdx, 0) && !gone(d) && !taken.has(d));
        const home = cands.find(d => ![...taken].some(x => Math.abs(DAYS.indexOf(x) - DAYS.indexOf(d)) === 1)) || cands[0];
        if (home) { taken.add(home); patches.push({ id: r.id, patch: { day: home } }); } else patches.push({ id: r.id, patch: { status: 'skipped' } });
      });
      title = 'Plan around your trip: ' + away[0] + (away[away.length - 1] !== away[0] ? ' to ' + away[away.length - 1] : '');
      why = affected.length ? 'Sessions move to days you are home. What does not fit is dropped.' : 'Nothing is planned while you are away.';
    } else if (/knee|injur|pain|hurt|sore|ache|physio|tendon|calf|shin/.test(t)) {
      title = 'Ease off while it settles';
      why = 'Hard efforts become easy ones and longer sessions get shorter, never below 15 min. If it still hurts when you walk, stop and see a physio.';
      open.forEach(r => patches.push({ id: r.id, patch: { minutes: round5(r.minutes * .7), type: r.type === 'key' ? 'easy' : r.type, name: r.type === 'key' ? (r.sport === 'ride' ? 'Endurance ride' : 'Easy run') : r.name } }));
      state.proposalInjury = true;
    } else if (/rain|weather|indoor|trainer|treadmill/.test(t)) {
      const target = open.find(r => r.env === 'outdoor' && r.type !== 'recovery') || open[0];
      title = 'Do ' + (target ? target.name.toLowerCase() : 'it') + ' indoors';
      why = 'Same effort, a bit shorter, no weather risk.';
      if (target) patches.push({ id: target.id, patch: { env: 'indoor', minutes: round5(target.minutes * .8) } });
    } else if (/move|long|swap|another day|busy/.test(t)) {
      const target = open.find(r => r.type === 'long') || open[open.length - 1];
      const hardDays = rows.filter(r => r.status !== 'skipped' && r.id !== (target && target.id) && (r.type === 'key' || r.type === 'long' || r.type === 'race')).map(r => DAYS.indexOf(r.day));
      const freeDays = DAYS.filter((d, i) => i >= Math.max(todayIdx, 0) && !rows.some(r => r.day === d) && d !== (target && target.day));
      const spaced = freeDays.find(d => !hardDays.some(h => Math.abs(h - DAYS.indexOf(d)) === 1));
      const free = spaced || freeDays[0];
      title = target && free ? 'Move ' + target.name.toLowerCase() + ' to ' + free : 'Keep the week as planned';
      why = spaced || !target || !(target.type === 'long' || target.type === 'key') ? 'Keeps a day between your hardest sessions.' : 'The only free day sits next to a hard session. Consider Skip instead.';
      if (target && free) patches.push({ id: target.id, patch: { day: free } });
    } else {
      title = 'Lighten the rest of the week';
      why = 'About 25% less time and no hard efforts. You keep the habit and arrive fresh.';
      open.forEach(r => patches.push({ id: r.id, patch: { minutes: round5(r.minutes * .75), type: r.type === 'key' ? 'easy' : r.type, name: r.type === 'key' ? (r.sport === 'ride' ? 'Endurance ride' : 'Easy run') : r.name } }));
    }
    state.proposal = { week: w, patches, title, why, kind: /indoor|trainer|rain|weather|treadmill/.test(t) ? 'indoor' : '', injury: !!state.proposalInjury }; state.proposalInjury = false;
    const after = rows.map(r => { const p = patches.find(x => x.id === r.id); return p ? { ...r, ...p.patch } : r; });
    const lines = patches.map(x => {
      const r = rows.find(y => y.id === x.id), a = { ...r, ...x.patch }, bits = [];
      if (a.status === 'skipped') bits.push('dropped');
      else {
        if (a.day !== r.day) bits.push(r.day + ' → ' + a.day);
        if (a.minutes !== r.minutes) bits.push(r.minutes + ' → ' + a.minutes + ' min');
        if (a.name !== r.name) bits.push(r.name + ' → ' + a.name);
        if (a.env !== r.env) bits.push(r.env + ' → ' + a.env);
      }
      return '<li><strong>' + esc(r.day + ' ' + r.name) + '</strong><span>' + esc(bits.join(' · ') || 'no change') + '</span></li>';
    }).join('');
    return { title, why, lines, total: timeLabel(sum(rows)) + ' → ' + timeLabel(sum(after)), before: previewStrip(rows), after: previewStrip(after.map(r => r)), count: patches.length };
  }
  function learnChip() {
    const d = DAYS.find(x => (state.envLearn[x] || 0) >= 2 && state.envPref[x] !== 'indoor');
    return d ? '<div class="learn"><span>You moved ' + FULL[DAYS.indexOf(d)] + ' rides indoors twice.</span><button class="act primary" data-act="learn-env" data-day="' + d + '">Make ' + FULL[DAYS.indexOf(d)] + 's indoor</button></div>' : '';
  }
  function openCoach() {
    const ride = goal().sport === 'ride';
    openSheet('<header class="sheet-head"><div><p class="eyebrow">Ask Coach</p><h2>What changed this week?</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></header>' +
      '<div class="chips col" role="group" aria-label="Suggestions"><button class="chip" data-act="coach-ask" data-q="I am tired this week">I’m tired this week</button><button class="chip" data-act="coach-ask" data-q="Move my long session">Move my long session</button><button class="chip" data-act="coach-ask" data-q="' + (ride ? 'Rain on Saturday, can I ride indoors' : 'Bad weather, can I run indoors') + '">' + (ride ? 'Rain on Saturday' : 'Bad weather') + '</button></div>' +
      learnChip() + '<form class="ask" data-form="ask"><input name="q" placeholder="Or type what you need…" maxlength="120" autocomplete="off"><button class="cta small" type="submit">Preview</button></form><div data-slot></div>');
  }
  function showProposal(text) {
    const p = buildProposal(text), slot = layer.querySelector('[data-slot]');
    slot.innerHTML = '<div class="proposal"><p class="you">“' + esc(text) + '”</p><h3>' + esc(p.title) + '</h3><p class="meta">' + esc(p.why) + '</p>' + (p.count ? '<ul class="changes">' + p.lines + '</ul><p class="total">Week total ' + p.total + '</p>' : '') +
      '<div class="ba"><div><small>Now</small>' + p.before + '</div><div><small>After</small>' + p.after + '</div></div>' +
      (p.count ? '<div class="action-row"><button class="act" data-act="close">Keep plan</button><button class="act primary" data-act="apply-proposal">Apply</button></div>' : '<div class="action-row"><button class="act primary" data-act="close">OK</button></div>') + '</div>';
  }

  function openReview() {
    const r = state.review;
    openSheet('<header class="sheet-head"><div><p class="eyebrow">Sunday 6:00 PM · Next week</p><h2>Adjusted for your calendar</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></header>' +
      '<ul class="changes">' + r.changes.map(c => '<li><strong>' + esc(c.title) + '</strong><span>' + esc(c.detail) + '</span></li>').join('') + '</ul>' +
      '<div class="ba"><div><small>Planned</small>' + previewStrip(weekSessions(r.week)) + '</div><div><small>Adjusted</small>' + previewStrip(weekSessions(r.week).map(s => { const c = r.changes.find(x => x.id === s.id); return c ? { ...s, ...c.patch } : s; })) + '</div></div>' +
      '<div class="action-row"><button class="act" data-act="keep-week">Keep original</button><button class="act primary" data-act="approve">Approve</button></div>');
  }
  function openSettings() {
    openSheet('<header class="sheet-head"><div><p class="eyebrow">Settings</p><h2>Plan settings</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></header>' +
      '<label class="switch-row"><span><strong>Google Calendar</strong><small>Workouts as time blocks</small></span><input type="checkbox" role="switch" name="s-calendar"' + (state.calendar ? ' checked' : '') + '></label>' +
      '<label class="switch-row"><span><strong>Invite my work calendar</strong><small>Keeps work meetings clear of training</small></span><input type="checkbox" role="switch" name="s-invite"' + (state.invite ? ' checked' : '') + '></label>' +
      '<div class="card kv"><div><span>Backup</span><b>Google Drive · just now</b></div></div>' +
      '<button class="secondary-btn" data-act="edit-schedule">Edit days and length</button>');
  }
  function openSchedule() {
    openSheet('<header class="sheet-head"><div><p class="eyebrow">Future weeks</p><h2>Your schedule</h2></div><button class="icon-btn" data-act="close" aria-label="Close">×</button></header>' +
      '<div class="day-pills" role="group" aria-label="Training days">' + DAYS.map(d => '<button class="day-pill" data-act="sched-day" data-day="' + d + '" aria-pressed="' + planDays().includes(d) + '">' + d + '</button>').join('') + '</div>' +
      '<div class="segment" role="group" aria-label="Usual session length">' + MINUTE_CHOICES.map(m => '<button data-act="sched-minutes" data-v="' + m + '" aria-pressed="' + (planMinutes() === m) + '">' + m + ' min</button>').join('') + '</div>' +
      optionRows(true) + injuryRow() +
      '<button class="cta small" data-act="close">Save</button>');
    state.sheet = { type: 'schedule' };
  }

  // ---- Scenarios ---------------------------------------------------------------
  function loadScenario(name) {
    state = blank();
    state.scenario = name;
    root.querySelectorAll('[data-scenario]').forEach(b => b.setAttribute('aria-pressed', b.dataset.scenario === name));
    if (name === 'setup') { render(); return; }
    state.goalId = name === 'run' ? 'marathon' : 'fondo';
    state.weeks = name === 'run' ? 14 : 8;
    state.page = 'app'; state.calendar = true;
    state.planStart = PLAN_START - (name === 'run' ? 4 : 2) * 7 * 864e5;
    state.todayWeek = state.viewWeek = name === 'run' ? 5 : 3;
    state.todayDay = name === 'run' ? 'Wed' : 'Sun';
    if (name === 'ride') {
      state.invite = true; state.envLearn = { Sat: 1 };
      const next = weekSessions(4).find(s => s.day === 'Thu');
      state.review = { week: 4, status: 'pending', changes: next ? [{ id: next.id, title: 'Thu ride · ' + next.time + ' → 7:15 PM · ' + next.minutes + ' → ' + round5(next.minutes - 10) + ' min', detail: 'A team dinner overlaps ' + next.time + '.', patch: { time: '7:15 PM', minutes: round5(next.minutes - 10) } }] : [] };
    }
    render();
  }

  // ---- Render and events -------------------------------------------------------
  function render() {
    root.dataset.page = state.page;
    dock.hidden = state.page !== 'app';
    dock.querySelectorAll('[data-tab]').forEach(b => b.dataset.tab === state.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
    const view = { welcome: viewWelcome, goal: viewGoal, week: viewWeekSetup, building: viewBuilding }[state.page];
    screenEl.innerHTML = view ? view() : state.tab === 'plan' ? viewPlan() : state.tab === 'progress' ? viewProgress() : viewWeek();
    screenEl.classList.remove('enter'); void screenEl.offsetWidth; screenEl.classList.add('enter');
    if (!screenEl.dataset.keep) screenEl.scrollTop = 0;
  }
  const go = page => { state.page = page; render(); };
  const refresh = () => { rerender(); if (state.sheet && state.sheet.type === 'schedule') openSchedule(); };
  const rerender = () => { screenEl.dataset.keep = '1'; const top = screenEl.scrollTop; render(); screenEl.scrollTop = top; delete screenEl.dataset.keep; };

  const actions = {
    signin: () => go('goal'),
    goal: el => {
      state.goalId = el.dataset.id;
      state.days = null; state.minutes = null; state.weeks = null; state.dateMode = 'weeks';
      go('week');
    },
    weeks: el => { state.dateMode = 'weeks'; state.weeks = Number(el.dataset.v); rerender(); },
    'no-date': () => { state.dateMode = 'none'; state.weeks = goal().weeks; rerender(); },
    'pick-date': () => { state.dateMode = 'date'; rerender(); },
    'to-week': () => go('week'),
    'to-goal': () => go('goal'),
    preset: el => { state.days = [...PRESETS[el.dataset.n]]; rerender(); },
    day: el => {
      const d = el.dataset.day, list = new Set(planDays());
      list.has(d) ? list.delete(d) : list.add(d);
      state.days = sortDays([...list]);
      rerender();
    },
    level: el => { state.level = el.dataset.v; rerender(); },
    more: () => { state.more = !state.more; rerender(); },
    tod: el => { state.timeOfDay = state.timeOfDay === el.dataset.v ? null : el.dataset.v; refresh(); },
    where: el => { state.where = el.dataset.v; state.envPref = {}; refresh(); },
    target: el => { state.targetTime = state.targetTime === el.dataset.v ? null : el.dataset.v; rerender(); },
    minutes: el => {
      state.minutes = Number(el.dataset.v);
      screenEl.querySelectorAll('.segment button').forEach(b => b.setAttribute('aria-pressed', b === el));
      screenEl.querySelector('.preview').outerHTML = weekPreview();
      screenEl.querySelector('[data-summary]').textContent = weekSummary();
    },
    build: () => { go('building'); setTimeout(() => { if (state.page === 'building') { state.page = 'app'; state.tab = 'week'; state.todayWeek = state.viewWeek = 1; state.firstRun = true; render(); } }, 1500); },
    'select-day': el => { state.selectedDay = state.selectedDay === el.dataset.day ? null : el.dataset.day; rerender(); },
    'goto-week': el => { state.tab = 'week'; state.firstRun = false; state.viewWeek = Number(el.dataset.w); state.selectedDay = null; render(); },
    'prev-week': () => { state.firstRun = false; state.viewWeek = Math.max(1, state.viewWeek - 1); state.selectedDay = null; render(); },
    'next-week': () => { state.firstRun = false; state.viewWeek = Math.min(totalWeeks(), state.viewWeek + 1); state.selectedDay = null; render(); },
    open: el => { state.firstRun = false; openSession(el.dataset.id); },
    'move-open': el => moveChips(el.dataset.id),
    'move-to': el => {
      const s = findSession(el.dataset.id); snapshot();
      patchWeek(s.week, s.id, { day: el.dataset.day });
      closeSheet(); rerender(); toast(s.name + ' moved to ' + FULL[DAYS.indexOf(el.dataset.day)], true);
    },
    easier: el => {
      const s = findSession(el.dataset.id); snapshot();
      const keep = /run-walk/i.test(s.name);
      patchWeek(s.week, s.id, { minutes: round5(s.minutes * .8), type: s.type === 'key' && !keep ? 'easy' : s.type, name: s.type === 'key' && !keep ? (s.sport === 'ride' ? 'Endurance ride' : 'Easy run') : s.name });
      rerender(); openSession(s.id); toast('Shortened to ' + round5(s.minutes * .8) + ' min', true);
    },
    skip: el => {
      const s = findSession(el.dataset.id); snapshot();
      patchWeek(s.week, s.id, { status: 'skipped' });
      closeSheet(); rerender(); toast(s.name + ' skipped', true);
    },
    undo: () => { if (state.undo) { state.overrides = JSON.parse(state.undo); state.undo = null; toastEl.hidden = true; rerender(); } },
    coach: () => openCoach(),
    'learn-env': el => { state.envPref[el.dataset.day] = 'indoor'; closeSheet(); rerender(); toast(FULL[DAYS.indexOf(el.dataset.day)] + ' rides are now indoor', true); },
    'coach-ask': el => showProposal(el.dataset.q),
    'apply-proposal': () => {
      const p = state.proposal; snapshot();
      p.patches.forEach(x => {
        patchWeek(p.week, x.id, x.patch);
        const s0 = findSession(x.id);
        if (p.kind === 'indoor' && x.patch.env === 'indoor' && s0 && s0.sport === 'ride') state.envLearn[s0.day] = (state.envLearn[s0.day] || 0) + 1;
      });
      if (p.injury) state.injury = true;
      closeSheet(); rerender(); toast('Plan updated', true);
    },
    review: () => openReview(),
    approve: () => {
      const r = state.review; snapshot();
      r.changes.forEach(c => patchWeek(r.week, c.id, c.patch));
      r.status = 'approved'; closeSheet(); rerender(); toast('Next week approved. Calendar updated.', true);
    },
    'keep-week': () => { state.review.status = 'kept'; closeSheet(); rerender(); },
    settings: () => openSettings(),
    'edit-schedule': () => openSchedule(),
    'sched-day': el => {
      const d = el.dataset.day, list = new Set(planDays());
      list.has(d) ? list.delete(d) : list.add(d);
      if (list.size === 0) return;
      state.days = sortDays([...list]); el.setAttribute('aria-pressed', list.has(d)); render();
    },
    'sched-minutes': el => { state.minutes = Number(el.dataset.v); layer.querySelectorAll('.segment button').forEach(b => b.setAttribute('aria-pressed', b === el)); render(); },
    close: () => closeSheet(),
    theme: el => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next; el.textContent = next === 'dark' ? 'Light appearance' : 'Dark appearance';
    }
  };

  root.addEventListener('click', event => {
    const scenario = event.target.closest('[data-scenario]');
    if (scenario) { closeSheet(); loadScenario(scenario.dataset.scenario); return; }
    const tab = event.target.closest('[data-tab]');
    if (tab) { state.firstRun = false; state.tab = tab.dataset.tab; state.selectedDay = null; state.viewWeek = state.todayWeek; render(); return; }
    const el = event.target.closest('[data-act]');
    if (el && !el.disabled && actions[el.dataset.act]) actions[el.dataset.act](el);
  });
  root.addEventListener('change', event => {
    const t = event.target;
    if (t.name === 'calendar') { state.calendar = t.checked; if (!t.checked) state.invite = false; rerender(); }
    if (t.name === 'strength') { state.strength = { enabled: t.checked }; refresh(); }
    if (t.name === 'injury') { state.injury = t.checked; refresh(); }
    if (t.name === 'health') {
      state.health = t.checked;
      const sp = goal().sport;
      state.days = t.checked ? [...HEALTH.days[sp]] : null;
      state.minutes = t.checked ? HEALTH.minutes[sp] : null;
      state.level = t.checked ? HEALTH.level : 'regular';
      rerender();
    }
    if (t.name === 's-calendar') state.calendar = t.checked;
    if (t.name === 's-invite') state.invite = t.checked;
    if (t.name === 'raceDate' && t.value && Number(t.value.slice(0, 4)) >= 2026) {
      state.raceDate = t.value;
      const weeks = Math.floor((Date.parse(t.value) - state.planStart) / (7 * 864e5)) + 1;
      state.weeks = Math.max(4, Math.min(24, weeks)); rerender();
    }
  });
  root.addEventListener('submit', event => {
    event.preventDefault();
    if (event.target.dataset.form === 'ask') {
      const q = new FormData(event.target).get('q').trim();
      if (q) showProposal(q);
    }
  });

  window.PulseTrail = {
    state: () => JSON.parse(JSON.stringify({ ...state, goal: state.goalId, sport: goal().sport, days: planDays(), minutes: planMinutes(), totalWeeks: totalWeeks() })),
    health: profile => { HEALTH = { ...HEALTH, ...profile }; },
    plan: week => weekSessions(week || 1).map(({ id, day, name, type, minutes, env, status, time, sport }) => ({ id, day, name, type, minutes, env, status, time, sport })),
    scenario: loadScenario
  };
  render();
})();

/* 茄塾 · 纯逻辑层
 * 规则：不碰 DOM / localStorage / Date.now / Math.random。
 * 所有入口的时间以毫秒时间戳传入，随机以 rng 函数传入；缺省用日期派生种子。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./data.js'), require('./mentor.js'));
  } else {
    root.CM = root.CM || {};
    root.CM.Engine = factory(root.CM.Data, root.CM.Mentor);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (DATA, MENTOR) {
  'use strict';

  const CFG = DATA.CONFIG;
  const ATTRS = CFG.attributes;
  const ATTR_IDS = ATTRS.map(function (a) { return a.id; });
  const CARD_BY_ID = {};
  DATA.CARDS.forEach(function (c) { CARD_BY_ID[c.id] = c; });
  const QUIZ_BY_ID = {};
  DATA.QUIZZES.forEach(function (q) { QUIZ_BY_ID[q.id] = q; });
  const MAX_LEVEL = CFG.levelCurve.maxLevel;
  const MENTOR_DATA = MENTOR;

  // ---------- 基础工具 ----------
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function num(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  function round2(n) { return Math.round(n * 100) / 100; }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function dayKey(ts) {
    const d = new Date(ts);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDayKey(key) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key || ''));
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function addDays(key, n) {
    const base = parseDayKey(key);
    if (base === null) return key;
    const d = new Date(base + n * 86400000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function dayDiff(a, b) {
    const ta = parseDayKey(a), tb = parseDayKey(b);
    if (ta === null || tb === null) return 0;
    return Math.round((tb - ta) / 86400000);
  }
  function isDayKey(v) { return parseDayKey(v) !== null; }

  function hashString(str) {
    let h = 2166136261;
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) { return mulberry32(hashString(seed)); }
  function shuffle(list, rng) {
    const out = list.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return out;
  }

  // ---------- 等级与属性 ----------
  function xpForLevel(level) {
    const l = Math.max(1, Math.min(MAX_LEVEL, level));
    if (l <= 1) return 0;
    return Math.round(CFG.levelCurve.base * Math.pow(l - 1, CFG.levelCurve.exponent));
  }
  function levelFromXp(xp) {
    const v = Math.max(0, num(xp, 0));
    let level = 1;
    while (level < MAX_LEVEL && v >= xpForLevel(level + 1)) level++;
    return level;
  }
  function rankForLevel(level) {
    let rank = CFG.ranks[0];
    CFG.ranks.forEach(function (r) { if (level >= r.minLevel) rank = r; });
    return rank;
  }
  function levelInfo(xp) {
    const total = Math.max(0, num(xp, 0));
    const level = levelFromXp(total);
    const floor = xpForLevel(level);
    const nextAt = level >= MAX_LEVEL ? floor : xpForLevel(level + 1);
    const span = Math.max(1, nextAt - floor);
    const into = level >= MAX_LEVEL ? span : Math.max(0, total - floor);
    return {
      level: level,
      totalXp: total,
      floorXp: floor,
      nextAtXp: nextAt,
      intoXp: into,
      spanXp: span,
      pct: level >= MAX_LEVEL ? 100 : Math.round(into / span * 100),
      rank: rankForLevel(level)
    };
  }
  function xpForAttrLevel(level) {
    if (level <= 1) return 0;
    return Math.round(CFG.attrCurve.base * Math.pow(level - 1, CFG.attrCurve.exponent));
  }
  function attrLevelFromXp(xp) {
    const v = Math.max(0, num(xp, 0));
    let level = 1;
    while (level < 99 && v >= xpForAttrLevel(level + 1)) level++;
    return level;
  }
  function attrInfo(xp) {
    const total = Math.max(0, num(xp, 0));
    const level = attrLevelFromXp(total);
    const floor = xpForAttrLevel(level);
    const nextAt = xpForAttrLevel(level + 1);
    const span = Math.max(1, nextAt - floor);
    return {
      level: level, totalXp: total, floorXp: floor, nextAtXp: nextAt,
      intoXp: Math.max(0, total - floor), spanXp: span,
      pct: Math.round(clamp((total - floor) / span * 100, 0, 100))
    };
  }

  // ---------- 状态 ----------
  function blankCounters() {
    return {
      reviewed: 0, newCards: 0, quizAnswered: 0, quizCorrect: 0,
      notes: 0, skills: 0, lessons: 0, guided: 0
    };
  }
  function blankStats() {
    return {
      cardsReviewed: 0, newCards: 0, notes: 0,
      quizAnswered: 0, quizCorrect: 0,
      currentQuizStreak: 0, bestQuizStreak: 0,
      perfectDrills: 0, skillsUnlocked: 0,
      lessonsDone: 0, guidedSessions: 0,
      aromaCounts: {}, xpByDay: {}
    };
  }
  function createInitialState(opts) {
    const now = opts && Number.isFinite(opts.now) ? opts.now : 0;
    const attrs = {};
    ATTR_IDS.forEach(function (id) { attrs[id] = 0; });
    return {
      version: CFG.version,
      profile: {
        name: '', createdAt: now, xp: 0, skillPoints: 1,
        streak: 0, bestStreak: 0, lastActiveDay: null,
        onboarded: false, focus: null
      },
      attrs: attrs,
      srs: {},
      notes: [],
      stats: blankStats(),
      daily: { day: null, counters: blankCounters(), quests: [] },
      skills: [],
      achievements: {},
      events: [],
      mentor: {
        profile: null,
        plan: null,
        session: null,
        asked: 0,
        lastAskDay: null,
        history: []
      },
      settings: {},
      meta: { schema: CFG.version }
    };
  }

  function sanitizeSrs(raw, now) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    Object.keys(raw).forEach(function (id) {
      if (!CARD_BY_ID[id]) return;
      const e = raw[id];
      if (!e || typeof e !== 'object') return;
      out[id] = {
        ease: clamp(num(e.ease, 2.5), 1.3, 2.8),
        interval: clamp(Math.round(num(e.interval, 1)), 0, 3650),
        due: isDayKey(e.due) ? e.due : dayKey(now),
        reps: clamp(Math.round(num(e.reps, 0)), 0, 999),
        lapses: clamp(Math.round(num(e.lapses, 0)), 0, 999),
        lastGrade: clamp(Math.round(num(e.lastGrade, 4)), 0, 5),
        lastReviewed: isDayKey(e.lastReviewed) ? e.lastReviewed : null
      };
    });
    return out;
  }

  function sanitizeNote(n, now) {
    if (!n || typeof n !== 'object') return null;
    const cigar = typeof n.cigar === 'string' ? n.cigar.trim().slice(0, 80) : '';
    if (!cigar) return null;
    const flavors = Array.isArray(n.flavors) ? n.flavors.filter(function (f) { return DATA.AROMA_SET[f]; }).slice(0, 8) : [];
    return {
      id: typeof n.id === 'string' ? n.id : 'note_' + num(n.ts, now),
      ts: num(n.ts, now), day: isDayKey(n.day) ? n.day : dayKey(now),
      cigar: cigar,
      brand: String(n.brand || '').trim().slice(0, 60),
      vitola: String(n.vitola || '').trim().slice(0, 40),
      wrapper: String(n.wrapper || '').trim().slice(0, 60),
      origin: String(n.origin || '').trim().slice(0, 60),
      rating: clamp(Math.round(num(n.rating, 0)), 0, 5),
      strength: clamp(Math.round(num(n.strength, 0)), 0, 5),
      body: clamp(Math.round(num(n.body, 0)), 0, 5),
      draw: clamp(Math.round(num(n.draw, 0)), 0, 5),
      burn: clamp(Math.round(num(n.burn, 0)), 0, 5),
      flavors: flavors,
      pairing: String(n.pairing || '').trim().slice(0, 120),
      notes: String(n.notes || '').trim().slice(0, 2000),
      source: n.source === 'guided' ? 'guided' : 'manual'
    };
  }

  function sanitizeMentor(raw, now) {
    const base = { profile: null, plan: null, session: null, asked: 0, lastAskDay: null, history: [] };
    if (!raw || typeof raw !== 'object') return base;
    if (raw.profile && typeof raw.profile === 'object') {
      base.profile = MENTOR_DATA.normalizeProfile(raw.profile);
    }
    if (raw.plan && typeof raw.plan === 'object' && Array.isArray(raw.plan.lessons)) {
      const plan = MENTOR_DATA.buildPlan(base.profile || raw.plan.profile);
      const byId = {};
      raw.plan.lessons.forEach(function (l) { if (l && l.id) byId[l.id] = l; });
      plan.lessons.forEach(function (l) {
        const saved = byId[l.id];
        if (saved && isDayKey(saved.doneDay)) l.doneDay = saved.doneDay;
      });
      plan.startedDay = isDayKey(raw.plan.startedDay) ? raw.plan.startedDay : dayKey(now);
      base.plan = plan;
    }
    if (raw.session && typeof raw.session === 'object' && !raw.session.done) {
      base.session = {
        id: typeof raw.session.id === 'string' ? raw.session.id : 'gs_' + now.toString(36),
        startedAt: num(raw.session.startedAt, now),
        stageIdx: clamp(Math.round(num(raw.session.stageIdx, 0)), 0, MENTOR_DATA.STAGES.length - 1),
        captures: {
          flavors: Array.isArray(raw.session.captures && raw.session.captures.flavors)
            ? raw.session.captures.flavors.filter(function (f) { return DATA.AROMA_SET[f]; }).slice(0, 5) : [],
          strength: clamp(Math.round(num(raw.session.captures && raw.session.captures.strength, 0)), 0, 5),
          body: clamp(Math.round(num(raw.session.captures && raw.session.captures.body, 0)), 0, 5),
          draw: clamp(Math.round(num(raw.session.captures && raw.session.captures.draw, 0)), 0, 5),
          burn: clamp(Math.round(num(raw.session.captures && raw.session.captures.burn, 0)), 0, 5)
        },
        stageLog: Array.isArray(raw.session.stageLog) ? raw.session.stageLog.slice(-20) : [],
        done: false
      };
    }
    base.asked = clamp(Math.round(num(raw.asked, 0)), 0, 100000);
    base.lastAskDay = isDayKey(raw.lastAskDay) ? raw.lastAskDay : null;
    if (Array.isArray(raw.history)) {
      base.history = raw.history.filter(function (h) {
        return h && typeof h === 'object' && typeof h.q === 'string';
      }).slice(-30).map(function (h) {
        return { q: String(h.q).slice(0, 200), a: String(h.a || '').slice(0, 800), topic: String(h.topic || '').slice(0, 40), ts: num(h.ts, now) };
      });
    }
    return base;
  }

  function sanitizeQuests(raw, state, day) {
    const generation = generateQuests(state, day);
    if (!Array.isArray(raw) || raw.length === 0) return generation;
    const claimed = {};
    raw.forEach(function (q) { if (q && q.claimed) claimed[q.id] = true; });
    return generation.map(function (q) {
      if (claimed[q.id]) q.claimed = true;
      return q;
    });
  }

  function normalizeState(raw, now) {
    const base = createInitialState({ now: now });
    if (!raw || typeof raw !== 'object') return base;

    const src = raw;
    const p = src.profile && typeof src.profile === 'object' ? src.profile : {};
    const profile = base.profile;
    profile.name = typeof p.name === 'string' ? p.name.trim().slice(0, 24) : '';
    profile.createdAt = num(p.createdAt, now) || now;
    profile.xp = clamp(num(p.xp, 0), 0, 10000000);
    profile.skillPoints = clamp(Math.round(num(p.skillPoints, 1)), 0, 999);
    profile.streak = clamp(Math.round(num(p.streak, 0)), 0, 100000);
    profile.bestStreak = clamp(Math.round(num(p.bestStreak, 0)), 0, 100000);
    profile.lastActiveDay = isDayKey(p.lastActiveDay) ? p.lastActiveDay : null;
    profile.onboarded = p.onboarded === true;
    profile.focus = ATTR_IDS.indexOf(p.focus) >= 0 ? p.focus : null;

    ATTR_IDS.forEach(function (id) {
      base.attrs[id] = clamp(num(src.attrs && src.attrs[id], 0), 0, 10000000);
    });
    base.srs = sanitizeSrs(src.srs, now);

    if (Array.isArray(src.notes)) {
      base.notes = src.notes.map(function (n) { return sanitizeNote(n, now); }).filter(Boolean).slice(0, 500);
    }

    const st = src.stats && typeof src.stats === 'object' ? src.stats : {};
    const stats = base.stats;
    ['cardsReviewed', 'newCards', 'notes', 'quizAnswered', 'quizCorrect',
      'currentQuizStreak', 'bestQuizStreak', 'perfectDrills', 'lessonsDone', 'guidedSessions'].forEach(function (k) {
      stats[k] = clamp(Math.round(num(st[k], 0)), 0, 10000000);
    });
    if (st.aromaCounts && typeof st.aromaCounts === 'object') {
      Object.keys(st.aromaCounts).forEach(function (tag) {
        if (DATA.AROMA_SET[tag]) stats.aromaCounts[tag] = clamp(Math.round(num(st.aromaCounts[tag], 0)), 0, 1000000);
      });
    }
    if (st.xpByDay && typeof st.xpByDay === 'object') {
      Object.keys(st.xpByDay).forEach(function (d) {
        if (isDayKey(d)) stats.xpByDay[d] = clamp(num(st.xpByDay[d], 0), 0, 1000000);
      });
    }

    base.skills = Array.isArray(src.skills) ? Array.from(new Set(src.skills.filter(function (id) {
      return !!DATA.SKILL_BY_ID[id];
    }))) : [];
    stats.skillsUnlocked = base.skills.length;

    if (src.achievements && typeof src.achievements === 'object') {
      Object.keys(src.achievements).forEach(function (id) {
        if (DATA.ACHIEVEMENTS.some(function (a) { return a.id === id; })) {
          base.achievements[id] = num(src.achievements[id], now);
        }
      });
    }

    const d = src.daily && typeof src.daily === 'object' ? src.daily : {};
    base.daily.day = isDayKey(d.day) ? d.day : null;
    const c = d.counters && typeof d.counters === 'object' ? d.counters : {};
    Object.keys(base.daily.counters).forEach(function (k) {
      base.daily.counters[k] = clamp(Math.round(num(c[k], 0)), 0, 1000000);
    });
    base.mentor = sanitizeMentor(src.mentor, now);
    if (base.daily.day) {
      base.daily.quests = sanitizeQuests(d.quests, base, base.daily.day);
    }
    base.version = CFG.version;

    if (Array.isArray(src.events)) {
      base.events = src.events.filter(function (e) { return e && typeof e === 'object'; }).slice(-500).map(function (e) {
        return {
          ts: num(e.ts, now), day: isDayKey(e.day) ? e.day : dayKey(num(e.ts, now)),
          kind: String(e.kind || 'unknown').slice(0, 24), xp: clamp(num(e.xp, 0), 0, 1000000)
        };
      });
    }
    return base;
  }

  // ---------- 每日节奏 ----------
  function allCardsSeen(state) {
    return DATA.CARDS.every(function (c) { return !!state.srs[c.id]; });
  }

  function questTarget(def, level) {
    const steps = def.per > 0 ? Math.floor(Math.max(0, level - 1) / def.every) : 0;
    return Math.max(1, def.base + steps * def.per);
  }

  function planHasOpenLesson(state) {
    return !!(state.mentor && state.mentor.plan && MENTOR_DATA.nextLesson(state.mentor.plan));
  }

  function generateQuests(state, day) {
    const level = levelFromXp(state.profile.xp);
    const seenAll = allCardsSeen(state);
    const rng = makeRng(day + '|' + state.profile.createdAt + '|' + state.skills.length);
    const rotating = ['lesson', 'note', 'new', 'correct'].filter(function (id) {
      if (id === 'lesson' && !planHasOpenLesson(state)) return false;
      if (id === 'new' && seenAll) return false;
      return true;
    });
    const chosen = rotating[Math.floor(rng() * rotating.length)] || 'note';
    const byId = {};
    DATA.QUEST_TEMPLATES.forEach(function (t) { byId[t.id] = t; });
    const defs = [byId.review, byId.quiz, byId[chosen]];
    const slots = clamp(CFG.questSlots + extraQuestSlots(state), 1, 5);
    ['lesson', 'note', 'new', 'correct'].forEach(function (id) {
      if (defs.length >= slots) return;
      if (id === 'lesson' && !planHasOpenLesson(state)) return;
      if (id === 'new' && seenAll) return;
      if (!defs.some(function (d) { return d.id === id; })) defs.push(byId[id]);
    });
    return defs.slice(0, slots).map(function (def) {
      const target = questTarget(def, level);
      return {
        id: day + '-' + def.id,
        kind: def.id,
        counter: def.counter,
        title: def.title.replace('{n}', String(target)),
        unit: def.unit,
        target: target,
        xp: def.xp,
        attr: def.attr,
        claimed: false
      };
    });
  }

  function ensureDaily(state, now) {
    const today = dayKey(now);
    if (!state.profile.onboarded) return { newDay: false, onboarded: false };
    let newDay = false;

    if (state.daily.day !== today) {
      const last = state.profile.lastActiveDay;
      let streak = 1;
      if (last) {
        const diff = dayDiff(last, today);
        if (diff === 0) streak = Math.max(1, state.profile.streak || 1);
        else if (diff === 1) streak = Math.max(1, (state.profile.streak || 0) + 1);
        else streak = 1;
      }
      state.profile.streak = streak;
      state.profile.bestStreak = Math.max(state.profile.bestStreak || 0, streak);
      state.profile.lastActiveDay = today;
      state.daily.day = today;
      state.daily.counters = blankCounters();
      state.daily.quests = generateQuests(state, today);
      if (state.stats.xpByDay[today] === undefined) state.stats.xpByDay[today] = 0;
      newDay = true;
    } else {
      if (!state.daily.counters) state.daily.counters = blankCounters();
      Object.keys(blankCounters()).forEach(function (k) {
        if (!Number.isFinite(state.daily.counters[k])) state.daily.counters[k] = 0;
      });
      if (!Array.isArray(state.daily.quests) || state.daily.quests.length === 0) {
        state.daily.quests = generateQuests(state, today);
      }
      if (state.stats.xpByDay[today] === undefined) state.stats.xpByDay[today] = 0;
    }
    return { newDay: newDay, onboarded: true };
  }

  function questProgress(state, quest) {
    if (!quest) return 0;
    const v = Number(state.daily.counters[quest.counter] || 0);
    return Math.min(quest.target, Math.max(0, v));
  }
  function questDone(state, quest) {
    return questProgress(state, quest) >= quest.target;
  }

  function claimQuest(state, questId, now) {
    ensureDaily(state, now);
    const quest = state.daily.quests.filter(function (q) { return q.id === questId; })[0];
    if (!quest) return { ok: false, reason: 'not_found' };
    if (quest.claimed) return { ok: false, reason: 'claimed' };
    if (!questDone(state, quest)) {
      return { ok: false, reason: 'incomplete', progress: questProgress(state, quest), target: quest.target };
    }
    quest.claimed = true;
    const res = addActivity(state, {
      kind: 'quest', base: quest.xp, attrs: (function () { const o = {}; o[quest.attr] = 5; return o; })(), now: now
    });
    const achievements = checkAchievements(state, now);
    return { ok: true, quest: quest, xp: res.xp, levelUps: res.levelUps, achievements: achievements };
  }

  // ---------- 技能效果 ----------
  function effectList(state) {
    const out = [];
    (state.skills || []).forEach(function (id) {
      const node = DATA.SKILL_BY_ID[id];
      if (node) node.effects.forEach(function (e) { out.push(e); });
    });
    return out;
  }
  function sumEffect(state, type, pred) {
    let total = 0;
    effectList(state).forEach(function (e) {
      if (e.type === type && (!pred || pred(e))) total += num(e.pct !== undefined ? e.pct : e.n !== undefined ? e.n : e.xp, 0);
    });
    return total;
  }
  function extraHints(state) { return sumEffect(state, 'extra_hint'); }
  function extraQuestSlots(state) { return sumEffect(state, 'extra_quest'); }
  function hasUnlock(state, what) {
    return effectList(state).some(function (e) { return e.type === 'unlock' && e.what === what; });
  }
  function activeTitle(state) {
    let title = null;
    effectList(state).forEach(function (e) { if (e.type === 'title') title = e.name; });
    return title;
  }
  function xpMultiplier(state, kind, cardCat, quizCat) {
    let pct = 0;
    effectList(state).forEach(function (e) {
      if (e.type === 'xp_kind' && e.kind === kind) pct += num(e.pct, 0);
      if (e.type === 'xp_card_cat' && e.cat === cardCat) pct += num(e.pct, 0);
      if (e.type === 'xp_blind_cat' && e.cat === quizCat) pct += num(e.pct, 0);
    });
    return 1 + pct / 100;
  }
  function attrMultiplier(state, attr) {
    return 1 + sumEffect(state, 'xp_attr', function (e) { return e.attr === attr; }) / 100;
  }

  // ---------- 经验 ----------
  function addXpRaw(state, amount, kind, now) {
    const xp = Math.max(0, Math.round(num(amount, 0)));
    const before = levelFromXp(state.profile.xp);
    state.profile.xp = clamp(state.profile.xp + xp, 0, 10000000);
    const today = dayKey(now);
    if (!state.stats.xpByDay) state.stats.xpByDay = {};
    state.stats.xpByDay[today] = (state.stats.xpByDay[today] || 0) + xp;
    state.events.push({ ts: now, day: today, kind: kind, xp: xp });
    if (state.events.length > 500) state.events = state.events.slice(-500);
    const after = levelFromXp(state.profile.xp);
    const levelUps = Math.max(0, after - before);
    if (levelUps > 0) state.profile.skillPoints += levelUps;
    return { xp: xp, levelUps: levelUps, level: after };
  }

  function addActivity(state, opts) {
    const kind = opts.kind;
    const base = Math.max(0, num(opts.base, 0));
    let mult = xpMultiplier(state, kind, opts.cardCat, opts.quizCat);
    if (kind === 'note') {
      const flat = sumEffect(state, 'note_flat');
      opts = Object.assign({}, opts);
      opts._flat = flat;
    }
    const xp = Math.max(0, Math.round(base * mult)) + (opts._flat || 0);
    const raw = addXpRaw(state, xp, kind, opts.now);
    const attrGains = {};
    if (opts.attrs) {
      Object.keys(opts.attrs).forEach(function (attr) {
        if (ATTR_IDS.indexOf(attr) < 0) return;
        const gain = Math.max(0, Math.round(num(opts.attrs[attr], 0) * attrMultiplier(state, attr)));
        if (gain > 0) {
          state.attrs[attr] = clamp((state.attrs[attr] || 0) + gain, 0, 10000000);
          attrGains[attr] = gain;
        }
      });
    }
    return { xp: xp, attrGains: attrGains, levelUps: raw.levelUps, level: raw.level };
  }

  // ---------- 间隔复习 ----------
  function scheduleReview(prev, grade, today, easeBonus) {
    let g = [0, 3, 4, 5].indexOf(grade) >= 0 ? grade : 4;
    let ease = prev ? clamp(num(prev.ease, 2.5), 1.3, 2.8) : 2.5;
    let interval = prev ? Math.max(0, Math.round(num(prev.interval, 0))) : 0;
    let reps = prev ? Math.max(0, Math.round(num(prev.reps, 0))) : 0;
    let lapses = prev ? Math.max(0, Math.round(num(prev.lapses, 0))) : 0;

    if (g < 3) {
      reps = 0;
      interval = 1;
      lapses += 1;
      ease = Math.max(1.3, ease - 0.2);
    } else {
      if (reps === 0) interval = 1;
      else if (reps === 1) interval = 3;
      else if (g === 3) interval = Math.max(2, Math.round(interval * 1.2));
      else interval = Math.max(1, Math.round(interval * ease));
      ease = ease + 0.1 - (5 - g) * 0.08;
      reps += 1;
    }
    ease = clamp(ease + num(easeBonus, 0), 1.3, 2.8);
    return {
      ease: round2(ease),
      interval: clamp(interval, 1, 3650),
      due: addDays(today, interval),
      reps: reps,
      lapses: lapses,
      lastGrade: g,
      lastReviewed: today
    };
  }

  function reviewCard(state, cardId, grade, now) {
    const card = CARD_BY_ID[cardId];
    if (!card) return { ok: false, reason: 'unknown_card' };
    ensureDaily(state, now);
    const today = dayKey(now);
    const prev = state.srs[cardId] || null;
    const isNew = !prev;
    const easeBonus = sumEffect(state, 'srs_ease');
    const srs = scheduleReview(prev, grade, today, easeBonus);
    state.srs[cardId] = srs;
    state.daily.counters.reviewed += 1;
    if (isNew) {
      state.daily.counters.newCards += 1;
      state.stats.newCards += 1;
    }
    state.stats.cardsReviewed += 1;
    const base = grade < 3 ? CFG.xp.reviewAgain : CFG.xp.review;
    const res = addActivity(state, {
      kind: 'review', base: base, attrs: (function () { const o = {}; o[card.cat] = 4; return o; })(),
      now: now, cardCat: card.cat
    });
    const achievements = checkAchievements(state, now);
    return { ok: true, card: card, isNew: isNew, srs: srs, xp: res.xp, levelUps: res.levelUps, achievements: achievements };
  }

  function buildReviewQueue(state, opts) {
    opts = opts || {};
    const now = opts.now;
    ensureDaily(state, now);
    const today = dayKey(now);
    const limit = clamp(Math.round(num(opts.limit, CFG.session.reviewLimit)), 1, 30);
    const due = DATA.CARDS.filter(function (c) {
      const e = state.srs[c.id];
      return e && e.due <= today;
    }).sort(function (a, b) {
      return String(state.srs[a.id].due).localeCompare(String(state.srs[b.id].due));
    });
    const fresh = DATA.CARDS.filter(function (c) { return !state.srs[c.id]; }).sort(function (a, b) {
      const la = attrLevelFromXp(state.attrs[a.cat]);
      const lb = attrLevelFromXp(state.attrs[b.cat]);
      return la - lb || a.id.localeCompare(b.id);
    });
    const queue = due.slice(0, limit);
    const freshLimit = Math.min(CFG.session.newLimit, limit);
    fresh.slice(0, freshLimit).forEach(function (c) {
      if (queue.length < limit && !queue.some(function (x) { return x.id === c.id; })) queue.push(c);
    });
    let free = false;
    if (queue.length === 0) {
      free = true;
      const rng = opts.rng || makeRng('free|' + today + '|' + state.profile.createdAt);
      shuffle(DATA.CARDS, rng).slice(0, limit).forEach(function (c) { queue.push(c); });
    }
    return {
      cardIds: queue.map(function (c) { return c.id; }),
      dueCount: due.length,
      newCount: fresh.length,
      free: free
    };
  }

  // ---------- 盲品 ----------
  function buildQuizQuestions(state, opts) {
    opts = opts || {};
    const now = opts.now;
    ensureDaily(state, now);
    const limit = clamp(Math.round(num(opts.limit, CFG.session.quizLimit)), 1, 10);
    const rng = opts.rng || makeRng('quiz|' + dayKey(now) + '|' + state.profile.createdAt + '|' + state.skills.length);
    const blindLevel = attrLevelFromXp(state.attrs.tasting);
    const targetDiff = blindLevel < 3 ? 1 : blindLevel < 7 ? 2 : 3;
    const pool = DATA.QUIZZES.map(function (q) {
      let weight = 1 + (3 - Math.abs(q.difficulty - targetDiff)) * 0.35;
      if (ATTR_IDS.indexOf(q.cat) >= 0 && attrLevelFromXp(state.attrs[q.cat]) < blindLevel) weight += 0.5;
      return { quiz: q, weight: Math.max(0.2, weight) };
    });
    const picked = [];
    while (picked.length < limit && pool.length > 0) {
      let total = 0;
      pool.forEach(function (x) { total += x.weight; });
      let r = rng() * total;
      let idx = 0;
      for (let i = 0; i < pool.length; i++) {
        r -= pool[i].weight;
        if (r <= 0) { idx = i; break; }
      }
      picked.push(pool[idx]);
      pool.splice(idx, 1);
    }
    return picked.map(function (x) {
      const q = x.quiz;
      const answerIdx = q.options.indexOf(q.answer);
      const optsList = shuffle(q.options.map(function (label, i) {
        return { label: label, correct: i === (answerIdx >= 0 ? answerIdx : 0) };
      }), rng);
      const answerIndex = optsList.findIndex(function (o) { return o.correct; });
      return {
        id: q.id, quizId: q.id, cat: q.cat, cigar: q.cigar,
        prompt: q.prompt, clues: q.clues.slice(), options: optsList.map(function (o) { return o.label; }),
        answerIndex: answerIndex, explanation: q.explanation, difficulty: q.difficulty,
        hintsUsed: 0, answered: false
      };
    });
  }

  function answerQuiz(state, question, chosenIndex, now) {
    ensureDaily(state, now);
    const correct = Number(chosenIndex) === Number(question.answerIndex);
    state.daily.counters.quizAnswered += 1;
    state.stats.quizAnswered += 1;
    if (correct) {
      state.daily.counters.quizCorrect += 1;
      state.stats.quizCorrect += 1;
      state.stats.currentQuizStreak += 1;
      state.stats.bestQuizStreak = Math.max(state.stats.bestQuizStreak, state.stats.currentQuizStreak);
    } else {
      state.stats.currentQuizStreak = 0;
    }
    let base = correct ? CFG.xp.quizCorrect : CFG.xp.quizWrong;
    if (!correct) base += sumEffect(state, 'blind_wrong_flat');
    const attrs = { tasting: correct ? 6 : 2 };
    if (ATTR_IDS.indexOf(question.cat) >= 0) attrs[question.cat] = correct ? 3 : 1;
    const res = addActivity(state, {
      kind: 'blind', base: base, attrs: attrs, now: now, quizCat: question.cat
    });
    const achievements = checkAchievements(state, now);
    return {
      correct: correct, xp: res.xp, answerIndex: question.answerIndex,
      explanation: question.explanation, cigar: question.cigar,
      levelUps: res.levelUps, achievements: achievements
    };
  }

  function finishQuizSession(state, result, now) {
    ensureDaily(state, now);
    const total = Math.max(0, Math.round(num(result && result.total, 0)));
    const correct = Math.max(0, Math.round(num(result && result.correct, 0)));
    if (total >= CFG.session.quizLimit && correct === total) {
      state.stats.perfectDrills += 1;
      const raw = addXpRaw(state, CFG.xp.perfectQuiz, 'bonus', now);
      const achievements = checkAchievements(state, now);
      return { perfect: true, xp: raw.xp, levelUps: raw.levelUps, achievements: achievements };
    }
    return { perfect: false, xp: 0, levelUps: 0, achievements: [] };
  }

  // ---------- 品鉴笔记 ----------
  function saveTastingNote(state, input, now, opts) {
    ensureDaily(state, now);
    input = input || {};
    opts = opts || {};
    const cigar = String(input.cigar || '').trim().slice(0, 80);
    if (!cigar) return { ok: false, reason: 'cigar_required' };
    const flavors = Array.from(new Set((Array.isArray(input.flavors) ? input.flavors : []).filter(function (a) {
      return DATA.AROMA_SET[a];
    }))).slice(0, 8);
    const note = {
      id: 'note_' + now.toString(36) + '_' + (state.notes.length + 1),
      ts: now,
      day: dayKey(now),
      cigar: cigar,
      brand: String(input.brand || '').trim().slice(0, 60),
      vitola: String(input.vitola || '').trim().slice(0, 40),
      wrapper: String(input.wrapper || '').trim().slice(0, 60),
      origin: String(input.origin || '').trim().slice(0, 60),
      rating: clamp(Math.round(num(input.rating, 0)), 0, 5),
      strength: clamp(Math.round(num(input.strength, 0)), 0, 5),
      body: clamp(Math.round(num(input.body, 0)), 0, 5),
      draw: clamp(Math.round(num(input.draw, 0)), 0, 5),
      burn: clamp(Math.round(num(input.burn, 0)), 0, 5),
      flavors: flavors,
      pairing: String(input.pairing || '').trim().slice(0, 120),
      notes: String(input.notes || '').trim().slice(0, 2000),
      source: opts.source === 'guided' ? 'guided' : 'manual'
    };
    state.notes.unshift(note);
    if (state.notes.length > 500) state.notes = state.notes.slice(0, 500);
    state.stats.notes += 1;
    state.daily.counters.notes += 1;
    flavors.forEach(function (a) {
      state.stats.aromaCounts[a] = (state.stats.aromaCounts[a] || 0) + 1;
    });

    const completeness = Math.min(10, flavors.length * 2) +
      (note.notes.length >= 20 ? 4 : 0) +
      (note.pairing ? 2 : 0) + (note.origin ? 2 : 0) + (note.vitola ? 2 : 0) +
      (note.strength ? 1 : 0) + (note.body ? 1 : 0);
    const attrs = { tasting: 12 };
    if (note.vitola) attrs.craft = 4;
    if (note.origin) attrs.origin = 4;
    if (note.pairing) attrs.pairing = 3;
    if (note.draw || note.burn) attrs.ritual = 3;
    const res = addActivity(state, {
      kind: 'note', base: CFG.xp.note + completeness, attrs: attrs, now: now
    });
    const achievements = checkAchievements(state, now);
    return { ok: true, note: note, xp: res.xp, levelUps: res.levelUps, achievements: achievements };
  }

  function deleteNote(state, noteId) {
    const idx = state.notes.findIndex(function (n) { return n.id === noteId; });
    if (idx < 0) return { ok: false, reason: 'not_found' };
    state.notes.splice(idx, 1);
    return { ok: true };
  }

  // ---------- 技能与成就 ----------
  function unlockSkill(state, nodeId, now) {
    ensureDaily(state, now);
    const node = DATA.SKILL_BY_ID[nodeId];
    if (!node) return { ok: false, reason: 'unknown_skill' };
    if (state.skills.indexOf(nodeId) >= 0) return { ok: false, reason: 'already_unlocked' };
    const level = levelFromXp(state.profile.xp);
    if (level < node.levelReq) return { ok: false, reason: 'level', required: node.levelReq, level: level };
    const missing = node.requires.filter(function (id) { return state.skills.indexOf(id) < 0; });
    if (missing.length) return { ok: false, reason: 'requires', missing: missing };
    if (state.profile.skillPoints < node.cost) {
      return { ok: false, reason: 'points', need: node.cost, have: state.profile.skillPoints };
    }
    state.profile.skillPoints -= node.cost;
    state.skills.push(nodeId);
    state.stats.skillsUnlocked = state.skills.length;
    state.daily.counters.skills += 1;
    const attrs = {};
    attrs[node.branch] = 5;
    const res = addActivity(state, { kind: 'skill', base: CFG.xp.skill, attrs: attrs, now: now });
    const achievements = checkAchievements(state, now);
    return { ok: true, node: node, xp: res.xp, levelUps: res.levelUps, achievements: achievements };
  }

  function conditionMet(state, cond) {
    if (!cond) return false;
    if (cond.type === 'stat') return num(state.stats[cond.key], 0) >= cond.gte;
    if (cond.type === 'level') return levelFromXp(state.profile.xp) >= cond.gte;
    if (cond.type === 'bestStreak') return num(state.profile.bestStreak, 0) >= cond.gte;
    if (cond.type === 'distinctAromas') return Object.keys(state.stats.aromaCounts || {}).length >= cond.gte;
    if (cond.type === 'skills') return state.skills.length >= cond.gte;
    if (cond.type === 'allAttrs') {
      return ATTR_IDS.every(function (id) { return attrLevelFromXp(state.attrs[id]) >= cond.gte; });
    }
    return false;
  }

  function checkAchievements(state, now) {
    const unlocked = [];
    let guard = 0;
    while (guard < 12) {
      let found = false;
      DATA.ACHIEVEMENTS.forEach(function (a) {
        if (state.achievements[a.id]) return;
        if (!conditionMet(state, a.cond)) return;
        state.achievements[a.id] = now;
        if (a.rewardSp) state.profile.skillPoints += a.rewardSp;
        addXpRaw(state, a.rewardXp || 0, 'achievement', now);
        unlocked.push(a);
        found = true;
      });
      if (!found) break;
      guard++;
    }
    return unlocked;
  }

  // ---------- 带教 ----------
  function startPlan(state, profile, now) {
    const plan = MENTOR_DATA.buildPlan(profile);
    plan.startedDay = dayKey(now);
    state.mentor.profile = plan.profile;
    state.mentor.plan = plan;
    state.mentor.session = null;
    ensureDaily(state, now);
    return plan;
  }

  function mentorOverview(state) {
    if (!state.mentor || !state.mentor.plan) {
      return { hasPlan: false, progress: { done: 0, total: MENTOR_DATA.STAGES.length, pct: 0 }, next: null, session: null };
    }
    return {
      hasPlan: true,
      profile: state.mentor.profile,
      progress: MENTOR_DATA.planProgress(state.mentor.plan),
      next: MENTOR_DATA.nextLesson(state.mentor.plan),
      session: state.mentor.session,
      lessonFocus: state.mentor.plan.focus,
      note: state.mentor.plan.note
    };
  }

  function completeLesson(state, lessonId, now, noteText) {
    ensureDaily(state, now);
    if (!state.mentor || !state.mentor.plan) return { ok: false, reason: 'no_plan' };
    const item = state.mentor.plan.lessons.filter(function (l) { return l.id === lessonId; })[0];
    if (!item) return { ok: false, reason: 'unknown_lesson' };
    if (item.doneDay) return { ok: false, reason: 'already_done' };
    const def = MENTOR_DATA.LESSON_BY_ID[lessonId];
    if (!def) return { ok: false, reason: 'unknown_lesson' };
    item.doneDay = dayKey(now);
    if (noteText) {
      item.note = String(noteText).trim().slice(0, 300);
    }
    state.stats.lessonsDone += 1;
    state.daily.counters.lessons += 1;
    const res = addActivity(state, {
      kind: 'lesson', base: def.xp, attrs: (function () { const o = {}; o[def.attr] = 8; return o; })(), now: now
    });
    const achievements = checkAchievements(state, now);
    return { ok: true, lesson: def, xp: res.xp, levelUps: res.levelUps, achievements: achievements };
  }

  function startGuided(state, now) {
    ensureDaily(state, now);
    if (state.mentor.session && !state.mentor.session.done) return { ok: true, session: state.mentor.session, resumed: true };
    state.mentor.session = MENTOR_DATA.newSession(now, state.mentor.profile);
    return { ok: true, session: state.mentor.session, resumed: false };
  }

  function guidedStage(state) {
    return MENTOR_DATA.currentStage(state.mentor && state.mentor.session);
  }

  function advanceGuided(state, now) {
    if (!state.mentor || !state.mentor.session) return { ok: false, reason: 'no_session' };
    const res = MENTOR_DATA.advance(state.mentor.session, now);
    return res;
  }

  function captureGuided(state, key, value) {
    if (!state.mentor || !state.mentor.session) return { ok: false, reason: 'no_session' };
    return MENTOR_DATA.capture(state.mentor.session, key, value);
  }

  function finishGuided(state, input, now) {
    if (!state.mentor || !state.mentor.session) return { ok: false, reason: 'no_session' };
    const session = state.mentor.session;
    const saved = saveTastingNote(state, Object.assign({}, input, { source: 'guided' }), now, { source: 'guided' });
    if (!saved.ok) return saved;
    const db = MENTOR_DATA.debrief(session, input);
    const bonus = addActivity(state, {
      kind: 'guided', base: CFG.xp.guided,
      attrs: { tasting: 8, ritual: 4, pairing: input && input.pairing ? 4 : 0 },
      now: now
    });
    state.stats.guidedSessions += 1;
    state.daily.counters.guided += 1;
    state.mentor.session = null;
    const achievements = checkAchievements(state, now);
    return {
      ok: true, note: saved.note, debrief: db,
      xp: saved.xp + bonus.xp, levelUps: saved.levelUps + bonus.levelUps,
      achievements: achievements
    };
  }

  function askMentor(state, text, now) {
    const res = MENTOR_DATA.reply(text);
    if (!res.ok) return res;
    state.mentor.asked += 1;
    state.mentor.lastAskDay = dayKey(now);
    state.mentor.history.push({
      q: String(text || '').slice(0, 200),
      a: String(res.answer || '').slice(0, 800),
      topic: String(res.topic || '').slice(0, 40),
      ts: now
    });
    if (state.mentor.history.length > 30) state.mentor.history = state.mentor.history.slice(-30);
    return res;
  }

  // ---------- 新手与导入 ----------
  function completeOnboarding(state, input, now) {
    input = input || {};
    const name = String(input.name || '').trim().slice(0, 24);
    const focus = ATTR_IDS.indexOf(input.focus) >= 0 ? input.focus : 'tasting';
    state.profile.name = name || '匿名的茄客';
    state.profile.focus = focus;
    state.profile.onboarded = true;
    state.profile.createdAt = state.profile.createdAt || now;
    state.attrs[focus] = clamp(state.attrs[focus] + 60, 0, 10000000);
    startPlan(state, input.mentor || {}, now);
    addXpRaw(state, 20, 'start', now);
    ensureDaily(state, now);
    const achievements = checkAchievements(state, now);
    return { ok: true, plan: state.mentor.plan, achievements: achievements };
  }

  function validateImport(payload, now) {
    if (!payload || typeof payload !== 'object') return { ok: false, reason: 'invalid_state' };
    if (payload.app !== 'cigar-mentor') return { ok: false, reason: 'not_cigar_mentor' };
    const version = num(payload.version, 0);
    if (version > CFG.version) return { ok: false, reason: 'newer_version' };
    if (!payload.state || typeof payload.state !== 'object') return { ok: false, reason: 'invalid_state' };
    if (payload.state.profile && typeof payload.state.profile.xp === 'number' && payload.state.profile.xp > 10000000) {
      return { ok: false, reason: 'invalid_state' };
    }
    const state = normalizeState(payload.state, now);
    return { ok: true, state: state };
  }

  function exportPayload(state, now) {
    return {
      app: 'cigar-mentor',
      version: CFG.version,
      exportedAt: new Date(now).toISOString(),
      state: state
    };
  }

  // ---------- 汇总 ----------
  function xpSeries(state, now, days) {
    const n = clamp(Math.round(num(days, 14)), 1, 60);
    const today = dayKey(now);
    const out = [];
    for (let i = n - 1; i >= 0; i--) {
      const day = addDays(today, -i);
      out.push({ day: day, xp: num(state.stats.xpByDay[day], 0) });
    }
    return out;
  }

  function overview(state, now) {
    const today = dayKey(now);
    const due = DATA.CARDS.filter(function (c) {
      const e = state.srs[c.id];
      return e && e.due <= today;
    }).length;
    const fresh = DATA.CARDS.filter(function (c) { return !state.srs[c.id]; }).length;
    const accuracy = state.stats.quizAnswered > 0
      ? Math.round(state.stats.quizCorrect / state.stats.quizAnswered * 100) : 0;
    const quests = (state.daily.quests || []).map(function (q) {
      return { quest: q, progress: questProgress(state, q), done: questDone(state, q) };
    });
    return {
      level: levelInfo(state.profile.xp),
      attrs: ATTRS.map(function (a) {
        const info = attrInfo(state.attrs[a.id]);
        return { id: a.id, name: a.name, glyph: a.glyph, desc: a.desc, xp: state.attrs[a.id], level: info.level, pct: info.pct, info: info };
      }),
      dueCount: due,
      newCount: fresh,
      totalCards: DATA.CARDS.length,
      notes: state.notes.length,
      accuracy: accuracy,
      todayXp: num(state.stats.xpByDay[today], 0),
      series: xpSeries(state, now, 14),
      quests: quests,
      title: activeTitle(state),
      rank: rankForLevel(levelFromXp(state.profile.xp)),
      mentor: mentorOverview(state),
      lessonsDone: state.stats.lessonsDone,
      guidedSessions: state.stats.guidedSessions,
      mentorAsks: state.mentor ? state.mentor.asked : 0
    };
  }

  function tipOfDay(now) {
    const today = dayKey(now);
    const idx = hashString(today) % DATA.TIPS.length;
    return DATA.TIPS[idx];
  }

  return {
    // constants / helpers
    CFG: CFG,
    ATTRS: ATTRS,
    ATTR_IDS: ATTR_IDS,
    MAX_LEVEL: MAX_LEVEL,
    dayKey: dayKey,
    addDays: addDays,
    dayDiff: dayDiff,
    makeRng: makeRng,
    hashString: hashString,
    clamp: clamp,
    // level
    xpForLevel: xpForLevel,
    levelFromXp: levelFromXp,
    levelInfo: levelInfo,
    rankForLevel: rankForLevel,
    attrInfo: attrInfo,
    attrLevelFromXp: attrLevelFromXp,
    // state
    createInitialState: createInitialState,
    normalizeState: normalizeState,
    migrate: normalizeState,
    ensureDaily: ensureDaily,
    generateQuests: generateQuests,
    questProgress: questProgress,
    questDone: questDone,
    claimQuest: claimQuest,
    // xp
    addXpRaw: addXpRaw,
    addActivity: addActivity,
    xpMultiplier: xpMultiplier,
    // skills / achievements
    effectList: effectList,
    extraHints: extraHints,
    extraQuestSlots: extraQuestSlots,
    hasUnlock: hasUnlock,
    activeTitle: activeTitle,
    unlockSkill: unlockSkill,
    checkAchievements: checkAchievements,
    conditionMet: conditionMet,
    // srs
    scheduleReview: scheduleReview,
    reviewCard: reviewCard,
    buildReviewQueue: buildReviewQueue,
    // quiz
    buildQuizQuestions: buildQuizQuestions,
    answerQuiz: answerQuiz,
    finishQuizSession: finishQuizSession,
    // notes
    saveTastingNote: saveTastingNote,
    deleteNote: deleteNote,
    // mentor
    startPlan: startPlan,
    mentorOverview: mentorOverview,
    completeLesson: completeLesson,
    startGuided: startGuided,
    guidedStage: guidedStage,
    advanceGuided: advanceGuided,
    captureGuided: captureGuided,
    finishGuided: finishGuided,
    askMentor: askMentor,
    // onboarding / import
    completeOnboarding: completeOnboarding,
    validateImport: validateImport,
    exportPayload: exportPayload,
    // summaries
    xpSeries: xpSeries,
    overview: overview,
    tipOfDay: tipOfDay,
    allCardsSeen: allCardsSeen
  };
});

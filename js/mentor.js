/* 茄塾 · 带教逻辑层（纯函数）
 * 规则：不碰 DOM / localStorage / Date.now / Math.random。
 * 负责：课程计划、带教实战状态机、问答意图匹配、复盘建议。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else {
    root.CM = root.CM || {};
    root.CM.Mentor = factory(root.CM.Data);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (DATA) {
  'use strict';

  const CURRICULUM = DATA.CURRICULUM;
  const STAGES = DATA.GUIDED_STAGES;
  const KB = DATA.MENTOR_KB;
  const REFS = DATA.REFERENCE_CIGARS;
  const LESSON_BY_ID = {};
  CURRICULUM.forEach(function (l) { LESSON_BY_ID[l.id] = l; });

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function num(v, fb) { var n = Number(v); return Number.isFinite(n) ? n : fb; }

  /* ---------- 课程计划 ---------- */
  function normalizeProfile(input) {
    input = input || {};
    var experience = ['first', 'some', 'regular'].indexOf(input.experience) >= 0 ? input.experience : 'first';
    var goal = ['taste', 'care', 'pair', 'teach'].indexOf(input.goal) >= 0 ? input.goal : 'taste';
    var time = ['20', '40', '60'].indexOf(String(input.time)) >= 0 ? String(input.time) : '40';
    var strength = ['mild', 'medium', 'full'].indexOf(input.strength) >= 0 ? input.strength : 'mild';
    return { experience: experience, goal: goal, time: time, strength: strength };
  }

  function goalAttrs(goal) {
    if (goal === 'care') return ['care', 'craft'];
    if (goal === 'pair') return ['pairing', 'tasting'];
    if (goal === 'teach') return ['ritual', 'tasting'];
    return ['tasting', 'origin'];
  }

  function buildPlan(profile) {
    var p = normalizeProfile(profile);
    var focus = goalAttrs(p.goal);
    var lessons = CURRICULUM.map(function (l, i) {
      return {
        id: l.id, week: l.week, idx: l.idx, title: l.title,
        minutes: l.minutes, attr: l.attr, xp: l.xp,
        focus: focus.indexOf(l.attr) >= 0,
        doneDay: null, order: i
      };
    });
    return {
      profile: p,
      startedDay: null,
      lessons: lessons,
      focus: focus,
      note: p.experience === 'first'
        ? '从零开始：先建立好印象，再谈复杂度。'
        : p.experience === 'some'
          ? '你抽过几支：重点补结构与语言。'
          : '你常抽但说不清：把感觉拆成可复用的线索。'
    };
  }

  function nextLesson(planLike) {
    var lessons = planLike && planLike.lessons ? planLike.lessons : [];
    for (var i = 0; i < lessons.length; i++) {
      if (!lessons[i].doneDay) {
        var def = LESSON_BY_ID[lessons[i].id];
        return def ? Object.assign({}, def, lessons[i], { def: def }) : null;
      }
    }
    return null;
  }

  function lessonDone(planLike, lessonId) {
    var lessons = planLike && planLike.lessons ? planLike.lessons : [];
    return lessons.some(function (l) { return l.id === lessonId && !!l.doneDay; });
  }

  function planProgress(planLike) {
    var lessons = planLike && planLike.lessons ? planLike.lessons : [];
    var done = lessons.filter(function (l) { return !!l.doneDay; }).length;
    return { done: done, total: lessons.length, pct: lessons.length ? Math.round(done / lessons.length * 100) : 0 };
  }

  /* ---------- 带教实战 ---------- */
  function newSession(now, profile) {
    return {
      id: 'gs_' + Number(now || 0).toString(36),
      startedAt: Number(now) || 0,
      stageIdx: 0,
      captures: { flavors: [], strength: 0, body: 0, draw: 0, burn: 0 },
      stageLog: [],
      done: false
    };
  }

  function currentStage(session) {
    if (!session || session.done) return null;
    return STAGES[clamp(session.stageIdx, 0, STAGES.length - 1)] || null;
  }

  function advance(session, now) {
    if (!session || session.done) return { ok: false, reason: 'done' };
    session.stageLog.push({ stage: STAGES[session.stageIdx].id, at: Number(now) || 0 });
    if (session.stageIdx >= STAGES.length - 1) {
      session.done = true;
      return { ok: true, done: true, stage: null };
    }
    session.stageIdx += 1;
    return { ok: true, done: false, stage: STAGES[session.stageIdx] };
  }

  function capture(session, key, value) {
    if (!session) return { ok: false, reason: 'no_session' };
    if (key === 'flavors' && Array.isArray(value)) {
      var seen = {};
      session.captures.flavors = value.filter(function (v) {
        if (!DATA.AROMA_SET[v] || seen[v]) return false;
        seen[v] = true;
        return true;
      }).slice(0, 5);
      return { ok: true, value: session.captures.flavors };
    }
    if (['strength', 'body', 'draw', 'burn'].indexOf(key) >= 0) {
      session.captures[key] = clamp(Math.round(num(value, 0)), 0, 5);
      return { ok: true, value: session.captures[key] };
    }
    return { ok: false, reason: 'unknown_key' };
  }

  function recommend(note) {
    var flavors = Array.isArray(note && note.flavors) ? note.flavors : [];
    var strength = clamp(num(note && note.strength, 3), 1, 5);
    var body = clamp(num(note && note.body, 3), 1, 5);
    return REFS.map(function (r) {
      var overlap = flavors.filter(function (f) { return r.flavors.indexOf(f) >= 0; }).length;
      var score = overlap * 2 + (5 - Math.abs(strength - r.strength)) + (5 - Math.abs(body - r.body)) * 0.5;
      return { ref: r, score: score, overlap: overlap };
    }).sort(function (a, b) { return b.score - a.score; }).slice(0, 2).map(function (x) {
      return { id: x.ref.id, name: x.ref.name, origin: x.ref.origin, note: x.ref.note, overlap: x.overlap };
    });
  }

  function debrief(session, note) {
    note = note || {};
    var c = (session && session.captures) || {};
    var strength = clamp(Math.round(num(note.strength, c.strength || 0)), 0, 5);
    var body = clamp(Math.round(num(note.body, c.body || 0)), 0, 5);
    var draw = clamp(Math.round(num(note.draw, c.draw || 0)), 0, 5);
    var burn = clamp(Math.round(num(note.burn, c.burn || 0)), 0, 5);
    var flavors = Array.isArray(note.flavors) && note.flavors.length ? note.flavors : (c.flavors || []);
    var findings = [];

    if (draw > 0 && draw <= 2) findings.push('抽吸偏紧：下次先冷抽确认，剪口可再补 1mm；也可能是湿度偏高。');
    if (draw === 5) findings.push('抽吸偏松：可能剪多了或卷制松，抽的时候要更轻，避免过热。');
    if (burn > 0 && burn <= 2) findings.push('燃烧不稳：先检查点火是否均匀、环境是否有风，再考虑湿度。');
    if (strength >= 5) findings.push('强度到顶：下次把节奏放慢到 60 秒一口，或换一支中等的；头晕就停。');
    if (strength === 0 || body === 0) findings.push('强度/酒体还没打分：这两个维度分开记，比“浓不浓”更有用。');
    if (flavors.length === 0) findings.push('没抓到香气：下次先在大类里选一个（木质/香料/烘焙/皮革泥土），再找具体词。');
    if (findings.length === 0) findings.push('这轮完成得不错：至少记录了一个香气、一个结构分，下次只改一个变量。');

    var summary = '你记录了 ' + (flavors.length ? flavors.join('、') : '（暂无香气）') +
      '；强度 ' + (strength || '—') + '/5，酒体 ' + (body || '—') + '/5，抽吸 ' + (draw || '—') + '/5，燃烧 ' + (burn || '—') + '/5。';

    return {
      summary: summary,
      findings: findings.slice(0, 3),
      refs: recommend({ flavors: flavors, strength: strength || 3, body: body || 3 }),
      nextStep: flavors.length ? '下次带教实战只换一个变量：换一支相近风格的茄，或换一杯配饮，看看哪个词会变。' : '下次带教实战先完成“前段两个词”的任务，再谈中后段。'
    };
  }

  /* ---------- 问答 ---------- */
  function normalizeText(text) {
    return String(text || '').toLowerCase().replace(/[\s，。！？、；：""''?!.,;:()（）\[\]【】]/g, '');
  }

  function scoreEntry(entry, text) {
    var score = 0;
    entry.keywords.forEach(function (k) {
      var key = normalizeText(k);
      if (!key) return;
      if (text.indexOf(key) >= 0) score += Math.min(4, 1 + key.length * 0.35);
    });
    if (text.indexOf(normalizeText(entry.topic)) >= 0) score += 2;
    return score;
  }

  function match(text, limit) {
    var q = normalizeText(text);
    limit = limit || 3;
    if (!q) return [];
    return KB.map(function (e) {
      return { entry: e, score: scoreEntry(e, q) };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score; })
      .slice(0, limit);
  }

  function urgentGuard(text) {
    var q = normalizeText(text);
    var urgent = ['胸痛', '呼吸困难', '喘不上气', '晕厥', '昏倒', '抽搐', '心跳很快', '心悸不止'];
    return urgent.some(function (w) { return q.indexOf(w) >= 0; });
  }

  function reply(text) {
    var q = normalizeText(text);
    if (!q) {
      return { ok: false, reason: 'empty', answer: '写一句你想问的，比如“第一支怎么选？”' };
    }
    if (urgentGuard(text)) {
      return {
        ok: true, guard: 'urgent', topic: '立即就医',
        answer: '你描述的症状需要优先就医，不要继续抽。请立即停止、坐下、寻求身边人帮助；若胸痛、呼吸困难、晕厥或持续心悸，请拨打急救电话或去急诊。这里只是教学助手，不能替代医生。',
        cite: '应用免责声明', suggestions: []
      };
    }
    var hits = match(text, 3);
    if (!hits.length) {
      return {
        ok: true, fallback: true, topic: '还没听懂',
        answer: '我还没对上你的问题。可以换个说法，或从下面的常见问题里选一个：第一支怎么选、湿度多少、霉还是霜、为什么发苦、配什么喝。',
        cite: '', suggestions: ['kb-first', 'kb-humidity', 'kb-mold', 'kb-bitter', 'kb-pairing'].map(function (id) {
          var e = KB.filter(function (x) { return x.id === id; })[0];
          return e ? { id: e.id, topic: e.topic } : null;
        }).filter(Boolean)
      };
    }
    var best = hits[0].entry;
    var suggestions = best.next.map(function (id) {
      var e = KB.filter(function (x) { return x.id === id; })[0];
      return e ? { id: e.id, topic: e.topic } : null;
    }).filter(Boolean);
    return {
      ok: true, topic: best.topic, entryId: best.id,
      answer: best.a, cite: best.cite, suggestions: suggestions,
      matchScore: Math.round(hits[0].score * 10) / 10
    };
  }

  function entryById(id) {
    return KB.filter(function (e) { return e.id === id; })[0] || null;
  }

  function stageCount() { return STAGES.length; }

  return {
    STAGES: STAGES,
    KB: KB,
    LESSON_BY_ID: LESSON_BY_ID,
    normalizeProfile: normalizeProfile,
    buildPlan: buildPlan,
    nextLesson: nextLesson,
    lessonDone: lessonDone,
    planProgress: planProgress,
    newSession: newSession,
    currentStage: currentStage,
    advance: advance,
    capture: capture,
    debrief: debrief,
    recommend: recommend,
    reply: reply,
    match: match,
    entryById: entryById,
    stageCount: stageCount
  };
});

/* 茄塾 · 装配层（状态 + 存储 + 路由 + 计时 + 传感器，唯一有副作用的一层） */
(function (root) {
  'use strict';
  var D = root.CM.Data, E = root.CM.Engine, M = root.CM.Mentor, UI = root.CM.UI;
  var KEY = D.CONFIG.storageKey;
  var $screen = document.getElementById('screen');
  var $toast = document.getElementById('toast');
  var clockIv = null;
  var toastTimer = null;
  var samples = [];
  var lastTilt = 0;

  var store = {
    get: function (k, fb) {
      try {
        var v = root.localStorage.getItem(k);
        return v == null ? fb : JSON.parse(v);
      } catch (e) { return fb; }
    },
    set: function (k, v) {
      try { root.localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 存储不可用不致命 */ }
    },
    remove: function (k) {
      try { root.localStorage.removeItem(k); } catch (e) { /* noop */ }
    }
  };

  var now = Date.now();
  var game = E.normalizeState(store.get(KEY, null), now);
  var app = {
    game: game,
    now: now,
    tab: 'today',
    watch: /[?&]watch=1/.test(root.location.search),
    onboard: { name: '', focus: 'tasting', experience: 'first', goal: 'taste', time: '40', strength: 'mild' },
    mentorTab: 'plan',
    lessonId: null,
    trainTab: 'review',
    libCat: 'all',
    libOpen: null,
    review: { started: false, ids: [], idx: 0, flipped: false, done: false, correct: 0 },
    quiz: { started: false, qs: [], idx: 0, chosen: null, answered: false, correct: 0, done: false, result: null, lastCorrect: false },
    noteView: 'list',
    noteOpen: null,
    noteDraft: null,
    noteSource: 'manual',
    debrief: null,
    askSugs: [],
    toast: null
  };

  function save() { store.set(KEY, app.game); }
  function refresh() {
    app.now = Date.now();
    E.ensureDaily(app.game, app.now);
    app.ov = E.overview(app.game, app.now);
    render();
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function achNames(res) {
    return (res && res.achievements || []).map(function (a) { return '「' + a.name + '」'; }).join('');
  }
  function withAch(base, res) {
    var a = achNames(res);
    return a ? base + ' · ' + a : base;
  }

  function toast(msg, kind) {
    if (!msg) return;
    $toast.textContent = msg;
    $toast.className = 'show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { $toast.className = ''; }, 3200);
  }

  function render() {
    var html;
    if (!app.game.profile.onboarded) {
      html = UI.onboarding(app);
      document.body.classList.add('onb');
    } else {
      document.body.classList.remove('onb');
      if (app.watch) html = UI.watch(app);
      else if (app.tab === 'mentor') html = app.lessonId ? UI.lessonDetail(app) : UI.mentor(app);
      else if (app.tab === 'train') html = UI.train(app);
      else if (app.tab === 'notes') html = UI.notes(app);
      else if (app.tab === 'grow') html = UI.grow(app);
      else html = UI.today(app);
    }
    $screen.innerHTML = html;

    document.body.classList.toggle('watch-mode', !!app.watch && app.game.profile.onboarded);
    var chip = document.getElementById('lv-chip');
    if (chip) {
      var lv = app.ov ? app.ov.level.level : 1;
      chip.textContent = 'Lv ' + lv;
      chip.style.display = app.game.profile.onboarded && !app.watch ? '' : 'none';
    }
    var sub = document.getElementById('topbar-sub');
    if (sub) {
      var labels = { today: '今日', mentor: '带教', train: '训练', notes: '笔记', grow: '成长' };
      sub.textContent = app.watch ? '手表模式' : (labels[app.tab] || '');
    }
    document.querySelectorAll('#nav [data-tab]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-tab') === app.tab);
    });
    ensureClock();
  }

  function ensureClock() {
    var session = app.game.mentor && app.game.mentor.session;
    var el = document.getElementById('gs-clock');
    if (!session || !el || app.debrief) {
      if (clockIv) { clearInterval(clockIv); clockIv = null; }
      return;
    }
    function paint() {
      var e2 = document.getElementById('gs-clock');
      if (!e2 || !app.game.mentor.session) {
        if (clockIv) { clearInterval(clockIv); clockIv = null; }
        return;
      }
      var t = Math.max(0, Math.floor((Date.now() - app.game.mentor.session.startedAt) / 1000));
      e2.textContent = pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
    }
    paint();
    if (!clockIv) clockIv = setInterval(paint, 1000);
  }

  function radioVal(name, fb) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fb;
  }

  function finishOnboarding() {
    var nameEl = document.getElementById('onb-name');
    var name = nameEl ? nameEl.value : '';
    var res = E.completeOnboarding(app.game, {
      name: name,
      focus: radioVal('focus', 'tasting'),
      mentor: {
        experience: radioVal('experience', 'first'),
        goal: radioVal('goal', 'taste'),
        time: radioVal('time', '40'),
        strength: radioVal('strength', 'mild')
      }
    }, app.now);
    if (!res.ok) { toast('建档失败，请重试'); return; }
    app.tab = 'today';
    app.mentorTab = 'plan';
    save();
    refresh();
    toast('开学了：12 节带教课已排好');
  }

  /* ---------- 复习 ---------- */
  function startReview() {
    var q = E.buildReviewQueue(app.game, { now: app.now });
    app.review = { started: true, ids: q.cardIds, idx: 0, flipped: false, done: false, correct: 0 };
    render();
  }
  function gradeReview(grade) {
    var r = app.review;
    if (r.done || !r.flipped) return;
    var id = r.ids[r.idx];
    var res = E.reviewCard(app.game, id, grade, app.now);
    if (!res.ok) { toast('复习失败'); return; }
    if (grade >= 3) r.correct += 1;
    save();
    var ach = achNames(res);
    if (ach) toast('复习完成 · ' + ach);
    r.idx += 1;
    r.flipped = false;
    if (r.idx >= r.ids.length) r.done = true;
    refresh();
  }

  /* ---------- 盲品 ---------- */
  function startQuiz() {
    var qs = E.buildQuizQuestions(app.game, { now: app.now, limit: D.CONFIG.session.quizLimit });
    app.quiz = { started: true, qs: qs, idx: 0, chosen: null, answered: false, correct: 0, done: false, result: null, lastCorrect: false };
    render();
  }
  function chooseQuiz(i) {
    var q = app.quiz;
    if (!q.started || q.done || q.answered) return;
    var res = E.answerQuiz(app.game, q.qs[q.idx], i, app.now);
    q.chosen = i;
    q.answered = true;
    q.lastCorrect = res.correct;
    if (res.correct) q.correct += 1;
    save();
    var ach = achNames(res);
    if (ach) toast('成就解锁 · ' + ach);
    refresh();
  }
  function nextQuiz() {
    var q = app.quiz;
    if (!q.answered) return;
    if (q.idx >= q.qs.length - 1) {
      var fin = E.finishQuizSession(app.game, { total: q.qs.length, correct: q.correct }, app.now);
      q.result = fin;
      q.done = true;
      save();
      var ach = achNames(fin);
      refresh();
      if (ach) toast('成就解锁 · ' + ach);
      return;
    }
    q.idx += 1;
    q.chosen = null;
    q.answered = false;
    q.lastCorrect = false;
    render();
  }

  /* ---------- 带教 ---------- */
  function guideNext() {
    if (!app.game.mentor.session) return;
    var res = E.advanceGuided(app.game, app.now);
    if (!res.ok) return;
    save();
    refresh();
  }
  function openLesson(id) {
    app.lessonId = id;
    app.tab = 'mentor';
    app.mentorTab = 'plan';
    app.watch = false;
    render();
  }

  /* ---------- 笔记 ---------- */
  function readNoteInput() {
    function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
    var flavors = Array.prototype.map.call(document.querySelectorAll('.chip.on[data-note-flavor]'), function (e) {
      return e.getAttribute('data-note-flavor');
    });
    var scores = {};
    Array.prototype.forEach.call(document.querySelectorAll('.chip.on[data-note-score]'), function (e) {
      scores[e.getAttribute('data-note-score')] = Number(e.getAttribute('data-v'));
    });
    return {
      cigar: val('nf-cigar').trim(),
      brand: val('nf-brand').trim(),
      vitola: val('nf-vitola').trim(),
      wrapper: val('nf-wrapper').trim(),
      origin: val('nf-origin').trim(),
      pairing: val('nf-pairing').trim(),
      rating: scores.rating || 0,
      strength: scores.strength || 0,
      body: scores.body || 0,
      draw: scores.draw || 0,
      burn: scores.burn || 0,
      flavors: flavors,
      notes: val('nf-notes').trim()
    };
  }

  function submitNote(guided) {
    var input = readNoteInput();
    if (!input.cigar) { toast('先填雪茄名'); return; }
    if (guided) {
      var res = E.finishGuided(app.game, input, app.now);
      if (!res.ok) {
        toast(res.reason === 'cigar_required' ? '先填雪茄名' : '保存失败：' + res.reason);
        return;
      }
      app.debrief = res.debrief;
      app.noteDraft = null;
      save();
      refresh();
      toast('+ ' + res.xp + ' XP · 已存笔记');
      return;
    }
    var saved = E.saveTastingNote(app.game, input, app.now);
    if (!saved.ok) { toast('保存失败：' + saved.reason); return; }
    app.noteView = 'list';
    app.noteDraft = null;
    app.tab = 'notes';
    save();
    refresh();
    toast('+ ' + saved.xp + ' XP · 笔记已保存');
  }

  /* ---------- 数据 ---------- */
  function exportPayload() {
    return JSON.stringify(E.exportPayload(app.game, app.now), null, 2);
  }
  function exportDownload() {
    var text = exportPayload();
    try {
      var blob = new Blob([text], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cigar-mentor-' + E.dayKey(app.now) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
      toast('已导出 JSON 存档');
    } catch (e) {
      copyText(text);
    }
  }
  function copyText(text) {
    if (root.navigator.clipboard && root.navigator.clipboard.writeText) {
      root.navigator.clipboard.writeText(text).then(function () { toast('存档已复制到剪贴板'); },
        function () { fallbackCopy(text); });
    } else fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('存档已复制'); }
    catch (e) { toast('复制失败，请手动选择文本'); }
    ta.remove();
  }
  function importPayload() {
    var ta = document.getElementById('import-json');
    if (!ta || !ta.value.trim()) { toast('先粘贴存档 JSON'); return; }
    var parsed;
    try { parsed = JSON.parse(ta.value); }
    catch (e) { toast('JSON 格式不对'); return; }
    var v = E.validateImport(parsed, app.now);
    if (!v.ok) {
      var reasons = { not_cigar_mentor: '这不是茄塾的存档', newer_version: '存档版本比当前应用新', invalid_state: '存档结构不完整' };
      toast(reasons[v.reason] || '导入失败');
      return;
    }
    app.game = v.state;
    app.tab = 'today';
    app.mentorTab = 'plan';
    app.lessonId = null;
    save();
    refresh();
    toast('存档已导入');
  }

  /* ---------- 问答 ---------- */
  function doAsk(text) {
    text = String(text || '').trim();
    if (!text) return;
    var res = E.askMentor(app.game, text, app.now);
    if (!res.ok) { toast(res.answer || '再写具体一点'); return; }
    app.askSugs = res.suggestions || [];
    save();
    refresh();
    var input = document.getElementById('ask-input');
    if (input) { input.value = ''; input.focus(); }
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (!el || !el.name) return;
    if (['focus', 'experience', 'goal', 'time', 'strength'].indexOf(el.name) >= 0) {
      var group = el.closest('.opts');
      if (group) {
        group.querySelectorAll('.opt').forEach(function (l) {
          l.classList.toggle('on', l.contains(el));
        });
      }
      if (el.name !== 'focus') app.onboard[el.name] = el.value;
      else app.onboard.focus = el.value;
    }
  });

  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'onb-name') app.onboard.name = ev.target.value;
  });

  document.addEventListener('submit', function (ev) {
    var form = ev.target;
    if (!form || !form.id) return;
    if (form.id === 'ask-form') {
      ev.preventDefault();
      var input = document.getElementById('ask-input');
      doAsk(input ? input.value : '');
    } else if (form.id === 'manual-note-form' || form.id === 'guided-note-form') {
      ev.preventDefault();
      submitNote(form.id === 'guided-note-form');
    }
  });

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-onboard-submit],[data-tab],[data-goto],[data-train],[data-mentor-tab],' +
      '[data-lesson-open],[data-lesson-complete],[data-claim],[data-guide-start],[data-guide-next],[data-guide-exit],[data-guide-restart],' +
      '[data-flavor],[data-gs-strength],[data-review-start],[data-flip],[data-grade],[data-quiz-start],[data-choice],[data-quiz-next],' +
      '[data-libcat],[data-lib-open],[data-note-new],[data-note-open],[data-back-notes],[data-delete-note],[data-note-flavor],[data-note-score],' +
      '[data-skill],[data-export],[data-copy],[data-import],[data-reset],[data-ask-sug]');
    if (!el) return;

    if (el.hasAttribute('data-onboard-submit')) {
      finishOnboarding();
    } else if (el.hasAttribute('data-tab')) {
      app.tab = el.getAttribute('data-tab');
      app.lessonId = null;
      app.noteView = 'list';
      app.noteOpen = null;
      app.watch = false;
      render();
    } else if (el.hasAttribute('data-goto')) {
      app.tab = el.getAttribute('data-goto');
      app.lessonId = null;
      app.noteView = 'list';
      app.noteOpen = null;
      app.watch = false;
      if (app.tab === 'notes') app.noteView = 'list';
      if (el.hasAttribute('data-train')) app.trainTab = el.getAttribute('data-train');
      render();
    } else if (el.hasAttribute('data-train')) {
      app.trainTab = el.getAttribute('data-train');
      app.tab = 'train';
      render();
    } else if (el.hasAttribute('data-mentor-tab')) {
      app.mentorTab = el.getAttribute('data-mentor-tab');
      app.lessonId = null;
      app.tab = 'mentor';
      render();
    } else if (el.hasAttribute('data-lesson-open')) {
      openLesson(el.getAttribute('data-lesson-open'));
    } else if (el.hasAttribute('data-lesson-complete')) {
      var noteEl = document.getElementById('lesson-note');
      var res = E.completeLesson(app.game, el.getAttribute('data-lesson-complete'), app.now, noteEl ? noteEl.value : '');
      if (!res.ok) { toast(res.reason === 'already_done' ? '这一课已完成' : '完成失败'); return; }
      save();
      app.lessonId = null;
      refresh();
      toast(withAch('+' + res.xp + ' XP · 完成「' + res.lesson.title + '」', res));
    } else if (el.hasAttribute('data-claim')) {
      var c = E.claimQuest(app.game, el.getAttribute('data-claim'), app.now);
      if (!c.ok) { toast(c.reason === 'incomplete' ? '还没完成' : '领取失败'); return; }
      save();
      refresh();
      toast('+' + c.xp + ' XP · 任务已领取');
    } else if (el.hasAttribute('data-guide-start')) {
      var gs = E.startGuided(app.game, app.now);
      if (gs.ok) {
        app.mentorTab = 'drill';
        app.debrief = null;
        app.noteDraft = null;
        app.tab = 'mentor';
        requestSensors();
        save();
        refresh();
      }
    } else if (el.hasAttribute('data-guide-next')) {
      guideNext();
    } else if (el.hasAttribute('data-guide-exit')) {
      app.mentorTab = 'plan';
      app.debrief = null;
      render();
    } else if (el.hasAttribute('data-guide-restart')) {
      app.debrief = null;
      E.startGuided(app.game, app.now);
      app.mentorTab = 'drill';
      requestSensors();
      save();
      refresh();
    } else if (el.hasAttribute('data-flavor')) {
      var f = el.getAttribute('data-flavor');
      el.classList.toggle('on');
      E.captureGuided(app.game, 'flavors', Array.prototype.map.call(document.querySelectorAll('.chip.on[data-flavor]'), function (x) {
        return x.getAttribute('data-flavor');
      }));
    } else if (el.hasAttribute('data-gs-strength')) {
      var n = Number(el.getAttribute('data-gs-strength'));
      el.parentNode.querySelectorAll('.chip').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
      E.captureGuided(app.game, 'strength', n);
    } else if (el.hasAttribute('data-review-start')) {
      startReview();
    } else if (el.hasAttribute('data-flip')) {
      app.review.flipped = true;
      render();
    } else if (el.hasAttribute('data-grade')) {
      gradeReview(Number(el.getAttribute('data-grade')));
    } else if (el.hasAttribute('data-quiz-start')) {
      startQuiz();
    } else if (el.hasAttribute('data-choice')) {
      chooseQuiz(Number(el.getAttribute('data-choice')));
    } else if (el.hasAttribute('data-quiz-next')) {
      nextQuiz();
    } else if (el.hasAttribute('data-libcat')) {
      app.libCat = el.getAttribute('data-libcat');
      render();
    } else if (el.hasAttribute('data-lib-open')) {
      var id = el.getAttribute('data-lib-open');
      app.libOpen = app.libOpen === id ? null : id;
      render();
    } else if (el.hasAttribute('data-note-new')) {
      app.tab = 'notes';
      app.noteView = 'form';
      app.noteSource = 'manual';
      app.noteDraft = { flavors: [] };
      render();
    } else if (el.hasAttribute('data-note-open')) {
      app.noteOpen = el.getAttribute('data-note-open');
      app.noteView = 'list';
      render();
    } else if (el.hasAttribute('data-back-notes')) {
      app.noteView = 'list';
      app.noteOpen = null;
      render();
    } else if (el.hasAttribute('data-delete-note')) {
      if (!root.confirm('删除这篇笔记？此操作不可撤销。')) return;
      var del = E.deleteNote(app.game, el.getAttribute('data-delete-note'));
      if (!del.ok) { toast('删除失败'); return; }
      app.noteOpen = null;
      save();
      refresh();
      toast('笔记已删除');
    } else if (el.hasAttribute('data-note-flavor')) {
      el.classList.toggle('on');
    } else if (el.hasAttribute('data-note-score')) {
      var key = el.getAttribute('data-note-score');
      var row = el.closest('.score-row');
      if (row) row.querySelectorAll('.chip[data-note-score="' + key + '"]').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
    } else if (el.hasAttribute('data-skill')) {
      var sk = E.unlockSkill(app.game, el.getAttribute('data-skill'), app.now);
      if (!sk.ok) {
        var reasons = { level: '等级不足', points: '技能点不足', requires: '前置未解锁', already_unlocked: '已解锁' };
        toast(reasons[sk.reason] || '解锁失败');
        return;
      }
      save();
      refresh();
      toast(withAch('解锁「' + sk.node.name + '」', sk));
    } else if (el.hasAttribute('data-export')) {
      exportDownload();
    } else if (el.hasAttribute('data-copy')) {
      copyText(exportPayload());
    } else if (el.hasAttribute('data-import')) {
      importPayload();
    } else if (el.hasAttribute('data-reset')) {
      if (!root.confirm('清空本机存档？建议先导出备份。')) return;
      store.remove(KEY);
      app.game = E.createInitialState({ now: Date.now() });
      app.tab = 'today';
      app.mentorTab = 'plan';
      app.lessonId = null;
      app.debrief = null;
      refresh();
      toast('存档已清空');
    } else if (el.hasAttribute('data-ask-sug')) {
      doAsk(el.getAttribute('data-ask-sug'));
    }
  });

  /* ---------- 传感器 ---------- */
  function modalOpen() { return false; }

  function onOrientation(e) {
    var g = e.gamma;
    if (typeof g !== 'number' || typeof e.beta !== 'number') return; // 桌面幽灵事件守卫
    if (!app.game.profile.onboarded || app.tab !== 'mentor' || app.mentorTab !== 'drill' || !app.game.mentor.session || app.debrief) return;
    var t = Date.now();
    if (t - lastTilt < 900) return;
    if (g > 22) { lastTilt = t; guideNext(); }
  }

  function countPeaks(list) {
    var n = 0, last = 0;
    list.forEach(function (s) {
      if (s.m > 20 && s.t - last > 260) { n += 1; last = s.t; }
    });
    return n;
  }

  function onMotion(e) {
    var a = e.accelerationIncludingGravity || e.acceleration;
    if (!a) return;
    var x = a.x, y = a.y, z = a.z;
    if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return;
    var m = Math.sqrt(x * x + y * y + z * z);
    var t = Date.now();
    samples.push({ t: t, m: m });
    while (samples.length && t - samples[0].t > 2500) samples.shift();
    if (!app.game.profile.onboarded) return;
    if (app.tab === 'mentor' && app.mentorTab === 'drill' && app.game.mentor.session && !app.debrief) {
      if (countPeaks(samples) >= 3) {
        samples = [];
        guideNext();
      }
    }
  }

  function requestSensors() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(function () {});
      }
      if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        DeviceMotionEvent.requestPermission().catch(function () {});
      }
    } catch (e) { /* 桌面无此 API */ }
  }

  root.addEventListener('devicemotion', onMotion);
  root.addEventListener('deviceorientation', onOrientation);

  /* ---------- PWA ---------- */
  var nativeApp = !!(root.Capacitor && root.Capacitor.isNativePlatform && root.Capacitor.isNativePlatform());
  if (!nativeApp && 'serviceWorker' in root.navigator && /^https?:$/.test(root.location.protocol)) {
    root.addEventListener('load', function () {
      root.navigator.serviceWorker.register('./sw.js').catch(function () { /* 离线缓存失败不致命 */ });
    });
  }

  refresh();
})(typeof globalThis !== 'undefined' ? globalThis : this);

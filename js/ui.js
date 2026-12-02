/* 茄塾 · 渲染层（纯 HTML 字符串，不读 localStorage、不做业务判断）
 * 依赖：CM.DATA / CM.Mentor / CM.Engine。所有交互通过 data-* 交给 main.js。
 */
(function (root) {
  'use strict';

  var D = root.CM.Data;
  var M = root.CM.Mentor;
  var E = root.CM.Engine;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function catName(id) {
    var c = D.CARD_CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.name : id;
  }
  function catGlyph(id) {
    var c = D.CARD_CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.glyph : '·';
  }
  function fmtDay(day) {
    if (!day) return '';
    var p = String(day).split('-');
    return p.length === 3 ? p[1] + '/' + p[2] : day;
  }
  function stars(n, max) {
    var out = '';
    for (var i = 1; i <= (max || 5); i++) out += '<span class="star' + (i <= n ? ' on' : '') + '">★</span>';
    return out;
  }
  function bar(pct) {
    return '<span class="bar"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></span>';
  }
  function chip(label, on, attr) {
    return '<button type="button" class="chip' + (on ? ' on' : '') + '" ' + attr + '>' + esc(label) + '</button>';
  }
  function bandSVG() {
    return '<svg class="cigar-band" viewBox="0 0 340 104" role="img" aria-label="茄塾雪茄标">' +
      '<rect x="6" y="14" width="328" height="76" rx="5" fill="none" stroke="var(--gold)" stroke-width="1.2"/>' +
      '<rect x="15" y="23" width="310" height="58" rx="2" fill="none" stroke="var(--gold)" stroke-width=".6" opacity=".55"/>' +
      '<circle cx="56" cy="52" r="21" fill="none" stroke="var(--ember)" stroke-width="1.4"/>' +
      '<circle cx="56" cy="52" r="15" fill="none" stroke="var(--gold)" stroke-width=".6" opacity=".7"/>' +
      '<text x="56" y="58" text-anchor="middle" fill="var(--paper)" font-size="17" font-family="Songti SC, STSong, serif">塾</text>' +
      '<text x="92" y="48" fill="var(--paper)" font-size="21" font-family="Songti SC, STSong, serif" letter-spacing="6">茄塾</text>' +
      '<text x="94" y="64" fill="var(--gold)" font-size="7.5" letter-spacing="4">CIGAR MENTOR</text>' +
      '<path d="M92 72 H 300" stroke="var(--gold)" stroke-width=".5" opacity=".5"/>' +
      '<text x="300" y="49" text-anchor="end" fill="var(--gold)" font-size="7" letter-spacing="2">EST. 2026</text>' +
      '</svg>';
  }

  /* ---------- 新手建档 ---------- */
  function onboarding(app) {
    var o = app.onboard;
    var focusChips = D.FOCUS_OPTIONS.map(function (f) {
      return '<label class="opt' + (o.focus === f.id ? ' on' : '') + '">' +
        '<input type="radio" name="focus" value="' + f.id + '"' + (o.focus === f.id ? ' checked' : '') + '>' +
        '<b>' + esc(f.name) + '</b><span>' + esc(f.desc) + '</span></label>';
    }).join('');
    var blocks = D.MENTOR_QUESTIONS.map(function (q) {
      var opts = q.options.map(function (x, i) {
        return '<label class="opt' + ((o[q.id] === x.value || (!o[q.id] && i === 0)) ? ' on' : '') + '">' +
          '<input type="radio" name="' + q.id + '" value="' + esc(x.value) + '"' +
          ((o[q.id] === x.value || (!o[q.id] && i === 0)) ? ' checked' : '') + '>' +
          '<b>' + esc(x.label) + '</b><span>' + esc(x.desc || '') + '</span></label>';
      }).join('');
      return '<section class="onb-block"><h3>' + esc(q.title) + '<span class="sub">' + esc(q.sub) + '</span></h3>' +
        '<div class="opts">' + opts + '</div></section>';
    }).join('');
    return '<div class="onb">' +
      '<div class="onb-brand">' + bandSVG() + '</div>' +
      '<p class="onb-lead">这是你的私人雪茄带教：先建档，师傅按你的经验、目标和时间排 12 节课。' +
      '<span class="dim">仅限成年人；烟草有害健康，本应用不鼓励开始使用。</span></p>' +
      '<section class="onb-block"><h3>怎么称呼你？<span class="sub">只存本机</span></h3>' +
      '<input id="onb-name" class="input" maxlength="24" placeholder="例如：阿茄" value="' + esc(o.name) + '"></section>' +
      '<section class="onb-block"><h3>先定一个重点<span class="sub">之后可改</span></h3><div class="opts">' + focusChips + '</div></section>' +
      blocks +
      '<button class="cta big" data-onboard-submit>开学 · 生成 12 节课</button>' +
      '<p class="foot-note">数据只存本机；可随时导出 JSON。未成年人请勿使用。</p>' +
      '</div>';
  }

  /* ---------- 今日 ---------- */
  function today(app) {
    var g = app.game, ov = app.ov;
    var next = ov.mentor.next;
    var lessonCard;
    if (!ov.mentor.hasPlan) {
      lessonCard = '<button class="lesson-card empty" data-goto="mentor"><span class="lc-kicker">带教</span>' +
        '<b>先建档，才能排课</b><span class="lc-meta">4 周 · 12 课 · 按你的节奏</span></button>';
    } else if (next) {
      lessonCard = '<button class="lesson-card" data-lesson-open="' + next.id + '">' +
        '<span class="lc-kicker">今日带教 · 第 ' + next.idx + ' 课</span>' +
        '<b>' + esc(next.title) + '</b>' +
        '<span class="lc-meta">' + next.minutes + ' 分钟 · ' + esc(catName(next.attr)) + ' · ' + esc(next.goal) + '</span>' +
        '<span class="lc-go">开始这一课 →</span></button>';
    } else {
      lessonCard = '<button class="lesson-card done" data-goto="mentor"><span class="lc-kicker">带教</span>' +
        '<b>12 课已结业</b><span class="lc-meta">接下来：带教实战与盲品复盘</span></button>';
    }
    var quests = ov.quests.map(function (q) {
      var done = q.done;
      var claimed = q.quest.claimed;
      return '<div class="quest' + (claimed ? ' claimed' : '') + '">' +
        '<div class="q-main"><span class="q-title">' + esc(q.quest.title) + '</span>' +
        '<span class="q-xp">+' + q.quest.xp + ' XP</span></div>' +
        '<div class="q-row">' + bar(Math.round(q.progress / q.quest.target * 100)) +
        '<span class="q-n">' + q.progress + '/' + q.quest.target + '</span>' +
        (claimed ? '<span class="q-claimed">已领</span>' :
          '<button class="q-claim" data-claim="' + q.quest.id + '"' + (done ? '' : ' disabled') + '>' + (done ? '领取' : '进行中') + '</button>') +
        '</div></div>';
    }).join('');
    return '<div class="today">' +
      '<section class="hero">' +
        '<div class="hero-top"><span class="hero-kicker">' + esc(D.CONFIG.shortName) + ' · 带教版</span>' +
        '<span class="streak">连续 ' + g.profile.streak + ' 天</span></div>' +
        bandSVG() +
        '<div class="hero-name"><b>' + esc(g.profile.name || '茄友') + '</b><span class="rank">' + esc(ov.rank.name) + '</span></div>' +
        '<div class="lv-row"><span>Lv ' + ov.level.level + '</span><span>' + ov.level.intoXp + ' / ' + ov.level.spanXp + ' XP</span></div>' +
        bar(ov.level.pct) +
        '<p class="motto">' + esc(ov.rank.motto) + '</p>' +
      '</section>' +
      lessonCard +
      '<section class="quick">' +
        '<button class="qbtn" data-goto="train" data-train="review"><b>' + ov.dueCount + '</b><span>张待复习</span></button>' +
        '<button class="qbtn" data-goto="train" data-train="quiz"><b>' + ov.accuracy + '%</b><span>盲品正确率</span></button>' +
        '<button class="qbtn" data-note-new><b>' + ov.notes + '</b><span>篇笔记</span></button>' +
      '</section>' +
      '<section class="block"><h2>今日修行 <span class="dim">' + ov.todayXp + ' XP</span></h2>' +
        '<div class="quests">' + quests + '</div></section>' +
      '<section class="tip"><span class="tip-k">今日一句</span><p>' + esc(E.tipOfDay(app.now)) + '</p></section>' +
      '<p class="foot-note">仅限成年人。烟草有害健康；本应用用于文化与品鉴教学，不构成医疗建议。</p>' +
      '</div>';
  }

  /* ---------- 带教 ---------- */
  function mentor(app) {
    var g = app.game, ov = app.ov;
    if (!ov.mentor.hasPlan) {
      return '<div class="mentor"><p class="empty">还没有带教计划。回到今日建档，或重新生成计划。</p>' +
        '<button class="cta" data-goto="today">去建档</button></div>';
    }
    var tabs = ['plan', 'drill', 'ask'].map(function (id) {
      var label = { plan: '计划', drill: '实战', ask: '问师傅' }[id];
      var badge = id === 'drill' && g.mentor.session ? '<i class="dot"></i>' : '';
      return '<button class="seg' + (app.mentorTab === id ? ' on' : '') + '" data-mentor-tab="' + id + '">' + label + badge + '</button>';
    }).join('');
    var body;
    if (app.mentorTab === 'drill') body = drill(app);
    else if (app.mentorTab === 'ask') body = ask(app);
    else body = plan(app);
    return '<div class="mentor"><div class="seg-row">' + tabs + '</div>' + body + '</div>';
  }

  function plan(app) {
    var g = app.game, ov = app.ov;
    var prog = ov.mentor.progress;
    var weeks = {};
    g.mentor.plan.lessons.forEach(function (l) {
      if (!weeks[l.week]) weeks[l.week] = [];
      weeks[l.week].push(l);
    });
    var list = Object.keys(weeks).map(function (w) {
      var rows = weeks[w].map(function (l) {
        var def = M.LESSON_BY_ID[l.id];
        var done = !!l.doneDay;
        return '<button class="lesson-row' + (done ? ' done' : '') + (l.focus ? ' focus' : '') + '" data-lesson-open="' + l.id + '">' +
          '<span class="lr-n">' + l.idx + '</span>' +
          '<span class="lr-main"><b>' + esc(l.title) + '</b>' +
          '<span class="lr-meta">' + l.minutes + ' 分钟 · ' + esc(catName(l.attr)) + (l.focus ? ' · 本周重点' : '') + '</span></span>' +
          '<span class="lr-state">' + (done ? '✓ ' + fmtDay(l.doneDay) : '待学') + '</span></button>';
      }).join('');
      return '<section class="week"><h3>第 ' + w + ' 周 <span class="dim">' + weeks[w].length + ' 课</span></h3>' + rows + '</section>';
    }).join('');
    return '<div class="plan">' +
      '<section class="plan-head"><div><span class="kicker">带教计划</span><b>' + esc(ov.mentor.note) + '</b></div>' +
      '<div class="plan-num"><b>' + prog.done + '</b><span>/ ' + prog.total + ' 课</span></div></section>' +
      bar(prog.pct) +
      '<p class="hint">按顺序完成；每课 10–30 分钟，完成即得经验与属性。点开可看步骤与检查点。</p>' +
      list + '<button class="ghost" data-guide-start>直接进入带教实战 →</button></div>';
  }

  function lessonDetail(app) {
    var id = app.lessonId;
    var g = app.game;
    var l = g.mentor.plan.lessons.filter(function (x) { return x.id === id; })[0];
    var def = M.LESSON_BY_ID[id];
    if (!l || !def) return '<p class="empty">课程不存在。</p>';
    var steps = def.steps.map(function (s, i) {
      return '<li><span class="step-n">' + (i + 1) + '</span><span>' + esc(s) + '</span></li>';
    }).join('');
    var done = !!l.doneDay;
    return '<div class="lesson-detail">' +
      '<button class="back" data-mentor-tab="plan">← 返回计划</button>' +
      '<span class="kicker">第 ' + def.idx + ' 课 · ' + def.minutes + ' 分钟 · ' + esc(catName(def.attr)) + '</span>' +
      '<h2>' + esc(def.title) + '</h2>' +
      '<p class="goal">' + esc(def.goal) + '</p>' +
      '<ol class="steps">' + steps + '</ol>' +
      '<div class="practice"><b>上手练习</b><p>' + esc(def.practice) + '</p></div>' +
      '<div class="checkpoint"><b>检查点</b><p>' + esc(def.checkpoint) + '</p></div>' +
      (done ? '<p class="done-line">✓ 已完成于 ' + fmtDay(l.doneDay) + '</p>' :
        '<label class="field"><span>一句话笔记（可选）</span><input id="lesson-note" class="input" maxlength="200" placeholder="今天最大的发现是……"></label>' +
        '<button class="cta" data-lesson-complete="' + def.id + '">完成这一课 · +' + def.xp + ' XP</button>') +
      '</div>';
  }

  function drill(app) {
    var g = app.game;
    if (app.debrief) return debriefView(app);
    if (!g.mentor.session) {
      return '<div class="drill-intro">' +
        '<span class="kicker">带教实战 · 8 段</span>' +
        '<h2>师傅陪你抽一支</h2>' +
        '<p>从准备到复盘，每一段有师傅的话、你要做的事和一个坑。完成会存成一篇品鉴笔记，并得到推荐。</p>' +
        '<div class="stage-map">' + D.GUIDED_STAGES.map(function (s, i) {
          return '<span class="sm"><i>' + (i + 1) + '</i>' + esc(s.title) + '</span>';
        }).join('') + '</div>' +
        '<button class="cta big" data-guide-start>开始带教实战</button>' +
        '<p class="hint">建议 30–45 分钟；不空腹；配常温的水。</p></div>';
    }
    var s = g.mentor.session;
    var stage = M.currentStage(s);
    if (!stage) return '<p class="empty">本段已结束。</p>';
    var idx = s.stageIdx;
    if (stage.id === 'review') {
      return '<div class="drill"><div class="gs-head"><span class="kicker">带教实战 · 复盘</span>' +
        '<span class="gs-clock" id="gs-clock">00:00</span></div>' +
        '<h2>' + esc(stage.title) + '</h2>' +
        '<blockquote class="script">' + esc(stage.script) + '</blockquote>' +
        '<div class="task"><b>你要做</b><p>' + esc(stage.task) + '</p></div>' +
        noteFormBody(app, { id: 'guided-note-form', submitLabel: '保存并看师傅复盘', guided: true }) +
        '<button class="ghost" data-guide-exit>先退出</button></div>';
    }
    var dots = D.GUIDED_STAGES.map(function (x, i) {
      return '<span class="gdot' + (i < idx ? ' done' : i === idx ? ' on' : '') + '"></span>';
    }).join('');
    var capture = '';
    if (['first', 'mid', 'final'].indexOf(stage.id) >= 0) {
      var common = ['雪松', '皮革', '可可', '咖啡', '黑胡椒', '坚果', '泥土', '干草', '花香', '蜂蜜', '柑橘', '烟熏'];
      capture += '<div class="capture"><span class="cap-k">抓到什么香气？</span><div class="chips">' +
        common.map(function (f) {
          var on = (s.captures.flavors || []).indexOf(f) >= 0;
          return chip(f, on, 'data-flavor="' + f + '"');
        }).join('') + '</div></div>';
    }
    if (stage.id === 'mid' || stage.id === 'final') {
      capture += '<div class="capture"><span class="cap-k">此刻强度</span><div class="chips">' +
        [1, 2, 3, 4, 5].map(function (n) {
          return '<button class="chip score' + (s.captures.strength === n ? ' on' : '') + '" data-gs-strength="' + n + '">' + n + '</button>';
        }).join('') + '</div></div>';
    }
    var nextLabel = idx >= D.GUIDED_STAGES.length - 2 ? '进入复盘' : '下一段';
    return '<div class="drill">' +
      '<div class="gs-head"><span class="kicker">带教实战 · ' + (idx + 1) + '/' + D.GUIDED_STAGES.length + '</span>' +
      '<span class="gs-clock" id="gs-clock">00:00</span></div>' +
      '<div class="gdots">' + dots + '</div>' +
      '<h2>' + esc(stage.title) + '</h2>' +
      '<blockquote class="script">' + esc(stage.script) + '</blockquote>' +
      '<div class="task"><b>你要做</b><p>' + esc(stage.task) + '</p></div>' +
      '<div class="pitfall"><b>别踩这个坑</b><p>' + esc(stage.hint) + '</p></div>' +
      capture +
      '<div class="gs-actions"><button class="ghost" data-guide-exit>先退出</button>' +
      '<button class="cta" data-guide-next>' + (idx >= D.GUIDED_STAGES.length - 2 ? '进入复盘' : nextLabel) + ' →</button></div>' +
      '<p class="hint">指环向右倾 / 摇动手杖也能进入下一段。</p>' +
      '</div>';
  }

  function noteFormBody(app, opts) {
    opts = opts || {};
    var n = app.noteDraft || {};
    if (opts.guided && app.game.mentor.session) {
      var cap = app.game.mentor.session.captures || {};
      n = Object.assign({}, n);
      if (!n.flavors || !n.flavors.length) n.flavors = (cap.flavors || []).slice();
      if (!n.strength) n.strength = cap.strength || 0;
      if (!n.body) n.body = cap.body || 0;
      if (!n.draw) n.draw = cap.draw || 0;
      if (!n.burn) n.burn = cap.burn || 0;
    }
    var flavors = n.flavors || [];
    var groups = D.AROMA_GROUPS.map(function (g) {
      return '<div class="fg"><span class="fg-k">' + esc(g.name) + '</span><div class="chips">' +
        g.tags.map(function (f) {
          return chip(f, flavors.indexOf(f) >= 0, 'data-note-flavor="' + f + '"');
        }).join('') + '</div></div>';
    }).join('');
    function scoreRow(key, label) {
      return '<div class="score-row"><span>' + label + '</span><div class="chips">' +
        [0, 1, 2, 3, 4, 5].map(function (v) {
          return '<button type="button" class="chip score' + ((n[key] || 0) === v ? ' on' : '') + '" data-note-score="' + key + '" data-v="' + v + '">' + v + '</button>';
        }).join('') + '</div></div>';
    }
    return '<form class="note-form" id="' + (opts.id || 'note-form') + '">' +
      '<div class="grid2">' +
      '<label class="field"><span>雪茄名 *</span><input class="input" id="nf-cigar" maxlength="80" value="' + esc(n.cigar || '') + '" placeholder="例如：Montecristo No.2"></label>' +
      '<label class="field"><span>品牌</span><input class="input" id="nf-brand" maxlength="60" value="' + esc(n.brand || '') + '"></label>' +
      '<label class="field"><span>尺寸</span><input class="input" id="nf-vitola" maxlength="40" value="' + esc(n.vitola || '') + '" placeholder="Robusto / Toro"></label>' +
      '<label class="field"><span>茄衣</span><input class="input" id="nf-wrapper" maxlength="60" value="' + esc(n.wrapper || '') + '" placeholder="Connecticut / Habano"></label>' +
      '<label class="field"><span>产地</span><input class="input" id="nf-origin" maxlength="60" value="' + esc(n.origin || '') + '" placeholder="尼加拉瓜"></label>' +
      '<label class="field"><span>配饮</span><input class="input" id="nf-pairing" maxlength="120" value="' + esc(n.pairing || '') + '" placeholder="水 / 朗姆 / 咖啡"></label>' +
      '</div>' +
      '<div class="score-block"><span class="cap-k">整体评分</span>' + scoreRow('rating', '评分') +
      scoreRow('strength', '强度') + scoreRow('body', '酒体') + scoreRow('draw', '抽吸') + scoreRow('burn', '燃烧') + '</div>' +
      '<div class="flavor-block"><span class="cap-k">香气（可选 1–5 个）</span>' + groups + '</div>' +
      '<label class="field"><span>备注 / 三段变化 / 下次怎么更好</span><textarea class="input area" id="nf-notes" maxlength="2000" rows="4">' + esc(n.notes || '') + '</textarea></label>' +
      '<button class="cta" type="submit">' + (opts.submitLabel || '保存笔记') + '</button>' +
      '</form>';
  }

  function noteForm(app) {
    return '<div class="note-view"><button class="back" data-back-notes>← 返回笔记</button>' +
      '<span class="kicker">' + (app.noteSource === 'guided' ? '带教复盘' : '手动记录') + '</span>' +
      '<h2>记一支茄</h2>' +
      noteFormBody(app, { id: 'manual-note-form', submitLabel: '保存笔记 · +XP' }) + '</div>';
  }

  function debriefView(app) {
    var d = app.debrief;
    var refs = d.refs.map(function (r) {
      return '<div class="ref"><b>' + esc(r.name) + '</b><span class="dim">' + esc(r.origin) + '</span><p>' + esc(r.note) + '</p></div>';
    }).join('');
    return '<div class="debrief"><span class="kicker">带教复盘</span><h2>这支茄，你抽明白了多少</h2>' +
      '<p class="summary">' + esc(d.summary) + '</p>' +
      '<h3>师傅的观察</h3><ul class="findings">' + d.findings.map(function (f) {
        return '<li>' + esc(f) + '</li>';
      }).join('') + '</ul>' +
      '<h3>下一支可以试</h3><div class="refs">' + refs + '</div>' +
      '<p class="next-step">' + esc(d.nextStep) + '</p>' +
      '<div class="gs-actions"><button class="ghost" data-goto="notes">看笔记</button>' +
      '<button class="cta" data-guide-restart>再来一次</button></div></div>';
  }

  function ask(app) {
    var g = app.game;
    var hist = (g.mentor.history || []).slice(-8).map(function (h) {
      return '<div class="msg q"><span class="who">你</span><p>' + esc(h.q) + '</p></div>' +
        '<div class="msg a"><span class="who">师傅</span><p>' + esc(h.a) + '</p>' +
        (h.topic ? '<span class="msg-topic">' + esc(h.topic) + '</span>' : '') + '</div>';
    }).join('');
    var dynamic = (app.askSugs || []).map(function (s) {
      return '<button type="button" class="chip" data-ask-sug="' + esc(s.topic) + '">' + esc(s.topic) + '</button>';
    }).join('');
    var suggestions = ['第一支怎么选', '湿度多少合适', '霉还是霜', '为什么越抽越苦', '配什么喝'];
    return '<div class="ask">' +
      '<div class="ask-head"><span class="kicker">问师傅 · 离线问答</span><p>问养护、剪切、点燃、品鉴、配饮。师傅只答知识库里的内容，不装懂。</p></div>' +
      '<div class="chat">' + (hist || '<div class="msg a"><span class="who">师傅</span><p>先问一个具体的：第一支怎么选？湿度多少？这支是不是霉？</p></div>') + '</div>' +
      '<div class="chips ask-sug">' + dynamic + suggestions.map(function (s) {
        return '<button type="button" class="chip" data-ask-sug="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('') + '</div>' +
      '<form class="ask-form" id="ask-form"><input id="ask-input" class="input" maxlength="160" placeholder="例如：这盒湿度 72% 要不要紧？" autocomplete="off">' +
      '<button class="cta" type="submit">问</button></form>' +
      '<p class="hint">问答不是医疗建议；出现胸痛、呼吸困难、晕厥请立即就医。</p></div>';
  }

  /* ---------- 训练 ---------- */
  function train(app) {
    var tabs = ['review', 'quiz', 'cards'].map(function (id) {
      var label = { review: '复习', quiz: '盲品', cards: '图鉴' }[id];
      return '<button class="seg' + (app.trainTab === id ? ' on' : '') + '" data-train="' + id + '">' + label + '</button>';
    }).join('');
    var body = app.trainTab === 'quiz' ? quiz(app) : app.trainTab === 'cards' ? library(app) : review(app);
    return '<div class="train"><div class="seg-row">' + tabs + '</div>' + body + '</div>';
  }

  function review(app) {
    var r = app.review;
    if (!r.started) {
      return '<div class="start-card"><span class="kicker">间隔复习</span><h2>把知识卡抽出来</h2>' +
        '<p>待复习 <b>' + app.ov.dueCount + '</b> 张，新卡 <b>' + app.ov.newCount + '</b> 张。按“重来 / 一般 / 记得 / 很熟”评分，系统安排下次。</p>' +
        '<button class="cta" data-review-start>开始复习</button></div>';
    }
    if (r.done) {
      return '<div class="start-card"><span class="kicker">本轮完成</span><h2>' + r.correct + ' / ' + r.ids.length + '</h2>' +
        '<p>记忆不是一次点火，是稳定燃烧。</p><div class="gs-actions">' +
        '<button class="ghost" data-train="cards">去看图鉴</button><button class="cta" data-review-start>再来一轮</button></div></div>';
    }
    var id = r.ids[r.idx];
    var c = D.CARDS.filter(function (x) { return x.id === id; })[0];
    if (!c) return '<p class="empty">卡片不存在。</p>';
    var grades = r.flipped ? '<div class="grades">' +
      '<button class="grade bad" data-grade="0">重来</button>' +
      '<button class="grade" data-grade="3">一般</button>' +
      '<button class="grade good" data-grade="4">记得</button>' +
      '<button class="grade best" data-grade="5">很熟</button></div>' :
      '<button class="cta" data-flip>翻面看答案</button>';
    return '<div class="card-view"><div class="cv-meta"><span>' + esc(catName(c.cat)) + '</span><span>' + (r.idx + 1) + ' / ' + r.ids.length + '</span></div>' +
      '<div class="kc' + (r.flipped ? ' flipped' : '') + '"><span class="kc-glyph">' + catGlyph(c.cat) + '</span>' +
      '<h2>' + esc(c.front) + '</h2>' + (r.flipped ? '<p class="kc-back">' + esc(c.back) + '</p>' +
      '<p class="kc-tip">' + esc(c.tip) + '</p>' : '<p class="hint">先自己回想，再翻面。</p>') + '</div>' +
      grades + '</div>';
  }

  function quiz(app) {
    var q = app.quiz;
    if (!q.started) {
      return '<div class="start-card"><span class="kicker">盲品 · 线索推理</span><h2>用线索，不靠猜</h2>' +
        '<p>从香气、口感、尺寸、养护里找线索，用排除法逼近答案。一轮 ' + D.CONFIG.session.quizLimit + ' 题。</p>' +
        '<button class="cta" data-quiz-start>开始盲品</button></div>';
    }
    if (q.done) {
      return '<div class="start-card"><span class="kicker">本轮完成</span><h2>' + q.correct + ' / ' + q.qs.length + '</h2>' +
        '<p>' + (q.result && q.result.perfect ? '满分一轮：结构比运气更可靠。' : '错题比满分更有用：记下错在哪一步。') + '</p>' +
        '<div class="gs-actions"><button class="ghost" data-train="cards">去图鉴补课</button><button class="cta" data-quiz-start>再来一轮</button></div></div>';
    }
    var item = q.qs[q.idx];
    var opts = item.options.map(function (label, i) {
      var cls = '';
      if (q.answered) {
        if (i === item.answerIndex) cls = ' correct';
        else if (i === q.chosen) cls = ' wrong';
      }
      return '<button class="opt-btn' + cls + '" data-choice="' + i + '"' + (q.answered ? ' disabled' : '') + '>' +
        '<span class="ob-n">' + String.fromCharCode(65 + i) + '</span><span>' + esc(label) + '</span></button>';
    }).join('');
    return '<div class="quiz-view"><div class="cv-meta"><span>' + esc(catName(item.cat)) + ' · 难度 ' + item.difficulty + '</span><span>' + (q.idx + 1) + ' / ' + q.qs.length + '</span></div>' +
      '<h2>' + esc(item.prompt) + '</h2>' +
      '<ul class="clues">' + item.clues.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>' +
      '<div class="opt-list">' + opts + '</div>' +
      (q.answered ? '<div class="explain"><b>' + (q.lastCorrect ? '对了' : '不对') + '</b><p>' + esc(item.explanation) + '</p>' +
        '<button class="cta" data-quiz-next>' + (q.idx >= q.qs.length - 1 ? '看结果' : '下一题') + ' →</button></div>' : '') +
      '</div>';
  }

  function library(app) {
    var cat = app.libCat || 'all';
    var chips = '<button class="chip' + (cat === 'all' ? ' on' : '') + '" data-libcat="all">全部</button>' +
      D.CARD_CATEGORIES.map(function (c) {
        return '<button class="chip' + (cat === c.id ? ' on' : '') + '" data-libcat="' + c.id + '">' + esc(c.name) + '</button>';
      }).join('');
    var cards = D.CARDS.filter(function (c) { return cat === 'all' || c.cat === cat; }).map(function (c) {
      var open = app.libOpen === c.id;
      return '<button class="lib-card' + (open ? ' open' : '') + '" data-lib-open="' + c.id + '">' +
        '<span class="lib-glyph">' + catGlyph(c.cat) + '</span>' +
        '<span class="lib-main"><b>' + esc(c.front) + '</b>' +
        (open ? '<p>' + esc(c.back) + '</p><span class="lib-tip">' + esc(c.tip) + '</span>' : '<span class="lib-meta">' + esc(catName(c.cat)) + ' · 点击展开</span>') +
        '</span></button>';
    }).join('');
    return '<div class="lib"><div class="chips">' + chips + '</div><div class="lib-list">' + cards + '</div></div>';
  }

  /* ---------- 笔记 ---------- */
  function notes(app) {
    var g = app.game;
    if (app.noteView === 'form') return noteForm(app);
    if (app.noteOpen) {
      var n = g.notes.filter(function (x) { return x.id === app.noteOpen; })[0];
      if (!n) return '<p class="empty">笔记不存在。</p>';
      return '<div class="note-detail"><button class="back" data-back-notes>← 返回</button>' +
        '<span class="kicker">' + fmtDay(n.day) + ' · ' + (n.source === 'guided' ? '带教实战' : '手动记录') + '</span>' +
        '<h2>' + esc(n.cigar) + '</h2>' +
        '<p class="dim">' + [n.brand, n.vitola, n.origin, n.wrapper].filter(Boolean).map(esc).join(' · ') + '</p>' +
        '<div class="note-scores">' + [['评分', n.rating], ['强度', n.strength], ['酒体', n.body], ['抽吸', n.draw], ['燃烧', n.burn]].map(function (x) {
          return '<span><b>' + x[1] + '</b>' + x[0] + '</span>';
        }).join('') + '</div>' +
        (n.flavors.length ? '<div class="chips">' + n.flavors.map(function (f) { return '<span class="chip on">' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
        (n.pairing ? '<p class="pairing">配饮：' + esc(n.pairing) + '</p>' : '') +
        '<p class="note-text">' + esc(n.notes || '（无备注）') + '</p>' +
        '<button class="ghost danger" data-delete-note="' + n.id + '">删除这篇笔记</button></div>';
    }
    var list = g.notes.map(function (n) {
      return '<button class="note-row" data-note-open="' + n.id + '">' +
        '<span class="nr-left"><b>' + esc(n.cigar) + '</b><span class="dim">' + fmtDay(n.day) + ' · ' + (n.source === 'guided' ? '带教' : '手记') + '</span></span>' +
        '<span class="nr-right">' + stars(n.rating) + '</span></button>';
    }).join('');
    return '<div class="notes"><div class="notes-head"><span class="kicker">品鉴笔记</span>' +
      '<button class="cta small" data-note-new>+ 记一支</button></div>' +
      (g.notes.length ? '<div class="note-list">' + list + '</div>' : '<div class="empty">还没有笔记。第一支不用写得好，写下来就行。</div>') +
      '</div>';
  }

  /* ---------- 成长 ---------- */
  function grow(app) {
    var g = app.game, ov = app.ov;
    var attrs = ov.attrs.map(function (a) {
      return '<div class="attr"><span class="attr-glyph">' + esc(a.glyph) + '</span>' +
        '<span class="attr-main"><b>' + esc(a.name) + '</b><span class="dim">Lv ' + a.level + ' · ' + esc(a.desc) + '</span>' +
        bar(a.pct) + '</span></div>';
    }).join('');
    var branches = D.SKILL_BRANCHES.map(function (b) {
      var nodes = b.nodes.map(function (n) {
        var owned = g.skills.indexOf(n.id) >= 0;
        var lv = ov.level.level;
        var can = !owned && lv >= n.levelReq && g.profile.skillPoints >= n.cost &&
          n.requires.every(function (r) { return g.skills.indexOf(r) >= 0; });
        return '<div class="skill' + (owned ? ' owned' : '') + '">' +
          '<div class="sk-head"><b>' + esc(n.name) + '</b><span class="dim">' + n.cost + ' 点 · Lv' + n.levelReq + '</span></div>' +
          '<p>' + esc(n.desc) + '</p>' +
          (owned ? '<span class="sk-owned">✓ 已解锁</span>' :
            '<button class="sk-btn" data-skill="' + n.id + '"' + (can ? '' : ' disabled') + '>' + (lv < n.levelReq ? '等级不足' : (g.profile.skillPoints < n.cost ? '技能点不足' : '解锁')) + '</button>') +
          '</div>';
      }).join('');
      return '<section class="branch"><h3><span class="bglyph">' + esc(b.glyph) + '</span>' + esc(b.name) + '<span class="dim">' + esc(b.desc) + '</span></h3>' + nodes + '</section>';
    }).join('');
    var achs = D.ACHIEVEMENTS.map(function (a) {
      var on = !!g.achievements[a.id];
      return '<div class="ach' + (on ? ' on' : '') + '"><span class="ach-glyph">' + esc(a.glyph) + '</span>' +
        '<b>' + esc(a.name) + '</b><span>' + esc(a.desc) + '</span></div>';
    }).join('');
    return '<div class="grow">' +
      '<section class="grow-head"><div class="lv-seal"><b>' + ov.level.level + '</b><span>Lv</span></div>' +
      '<div><span class="kicker">' + esc(ov.rank.name) + '</span><h2>' + esc(g.profile.name || '茄友') + '</h2>' +
      '<p class="dim">' + esc(ov.rank.motto) + '</p></div></section>' +
      '<section class="skills-points"><span>技能点 <b>' + g.profile.skillPoints + '</b></span>' +
      '<span>总经验 <b>' + ov.level.totalXp + '</b></span><span>带教课 <b>' + ov.lessonsDone + '</b></span>' +
      '<span>实战 <b>' + ov.guidedSessions + '</b></span></section>' +
      '<h2 class="sec">六维属性</h2><div class="attrs">' + attrs + '</div>' +
      '<h2 class="sec">技能树</h2><div class="branches">' + branches + '</div>' +
      '<h2 class="sec">成就 <span class="dim">' + Object.keys(g.achievements).length + ' / ' + D.ACHIEVEMENTS.length + '</span></h2>' +
      '<div class="achs">' + achs + '</div>' +
      '<h2 class="sec">数据与边界</h2>' +
      '<div class="data-panel">' +
      '<p class="dim">存档只在本机。换机前导出 JSON；导入会先验证 app 标记与版本。</p>' +
      '<div class="gs-actions"><button class="ghost" data-export>导出存档</button>' +
      '<button class="ghost" data-copy>复制存档</button><button class="ghost danger" data-reset>清空存档</button></div>' +
      '<textarea id="import-json" class="input area" rows="3" placeholder="粘贴存档 JSON 后点导入"></textarea>' +
      '<button class="ghost" data-import>导入存档</button>' +
      '<p class="disclaimer">茄塾是个人学习工具，不是雪茄电商或社交平台。烟草有害健康，任何烟草制品都有风险；仅限成年人使用，孕妇与有基础疾病者应避免。内容不构成医疗建议。</p>' +
      '</div></div>';
  }

  /* ---------- 手表 ---------- */
  function watch(app) {
    var ov = app.ov, next = ov.mentor.next;
    return '<div class="watch">' +
      '<div class="w-brand">茄塾</div>' +
      '<div class="w-lv">Lv ' + ov.level.level + ' · ' + esc(ov.rank.name) + '</div>' +
      '<div class="w-ring" style="--p:' + ov.level.pct + '"><b>' + ov.level.pct + '%</b></div>' +
      '<div class="w-row"><span>待复习 ' + ov.dueCount + '</span><span>连 ' + app.game.profile.streak + ' 天</span></div>' +
      (next ? '<button class="w-btn" data-lesson-open="' + next.id + '">' + esc(next.title) + '</button>' : '') +
      '<button class="w-btn ghost" data-goto="train" data-train="quiz">盲品 4 题</button>' +
      '<a class="w-link" href="?watch=0">完整模式</a></div>';
  }

  root.CM.UI = {
    onboarding: onboarding,
    today: today,
    mentor: mentor,
    lessonDetail: lessonDetail,
    train: train,
    notes: notes,
    noteForm: noteForm,
    grow: grow,
    watch: watch,
    bandSVG: bandSVG,
    esc: esc
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

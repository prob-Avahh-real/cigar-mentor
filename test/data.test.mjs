import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../js/data.js';
import MENTOR from '../js/mentor.js';

const CATS = DATA.CARD_CATEGORIES.map((c) => c.id);

test('content: cards are complete and unique', () => {
  assert.ok(DATA.CARDS.length >= 54);
  const ids = new Set();
  for (const c of DATA.CARDS) {
    assert.ok(c.id && !ids.has(c.id), `duplicate card ${c.id}`);
    ids.add(c.id);
    assert.ok(CATS.includes(c.cat), `bad cat ${c.id}`);
    assert.ok(c.front && c.back && c.tip, `incomplete ${c.id}`);
  }
});

test('content: quiz bank is solvable', () => {
  assert.ok(DATA.QUIZZES.length >= 18);
  const ids = new Set();
  for (const q of DATA.QUIZZES) {
    assert.ok(q.id && !ids.has(q.id), `duplicate quiz ${q.id}`);
    ids.add(q.id);
    assert.equal(q.options.length, 4, q.id);
    assert.ok(q.options.includes(q.answer), `answer missing in ${q.id}`);
    assert.ok(q.clues.length >= 2, q.id);
    assert.ok(CATS.includes(q.cat), q.id);
    assert.ok(q.explanation.length > 20, q.id);
  }
});

test('content: skill tree effects are registered', () => {
  assert.ok(DATA.SKILL_NODES.length >= 18);
  const known = new Set(['xp_kind', 'xp_attr', 'xp_card_cat', 'xp_blind_cat', 'extra_hint', 'extra_quest', 'unlock', 'title', 'note_flat', 'blind_wrong_flat']);
  for (const n of DATA.SKILL_NODES) {
    assert.ok(n.cost >= 1 && n.levelReq >= 1);
    for (const e of n.effects) assert.ok(known.has(e.type), `${n.id} ${e.type}`);
    for (const req of n.requires) assert.ok(DATA.SKILL_BY_ID[req], `${n.id} requires ${req}`);
  }
});

test('content: achievements use known conditions', () => {
  const types = new Set(['stat', 'level', 'bestStreak', 'distinctAromas', 'skills', 'allAttrs']);
  assert.ok(DATA.ACHIEVEMENTS.length >= 14);
  for (const a of DATA.ACHIEVEMENTS) {
    assert.ok(types.has(a.cond.type), `${a.id} ${a.cond.type}`);
    assert.ok(a.cond.gte >= 1);
  }
});

test('content: aroma vocabulary covers every flavor reference', () => {
  for (const r of DATA.REFERENCE_CIGARS) {
    for (const f of r.flavors) assert.ok(DATA.AROMA_SET[f], `${r.id} ${f}`);
  }
  for (const g of DATA.AROMA_GROUPS) {
    for (const t of g.tags) assert.ok(DATA.AROMA_SET[t], t);
  }
});

test('content: curriculum and guided stages are consistent', () => {
  assert.equal(DATA.CURRICULUM.length, 12);
  assert.equal(DATA.GUIDED_STAGES.length, 8);
  const ids = new Set(DATA.CURRICULUM.map((l) => l.id));
  assert.equal(ids.size, 12);
  for (const l of DATA.CURRICULUM) {
    assert.ok(CATS.includes(l.attr), l.id);
    assert.ok(l.steps.length >= 3, l.id);
    assert.ok(l.practice && l.checkpoint, l.id);
  }
  for (const s of DATA.GUIDED_STAGES) {
    assert.ok(s.script && s.task && s.hint, s.id);
  }
});

test('content: mentor KB references are valid', () => {
  const ids = new Set(DATA.MENTOR_KB.map((e) => e.id));
  assert.ok(ids.size >= 28);
  for (const e of DATA.MENTOR_KB) {
    assert.ok(e.keywords.length >= 2, e.id);
    assert.ok(e.a.length > 40, e.id);
    for (const n of e.next) assert.ok(ids.has(n), `${e.id} next ${n}`);
  }
  for (const q of DATA.MENTOR_QUESTIONS) {
    assert.ok(q.options.length >= 3, q.id);
  }
});

test('mentor: plan and progress', () => {
  const plan = MENTOR.buildPlan({ experience: 'first', goal: 'taste', time: '40', strength: 'mild' });
  assert.equal(plan.lessons.length, 12);
  assert.equal(plan.profile.goal, 'taste');
  assert.equal(MENTOR.planProgress(plan).pct, 0);
  assert.equal(MENTOR.nextLesson(plan).id, 'w1l1');
  plan.lessons[0].doneDay = '2026-12-02';
  assert.equal(MENTOR.planProgress(plan).done, 1);
  assert.equal(MENTOR.nextLesson(plan).id, 'w1l2');
  plan.lessons.forEach((l) => { l.doneDay = l.doneDay || '2026-12-02'; });
  assert.equal(MENTOR.nextLesson(plan), null);
});

test('mentor: intent matching returns the expected topics', () => {
  assert.equal(MENTOR.reply('第一支怎么选？').entryId, 'kb-first');
  assert.equal(MENTOR.reply('湿度多少合适').entryId, 'kb-humidity');
  assert.equal(MENTOR.reply('这是霉还是霜？').entryId, 'kb-mold');
  assert.equal(MENTOR.reply('为什么越抽越苦').entryId, 'kb-bitter');
  assert.equal(MENTOR.reply('配什么喝').entryId, 'kb-pairing');
  assert.equal(MENTOR.reply('古巴和尼加拉瓜有什么区别').entryId, 'kb-cuban');
  assert.equal(MENTOR.reply('完全无关的问题 xyz').fallback, true);
});

test('mentor: urgent symptoms are guarded, health questions are honest', () => {
  const urgent = MENTOR.reply('抽完胸痛、呼吸困难');
  assert.equal(urgent.guard, 'urgent');
  assert.match(urgent.answer, /就医/);
  const health = MENTOR.reply('抽雪茄健康吗？会致癌吗');
  assert.equal(health.entryId, 'kb-health');
  assert.match(health.answer, /不健康/);
});

test('mentor: guided session state machine', () => {
  let s = MENTOR.newSession(1, {});
  assert.equal(s.stageIdx, 0);
  assert.equal(MENTOR.currentStage(s).id, 'prep');
  for (let i = 0; i < 7; i++) {
    const res = MENTOR.advance(s, 100 + i);
    assert.equal(res.ok, true);
    assert.equal(res.done, false);
  }
  assert.equal(MENTOR.currentStage(s).id, 'review');
  const last = MENTOR.advance(s, 200);
  assert.equal(last.done, true);
  assert.equal(MENTOR.currentStage(s), null);
  assert.equal(MENTOR.advance(s, 201).ok, false);
});

test('mentor: capture validates flavors and scores', () => {
  const s = MENTOR.newSession(1, {});
  MENTOR.capture(s, 'flavors', ['雪松', '可可', '雪松', '不存在的词']);
  assert.deepEqual(s.captures.flavors, ['雪松', '可可']);
  MENTOR.capture(s, 'strength', 9);
  assert.equal(s.captures.strength, 5);
  assert.equal(MENTOR.capture(s, 'unknown', 1).ok, false);
});

test('mentor: debrief flags tight draw and suggests references', () => {
  const s = MENTOR.newSession(1, {});
  s.captures.flavors = ['雪松', '可可'];
  MENTOR.capture(s, 'strength', 2);
  MENTOR.capture(s, 'body', 2);
  const db = MENTOR.debrief(s, { strength: 2, body: 2, draw: 1, burn: 2, flavors: ['雪松', '可可'] });
  assert.match(db.summary, /雪松/);
  assert.ok(db.findings.some((f) => f.includes('抽吸偏紧')));
  assert.ok(db.findings.some((f) => f.includes('燃烧')));
  assert.equal(db.refs.length, 2);
  assert.ok(db.refs[0].name);
});

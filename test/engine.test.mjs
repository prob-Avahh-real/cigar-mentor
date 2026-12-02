import test from 'node:test';
import assert from 'node:assert/strict';
import DATA from '../js/data.js';
import E from '../js/engine.js';

const NOW = new Date(2026, 11, 2, 20, 0, 0).getTime();
const NEXT = new Date(2026, 11, 3, 20, 0, 0).getTime();

function fresh() {
  const s = E.createInitialState({ now: NOW });
  E.completeOnboarding(s, {
    name: '阿茄', focus: 'tasting',
    mentor: { experience: 'first', goal: 'taste', time: '40', strength: 'mild' }
  }, NOW);
  return s;
}

test('state: initial shape and onboarding create a plan', () => {
  const s = E.createInitialState({ now: NOW });
  assert.equal(s.profile.onboarded, false);
  assert.equal(s.profile.xp, 0);
  assert.deepEqual(s.skills, []);
  const res = E.completeOnboarding(s, { name: '阿茄', focus: 'tasting', mentor: { experience: 'first', goal: 'taste', time: '40', strength: 'mild' } }, NOW);
  assert.equal(res.ok, true);
  assert.equal(s.profile.onboarded, true);
  assert.equal(s.profile.name, '阿茄');
  assert.equal(s.mentor.plan.lessons.length, 12);
  assert.equal(s.mentor.profile.experience, 'first');
  assert.equal(s.profile.xp, 20);
  assert.equal(s.daily.quests.length, 3);
});

test('daily: streak increments and resets after a gap', () => {
  const s = fresh();
  assert.equal(s.profile.streak, 1);
  E.ensureDaily(s, NEXT);
  assert.equal(s.profile.streak, 2);
  const skipped = new Date(2026, 11, 6, 20, 0, 0).getTime();
  E.ensureDaily(s, skipped);
  assert.equal(s.profile.streak, 1);
  assert.equal(s.profile.bestStreak, 2);
});

test('srs: review schedules next day and tracks new cards', () => {
  const s = fresh();
  const res = E.reviewCard(s, 'o-cuba', 4, NOW);
  assert.equal(res.ok, true);
  assert.equal(res.isNew, true);
  assert.equal(s.daily.counters.reviewed, 1);
  assert.equal(s.daily.counters.newCards, 1);
  assert.equal(s.stats.cardsReviewed, 1);
  assert.equal(s.srs['o-cuba'].reps, 1);
  assert.equal(s.srs['o-cuba'].due, E.addDays(E.dayKey(NOW), 1));
  assert.ok(res.xp >= 4);
});

test('srs: queue respects new-card limit when nothing is due', () => {
  const s = fresh();
  const q = E.buildReviewQueue(s, { now: NOW, limit: 8 });
  assert.equal(q.dueCount, 0);
  assert.equal(q.newCount, DATA.CARDS.length);
  assert.equal(q.cardIds.length, DATA.CONFIG.session.newLimit);
  assert.equal(q.free, false);
});

test('srs: grades 3 and 5 diverge over repeated reviews', () => {
  const today = E.dayKey(NOW);
  const a = E.scheduleReview(null, 5, today, 0);
  const b = E.scheduleReview(null, 3, today, 0);
  assert.equal(a.interval, 1);
  assert.equal(b.interval, 1);
  const a2 = E.scheduleReview(a, 5, today, 0);
  const b2 = E.scheduleReview(b, 3, today, 0);
  assert.equal(a2.interval, 3);
  assert.equal(b2.interval, 3);
  const a3 = E.scheduleReview(a2, 5, today, 0);
  assert.ok(a3.interval >= 3);
  assert.ok(a3.ease > b2.ease);
});

test('lesson: complete once, progress advances, no double award', () => {
  const s = fresh();
  const res = E.completeLesson(s, 'w1l1', NOW, '认识了茄衣');
  assert.equal(res.ok, true);
  assert.equal(res.xp, DATA.CONFIG.xp.lesson);
  assert.equal(s.stats.lessonsDone, 1);
  assert.equal(s.daily.counters.lessons, 1);
  assert.equal(E.completeLesson(s, 'w1l1', NOW).reason, 'already_done');
  assert.equal(E.completeLesson(s, 'nope', NOW).reason, 'unknown_lesson');
  assert.equal(E.mentorOverview(s).progress.done, 1);
});

test('mentor: ask records history and guards urgent symptoms', () => {
  const s = fresh();
  const res = E.askMentor(s, '湿度多少合适？', NOW);
  assert.equal(res.entryId, 'kb-humidity');
  assert.equal(s.mentor.asked, 1);
  assert.equal(s.mentor.history.length, 1);
  const urgent = E.askMentor(s, '抽完胸痛呼吸困难', NOW);
  assert.equal(urgent.guard, 'urgent');
  assert.equal(s.mentor.asked, 2);
});

test('guided: full session saves a note and awards a guided credit', () => {
  const s = fresh();
  assert.equal(E.startGuided(s, NOW).ok, true);
  assert.equal(E.guidedStage(s).id, 'prep');
  for (let i = 0; i < 7; i++) E.advanceGuided(s, NOW);
  assert.equal(E.guidedStage(s).id, 'review');
  E.captureGuided(s, 'flavors', ['雪松', '可可']);
  E.captureGuided(s, 'strength', 2);
  const res = E.finishGuided(s, {
    cigar: '测试罗布图', brand: 'Test', vitola: 'Robusto', origin: '尼加拉瓜',
    strength: 2, body: 2, draw: 4, burn: 4, flavors: ['雪松', '可可'],
    pairing: '水', notes: '前段雪松，中段可可，后段略苦。'
  }, NOW);
  assert.equal(res.ok, true);
  assert.equal(s.notes.length, 1);
  assert.equal(s.notes[0].source, 'guided');
  assert.equal(s.stats.guidedSessions, 1);
  assert.equal(s.daily.counters.guided, 1);
  assert.equal(s.mentor.session, null);
  assert.ok(res.debrief.refs.length === 2);
  assert.ok(res.xp > DATA.CONFIG.xp.guided);
});

test('guided: cannot finish without a cigar name', () => {
  const s = fresh();
  E.startGuided(s, NOW);
  const res = E.finishGuided(s, { strength: 2 }, NOW);
  assert.equal(res.ok, false);
  assert.equal(res.reason, 'cigar_required');
  assert.ok(s.mentor.session, 'session must survive a validation failure');
});

test('notes: first note unlocks the first-note achievement', () => {
  const s = fresh();
  const res = E.saveTastingNote(s, {
    cigar: '蒙特克里斯托 No.2', brand: 'Montecristo', vitola: 'Pyramid',
    origin: '古巴', strength: 3, body: 3, draw: 5, burn: 4,
    flavors: ['雪松', '可可', '咖啡'], pairing: '干邑', notes: '雪松与可可，后段咖啡。'
  }, NOW);
  assert.equal(res.ok, true);
  assert.ok(res.achievements.some((a) => a.id === 'a-first-note'));
  const del = E.deleteNote(s, res.note.id);
  assert.equal(del.ok, true);
  assert.equal(s.notes.length, 0);
});

test('quiz: correct answers track accuracy and streak', () => {
  const s = fresh();
  const qs = E.buildQuizQuestions(s, { now: NOW, limit: 4 });
  assert.equal(qs.length, 4);
  for (const q of qs) {
    const res = E.answerQuiz(s, q, q.answerIndex, NOW);
    assert.equal(res.correct, true);
  }
  assert.equal(s.stats.quizAnswered, 4);
  assert.equal(s.stats.quizCorrect, 4);
  assert.equal(s.stats.currentQuizStreak, 4);
  const fin = E.finishQuizSession(s, { total: 4, correct: 4 }, NOW);
  assert.equal(fin.perfect, true);
  assert.equal(s.stats.perfectDrills, 1);
});

test('quests: claim only after target and only once', () => {
  const s = fresh();
  const reviewQuest = s.daily.quests.find((q) => q.kind === 'review');
  assert.ok(reviewQuest);
  const early = E.claimQuest(s, reviewQuest.id, NOW);
  assert.equal(early.ok, false);
  assert.equal(early.reason, 'incomplete');
  for (let i = 0; i < reviewQuest.target; i++) {
    E.reviewCard(s, DATA.CARDS[i].id, 5, NOW);
  }
  const ok = E.claimQuest(s, reviewQuest.id, NOW);
  assert.equal(ok.ok, true);
  assert.ok(ok.xp > 0);
  assert.equal(E.claimQuest(s, reviewQuest.id, NOW).reason, 'claimed');
});

test('skills: level, prerequisite and point gates are observable', () => {
  const s = fresh();
  assert.equal(E.unlockSkill(s, 'tasting-2', NOW).reason, 'level');
  s.profile.xp = E.xpForLevel(10);
  s.profile.skillPoints = 5;
  assert.equal(E.unlockSkill(s, 'tasting-1', NOW).ok, true);
  assert.equal(E.unlockSkill(s, 'tasting-1', NOW).reason, 'already_unlocked');
  assert.equal(E.unlockSkill(s, 'tasting-2', NOW).ok, true);
  s.profile.skillPoints = 0;
  const noPoints = E.unlockSkill(s, 'tasting-3', NOW);
  assert.equal(noPoints.ok, false);
  assert.equal(noPoints.reason, 'points');
});

test('achievements: level and stat conditions unlock with rewards', () => {
  const s = fresh();
  s.profile.xp = E.xpForLevel(5);
  const unlocked = E.checkAchievements(s, NOW);
  assert.ok(unlocked.some((a) => a.id === 'a-level-5'));
  assert.ok(s.profile.skillPoints >= 1);
});

test('normalize: partial saves are repaired, bad mentor data dropped', () => {
  const raw = {
    profile: { name: '旧档', xp: 50, onboarded: true },
    notes: [{ cigar: '旧茄' }, { nope: true }],
    mentor: { plan: { lessons: [{ id: 'w1l1', doneDay: '2026-12-01' }] }, session: { stageIdx: 99 } }
  };
  const s = E.normalizeState(raw, NOW);
  assert.equal(s.profile.xp, 50);
  assert.equal(s.notes.length, 1);
  assert.equal(s.mentor.plan.lessons.length, 12);
  assert.equal(s.mentor.plan.lessons.find((l) => l.id === 'w1l1').doneDay, '2026-12-01');
  assert.ok(s.mentor.session.stageIdx <= 7);
});

test('import/export: round trip and strict validation', () => {
  const s = fresh();
  E.saveTastingNote(s, { cigar: 'A', flavors: ['雪松'] }, NOW);
  const payload = E.exportPayload(s, NOW);
  const v = E.validateImport(JSON.parse(JSON.stringify(payload)), NOW);
  assert.equal(v.ok, true);
  assert.equal(v.state.notes.length, 1);
  assert.equal(E.validateImport({ app: 'x' }, NOW).reason, 'not_cigar_mentor');
  assert.equal(E.validateImport({ app: 'cigar-mentor', version: 99, state: {} }, NOW).reason, 'newer_version');
  assert.equal(E.validateImport(null, NOW).reason, 'invalid_state');
});

test('overview: stable summary with mentor plan and quests', () => {
  const s = fresh();
  const o = E.overview(s, NOW);
  assert.equal(o.totalCards, DATA.CARDS.length);
  assert.equal(o.dueCount, 0);
  assert.equal(o.newCount, DATA.CARDS.length);
  assert.equal(o.quests.length, 3);
  assert.equal(o.mentor.hasPlan, true);
  assert.equal(o.mentor.next.id, 'w1l1');
  assert.equal(o.level.level, 1);
  assert.ok(o.series.length === 14);
});

test('tip of day is deterministic and non-empty', () => {
  const a = E.tipOfDay(NOW);
  const b = E.tipOfDay(NOW + 3600 * 1000);
  assert.equal(typeof a, 'string');
  assert.ok(a.length > 4);
  assert.equal(a, b);
});

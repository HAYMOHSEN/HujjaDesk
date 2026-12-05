'use strict';
/** Builds and updates review sessions (pure functions, unit-tested). */
const crypto = require('crypto');
const { Store } = require('./store');

const STATUSES = new Set(['new', 'needs-work', 'ready', 'dismissed']);
const MAX_NOTES = 20000;

function stripReport(report) {
  const { questions, ...rest } = report;
  return rest;
}

function createSession({ file, job, persona, lang, maxQuestions, includeNotes }) {
  const now = new Date().toISOString();
  const r = job.report;
  return {
    id: Store.newId(),
    schema: 1,
    createdAt: now,
    updatedAt: now,
    file: { name: file.name, ext: file.ext, size: file.size, path: file.path || null },
    persona: r.persona,
    lang: r.lang,
    questionLang: lang,
    maxQuestions,
    includeNotes,
    docType: job.docType,
    meta: job.meta,
    truncated: !!job.truncated,
    report: stripReport(r),
    questions: r.questions,
    sections: job.sections,
    history: [{ at: now, score: r.readiness.score, open: r.questions.length }],
  };
}

/**
 * Re-check: replace engine questions with the new run, keep the user's notes/status for
 * questions that still apply, keep the user's own questions, and report what changed.
 */
function mergeRecheck(session, job) {
  const r = job.report;
  const old = new Map(session.questions.map((q) => [q.id, q]));
  const fresh = r.questions.map((q) => {
    const prev = old.get(q.id);
    return prev ? { ...q, status: prev.status, notes: prev.notes, practiced: prev.practiced || 0 } : q;
  });
  const userQs = session.questions.filter((q) => q.origin === 'user');
  const newIds = new Set(fresh.map((q) => q.id));
  const resolved = session.questions.filter((q) => q.origin === 'engine' && q.type !== 'classic' && !newIds.has(q.id) && q.status !== 'dismissed').length;
  const added = fresh.filter((q) => !old.has(q.id) && q.type !== 'classic').length;
  const all = [...fresh, ...userQs];
  all.forEach((q, i) => { q.n = i + 1; });
  const now = new Date().toISOString();
  const next = {
    ...session,
    report: stripReport(r),
    questions: all,
    sections: job.sections,
    meta: job.meta,
    truncated: !!job.truncated,
    docType: job.docType,
    history: [...(session.history || []), { at: now, score: r.readiness.score, open: all.length }].slice(-30),
  };
  return { session: next, delta: { resolved, added, before: session.report.readiness.score, after: r.readiness.score } };
}

function updateQuestion(session, qid, patch) {
  const q = session.questions.find((x) => x.id === qid);
  if (!q) return null;
  if (patch && typeof patch.status === 'string' && STATUSES.has(patch.status)) q.status = patch.status;
  if (patch && typeof patch.notes === 'string') q.notes = patch.notes.slice(0, MAX_NOTES);
  if (patch && patch.practiced === true) {
    q.practiced = (q.practiced || 0) + 1;
    q.lastPracticedAt = new Date().toISOString();
  }
  return q;
}

function addQuestion(session, { question, defense, category }) {
  const qText = String(question || '').trim().slice(0, 1000);
  if (!qText) return null;
  const q = {
    id: `u-${crypto.randomBytes(5).toString('hex')}`,
    type: 'custom',
    origin: 'user',
    severity: 'standard',
    category: String(category || '').trim().slice(0, 120),
    question: qText,
    defense: String(defense || '').trim().slice(0, 4000),
    refs: [],
    excerpt: null,
    status: 'new',
    notes: '',
    practiced: 0,
  };
  session.questions.push(q);
  session.questions.forEach((x, i) => { x.n = i + 1; });
  return q;
}

function deleteQuestion(session, qid) {
  const i = session.questions.findIndex((q) => q.id === qid && q.origin === 'user');
  if (i < 0) return false;
  session.questions.splice(i, 1);
  session.questions.forEach((x, k) => { x.n = k + 1; });
  return true;
}

module.exports = { createSession, mergeRecheck, updateQuestion, addQuestion, deleteQuestion, STATUSES };

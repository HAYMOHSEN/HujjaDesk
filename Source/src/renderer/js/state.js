// Shared application state and a small event bus.
export const api = window.hujja;

export const S = {
  boot: null, // data from app:init
  settings: null,
  personas: [],
  sessions: [],
  current: null, // open review session
  view: 'home',
  pending: { file: null, persona: null, lang: null, count: null, notes: null },
  review: { tab: 'questions', filter: 'all', search: '', selected: null },
  rehearse: { filter: 'all', shuffle: false, order: [], index: 0, revealed: false, results: {}, startAt: 0 },
  busy: false,
};

const listeners = new Map();
export function on(evt, fn) {
  if (!listeners.has(evt)) listeners.set(evt, new Set());
  listeners.get(evt).add(fn);
  return () => listeners.get(evt).delete(fn);
}
export function emit(evt, payload) {
  for (const fn of listeners.get(evt) || []) {
    try { fn(payload); } catch (e) { console.error(e); }
  }
}

export function persona(id) {
  return S.personas.find((p) => p.id === id) || S.personas[0];
}

export function activeQuestions(session = S.current) {
  return session ? session.questions.filter((q) => q.status !== 'dismissed') : [];
}

export function sevOf(q) { return q.origin === 'user' ? 'custom' : q.severity; }

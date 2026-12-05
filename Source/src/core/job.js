'use strict';
/** One analysis job: read a file (or reuse stored sections) and run the review engine. */
const path = require('path');
const { extractDocument } = require('./extract');
const { analyze } = require('./engine/engine');
const { HujjaError } = require('./extract/errors');

/**
 * @param {object} msg
 * @param {string} [msg.filePath]
 * @param {Array} [msg.sections] previously extracted sections (re-analysis without the file)
 * @param {string} [msg.docName]
 * @param {string} [msg.docType]
 * @param {string} msg.persona
 * @param {string} msg.lang en|ar|auto
 * @param {number} msg.maxQuestions
 * @param {boolean} msg.includeNotes
 * @param {(stage:string)=>void} [progress]
 */
async function runJob(msg, progress = () => {}) {
  let sections = msg.sections;
  let docType = msg.docType || '';
  let meta = msg.meta || {};
  let truncated = !!msg.truncated;
  const docName = msg.docName || (msg.filePath ? path.basename(msg.filePath) : 'Untitled');
  if (!Array.isArray(sections)) {
    if (!msg.filePath) throw new HujjaError('internal', 'no input');
    progress('read');
    const doc = await extractDocument(msg.filePath);
    sections = doc.sections;
    docType = doc.type;
    meta = doc.meta;
    truncated = doc.truncated;
  }
  progress('review');
  const report = analyze({
    docName, docType, sections, persona: msg.persona, lang: msg.lang, maxQuestions: msg.maxQuestions, includeNotes: msg.includeNotes,
  });
  return { report, sections, meta, docType, truncated };
}

module.exports = { runJob };

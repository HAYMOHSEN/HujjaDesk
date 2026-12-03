'use strict';
/**
 * Bounded XML → lightweight tree.  No DTD / entity expansion (saxes does not
 * expand custom entities; a DOCTYPE is rejected outright), limited depth and size.
 */
const { SaxesParser } = require('saxes');
const { HujjaError } = require('./errors');

const MAX_DEPTH = 256;
const MAX_NODES = 1500000;

/** @typedef {{n:string, a:Object<string,string>, c:Array<XNode|string>}} XNode */

function parseXml(xml, { maxNodes = MAX_NODES } = {}) {
  if (typeof xml !== 'string') throw new HujjaError('corrupt', 'xml: not text');
  const parser = new SaxesParser({ xmlns: false, position: false });
  const root = { n: '#root', a: {}, c: [] };
  const stack = [root];
  let nodes = 0;
  let failure = null;

  parser.on('doctype', () => { failure = new HujjaError('corrupt', 'xml: DOCTYPE not allowed'); });
  parser.on('opentag', (tag) => {
    if (failure) return;
    if (++nodes > maxNodes) { failure = new HujjaError('too_large', 'xml: too many nodes'); return; }
    if (stack.length > MAX_DEPTH) { failure = new HujjaError('corrupt', 'xml: nesting too deep'); return; }
    const el = { n: tag.name, a: tag.attributes, c: [] };
    stack[stack.length - 1].c.push(el);
    if (!tag.isSelfClosing) stack.push(el);
  });
  parser.on('closetag', (tag) => {
    if (failure) return;
    if (!tag.isSelfClosing && stack.length > 1) stack.pop();
  });
  parser.on('text', (t) => {
    if (failure || !t) return;
    stack[stack.length - 1].c.push(t);
  });
  parser.on('cdata', (t) => {
    if (failure || !t) return;
    stack[stack.length - 1].c.push(t);
  });
  parser.on('error', (e) => { if (!failure) failure = new HujjaError('corrupt', `xml: ${e.message}`); });

  try {
    parser.write(xml);
    if (!failure) parser.close();
  } catch (e) {
    if (!failure) failure = new HujjaError('corrupt', `xml: ${e.message}`);
  }
  if (failure) throw failure;
  return root;
}

const local = (name) => {
  const i = name.indexOf(':');
  return i >= 0 ? name.slice(i + 1) : name;
};

/** Depth-first visit; return false from fn to skip children. */
function walk(node, fn) {
  const stack = [node];
  while (stack.length) {
    const cur = stack.pop();
    if (typeof cur === 'string') continue;
    if (fn(cur) === false) continue;
    for (let i = cur.c.length - 1; i >= 0; i--) stack.push(cur.c[i]);
  }
}

function findFirst(node, name) {
  let found = null;
  walk(node, (el) => {
    if (found) return false;
    if (el.n === name) { found = el; return false; }
    return true;
  });
  return found;
}

function children(node, name) {
  return node.c.filter((x) => typeof x !== 'string' && (!name || x.n === name));
}

module.exports = { parseXml, walk, findFirst, children, local };

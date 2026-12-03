'use strict';
/**
 * Minimal, defensive ZIP reader for OOXML / ODF documents.
 * Reads only the entries asked for, enforces per-entry and total decompressed size
 * limits (zip-bomb protection) and validates declared sizes.
 */
const yauzl = require('yauzl');
const { HujjaError } = require('./errors');

const DEFAULT_LIMITS = {
  maxEntries: 20000,
  maxEntryBytes: 60 * 1024 * 1024, // a single XML part
  maxTotalBytes: 250 * 1024 * 1024, // everything we inflate for one document
};

function openZip(filePath, limits = {}) {
  const L = { ...DEFAULT_LIMITS, ...limits };
  return new Promise((resolve, reject) => {
    yauzl.open(filePath, { lazyEntries: true, autoClose: false, validateEntrySizes: true, strictFileNames: false, decodeStrings: true }, (err, zip) => {
      if (err) return reject(new HujjaError('corrupt', `zip: ${err.message}`));
      const entries = new Map();
      let count = 0;
      let total = 0;
      zip.on('error', (e) => reject(new HujjaError('corrupt', `zip: ${e.message}`)));
      zip.on('entry', (entry) => {
        if (++count > L.maxEntries) {
          zip.close();
          return reject(new HujjaError('corrupt', 'zip: too many entries'));
        }
        const name = entry.fileName.replace(/\\/g, '/').replace(/^\/+/, '');
        if (!name.endsWith('/')) entries.set(name.toLowerCase(), entry);
        zip.readEntry();
      });
      zip.on('end', () => {
        const api = {
          names: () => [...entries.keys()],
          has: (name) => entries.has(String(name).toLowerCase()),
          /** @returns {Promise<string|null>} */
          readText(name, maxBytes = L.maxEntryBytes) {
            const entry = entries.get(String(name).toLowerCase());
            if (!entry) return Promise.resolve(null);
            if (entry.isEncrypted && entry.isEncrypted()) return Promise.reject(new HujjaError('encrypted', 'zip entry encrypted'));
            if (entry.uncompressedSize > maxBytes) return Promise.reject(new HujjaError('too_large', `entry ${name} is ${entry.uncompressedSize} bytes`));
            if (total + entry.uncompressedSize > L.maxTotalBytes) return Promise.reject(new HujjaError('too_large', 'document expands beyond the safety limit'));
            return new Promise((res, rej) => {
              zip.openReadStream(entry, (e, stream) => {
                if (e) return rej(new HujjaError('corrupt', `zip read: ${e.message}`));
                const chunks = [];
                let got = 0;
                stream.on('data', (c) => {
                  got += c.length;
                  if (got > maxBytes || total + got > L.maxTotalBytes) {
                    stream.destroy();
                    rej(new HujjaError('too_large', 'entry exceeds the safety limit'));
                    return;
                  }
                  chunks.push(c);
                });
                stream.on('error', (se) => rej(new HujjaError('corrupt', `zip stream: ${se.message}`)));
                stream.on('end', () => {
                  total += got;
                  const buf = Buffer.concat(chunks);
                  let text = buf.toString('utf8');
                  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
                  res(text);
                });
              });
            });
          },
          close() { try { zip.close(); } catch { /* ignore */ } },
        };
        resolve(api);
      });
      zip.readEntry();
    });
  });
}

module.exports = { openZip, DEFAULT_LIMITS };

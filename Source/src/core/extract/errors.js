'use strict';

/**
 * Error codes understood by the UI:
 *  unsupported    – file type HujjaDesk does not read
 *  legacy_format  – old binary .ppt/.doc: save as .pptx/.docx
 *  encrypted      – password-protected document
 *  corrupt        – damaged / not a valid document
 *  too_large      – over the size or expansion limits
 *  empty          – zero-byte file
 *  no_text        – no readable text (e.g. scanned PDF without a text layer)
 *  not_found      – file missing or unreadable
 *  timeout        – reading took too long and was stopped
 *  internal       – unexpected failure
 */
class HujjaError extends Error {
  constructor(code, detail) {
    super(detail || code);
    this.code = code;
  }
}

module.exports = { HujjaError };

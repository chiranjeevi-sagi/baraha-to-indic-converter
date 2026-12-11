/* Reading an attached file into text.

     .brh .txt   Baraha files are plain text. The newer KYVeda ones are
                 UTF-8 and the older ones Windows-1252 (a curly quote in an
                 English note is the only non-ASCII byte they hold), so
                 UTF-8 is tried first and Windows-1252 is the fallback.
                 UTF-16 is read when a byte-order mark says so.
     .docx       a zip of XML, so it needs no library: find
                 word/document.xml, inflate it with DecompressionStream and
                 take the text runs, one line per paragraph. Only a .docx
                 that holds Unicode text can be read. KYVeda's "Sanskrit",
                 "Malayalam" and "Baraha" .docx files are typeset in Baraha's
                 own fonts (BRH Devanagari and friends), whose characters are
                 glyph numbers rather than letters -- those are refused with
                 a pointer to the .brh file beside them.

   Errors carry a `code`. */

(function (root) {
  "use strict";

  class FileError extends Error {
    constructor(code) { super(code); this.code = code; }
  }

  const MAX_BYTES = 16 << 20;
  const TEXT_EXT = ["brh", "txt", "text", "docx"];

  async function readFile(file) {
    const ext = /\.([a-z0-9]+)$/i.exec(file.name || "")?.[1].toLowerCase();
    if (ext && !TEXT_EXT.includes(ext)) throw new FileError("notText");
    if (file.size > MAX_BYTES) throw new FileError("tooBig");
    return readBytes(new Uint8Array(await file.arrayBuffer()));
  }

  async function readBytes(buf) {
    if (!buf.length) throw new FileError("empty");
    const text = isZip(buf) ? await readDocx(buf) : decode(buf);
    const clean = text.replace(/\r\n?/g, "\n").replace(/\uFEFF/g, "");
    if (!clean.trim()) throw new FileError("empty");
    return clean;
  }

  const isZip = b => b[0] === 0x50 && b[1] === 0x4b;

  function decode(buf) {
    if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
      return new TextDecoder("utf-8").decode(buf.subarray(3));
    }
    if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf.subarray(2));
    if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder("utf-16be").decode(buf.subarray(2));
    if (buf.includes(0)) throw new FileError("notText");      // a binary file
    try {
      return new TextDecoder("utf-8", { fatal: true }).decode(buf);
    } catch {
      return new TextDecoder("windows-1252").decode(buf);
    }
  }

  /* ---------- .docx ---------- */

  async function readDocx(buf) {
    const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const entry = findEntry(dv, buf, "word/document.xml");
    if (!entry) throw new FileError("notText");
    const xml = new TextDecoder("utf-8").decode(await inflate(entry));
    const text = docxRuns(xml);
    // glyph-encoded Baraha fonts: no Indic letters, and a real share of the
    // text set in a BRH font (a Baraha-text document in Arial may still use
    // one for a handful of signs)
    if (!/[\u0900-\u0D7F]/.test(text) && brhShare(xml) > 0.1) throw new FileError("legacyFont");
    return text;
  }

  function brhShare(xml) {
    let brh = 0, all = 0;
    for (const [run] of xml.matchAll(/<w:r[\s>][\s\S]*?<\/w:r>/g)) {
      const n = [...run.matchAll(/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g)]
        .reduce((k, m) => k + m[1].trim().length, 0);
      all += n;
      if (/w:(?:ascii|hAnsi|cs)="BRH /.test(run)) brh += n;
    }
    return all ? brh / all : 0;
  }

  function findEntry(dv, buf, wanted) {
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new FileError("notText");
    let at = dv.getUint32(eocd + 16, true);
    const count = dv.getUint16(eocd + 10, true);
    for (let k = 0; k < count; k++) {
      if (at + 46 > buf.length || dv.getUint32(at, true) !== 0x02014b50) break;
      const nameLen = dv.getUint16(at + 28, true);
      const name = new TextDecoder("utf-8").decode(buf.subarray(at + 46, at + 46 + nameLen));
      if (name === wanted) {
        return {
          buf, dv,
          method: dv.getUint16(at + 10, true),
          size: dv.getUint32(at + 20, true),
          header: dv.getUint32(at + 42, true),
        };
      }
      at += 46 + nameLen + dv.getUint16(at + 30, true) + dv.getUint16(at + 32, true);
    }
    return null;
  }

  async function inflate({ buf, dv, method, size, header }) {
    if (dv.getUint32(header, true) !== 0x04034b50) throw new FileError("notText");
    const start = header + 30 + dv.getUint16(header + 26, true) + dv.getUint16(header + 28, true);
    const data = buf.subarray(start, start + size);
    if (method === 0) return data;
    if (method !== 8) throw new FileError("notText");
    if (typeof DecompressionStream !== "function") throw new FileError("docxUnsupported");
    try {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      throw new FileError("notText");
    }
  }

  // Paragraphs and explicit breaks end lines; Word splits one line into
  // several runs wherever the font changes (it does for the swara marks), so
  // runs inside a paragraph are joined with nothing between them.
  function docxRuns(xml) {
    const at = xml.indexOf("<w:body");
    return (at >= 0 ? xml.slice(at) : xml)
      .split(/<\/w:p>|<w:br\s*\/?>/)
      .map(part => [...part.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>|<w:tab\/>/g)]
        .map(m => (m[0] === "<w:tab/>" ? "\t" : unescapeXml(m[1]))).join(""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n");
  }

  const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  function unescapeXml(s) {
    return s.replace(/&(#x?[0-9a-fA-F]+|[a-z]+);/g, (whole, body) => {
      if (body[0] !== "#") return NAMED[body] ?? whole;
      const code = body[1] === "x" || body[1] === "X"
        ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : whole;
    });
  }

  const api = { readFile, readBytes, FileError };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Files = api;
})(this);

/* Where a selection in one text sits in the other.

   The input and its conversion have the same lines, and almost always the
   same words on each line, so a selection maps by line and then by word:
   the words it touches on one side become the same words on the other.
   Where a line's words do not pair up (a <lang> tag removed, a stray space
   before a swara), the selection keeps its relative position in the line. */

(function (root) {
  "use strict";

  // [start, end] of every word on a line, offsets relative to the line
  function words(line) {
    const out = [], re = /\S+/g;
    let m;
    while ((m = re.exec(line))) out.push([m.index, m.index + m[0].length]);
    return out;
  }

  function lineStarts(text) {
    const s = [0];
    for (let i = text.indexOf("\n"); i !== -1; i = text.indexOf("\n", i + 1)) s.push(i + 1);
    return s;
  }

  function lineOf(starts, pos) {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= pos) lo = mid; else hi = mid - 1;
    }
    return lo;
  }

  // one end of the selection, `side` 0 for its start and 1 for its end
  function mapPoint(from, to, fs, ts, pos, side) {
    const li = Math.min(lineOf(fs, pos), ts.length - 1);
    const fLine = from.slice(fs[li], (fs[li + 1] ?? from.length + 1) - 1);
    const tLine = to.slice(ts[li], (ts[li + 1] ?? to.length + 1) - 1);
    const off = pos - fs[li];
    const fw = words(fLine), tw = words(tLine);
    if (fw.length && fw.length === tw.length) {
      // the word this end falls in, or the next one (start) / previous (end)
      let k;
      if (side === 0) {
        k = fw.findIndex(w => off < w[1]);
        if (k === -1) k = fw.length - 1;
      } else {
        k = fw.length - 1;
        while (k > 0 && off <= fw[k][0]) k--;
      }
      return ts[li] + tw[k][side];
    }
    const frac = fLine.length ? off / fLine.length : 0;
    return ts[li] + Math.round(frac * tLine.length);
  }

  function locate(from, to, start, end) {
    const fs = lineStarts(from), ts = lineStarts(to);
    let s = mapPoint(from, to, fs, ts, start, 0);
    let e = mapPoint(from, to, fs, ts, end, 1);
    if (e < s) e = s;
    return [s, e];
  }

  const api = { locate };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Locate = api;
})(this);

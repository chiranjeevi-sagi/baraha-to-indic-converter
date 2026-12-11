/* Baraha (the KYVeda / vedavms.in source format) -> Devanagari Unicode.

   Baraha is plain ASCII. The swaras are ordinary characters written AFTER
   the syllable they belong to:

       q  anudatta         -> U+0952  ॒
       #  svarita          -> U+0951  ॑
       $  dirgha svarita   -> U+1CDA  ᳚
          udatta is unmarked

       aqgnimI$LE puqrOhi#taM   ->   अ॒ग्निमी᳚ळे पु॒रोहि॑तं

   The same texts are kept in three spellings of the marks, and all three
   are read without being told which one it is:

       q # $           the Sanskrit / Malayalam .brh files
       / + %           the Tamil .brh files (and @ # $ in older ones); these
                       also write 2 3 4 after a syllable -- the superscripts
                       Tamil script needs (d3 = த³). The letters already say
                       which consonant it is (d, dh), so the digits are only
                       display hints and are dropped.
       @an @sv @ds @av VedaVMS's newer sources (only when every @ is one of
                       these, since a bare @ is the Tamil files' anudatta)

   Signs, as the VedaVMS engine and KYVeda's own Unicode exports write them:

       (gm) (gM) (gm~)  ꣳ  U+A8F3, the Taittiriya "gum" before s, s, s, h, r
       (gg)             ꣴ  U+A8F4, its long-vowel form
       ~M               ँ  U+0901, the nasalised y/v/l -- written at the start
                           of the next word, so it is joined to it with
                           NBSP + ZWJ the way VedaVMS does, which keeps fonts
                           from drawing a dotted circle under it
       &                ऽ  avagraha
       | ||             । ॥
       ^                ZWNJ (a ligature break -- pUr^vAMga)
       C^^r             र्C: the repha written after its consonant. KYVeda
                           has the same mantra as Ud^^rdhvali~ggAyaq in TA 5-6
                           and Urddhvali~ggAyaq in the Siva Stuti.
       .                kept as written: var.Shati -> वर्.षति, the Taittiriya
                           way of showing r before a sibilant (KYVeda's
                           Unicode text keeps it too)
       OM Oum           ॐ

   What is NOT converted: anything between <lang=eng> and <lang=def>, and
   references -- (A12), (10), TS 1.1.2.1, (T.B.3.3 10.3) -- which the files
   mix into the mantra text. Everything else that is not Baraha passes
   through unchanged, so a stray English word is visible rather than lost. */

(function (root) {
  "use strict";

  const ANUDATTA = "॒", SVARITA = "॑", DIRGHA = "᳚";
  const VIRAMA = "्", ANUSVARA = "ं", VISARGA = "ः";
  const CANDRABINDU = "ँ", ZWNJ = "\u200C", ZWJ = "\u200D", NBSP = "\u00A0";
  const GUM = "ꣳ", GGUM = "ꣴ";
  const ACCENTS = ANUDATTA + SVARITA + DIRGHA;

  const VOWELS = {             // Baraha -> [independent, sign]
    a: ["अ", ""], A: ["आ", "ा"], aa: ["आ", "ा"],
    i: ["इ", "ि"], I: ["ई", "ी"], ee: ["ई", "ी"],
    u: ["उ", "ु"], U: ["ऊ", "ू"], oo: ["ऊ", "ू"],
    Ru: ["ऋ", "ृ"], RU: ["ॠ", "ॄ"], lRu: ["ऌ", "ॢ"], lRU: ["ॡ", "ॣ"],
    // Sanskrit has only the long e and o. The Sanskrit files write e/o and
    // the others E/O (Baraha's long vowels); both are the same letter here.
    e: ["ए", "े"], E: ["ए", "े"], ai: ["ऐ", "ै"],
    o: ["ओ", "ो"], O: ["ओ", "ो"], au: ["औ", "ौ"], ou: ["औ", "ौ"],
  };
  const CONSONANTS = {
    k: "क", kh: "ख", K: "ख", g: "ग", gh: "घ", G: "घ",
    "~g": "ङ", "~G": "ङ", "~N": "ङ",
    c: "च", ch: "च", C: "छ", Ch: "छ", j: "ज", jh: "झ", J: "झ",
    "~j": "ञ", "~J": "ञ",
    T: "ट", Th: "ठ", TH: "ठ", D: "ड", Dh: "ढ", DH: "ढ", N: "ण",
    t: "त", th: "थ", d: "द", dh: "ध", n: "न", "~n": "न",
    p: "प", ph: "फ", P: "फ", b: "ब", bh: "भ", B: "भ", m: "म",
    y: "य", Y: "य", r: "र", R: "ऱ", l: "ल", L: "ळ", zh: "ऴ",
    v: "व", V: "व", w: "व", W: "व",
    S: "श", sh: "श", Sh: "ष", shh: "ष", s: "स", h: "ह",
    x: "क्ष", GY: "ज्ञ",
  };
  const byLength = o => Object.keys(o).sort((a, b) => b.length - a.length);
  const VOWEL_KEYS = byLength(VOWELS);
  const CONS_KEYS = byLength(CONSONANTS);
  const VOCALIC = new Set(["Ru", "RU", "lRu", "lRU"]);

  const match = (s, i, keys) => keys.find(k => s.startsWith(k, i)) || null;

  /* ---------- what is not Baraha ---------- */

  const CITATION = /\b(?:TS|TB|TA|RV|R\^V|SV|AV|EAK|ApMB|APMB|MS|KS|SB|VS|T\.\s?[SBA]\.?|R\.\s?V\.?)(?:[\s.\-]*\d[\d.\-]*)+/;
  // a parenthesised reference: no swara marks, and a number in it -- (A12),
  // (10), (TS 3.2.8.4 & TS 3.2.8.5). (dvi) and (gm) have no number and are
  // read as Baraha; a Tamil (d3vi) has only a hint digit and is read too.
  const PAREN = /\([^()\n]*\)/;
  const isReference = inner =>
    !/[a-z][q#$\/+%@]/.test(inner) && /(?:^|[\s.,&\-(])\d|[A-Z]\d/.test(inner);

  /* Split the text into [isBaraha, piece] runs. An English note opens with
     <lang=eng> and closes with <lang=def> -- or with a second <lang=eng>
     that ends its line, which is how many KYVeda files close it (one
     inside a sentence is only a repeat). Tags come in any case and
     sometimes without their ">" (<lang=engSpecial Korvai:-<lang=eng). */
  const TAG = /<lang=(eng|def)>?/gi;
  const LINE_END = /[ \t\r]*(?:\n|$)/y;
  function segments(text) {
    const out = [];
    const push = (baraha, s) => { if (s) out.push([baraha, s]); };
    let english = false, from = 0;
    for (const m of text.matchAll(TAG)) {
      const piece = text.slice(from, m.index);
      LINE_END.lastIndex = m.index + m[0].length;
      const closes = m[1].toLowerCase() === "def" || LINE_END.test(text);
      if (english) {
        push(false, piece);
        english = !closes;                   // a repeat inside the note: drop it
      } else {
        splitRefs(piece, push);
        english = m[1].toLowerCase() === "eng";
      }
      from = m.index + m[0].length;
    }
    const tail = text.slice(from);
    if (english) push(false, tail); else splitRefs(tail, push);
    return out;
  }

  function splitRefs(text, push) {
    let rest = text;
    while (rest) {
      const c = CITATION.exec(rest);
      let p = null;
      const re = new RegExp(PAREN.source, "g");
      for (let m; (m = re.exec(rest));) {
        if (isReference(m[0].slice(1, -1))) { p = m; break; }
      }
      const hit = [c, p].filter(Boolean).sort((a, b) => a.index - b.index)[0];
      if (!hit) { push(true, rest); return; }
      push(true, rest.slice(0, hit.index));
      push(false, hit[0]);
      rest = rest.slice(hit.index + hit[0].length);
    }
  }

  /* ---------- dialects ---------- */

  function normalizeDialect(s) {
    const ats = s.match(/@\w{0,2}/g) || [];
    if (ats.length && ats.every(a => /^@(an|sv|ds|av)$/.test(a))) {
      s = s.replace(/@an/g, "q").replace(/@sv/g, "#")
           .replace(/@ds/g, "$").replace(/@av/g, "&");
    }
    return s.replace(/~ru/g, "Ru").replace(/~rU/g, "RU");      // VedaVMS v2
  }

  // Tamil-file superscript hints: a 2/3/4 straight after a consonant is the
  // tell. Decided on the whole text, stripped from the Baraha runs only (a
  // reference such as (A2) is not a hint).
  const usesHintDigits = s => (s.match(/(?:[bcdgjkptBDGJKPT]h?)[234]/g) || []).length >= 2;
  const stripHints = s => s.replace(/([A-Za-z\/+%@#$q])[234]+/g, "$1");

  /* ---------- the reader ---------- */

  const isLetter = ch => /[A-Za-z]/.test(ch);

  function convertRun(src) {
    // a swara typed after a space belongs to the word before it
    src = src.replace(/[ \t]+([q#$]+)(?=[\s|,.)-]|$)/g, "$1");
    src = src.replace(/(^|[\s(|])(?:OM|Oum|OUM|oUM)(?=[\s|,.)]|$)/g, "$1ॐ");

    const out = [];
    let pending = false;           // a consonant still waiting for its vowel
    const close = () => { if (pending) { out.push(VIRAMA); pending = false; } };
    const n = src.length;
    let i = 0;

    const accentAt = (k) => {
      const ch = src[k];
      if (ch === "q" || ch === "#" || ch === "$") return ch;
      // the Tamil files' marks, only where a mark can stand
      if ("/+%@".includes(ch)) {
        const prev = src[k - 1] || "";
        if (isLetter(prev) || ")/+%@#$".includes(prev) || prev === "q") {
          return { "/": "q", "+": "#", "%": "$", "@": "q" }[ch];
        }
      }
      return null;
    };

    while (i < n) {
      const ch = src[i];

      const acc = accentAt(i);
      if (acc) {
        // collect the run of marks, then put ं/ः before them: the swara
        // belongs to the syllable and fonts draw it over the whole cluster
        const marks = [];
        while (i < n && accentAt(i)) {
          close();
          marks.push({ q: ANUDATTA, "#": SVARITA, $: DIRGHA }[accentAt(i)]);
          i++;
        }
        while (src[i] === "M" || src[i] === "H") {
          out.push(src[i] === "M" ? ANUSVARA : VISARGA);
          i++;
        }
        out.push(marks.join(""));
        continue;
      }

      const gum = /^\((?:gm~?|gM|GM)\)/.exec(src.slice(i, i + 5));
      if (gum) { close(); out.push(GUM); i += gum[0].length; continue; }
      if (src.startsWith("(gg)", i)) { close(); out.push(GGUM); i += 4; continue; }

      if (src.startsWith("~M", i)) {
        close();
        // word-initial (after a space): join it to the word, as VedaVMS does
        let k = out.length;
        while (k > 0 && /^[ \t]+$/.test(out[k - 1])) k--;
        if (k < out.length || out.length === 0) {
          out.length = k;
          out.push(NBSP + ZWJ + CANDRABINDU);
        } else {
          out.push(CANDRABINDU);
        }
        i += 2;
        continue;
      }

      if (ch === "^") {
        let j = i;
        while (src[j] === "^") j++;
        if (j - i >= 2 && src[j] === "r" && pending) {
          // C^^r: put र् before the consonant cluster being built
          let k = out.length - 1;           // the pending consonant
          while (k >= 2 && out[k - 1] === VIRAMA && isConsonant(out[k - 2])) k -= 2;
          out.splice(k, 0, "र", VIRAMA);
          i = j + 1;                        // the r is consumed
          continue;
        }
        if (pending && VOCALIC.has(match(src, j, VOWEL_KEYS))) {
          close();                          // nir^^Ruti -> निर्ऋति
        } else {
          close();
          out.push(ZWNJ);
        }
        i = j;
        continue;
      }

      if (ch === "&") { close(); out.push("ऽ"); i++; continue; }
      if (ch === "|") {
        close();
        if (src[i + 1] === "|") { out.push("॥"); i += 2; } else { out.push("।"); i++; }
        continue;
      }
      if (ch === "M" || ch === "H") {
        close();
        out.push(ch === "M" ? ANUSVARA : VISARGA);
        i++;
        continue;
      }

      // letters: a vocalic vowel (Ru, lRu) wins over r/l + u
      const v = match(src, i, VOWEL_KEYS);
      const c = match(src, i, CONS_KEYS);
      if (v && (VOCALIC.has(v) || !c)) {
        out.push(pending ? VOWELS[v][1] : VOWELS[v][0]);
        pending = false;
        i += v.length;
        continue;
      }
      if (c) {
        close();
        out.push(CONSONANTS[c]);
        pending = true;
        i += c.length;
        continue;
      }

      // anything else -- space, digit, punctuation, the Taittiriya dot, an
      // unknown letter -- ends the cluster and is kept as written
      close();
      out.push(ch);
      i++;
    }
    close();
    return out.join("");
  }

  const CONSONANT_SET = new Set(Object.values(CONSONANTS).filter(c => c.length === 1));
  function isConsonant(s) { return CONSONANT_SET.has(s); }

  function tidy(s) {
    return s
      .replace(/्{2,}/g, VIRAMA)
      // ँ ं ः ꣳ ꣴ before the swara, as KYVeda's Unicode text writes them
      // (पु॒रोहि॑तं → never ॑ before ं; प्रत्यु॑ष्टꣳ॒॒ for pratyu#ShTaq(gm)q)
      .replace(/([\u0951\u0952\u1CDA]+)([\u0901\u0902\u0903\uA8F3\uA8F4]+)/g, "$2$1");
  }

  /* The files mix untagged English notes into the text ("Not to chant padam
     while chanting Ghanam"). A line with no swara mark and no danda that
     reads like English is left as it is, rather than spelled out in
     Devanagari as nonsense. */
  const ENGLISH = new Set(("the of for and is to in with from this that by be are as on " +
    "or not at it an all which have has given only please see note notes").split(" "));
  function isEnglishLine(line) {
    if (/[a-zA-Z][q#$\/+%@]|\||\(g[mg]\)/.test(line)) return false;
    if (/^\s*(?:ver|dt)\.?\s*\d/i.test(line)) return true;   // "ver 3.1 dt 31st July 2025"
    const words = line.toLowerCase().match(/[a-z]+/g) || [];
    return words.filter(w => ENGLISH.has(w)).length >= 2;
  }

  function convertBaraha(s, hints) {
    return s.split("\n")
      .map(line => (isEnglishLine(line) ? line
        : tidy(convertRun(hints ? stripHints(line) : line))))
      .join("\n");
  }

  function barahaToDevanagari(text) {
    if (!text) return "";
    text = normalizeDialect(text.replace(/\r\n?/g, "\n"));
    const hints = usesHintDigits(text);
    return segments(text)
      .map(([baraha, s]) => (baraha ? convertBaraha(s, hints) : s))
      .join("");
  }

  /* Does this Latin text look like Baraha rather than IAST or English? */
  function looksLikeBaraha(text) {
    const marks = (text.match(/[a-zA-Z][q#$]|[a-zA-Z][\/+%][a-zA-Z(\s]|\(g[mg]\)|~M|[a-z][A-Z]/g) || []).length;
    return marks > 0;
  }

  const api = { barahaToDevanagari, looksLikeBaraha };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Baraha = api;
})(this);

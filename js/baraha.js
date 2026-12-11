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

  const CITATION = /\b(?:[Rr][Ee][Ff]\.?\s*[-:]?\s*)?(?:TS|TB|TA|RV|R\^V|SV|AV|EAK|ApMB|APMB|MS|KS|SB|VS|T\.\s?[SBA]\.?|R\.\s?V\.?)(?:[\s.\-]*\d[\d.\-]*)+/;
  // a parenthesised reference: no swara marks, and a number in it -- (A12),
  // (10), (TS 3.2.8.4 & TS 3.2.8.5). (dvi) and (gm) have no number and are
  // read as Baraha; a Tamil (d3vi) has only a hint digit and is read too.
  const PAREN = /\([^()\n]*\)/;
  // a verse number with a letter: 1.14A, 15a, 69b
  // (only where a word starts: a Tamil hint digit follows a swara, ga$3m)
  const LABEL = /(^|[\s(\[,;:\-])(\d+(?:\.\d+)*[A-Za-z])\b/;
  function label(s) {
    const m = LABEL.exec(s);
    return m && Object.assign([m[2]], { index: m.index + m[1].length });
  }
  const isReference = inner =>
    !/[a-z][q#$\/+%@]/.test(inner) && /(?:^|[\s.,&\-(])\d|[A-Z]\d/.test(inner);

  /* Split the text into [isBaraha, piece] runs. An English note opens with
     <lang=eng> and closes with <lang=def> (or any other language, as
     <lang=san>) -- or with a second <lang=eng>
     that ends its line, which is how many KYVeda files close it (one
     inside a sentence is only a repeat). Tags come in any case and
     sometimes without their ">" (<lang=engSpecial Korvai:-<lang=eng), or
     with "/" for "<". */
  const TAG = /[<\/]lang=(eng|def|san|hin|mar|kan|tel|tam|mal|guj|ben|ori|pun|gur|asm|kon|nep)>?/gi;
  const LINE_END = /[ \t\r]*(?:\n|$)/y;
  function segments(text) {
    const out = [];
    const push = (baraha, s) => { if (s) out.push([baraha, s]); };
    let english = false, from = 0;
    for (const m of text.matchAll(TAG)) {
      const piece = text.slice(from, m.index);
      LINE_END.lastIndex = m.index + m[0].length;
      const closes = m[1].toLowerCase() !== "eng" || LINE_END.test(text);
      const rest = english ? noteEnd(piece) : -1;
      if (rest >= 0) {                       // a note left open runs into mantra
        push(false, piece.slice(0, rest));
        splitLines(piece.slice(rest), push);
        english = m[1].toLowerCase() === "eng";
      } else if (english) {
        push(false, piece);
        english = !closes;                   // a repeat inside the note: drop it
      } else {
        splitLines(piece, push);
        english = m[1].toLowerCase() === "eng";
      }
      from = m.index + m[0].length;
    }
    let tail = text.slice(from);
    const rest = english ? noteEnd(tail) : -1;
    if (rest >= 0) { push(false, tail.slice(0, rest)); tail = tail.slice(rest); english = false; }
    if (english) push(false, tail); else splitLines(tail, push);
    return out;
  }

  // A note whose closing tag was left out ("<lang=eng>(3 times) || 8" and then
  // the next mantra), or a stray tag dropped into a line of mantra
  // ("jAqtave#<lang=eng>do maq Ava#ha"): the note ends before the first line
  // that is chanted text -- swara marks on its words, and not English quoting
  // one. Returns where that line starts, or -1.
  function noteEnd(piece) {
    for (let at = 0; at < piece.length;) {
      const next = piece.indexOf("\n", at);
      const line = piece.slice(at, next < 0 ? piece.length : next);
      const marks = (line.match(/[aAiIuUeEoOMH)](?:q(?!u)|[#$])/g) || []).length;
      const english = (line.match(WORD) || []).filter(isEnglishWord).length;
      if (marks >= 2 && english < 2 || at > 0 && marks === 1 && english === 0) return at;
      if (next < 0) break;
      at = next + 1;
    }
    return -1;
  }

  // An English line is kept whole, references and all; the rest of the text
  // has its references cut out.
  function splitLines(text, push) {
    for (const line of text.split(/(\n)/)) {
      if (line === "\n" || isEnglishLine(line)) push(false, line);
      else splitRefs(line, push);
    }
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
      const hit = [c, p, label(rest)].filter(Boolean).sort((a, b) => a.index - b.index)[0];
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
     while chanting Ghanam", "Special Korvai for 1.18", "Expansion of
     A/SAsA/nEtyE/ShA"). A line that reads as English is left as it is, and
     inside a line of mantra a run of two or more English words is kept,
     rather than spelled out in Devanagari as nonsense. The words are ones
     that do not occur as Sanskrit in Baraha; "me", "no", "na" never are. */
  const ENGLISH = new Set((
    "the of for and is to in with from this that by be are as on or not at it an all " +
    "which have has had was were will shall may can should would these those there " +
    "their they them its into also only but if when where whereas then than such each " +
    "other any some more most same both here hence thus viz etc ie eg we our you your " +
    "given see note notes please para paras paragraph section sections page pages " +
    "chapter verse verses line lines ref refer reference references version date " +
    "updated update correction corrections order method first second third last next " +
    "previous following followed follows before after above below end ends start " +
    "beginning chant chanted chanting chants recite recited recitation read reading " +
    "used use using usually generally ideally customary optional alternatively instead " +
    "repeat repeated repetition times once twice thrice include included includes " +
    "special common schools school tradition traditions practice part parts portion " +
    "india indian south north expansion expansions korvai home public function brief " +
    "elaborate appropriate changes change counts count case form deities deity stone " +
    "based picture photo full per added add same type types books book printed " +
    "observed till ignore already incorporated sound sounds represented vedic rig " +
    "performed done do does vary various word words also between whole entire " +
    "ending refers as per original source texts text short long instruction indicating number however during mantra mantras starting " +
    "available definite appearing appears appear copy perform normal").split(/\s+/));
  const BARAHA_MARK = /[a-zA-Z](?:q(?!u)|[#$\/+%@])|\||\(g[mg]\)/;
  const WORD = /[A-Za-z]+/g;
  // any case: the Tamil-convention files write English as they write
  // Baraha, "fOr para 1 tO 8"
  const isEnglishWord = w => ENGLISH.has(w.toLowerCase());
  function isEnglishLine(line) {
    line = line.replace(/([A-Za-z])[234](?=[A-Za-z])/g, "$1");   // "Pa2ra": a hint digit
    if (/^\s*(?:ver|dt)\.?\s*\d/i.test(line)) return true;   // "ver 3.1 dt 31st July 2025"
    const words = (line.replace(new RegExp(CITATION.source, "g"), " ").match(WORD) || [])
      .filter(w => w.length > 1);
    const english = words.filter(isEnglishWord).length;
    const most = english * 2 >= words.length;
    if (!BARAHA_MARK.test(line)) return english >= 2 || (english >= 1 && most);
    // a line with q # $ in it is mantra (its English runs are kept by
    // convertLine); the Tamil / + % @ also stand between English words, as in
    // "Japam/Homam", so there it is the English that decides -- counting only
    // longer words, since "it A A it" in a Ghana line is Sanskrit
    if (/[a-zA-Z](?:q(?!u)|[#$])|\||\(g[mg]\)/.test(line)) return false;
    return words.filter(w => w.length > 2 && isEnglishWord(w)).length >= 3 && most;
  }
  /* Inside a line of mantra, keep each run of two or more English words
     ("Expansion of A/SAsA/nEtyE/ShA") and convert the rest. A word counts
     only when it stands whole, not glued to a swara or a Baraha sign. */
  const WHOLE_WORD = /(^|[^A-Za-z0-9~^&q#$\/+%@])([A-Za-z]+)(?![A-Za-z0-9~^&q#$\/+%@(])/g;
  function convertLine(line, hints) {
    const conv = piece => tidy(convertRun(hints ? stripHints(piece) : piece));
    // "a" only inside a run: "is not a part of"
    const words = [...line.matchAll(WHOLE_WORD)]
      .map(m => Object.assign([m[2]], { index: m.index + m[1].length }))
      .filter(m => isEnglishWord(m[0]) || m[0] === "a");
    const next = j => /^[ \t,;:'"\-]+(?:\d+[ \t,;:'"\-]+)*$/.test(
      line.slice(words[j].index + words[j][0].length, words[j + 1].index));
    let out = "", from = 0;
    for (let i = 0; i < words.length;) {
      if (words[i][0] === "a") { i++; continue; }
      let j = i;
      while (j + 1 < words.length && next(j)
             && (words[j + 1][0] !== "a" || (j + 2 < words.length && next(j + 1)
                 && words[j + 2][0] !== "a"))) j++;
      if (j > i && words.slice(i, j + 1).some(w => w[0].length > 2)) {   // not "it it"
        const s = words[i].index, e = words[j].index + words[j][0].length;
        out += conv(line.slice(from, s)) + line.slice(s, e);
        from = e;
      }
      i = j + 1;
    }
    return out + conv(line.slice(from));
  }

  function convertBaraha(s, hints) {
    return s.split("\n")
      .map(line => convertLine(line, hints))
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

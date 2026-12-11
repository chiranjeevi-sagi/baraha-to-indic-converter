/* Devanagari <-> IAST, Telugu, Kannada, Malayalam and Tamil, swaras kept.

   Everything goes through Devanagari, the way Baraha itself and the Vedic
   Unicode texts do. The swaras (U+0951 ॑, U+0952 ॒, U+1CDA ᳚) and the
   Taittiriya nasals ꣳ ꣴ are shared by every Indic script and are carried
   through unchanged; so are । and ॥.

   The output is written so that tools reading it back get the same
   syllables and the same swaras. Where a script has two ways to write
   something, that decides which:

     Malayalam  word-final consonants with an explicit virama (ന്), not the
                chillu letters (ൻ): readers that go through the common
                transliteration schemes lose a chillu altogether.
     Tamil      Sanskrit in Tamil script marks the voiced and aspirated stops
                with superscripts (த³ = द, த⁴ = ध). The superscript follows the
                vowel sign, before the swara (தே³॒வ), which is how printed
                books write it and the order such readers accept. Visarga is
                ꞉, anusvara ம்ʼ and vocalic r ருʼ, as in the scheme those readers
                use (a plain ம் or ரு would come back as m and ru).
     IAST       anudatta U+0331 ( ̱ ), svarita U+032D ( ̭ ), dirgha svarita ᳚,
                each right after its vowel; ꣳ as m̐, ꣴ as (gg), ँ as ~.

   On the way IN, more is accepted than is written: chillus, the spacing
   candrabindu of the South Indian scripts, Tamil superscripts in either
   position or as Baraha's plain 2/3/4, Baraha's own Latin export (̲ ̍,
   (gm), m̐), and KYVeda's ॅ for the nasal. */

(function (root) {
  "use strict";

  const ACCENTS = "॒॑᳚";
  const VIRAMA = "्";
  const GUM = "ꣳ", GGUM = "ꣴ";
  const isAccent = ch => ACCENTS.includes(ch);
  const isDevaConsonant = ch => /[\u0915-\u0939\u0958-\u095F]/.test(ch);

  /* ---------- Telugu / Kannada / Malayalam: same layout as Devanagari ---------- */

  // the Devanagari letters that have a counterpart at the same offset
  const PARALLEL = [];
  for (let c = 0x0901; c <= 0x0963; c++) PARALLEL.push(c);
  for (let c = 0x0966; c <= 0x096F; c++) PARALLEL.push(c);
  const SKIP = new Set([0x0929, 0x0934, 0x093C, 0x0945, 0x0949, 0x094E, 0x094F,
    0x0950, 0x0951, 0x0952, 0x0953, 0x0954, 0x0955, 0x0956, 0x0957,
    0x0958, 0x0959, 0x095A, 0x095B, 0x095C, 0x095D, 0x095E, 0x095F]);

  function parallelScript(offset, extra) {
    const to = new Map(), from = new Map();
    for (const c of PARALLEL) {
      if (SKIP.has(c)) continue;
      const d = String.fromCharCode(c), t = String.fromCharCode(c + offset);
      to.set(d, t);
      from.set(t, d);
    }
    for (const [d, t] of Object.entries(extra.to || {})) to.set(d, t);
    for (const [t, d] of Object.entries(extra.from || {})) from.set(t, d);
    return { to, from };
  }

  const TELUGU = parallelScript(0x300, {
    to: { "ॐ": "ఓం", "ऴ": "ఴ" },
    from: { "ఀ": "ँ", "ఴ": "ऴ" },
  });
  const KANNADA = parallelScript(0x380, {
    to: { "ॐ": "ಓಂ", "ऴ": "ೞ" },
    from: { "ಀ": "ँ", "ೞ": "ऴ" },
  });
  const MALAYALAM = parallelScript(0x400, {
    to: { "ॐ": "ഓം", "ऴ": "ഴ" },
    from: {
      "ഀ": "ँ", "ഴ": "ऴ",
      // chillus: the consonant with its vowel killed
      "ൺ": "ण्", "ൻ": "न्", "ർ": "र्", "ൽ": "ल्", "ൾ": "ळ्", "ൿ": "क्", "ൔ": "म्",
      "ൕ": "य्", "ൖ": "ऴ्",
    },
  });

  function mapChars(text, table) {
    let out = "";
    for (const ch of text) out += table.has(ch) ? table.get(ch) : ch;
    return out;
  }

  /* ---------- Tamil ---------- */

  const SUP = { 2: "²", 3: "³", 4: "⁴" };
  const TAMIL_CONS = {
    "क": ["க", ""], "ख": ["க", 2], "ग": ["க", 3], "घ": ["க", 4], "ङ": ["ங", ""],
    "च": ["ச", ""], "छ": ["ச", 2], "ज": ["ஜ", ""], "झ": ["ஜ", 2], "ञ": ["ஞ", ""],
    "ट": ["ட", ""], "ठ": ["ட", 2], "ड": ["ட", 3], "ढ": ["ட", 4], "ण": ["ண", ""],
    "त": ["த", ""], "थ": ["த", 2], "द": ["த", 3], "ध": ["த", 4], "न": ["ந", ""],
    "प": ["ப", ""], "फ": ["ப", 2], "ब": ["ப", 3], "भ": ["ப", 4], "म": ["ம", ""],
    "य": ["ய", ""], "र": ["ர", ""], "ल": ["ல", ""], "व": ["வ", ""],
    "श": ["ஶ", ""], "ष": ["ஷ", ""], "स": ["ஸ", ""], "ह": ["ஹ", ""],
    "ळ": ["ள", ""], "ऱ": ["ற", ""], "ऴ": ["ழ", ""], "ऩ": ["ன", ""],
  };
  const TAMIL_VOWELS = {
    "अ": "அ", "आ": "ஆ", "इ": "இ", "ई": "ஈ", "उ": "உ", "ऊ": "ஊ",
    "ऋ": "ருʼ", "ॠ": "ரூʼ", "ऌ": "லுʼ", "ॡ": "லூʼ",
    "ए": "ஏ", "ऐ": "ஐ", "ओ": "ஓ", "औ": "ஔ", "ऎ": "எ", "ऒ": "ஒ",
  };
  const TAMIL_SIGNS = {
    "ा": "ா", "ि": "ி", "ी": "ீ", "ु": "ு", "ू": "ூ",
    "े": "ே", "ै": "ை", "ो": "ோ", "ौ": "ௌ", "ॆ": "ெ", "ॊ": "ொ",
  };
  // vocalic vowel signs are written as virama + the letter
  const TAMIL_VOCALIC_SIGNS = { "ृ": "ருʼ", "ॄ": "ரூʼ", "ॢ": "லுʼ", "ॣ": "லூʼ" };
  const TAMIL_MODS = { "ं": "ம்ʼ", "ः": "꞉", "ँ": "ம்ˮ", "ॐ": "ௐ" };

  function toTamil(deva) {
    let out = "";
    const chars = [...deva];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const cons = TAMIL_CONS[ch];
      if (cons) {
        const sup = cons[1] ? SUP[cons[1]] : "";
        const next = chars[i + 1];
        if (next === VIRAMA) {
          out += cons[0] + "்" + sup; i++;
        } else if (TAMIL_SIGNS[next]) {
          out += cons[0] + TAMIL_SIGNS[next] + sup; i++;
        } else if (TAMIL_VOCALIC_SIGNS[next]) {
          out += cons[0] + "்" + sup + TAMIL_VOCALIC_SIGNS[next]; i++;
        } else {
          out += cons[0] + sup;
        }
        continue;
      }
      if (TAMIL_VOWELS[ch]) { out += TAMIL_VOWELS[ch]; continue; }
      if (TAMIL_MODS[ch]) { out += TAMIL_MODS[ch]; continue; }
      if (/[\u0966-\u096F]/.test(ch)) { out += String.fromCharCode(ch.charCodeAt(0) - 0x0966 + 0x0BE6); continue; }
      out += ch;
    }
    return out;
  }

  // reverse tables
  const TAMIL_BASE = {};          // base letter -> {"": deva, 2: deva, ...}
  for (const [d, [t, s]] of Object.entries(TAMIL_CONS)) {
    (TAMIL_BASE[t] = TAMIL_BASE[t] || {})[s || ""] = d;
  }
  // texts that write ச³ for ज, ஜ⁴ for झ, ந/ன for न
  Object.assign(TAMIL_BASE["ச"], { 3: "ज", 4: "झ" });
  Object.assign(TAMIL_BASE["ஜ"], { 4: "झ", 3: "ज" });
  TAMIL_BASE["ன"] = { "": "न" };
  const TAMIL_SIGN_BACK = {};
  for (const [d, t] of Object.entries(TAMIL_SIGNS)) TAMIL_SIGN_BACK[t] = d;
  TAMIL_SIGN_BACK["ெ"] = "े";            // Sanskrit has only the long e/o
  TAMIL_SIGN_BACK["ொ"] = "ो";
  const TAMIL_VOWEL_BACK = {};
  for (const [d, t] of Object.entries(TAMIL_VOWELS)) if (t.length === 1) TAMIL_VOWEL_BACK[t] = d;
  TAMIL_VOWEL_BACK["எ"] = "ए";
  TAMIL_VOWEL_BACK["ஒ"] = "ओ";
  const SUP_BACK = { "²": 2, "³": 3, "⁴": 4, "₂": 2, "₃": 3, "₄": 4 };

  function fromTamil(text) {
    text = text
      // Baraha's Tamil export: plain digits for the superscripts, its own
      // characters for the marks (the BRH Tamil font draws them)
      .replace(/([\u0B80-\u0BFF॒॑᳚…†‡])([234])/g, (m, a, d) => a + SUP[d])
      .replace(/…/g, "॒").replace(/†/g, "॑").replace(/‡/g, "᳚")
      .replace(/Å/g, "ऽ").replace(/Æ/g, "ँ")
      .replace(/([\u0B80-\u0BFF॒॑᳚])[:ஃ]/g, "$1꞉").replace(/ஃ/g, "꞉")
      .replace(/[\u0BE6-\u0BEF]/g, d => String.fromCharCode(d.charCodeAt(0) - 0x0BE6 + 0x0966));
    const chars = [...text];
    let out = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      // ருʼ / ரூʼ / லுʼ: a vocalic vowel, independent or (after virama) a sign
      if ((ch === "ர" || ch === "ல") && (chars[i + 1] === "ு" || chars[i + 1] === "ூ")
          && chars[i + 2] === "ʼ") {
        const long = chars[i + 1] === "ூ";
        const ind = ch === "ர" ? (long ? "ॠ" : "ऋ") : (long ? "ॡ" : "ऌ");
        const sign = ch === "ர" ? (long ? "ॄ" : "ृ") : (long ? "ॣ" : "ॢ");
        if (out.endsWith(VIRAMA) && isDevaConsonant(out.slice(-2, -1))) {
          out = out.slice(0, -1) + sign;
        } else {
          out += ind;
        }
        i += 2;
        continue;
      }
      if (ch === "ம" && chars[i + 1] === "்" && (chars[i + 2] === "ʼ" || chars[i + 2] === "ˮ")) {
        out += chars[i + 2] === "ʼ" ? "ं" : "ँ";
        i += 2;
        continue;
      }
      const base = TAMIL_BASE[ch];
      if (base) {
        // the superscript may come straight after the letter, after its
        // vowel sign or virama -- gather the whole akshara first
        let j = i + 1, sup = "", sign = "", virama = false, marks = "";
        for (; j < chars.length; j++) {
          const c = chars[j];
          if (SUP_BACK[c] && !sup) { sup = SUP_BACK[c]; continue; }
          // Baraha's Tamil export puts the digit after the swara (தே†3)
          if (isAccent(c)) { marks += c; continue; }
          if (TAMIL_SIGN_BACK[c] && !sign && !virama) { sign = TAMIL_SIGN_BACK[c]; continue; }
          if (c === "்" && !sign && !virama) { virama = true; continue; }
          break;
        }
        out += (base[sup] || base[""]) + (virama ? VIRAMA : sign) + marks;
        i = j - 1;
        continue;
      }
      if (TAMIL_VOWEL_BACK[ch]) { out += TAMIL_VOWEL_BACK[ch]; continue; }
      if (ch === "꞉") { out += "ः"; continue; }
      if (ch === "ௐ") { out += "ॐ"; continue; }
      out += ch;
    }
    return out;
  }

  /* ---------- IAST ---------- */

  const IAST_CONS = {
    "क": "k", "ख": "kh", "ग": "g", "घ": "gh", "ङ": "ṅ",
    "च": "c", "छ": "ch", "ज": "j", "झ": "jh", "ञ": "ñ",
    "ट": "ṭ", "ठ": "ṭh", "ड": "ḍ", "ढ": "ḍh", "ण": "ṇ",
    "त": "t", "थ": "th", "द": "d", "ध": "dh", "न": "n",
    "प": "p", "फ": "ph", "ब": "b", "भ": "bh", "म": "m",
    "य": "y", "र": "r", "ल": "l", "व": "v",
    "श": "ś", "ष": "ṣ", "स": "s", "ह": "h",
    "ळ": "ḻ", "ऱ": "ṟ", "ऴ": "ẓ", "ऩ": "ṉ",
  };
  const IAST_VOWELS = {
    "अ": "a", "आ": "ā", "इ": "i", "ई": "ī", "उ": "u", "ऊ": "ū",
    "ऋ": "ṛ", "ॠ": "ṝ", "ऌ": "ḷ", "ॡ": "ḹ",
    "ए": "e", "ऐ": "ai", "ओ": "o", "औ": "au", "ऎ": "e", "ऒ": "o",
  };
  const IAST_SIGNS = {
    "ा": "ā", "ि": "i", "ी": "ī", "ु": "u", "ू": "ū",
    "ृ": "ṛ", "ॄ": "ṝ", "ॢ": "ḷ", "ॣ": "ḹ",
    "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॆ": "e", "ॊ": "o",
  };
  const IAST_ACCENT = { "॒": "̱", "॑": "̭", "᳚": "᳚" };
  const IAST_MODS = { "ं": "ṃ", "ः": "ḥ", "ँ": "~", [GUM]: "m̐", [GGUM]: "(gg)" };

  function toIAST(deva) {
    const chars = [...deva];
    let out = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      let vowel = null;
      if (IAST_CONS[ch]) {
        const next = chars[i + 1];
        if (next === VIRAMA) { out += IAST_CONS[ch]; i++; continue; }
        out += IAST_CONS[ch];
        if (IAST_SIGNS[next]) { vowel = IAST_SIGNS[next]; i++; } else vowel = "a";
      } else if (IAST_VOWELS[ch]) {
        vowel = IAST_VOWELS[ch];
        // a hiatus (ई॑डि॒त इन्द्र, Baraha's ta^^indra) is aï, not the diphthong ai
        if ((ch === "इ" || ch === "उ") && /a[\u0331\u032D\u1CDA]*$/.test(out)) {
          vowel = ch === "इ" ? "ï" : "ü";
        }
      }
      if (vowel !== null) {
        // Devanagari writes ं ः ꣳ ꣴ before the swara, but the swara is the
        // vowel's, so IAST puts it first: va̭ḥ, śa̭m̐so (śam̭̐so is misread)
        let j = i + 1, accents = "", mods = "";
        for (; j < chars.length; j++) {
          const c = chars[j];
          if (IAST_ACCENT[c]) accents += IAST_ACCENT[c];
          else if (IAST_MODS[c]) mods += IAST_MODS[c];
          else break;
        }
        out += vowel + accents + mods;
        i = j - 1;
        continue;
      }
      if (IAST_MODS[ch]) { out += IAST_MODS[ch]; continue; }
      if (IAST_ACCENT[ch]) { out += IAST_ACCENT[ch]; continue; }
      if (ch === "ऽ") { out += "'"; continue; }
      if (ch === "ॐ") { out += "oṃ"; continue; }
      if (ch === "।") { out += "|"; continue; }
      if (ch === "॥") { out += "||"; continue; }
      if (ch === "\u200C" || ch === "\u200D") continue;
      if (ch === "\u00A0") { out += " "; continue; }
      if (/[\u0966-\u096F]/.test(ch)) { out += String.fromCharCode(ch.charCodeAt(0) - 0x0966 + 0x30); continue; }
      out += ch;
    }
    return out;
  }

  // IAST -> Devanagari. Longest match first; the swaras are combining marks
  // after the vowel, in this page's spelling or Baraha's Latin export.
  const ROMAN_CONS = Object.fromEntries(Object.entries(IAST_CONS).map(([d, r]) => [r, d]));
  Object.assign(ROMAN_CONS, { "ḷ": undefined });
  delete ROMAN_CONS["ḷ"];
  const ROMAN_VOWELS = {
    a: ["अ", ""], "ā": ["आ", "ा"], i: ["इ", "ि"], "ī": ["ई", "ी"],
    u: ["उ", "ु"], "ū": ["ऊ", "ू"], "ṛ": ["ऋ", "ृ"], "ṝ": ["ॠ", "ॄ"],
    "ï": ["इ", "ि"], "ü": ["उ", "ु"],
    "r̥": ["ऋ", "ृ"], "r̥̄": ["ॠ", "ॄ"], "ḷ": ["ऌ", "ॢ"], "ḹ": ["ॡ", "ॣ"], "l̥": ["ऌ", "ॢ"],
    e: ["ए", "े"], "ē": ["ए", "े"], ai: ["ऐ", "ै"], o: ["ओ", "ो"], "ō": ["ओ", "ो"], au: ["औ", "ौ"],
  };
  const ROMAN_ACCENT = {
    "̱": "॒", "̲": "॒",      // macron below / low line
    "̭": "॑", "̍": "॑",      // circumflex below / line above
    "᳚": "᳚", "̎": "᳚",      // double svarita
  };
  const ROMAN_MODS = [
    ["(gm)", GUM], ["(gg)", GGUM], ["ṁ", GUM],
    ["ṃ", "ं"], ["ḥ", "ः"], ["~", "ँ"],
  ];
  const ROMAN_CONS_KEYS = Object.keys(ROMAN_CONS).sort((a, b) => b.length - a.length);
  const ROMAN_VOWEL_KEYS = Object.keys(ROMAN_VOWELS).sort((a, b) => b.length - a.length);

  // NFC would fuse a swara mark into its vowel (u + ̭ = ṷ), so compose
  // everything except the swaras and leave those as separate marks
  const SWARA_MARKS = /[̱̲̭̍̎]/g;
  // ḻ ṟ ṉ are l r n + U+0331, the very mark that is anudatta. They are the
  // letters when they are exactly that and another letter follows (ḻe, ḻya).
  // A swara on a consonant is a closed syllable (स॒पत्नान्॑, वाङ्॒गिरः) and is
  // split off -- except on a bare l r n before a letter, which is read as
  // ḻ ṟ ṉ; the KYVeda texts have no such case.
  function splitSwaras(text) {
    const nfd = text.normalize("NFD");
    return nfd.replace(/([^\u0300-\u036F])([\u0300-\u036F]+)/g, (m, base, marks, at) => {
      const next = nfd[at + m.length] || "";
      if (/[lrnLRN]/.test(base) && marks === "\u0331" && /\p{L}/u.test(next)) {
        return m.normalize("NFC");
      }
      return (base + marks.replace(SWARA_MARKS, "")).normalize("NFC")
        + (marks.match(SWARA_MARKS) || []).join("");
    });
  }

  function fromIAST(text) {
    text = splitSwaras(text).replace(/:'/g, "'").replace(/[’ʼ]/g, "'");
    // m̐ is ꣳ in this page's IAST, but ँ in ISO and in Baraha's Latin export
    // (which spells ꣳ "(gm)"), and in any m̐ that starts a word -- ꣳ never does.
    // Baraha's export is told apart by its swara marks, ̲ and ̍ against this
    // page's ̱ and ̭ ("(gm)" alone is not enough: notes in the files use it).
    const barahaLatin = /[\u0332\u030D]/.test(text) && !/[\u0331\u032D]/.test(text);
    let out = "";
    let pending = false;
    const close = () => { if (pending) { out += VIRAMA; pending = false; } };
    let i = 0;
    const lower = text.toLowerCase();
    while (i < text.length) {
      const acc = ROMAN_ACCENT[text[i]];
      if (acc) { close(); out += acc; i++; continue; }
      if (text.startsWith("m̐", i)) {
        close();
        const wordStart = i === 0 || /[\s\u00A0]/.test(text[i - 1]);
        out += wordStart || barahaLatin ? "ँ" : GUM;
        i += 2;
        continue;
      }
      const mod = ROMAN_MODS.find(([k]) => text.startsWith(k, i));
      if (mod) {
        close();
        // a swara written after ṃ/ḥ still belongs before them in Devanagari
        // order, i.e. after them; Devanagari wants ं/ः first anyway
        out += mod[1];
        i += mod[0].length;
        continue;
      }
      const v = ROMAN_VOWEL_KEYS.find(k => lower.startsWith(k, i));
      const c = ROMAN_CONS_KEYS.find(k => lower.startsWith(k, i));
      if (v && (!c || v.length >= c.length)) {
        out += pending ? ROMAN_VOWELS[v][1] : ROMAN_VOWELS[v][0];
        pending = false;
        i += v.length;
        continue;
      }
      if (c) {
        close();
        out += ROMAN_CONS[c];
        pending = true;
        i += c.length;
        continue;
      }
      close();
      if (text.startsWith("||", i)) { out += "॥"; i += 2; continue; }
      if (text[i] === "|") { out += "।"; i++; continue; }
      if (text[i] === "'") { out += "ऽ"; i++; continue; }
      out += text[i];
      i++;
    }
    close();
    return out.replace(/([\u0951\u0952\u1CDA]+)([\u0901\u0902\u0903\uA8F3\uA8F4]+)/g, "$2$1");
  }

  /* ---------- Devanagari in ---------- */

  function cleanDevanagari(text) {
    return text.normalize("NFC")
      // KYVeda's Unicode text writes the nasal ~M with the candra-e sign
      .replace(/(^|[\s\u00A0\u200D])ॅ/g, "$1ँ")
      // Baraha's exports write the dandas as | and ||
      .replace(/\|\|/g, "॥").replace(/\|/g, "।");
  }

  /* ---------- detection and the public functions ---------- */

  const BLOCKS = {
    devanagari: /[\u0900-\u097F]/g, telugu: /[\u0C00-\u0C7F]/g,
    kannada: /[\u0C80-\u0CFF]/g, malayalam: /[\u0D00-\u0D7F]/g,
    tamil: /[\u0B80-\u0BFF]/g,
  };

  // Which script is this text in? "baraha" and "iast" are the two Latin ones.
  function detect(text, looksLikeBaraha) {
    let best = null, bestN = 0;
    for (const [name, re] of Object.entries(BLOCKS)) {
      const n = (text.match(re) || []).length;
      if (n > bestN) { best = name; bestN = n; }
    }
    const latin = (text.match(/[A-Za-z]/g) || []).length;
    if (best && bestN >= latin / 4) return best;
    if (!latin) return best || "baraha";
    if (/[āīūṛṝḷḹṅñṭḍṇśṣṃḥ̱̲̭̍]/.test(text.normalize("NFC"))) return "iast";
    if (looksLikeBaraha && looksLikeBaraha(text)) return "baraha";
    return "baraha";
  }

  function toDevanagari(text, script) {
    switch (script) {
      case "devanagari": return cleanDevanagari(text);
      case "telugu": return cleanDevanagari(mapChars(text.normalize("NFC"), TELUGU.from));
      case "kannada": return cleanDevanagari(mapChars(text.normalize("NFC"), KANNADA.from));
      case "malayalam": return cleanDevanagari(mapChars(text.normalize("NFC"), MALAYALAM.from));
      case "tamil": return cleanDevanagari(fromTamil(text.normalize("NFC")));
      case "iast": return fromIAST(text);
      default: throw new Error("unknown script " + script);
    }
  }

  function fromDevanagari(deva, script) {
    switch (script) {
      case "devanagari": return deva;
      case "telugu": return mapChars(deva, TELUGU.to);
      case "kannada": return mapChars(deva, KANNADA.to);
      case "malayalam": return mapChars(deva, MALAYALAM.to);
      case "tamil": return toTamil(deva);
      case "iast": return toIAST(deva);
      default: throw new Error("unknown script " + script);
    }
  }

  /* Numbers that belong to the Indic text (॥ 18 ॥, वरुण॒ 12) in Devanagari
     digits, which fromDevanagari then writes in each script's own numerals
     (IAST keeps 0-9). A number next to Latin -- a reference such as TS 1.2.3,
     a label such as 16A, anything on an English line -- is left alone. */
  function nativeDigits(deva) {
    return deva.split("\n").map(line => {
      if (!/[\u0900-\u0965\u0970-\u097F]/.test(line)) return line;
      return line.replace(/\d+(?:\.\d+)*/g, (num, at) =>
        /[A-Za-z]/.test(line[at + num.length] || "")
          || /[A-Za-z][\s.,:;()\-]*$/.test(line.slice(0, at))
          ? num
          : num.replace(/\d/g, d => String.fromCharCode(0x0966 + +d)));
    }).join("\n");
  }

  const SCRIPTS = ["devanagari", "iast", "telugu", "tamil", "kannada", "malayalam"];
  const api = { detect, toDevanagari, fromDevanagari, nativeDigits, SCRIPTS };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Scripts = api;
})(this);

// The converter's checks. No dependencies:
//
//   node tests/run.mjs                 # the word cases, always
//   node tests/fetch-corpus.mjs        # once: the KYVeda files, ~2 MB
//   node tests/run.mjs                 # ...then the corpus checks run too
//
// The corpus checks are the ones that say the rules are right, because they
// compare against what the KYVeda project itself published:
//   - TS 1.1 converted from its .brh against KYVeda's own Unicode Devanagari
//   - one kanda kept in four Baraha spellings, which must agree
//   - every swara mark in a file arrives as exactly one swara in the output
//   - every output script reads back to the same Devanagari

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const HERE = dirname(fileURLToPath(import.meta.url));
const B = require("../js/baraha.js");
const S = require("../js/scripts.js");
const F = require("../js/files.js");
const L = require("../js/locate.js");
const CORPUS = join(HERE, "corpus");

const ZWJ = "\u200D", NBSP = "\u00A0";

/* ---------- word cases ---------- */

const WORDS = [
  // swaras, both e/o conventions (veda-tts's cases)
  ["aqgnimI$LE", "अ॒ग्निमी᳚ळे"],
  ["puqrOhi#taM", "पु॒रोहि॑तं"],
  ["puqrohi#taM", "पु॒रोहि॑तं"],
  ["yaqj~jasya#", "य॒ज्ञस्य॑"],
  ["kRuqNuqShva", "कृ॒णु॒ष्व"],
  ["drUNAqnO&stA#&siq", "द्रूणा॒नोऽस्ता॑ऽसि॒"],
  ["pa~gktiH", "पङ्क्तिः"],
  ["BargO#", "भर्गो॑"],
  // ं ः ꣳ ꣴ come before the swara, as in KYVeda's Unicode text
  ["va#H", "वः॑"],
  ["Baga#M", "भगं॑"],
  ["OM SAntiqH", "ॐ शान्तिः॒"],
  ["pratyu#ShTaq(gm)q rakShaqH", "प्रत्यु॑ष्टꣳ॒॒ रक्षः॒"],
  ["mA&GaSa(gm)#so", "माऽघशꣳ॑सो"],
  ["tapU(gg)#Shi", "तपूꣴ॑षि"],
  // ~M: the nasal at the start of the next word, joined to it (VedaVMS)
  ["SaM ~Mvaru#NaH", "शं" + NBSP + ZWJ + "ँवरु॑णः"],
  // ^^: the repha written after its consonant; a break before a vowel
  ["Ud^^rdhvali~ggAyaq", "ऊर्द्ध्वलिङ्गाय॒"],
  ["~nir^^Rutis", "निर्ऋतिस्"],
  ["pUr^vAMga", "पूर्\u200Cवांग"],
  // the Taittiriya dot is kept, closing the consonant before it
  ["var.Shati", "वर्.षति"],
  ["hu#tir. hUqyate$", "हु॑तिर्. हू॒यते᳚"],
  // references and English notes are left alone
  ["(iqShe - trica#tvAri(gm)Sat ) (A1)", "(इ॒षे - त्रिच॑त्वारिꣳशत् ) (A1)"],
  ["pumA$n puqtro (TS 3.2.8.4 & TS 3.2.8.5)", "पुमा᳚न् पु॒त्रो (TS 3.2.8.4 & TS 3.2.8.5)"],
  ["<lang=eng> Note: recite thrice <lang=def> aqgni", " Note: recite thrice  अ॒ग्नि"],
  ["Not to chant the padam while chanting", "Not to chant the padam while chanting"],
  // the Tamil files: / + % (and @ #) for the swaras, 2 3 4 as hints
  ["A/SI/rdA/3yA da3mpa+tI ru/d3rO%&g3niH", "आ॒शी॒र्दा॒या दम्प॑ती रु॒द्रो᳚ऽग्निः"],
  ["Ru@d3dh4yAsma# ha@vyair ~nama#sOpa@-sad3ya#", "ऋ॒द्ध्यास्म॑ ह॒व्यैर् नम॑सोप॒-सद्य॑"],
  // VedaVMS's newer @an @sv @ds @av
  ["SannO@sv miqtraH vyA@dsKyA tE @avgnE", "शन्नो॑ मि॒त्रः व्या᳚ख्या ते ऽग्ने"],
];

test("Baraha words", () => {
  for (const [brh, deva] of WORDS) {
    assert.equal(B.barahaToDevanagari(brh), deva, brh);
  }
});

const SAMPLE = B.barahaToDevanagari(
  "aqgnimI$LE puqrOhi#taM ~Myaqj~jasya# deqvamRuqtvija$M | hoqtAra#M ratnaqdhAta#maM || " +
  "SaM ~Mvaru#NaH mA&GaSa(gm)#so tapU(gg)#Shi gRuqhaH Ud^^rdhva var.Shati pratyu#ShTaq(gm)q rakShaqH");

test("each script, as written", () => {
  const out = Object.fromEntries(S.SCRIPTS.map(s => [s, S.fromDevanagari(SAMPLE, s).normalize("NFC")]));
  assert.match(out.iast, /^a̱gnimī᳚ḻe pu̱rohi̭taṃ ~ya̱jñasya̭ /);
  assert.ok(out.iast.includes(" mā'ghaśa̭m̐so tapṷ̄(gg)ṣi ".normalize("NFC")));  // swara on the vowel
  assert.match(out.tamil, /^அ॒க்³நிமீ᳚ளே பு॒ரோஹி॑தம்ʼ\s/);   // ~M joins the next word with an NBSP
  assert.match(out.tamil, / தே³॒வம்ருʼ॒த்விஜம்ʼ᳚ /);                  // superscript, then swara
  assert.match(out.tamil, / க்³ருʼ॒ஹ꞉ /);
  assert.match(out.telugu, /^అ॒గ్నిమీ᳚ళే పు॒రోహి॑తం\s/);
  assert.match(out.kannada, /^ಅ॒ಗ್ನಿಮೀ᳚ಳೇ ಪು॒ರೋಹಿ॑ತಂ\s/);
  assert.match(out.malayalam, / വര്.ഷതി /);                         // virama, no chillu
  assert.doesNotMatch(out.malayalam, /[ൺൻർൽൾൿ]/);
});

/* The same text, with the swaras, must survive every script there and back.
   Ignored: the joiners around ँ (spacing only), ॐ, which the Brahmic scripts
   without an OM sign spell ఓం -- the same syllables -- and the one spelling
   IAST has no way to write. */
const comparable = s => s.normalize("NFC").replace(/[\u200C]/g, "")
  .replace(/[\u00A0\u200D]/g, " ").replace(/[ \t]+/g, " ").replace(/ॐ/g, "ओं")
  // IAST cannot tell निर्ऋति from निरृति (both nirṛti): compare them as one
  .replace(/\u094Dऋ/g, "ृ").replace(/\u094Dॠ/g, "ॄ");
// A word ending in \u0931\u094D or \u0929\u094D is left out: in IAST a final \u1E5F \u1E49 cannot be told
// from r n + anudatta. Neither letter is Sanskrit; in the corpus the one case
// is an English "OR" spelled out in Devanagari. Nor a word with a quote mark
// in it: IAST reads ' as avagraha (and Tamil reads a : after a letter as
// visarga, which is how Baraha's Tamil export writes it). Nor an l r n carrying an anudatta inside
// a word, which IAST writes as ḻ ṟ ṉ (scripts.js, splitSwaras) -- the corpus
// has one, an English "or/and" whose / a Tamil file's rules read as a swara.
// Nor a word that starts with ꣳ: IAST m̐ at the start of a word is the ~M
// nasal, and ꣳ only starts one where a file has a stray space (TA 5-6 has
// "aShTAvi (gm)#SatiH").
const indicOnly = s => comparable(s).split(/\s+/)
  .filter(w => /[\u0900-\u097F]/.test(w) && !/[A-Za-z0-9'":]/.test(w) && !/[\u0931\u0929]\u094D$/.test(w) && !/[लरन]\u094D\u0952\S/.test(w) && !/^[\uA8F3\uA8F4]/.test(w));

// Every Indic word must come back, in order. (References and English pass
// through untouched, and on the way back an IAST reader reads "TS" as IAST,
// so the comparison is "all of the source, in sequence", not equality.)
function assertRoundTrip(deva, where) {
  const a = indicOnly(deva);
  for (const script of S.SCRIPTS) {
    const b = indicOnly(S.toDevanagari(S.fromDevanagari(deva, script), script));
    const common = lcs(a, b);
    if (common !== a.length) {
      const k = a.findIndex(w => !b.includes(w));
      assert.fail(`${where} via ${script}: ${a.length - common} words changed, e.g. ${a.slice(k, k + 3).join(" ")}`);
    }
  }
}

test("round trip, sample", () => assertRoundTrip(SAMPLE, "sample"));

test("foreign spellings are read", () => {
  // Baraha's own Latin export: ̲ ̍, (gm), m̐ for ~M, :' for avagraha
  assert.equal(S.toDevanagari("i̲ṣe tvo̲rje tvā̍ mā:'ghaśa(gm)̍so śa̲tava̍l.śa̲ṃ m̐vi", "iast"),
    "इ॒षे त्वो॒र्जे त्वा॑ माऽघशꣳ॑सो श॒तव॑ल्.शं॒ ँवि");
  // Baraha's Tamil export: digits for superscripts, after the swara too
  assert.equal(S.toDevanagari("அ…ஸ்மே தே†3வாஸோ… த3ம்ப†தீ ஸ: |", "tamil"),
    "अ॒स्मे दे॑वासो॒ दम्प॑ती सः ।");
  // chillus and the spacing candrabindu
  assert.equal(S.toDevanagari("സർവാ॒ൻ॒. വാ", "malayalam"), "सर्वा॒न्॒. वा");
  assert.equal(S.toDevanagari("శం ఀవరు॑ణః", "telugu"), "शं ँवरु॑णः");
  // KYVeda's Unicode writes the nasal with the candra-e sign
  assert.equal(S.toDevanagari("श॒तव॑ल्.शं॒ ॅवि", "devanagari"), "श॒तव॑ल्.शं॒ ँवि");
});

test("detection", () => {
  assert.equal(S.detect("aqgnimI$LE puqrOhi#taM", B.looksLikeBaraha), "baraha");
  assert.equal(S.detect("a̱gnimī᳚ḻe pu̱rohi̭taṃ", B.looksLikeBaraha), "iast");
  assert.equal(S.detect("అ॒గ్నిమీ᳚ళే", B.looksLikeBaraha), "telugu");
  assert.equal(S.detect("அ॒க்³நிமீ᳚ளே", B.looksLikeBaraha), "tamil");
  assert.equal(S.detect("अ॒ग्निमी᳚ळे (TS 1.1)", B.looksLikeBaraha), "devanagari");
});

/* ---------- the corpus ---------- */

const have = name => existsSync(join(CORPUS, name));
const read = async name => F.readBytes(new Uint8Array(readFileSync(join(CORPUS, name))));
const skip = !existsSync(CORPUS) && "run node tests/fetch-corpus.mjs first";

// length of the longest common subsequence of two word lists (Myers, O(ND));
// hoisted, the round trip above uses it too
function lcs(a, b) {
  const n = a.length, m = b.length, max = n + m, off = max + 1;
  const v = new Int32Array(2 * max + 3);
  for (let d = 0; d <= max; d++) {
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[off + k - 1] < v[off + k + 1])
        ? v[off + k + 1] : v[off + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[off + k] = x;
      if (x >= n && y >= m) return (n + m - d) / 2;
    }
  }
  return 0;
}

test("TS 1.1 matches KYVeda's own Unicode Devanagari", { skip }, async () => {
  const unicode = S.toDevanagari(await read("Samhita_1.1_Unicode.docx"), "devanagari");
  // the docx gives each passage as "Samhita Paata ..." then the text
  const lines = unicode.split("\n");
  const samhita = lines.filter((l, i) => i > 0 && lines[i - 1].startsWith("Samhita Paata"));
  const brh = B.barahaToDevanagari(await read("TS1_Sanskrit.brh"));
  const ours = brh.slice(0, brh.indexOf("TS 1.2.1.1"));
  const theirs = indicOnly(samhita.join("\n"));
  const common = lcs(indicOnly(ours), theirs);
  // What is left (18 of 1191) is all on KYVeda's side: 9 stray viramas
  // (य॒ज्ञ्प॑तिं), ꣳ written where the .brh has (gg) (VedaVMS writes ꣴ), three
  // words the two files spell differently (देवङ्ग॒मम॑सि / देवंग॒मम॑सि) and a
  // missing space after ॥.
  assert.ok(common / theirs.length >= 0.984,
    `only ${common} of ${theirs.length} words agree`);
});

test("four Baraha spellings of TS 1 agree", { skip }, async () => {
  const base = indicOnly(B.barahaToDevanagari(await read("TS1_Sanskrit.brh")));
  // the Malayalam file is the same text; it spells a few words its own way
  // (पार्त्थि॑व) -- the others also differ editorially, in sandhi and dandas
  for (const [file, min] of [["TS1_Malayalam.brh", 0.995], ["TS1_Baraha.brh", 0.84],
                             ["TS1_TamilLatha.brh", 0.79]]) {
    const other = indicOnly(B.barahaToDevanagari(await read(file)));
    const common = lcs(base, other);
    assert.ok(common / base.length > min, `${file}: ${common} of ${base.length}`);
  }
});

// the text outside English notes: a note opens with <lang=eng> and closes
// with <lang=def>, or with a <lang=eng> that ends its line
function withoutEnglish(text) {
  let out = "", english = false, from = 0;
  for (const m of text.matchAll(/<lang=(eng|def)>?/gi)) {
    const closes = m[1].toLowerCase() === "def" ||
      /^[ \t\r]*(\n|$)/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 80));
    if (!english) out += text.slice(from, m.index);
    english = english ? !closes : m[1].toLowerCase() === "eng";
    from = m.index + m[0].length;
  }
  return english ? out : out + text.slice(from);
}

test("every swara mark arrives, once", { skip }, async () => {
  for (const file of readdirSync(CORPUS).filter(f => f.endsWith(".brh"))) {
    const text = await read(file);
    const deva = B.barahaToDevanagari(text);
    const out = (deva.match(/[॒॑᳚]/g) || []).length;
    // marks in the source, outside English notes; the Tamil files' / + % @
    // count where they follow a letter or a mark
    const body = withoutEnglish(text);
    const src = (body.match(/(?<=[A-Za-z)q#$\/+%@])[q#$\/+%@]|[q#$]/g) || []).length;
    assert.ok(Math.abs(src - out) <= src * 0.002, `${file}: ${src} marks in, ${out} out`);
  }
});

test("every script reads back, whole corpus", { skip }, async () => {
  for (const file of readdirSync(CORPUS).filter(f => f.endsWith(".brh"))) {
    assertRoundTrip(B.barahaToDevanagari(await read(file)), file);
  }
});

test("a Baraha-font .docx is refused, a Unicode one read", { skip }, async () => {
  const txt = await read("Samhita_1.1_Unicode.docx");
  assert.match(txt, /इ॒षे त्वो॒र्जे त्वा॑/);
  if (have("Kalyana_Tamil.docx")) {
    assert.match(await read("Kalyana_Tamil.docx"), /ஆஶீர்வாத3 வாக்யானி/);
  }
});

test("a selection is located on the other side", () => {
  const src = "aqgnimI$LE puqrOhi#taM\nhoqtAra#M ratnaqdhAta#mam ||";
  const out = S.fromDevanagari(B.barahaToDevanagari(src), "telugu");
  const pick = (a, b, word) => {
    const i = a.indexOf(word);
    const [s, e] = L.locate(a, b, i, i + word.length);
    return b.slice(s, e);
  };
  assert.equal(pick(src, out, "puqrOhi#taM"), "పు॒రోహి॑తం");
  assert.equal(pick(src, out, "rOhi"), "పు॒రోహి॑తం");            // part of a word: the whole word
  const second = out.split("\n")[1].split(" ");
  assert.equal(pick(src, out, "taM\nhoqtAra#M"), "పు॒రోహి॑తం\n" + second[0]);   // across a line
  assert.equal(pick(out, src, second[0] + " " + second[1].slice(0, 1)), "hoqtAra#M ratnaqdhAta#mam");
});

test("locating round-trips across the corpus", { skip: !existsSync(join(HERE, "corpus")) }, () => {
  for (const f of ["TS1_Sanskrit.brh", "SivaStuti_Tamil.brh"]) {
    const src = readFileSync(join(HERE, "corpus", f), "latin1");
    const out = S.fromDevanagari(B.barahaToDevanagari(src), "iast");
    let n = 0, back = 0;
    for (const m of src.matchAll(/\S+/g)) {
      if (m.index % 7) continue;                                      // a sample
      n++;
      const [s, e] = L.locate(src, out, m.index, m.index + m[0].length);
      const [s2, e2] = L.locate(out, src, s, e);
      if (s2 === m.index && e2 === m.index + m[0].length) back++;
    }
    assert.ok(back / n > 0.99, `${f}: ${back}/${n} words map back to themselves`);
  }
});

test("English notes and their tags", () => {
  const conv = t => B.barahaToDevanagari(t);
  // closed by a second <lang=eng> at the end of the line: what follows is Baraha
  assert.equal(conv("<lang=eng>Special Korvai:-<lang=eng>\naqgniH"), "Special Korvai:-\nअ॒ग्निः");
  // tags without their ">" and in any case
  assert.equal(conv("<lang=engSpecial Korvai:-<lang=Eng\naqgniH"), "Special Korvai:-\nअ॒ग्निः");
  assert.equal(conv("<lang=eng>note<lang=dEf> aqgniH"), "note अ॒ग्निः");
  // a repeated tag inside a sentence is dropped, and the note goes on
  assert.equal(conv("<lang=eng>(made for <lang=eng> Japam in case)<lang=def>"), "(made for  Japam in case)");
  // the version line every KYVeda file starts with
  assert.equal(conv("ver 3.1 dt 31st July 2025\naqgniH"), "ver 3.1 dt 31st July 2025\nअ॒ग्निः");
});

test("a file whose notes close with <lang=eng> converts to the end", { skip }, async () => {
  const raw = await read("TA1-4_TamilLatha.brh");
  const lines = B.barahaToDevanagari(raw).split("\n");
  const at = raw.split("\n").findIndex(l => l.startsWith("ApO/ vA i/da3mA+sa~nth2"));
  assert.ok(at > 600, "the line after the first <lang=eng>-closed note");
  assert.ok(!/[A-Za-z]{2}/.test(lines[at]), lines[at]);
  // what is left in Latin is the file's English: headings and notes, ~80 lines
  const latin = lines.filter(l => /[A-Za-z]{2}/.test(l)).length;
  assert.ok(latin < 100, `${latin} lines still in Latin`);
});

# Swaralekha conversion rules

This guide lists the rules Swaralekha follows when it reads and writes Vedic
text, and where each rule lives in the code. Use it to check why a line came
out the way it did, or to change a rule.

You need no tools to change a rule. The rules are plain JavaScript tables in
`js/`. Edit one, reload `index.html` in a browser (it works opened from disk),
and paste a test line.

## How a text is converted

Every conversion goes through Devanagari:

```
your text ──► Devanagari (with swaras) ──► the script you picked
```

| Step | File | Function |
|---|---|---|
| Read a file (.brh, .txt, .docx) | `js/files.js` | `readFile` |
| Work out what the text is written in | `js/scripts.js` | `detect` |
| Baraha → Devanagari | `js/baraha.js` | `barahaToDevanagari` |
| Telugu, Tamil, Kannada, Malayalam, IAST → Devanagari | `js/scripts.js` | `toDevanagari` |
| Numbers in the output script's digits | `js/scripts.js` | `nativeDigits` |
| Devanagari → the script you picked | `js/scripts.js` | `fromDevanagari` |

Because everything passes through Devanagari, a rule changed there applies
to every output script at once.

## 1. Reading Baraha (`js/baraha.js`)

### Letters

The `VOWELS` table maps each Baraha vowel to its Devanagari letter and its
vowel sign. `CONSONANTS` maps each Baraha consonant to its letter. When two
keys could match, the longest one wins: `kh` is read before `k`, and `lRu`
before `l`.

| Baraha | Devanagari | Notes |
|---|---|---|
| `a A/aa i I/ee u U/oo` | अ आ इ ई उ ऊ | |
| `Ru RU lRu lRU` | ऋ ॠ ऌ ॡ | `~ru`/`~rU` (VedaVMS) are read as `Ru`/`RU` |
| `e/E ai o/O au/ou` | ए ऐ ओ औ | Sanskrit has only the long e and o, so `e` and `E` are the same letter |
| `k kh/K g gh/G ~g` | क ख ग घ ङ | |
| `c/ch C/Ch j jh/J ~j` | च छ ज झ ञ | |
| `T Th D Dh N` | ट ठ ड ढ ण | |
| `t th d dh n` | त थ द ध न | |
| `p ph/P b bh/B m` | प फ ब भ म | |
| `y r l v/w` | य र ल व | |
| `S/sh Sh/shh s h` | श ष स ह | |
| `L zh R` | ळ ऴ ऱ | `R` not followed by `u`/`U` is ऱ, as Baraha defines it |
| `x GY` | क्ष ज्ञ | |
| `OM Oum` | ॐ | only as a whole word |

A consonant with no vowel after it gets a virama (क्). To add a spelling,
add a key to `VOWELS` or `CONSONANTS`.

### Swaras

A swara is written after the syllable it belongs to. Udātta has no mark.

| Baraha | Swara | Output |
|---|---|---|
| `q` | anudātta | ॒ U+0952 |
| `#` | svarita | ॑ U+0951 |
| `$` | dīrgha svarita | ᳚ U+1CDA |
| `/` `+` `%` `@` | the same three, as the Tamil .brh files write them (`/` and `@` are anudātta) | ॒ ॑ ᳚ |
| `@an @sv @ds @av` | VedaVMS marks (only when every `@` in the text is one of these) | ॒ ॑ ᳚ ऽ |

- A mark typed after a space belongs to the word before it.
- Anusvāra and visarga go before the swara (पु॒रोहि॑तं), as KYVeda's Unicode
  texts write them. This is done in `tidy`.
- The Tamil files write 2, 3 or 4 after a consonant (`d3` for த³). The
  letter already says which consonant it is, so these hint digits are
  dropped. The text is treated as using hint digits when at least two
  consonants have one (`usesHintDigits`).

The mark characters are read in `convertRun` (`accentAt`), and the VedaVMS
marks in `normalizeDialect`.

### Signs

| Baraha | Output | Meaning |
|---|---|---|
| `(gm)` `(gM)` `(gm~)` | ꣳ U+A8F3 | Taittirīya anusvāra before ś ṣ s h r |
| `(gg)` | ꣴ U+A8F4 | its long form |
| `~M` | ँ | candrabindu. At the start of a word it is joined to the word, as VedaVMS does |
| `M` `H` | ं ः | anusvāra, visarga |
| `&` | ऽ | avagraha |
| `\|` `\|\|` | । ॥ | daṇḍas |
| `^` | ZWNJ | breaks a ligature (`pUr^vAMga`) |
| `C^^r` | र्C | a repha written after its consonant |
| `.` | `.` | kept as written (`var.Shati` → वर्.षति) |

Anything else (spaces, digits, punctuation, unknown letters) is kept as
written.

### What is left in English

The files mix English notes and references into the mantra text. These are
kept as they are, not spelled out in Devanagari:

- **Tagged notes.** A note starts at `<lang=eng>` and ends at `<lang=def>` or
  any other language tag (`<lang=san>`, `<lang=tel>` …). A second `<lang=eng>`
  at the end of a line also ends it. A note whose end tag is missing ends at
  the next line that has swara marks. The tag pattern is `TAG`; the
  missing-end rule is `noteEnd`.
- **English lines.** A line counts as English when it has at least two words
  from the `ENGLISH` word list, or one such word making up at least half the
  line. A line with `q`, `#`, `$`, `|` or `(gm)` in it is always mantra. A line
  with only the Tamil marks counts as English when it has at least three
  listed words longer than two letters, making up at least half the line. See
  `isEnglishLine`.
- **English words inside a mantra line.** A run of two or more listed words
  is kept (`convertLine`). A single word is converted, because many short
  English words are also Sanskrit in Baraha.
- **References and labels.** `(TS 1.1.2.1)`, `Ref: RV 1.2`, `(A12)`, and verse
  labels such as `16A` or `1.14A`. See `CITATION`, `PAREN`, `isReference` and
  `LABEL`.

**If an English note comes out in Devanagari,** add its words to `ENGLISH`.
Never add a word that is also Sanskrit as Baraha writes it (`me`, `no`, `na`,
`ca`), or that word will stay in Latin inside mantras. **If a source book's
name is missing from the references,** add its abbreviation to `CITATION`.

## 2. Reading and writing the other scripts (`js/scripts.js`)

### Telugu, Kannada, Malayalam

These scripts lay out their letters in the same order as Devanagari, so each
letter is found at a fixed distance from its Devanagari letter: Telugu +0x300,
Kannada +0x380, Malayalam +0x400 (`parallelScript`). The `extra` tables beside
each script list the exceptions:

- ॐ is written ఓం / ಓಂ / ഓം.
- ऴ is ఴ / ೞ / ഴ.
- The candrabindu written above the letter (ఀ ಀ ഀ) is read as ँ.
- **Malayalam** is written with an explicit virama (ന്), never chillu letters
  (ൻ), because other tools lose a chillu when they read the text back.
  Chillus are still accepted as input.

The swaras ॒ ॑ ᳚, ꣳ ꣴ and । ॥ are the same characters in every script and pass
through unchanged.

### Tamil

Tamil has one letter for each group of stops, so the other members are marked
with superscripts after the vowel sign and before the swara (தே³॒வ):

| Devanagari | Tamil |
|---|---|
| क ख ग घ | க க² க³ க⁴ |
| त थ द ध | த த² த³ த⁴ |
| ज झ | ஜ ஜ² |
| ं ः ँ | ம்ʼ ꞉ ம்ˮ |
| ृ | ருʼ |

The tables are `TAMIL_CONS`, `TAMIL_VOWELS`, `TAMIL_SIGNS`,
`TAMIL_VOCALIC_SIGNS` and `TAMIL_MODS`. Reading Tamil back (`fromTamil`) also
accepts superscripts before the vowel sign, subscripts, and Baraha's plain
2/3/4.

### IAST

| Devanagari | IAST |
|---|---|
| anudātta ॒ | U+0331 under the vowel (a̱) |
| svarita ॑ | U+032D under the vowel (a̭) |
| dīrgha svarita ᳚ | ᳚ |
| ं ः ँ | ṃ ḥ ~ |
| ꣳ ꣴ | m̐ (gg) |
| ऽ | ' |
| ळ ऱ ऴ | ḻ ṟ ẓ |

The tables are `IAST_CONS`, `IAST_VOWELS`, `IAST_SIGNS`, `IAST_ACCENT` and
`IAST_MODS`. Reading IAST back (`fromIAST`) reverses them, and also accepts
Baraha's own Latin export marks (̲ ̍). In IAST input `m̐` is read as ꣳ, except
at the start of a word, where it is ँ.

### Numerals

With the switch under the output on, numbers in a line of Indic text are
written in the output script's digits (॥ १८ ॥, ౧౮, ௧௮, ೧೮, ൧൮). IAST keeps
0-9. A number next to Latin letters (a reference such as `TS 1.2.3`, a label
such as `16A`) keeps 0-9. See `nativeDigits`.

### Detecting the input script

`detect` counts the letters of each script's Unicode block and picks the
largest. Latin text is read as IAST if it has IAST letters (ā ṣ ṃ …),
otherwise as Baraha. Pick a script under *Read as* to skip detection.

## 3. Files (`js/files.js`)

- `.brh` and `.txt` files are read as UTF-8, or as Windows-1252 when they are
  not valid UTF-8 (older KYVeda files). UTF-16 is read when the file starts
  with a byte-order mark.
- `.docx` files are read paragraph by paragraph. A `.docx` typeset in
  Baraha's legacy fonts (BRH Devanagari and similar) holds glyph numbers, not
  letters, so it is refused unless those fonts make up 10 % or less of its
  text. Use the `.brh` file of the same text instead.
- Files up to 16 MB are accepted (`MAX_BYTES`).

## Checking a change

1. Open `index.html`, paste a line that shows the rule, and check every
   output script.
2. Run the tests. They need Node 18 or later and nothing else:

   ```sh
   node tests/fetch-corpus.mjs   # downloads sample KYVeda texts once
   node --test tests/run.mjs
   ```

   The tests convert the sample texts, check that every swara arrives, and
   check that each Indic output converts back to the same Devanagari.
3. If you fix a case the tests did not cover, add a line for it to
   `tests/run.mjs`.

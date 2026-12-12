# Swaralekha

**Vedic text editor and converter**

Swaralekha (*svara* + *lekha*, "writing with the swaras") is an editor and
transliterator for Vedic text. Type or paste a mantra in **Baraha** (`.brh`)
or **Unicode**, edit it, and read it in Devanagari, IAST, Telugu, Tamil,
Kannada or Malayalam as you type, with every swara mark kept.

**Use it:** https://chiranjeevi-sagi.github.io/swara-lekha/

**Rules:** [docs/rules.md](docs/rules.md) lists every rule the conversion
follows and the file and table where each one lives, so you can check a
result or change a rule yourself.

Paste text, attach a `.brh`, `.txt` or Unicode `.docx` file, or drop one on the
text box. Then copy or download the result. Select any words on either side
and a small popup offers to show the same words on the other side. The page follows
your system's light or dark setting; the switch in the header overrides it. Everything runs in the browser;
nothing is uploaded. The page is plain HTML, CSS and JavaScript with no
dependencies, so `index.html` also works opened from disk.

## Baraha input

| Baraha | Meaning | Output |
|---|---|---|
| `q` | anudātta | ॒ (U+0952) |
| `#` | svarita | ॑ (U+0951) |
| `$` | dīrgha svarita | ᳚ (U+1CDA) |
| `/` `+` `%` `@` | the same marks in Tamil `.brh` files | ॒ ॑ ᳚ (the 2 / 3 / 4 hints are dropped) |
| `@an` `@sv` `@ds` `@av` | VedaVMS marks | ॒ ॑ ᳚ ऽ |
| `(gm)` `(gg)` | Taittirīya anusvāras | ꣳ ꣴ |
| `~M` | candrabindu | ँ |
| `&` | avagraha | ऽ |
| `\|` `\|\|` | daṇḍas | । ॥ |
| `^`, `^^` | break a ligature; repha first | ZWNJ; र्… |

English notes are left unchanged: text inside `<lang=eng>` … `<lang=def>`
(or any other language tag, or a second `<lang=eng>` at the end of the line),
untagged English lines, runs of English words inside a mantra line, references
such as `(TS 1.1.2.1)` and verse numbers such as `16A`. A note whose closing
tag is missing ends at the next line of mantra. `.docx` files typeset in Baraha's
legacy fonts contain no Unicode text; use the `.brh` file instead.

## Output conventions

- **Devanagari:** ँ ं ः ꣳ ꣴ come before the swara mark.
- **IAST:** anudātta U+0331 (a̱), svarita U+032D (a̭), ᳚ kept; ꣳ is `m̐`,
  ꣴ is `(gg)`, ँ is `~`, ऽ is `'`.
- **Tamil:** superscripts ² ³ ⁴ mark voiced and aspirated consonants;
  ம்ʼ anusvāra, ꞉ visarga.
- **Malayalam:** explicit virama rather than chillu letters.
- **Numerals:** numbers in the text (`॥ 18 ॥`) are written in the output
  script's own digits (१८, ౧౮, ௧௮, ೧೮, ൧൮; IAST keeps 0-9). References,
  labels such as `16A` and English lines keep 0-9. A switch under the output
  turns this off.

Every script is also accepted as input.

## Limitations

- English is recognised by its common words, so a single English word inside
  a mantra line, or a note made mostly of uncommon words, is converted like
  Baraha.
- In IAST input, `m̐` is read as ꣳ, except at the start of a word (ँ).
- Baraha `R` not followed by `u`/`U` is ऱ, as Baraha defines it.

## Tests

```sh
node tests/fetch-corpus.mjs   # downloads sample KYVeda texts to tests/corpus/
node --test tests/run.mjs
```

## Credits and licence

Baraha conventions follow the [KYVeda](https://github.com/KYVeda/texts) texts
and [VedaVMS](https://vedavms.in). Fonts: [Noto Sans](https://fonts.google.com/noto),
SIL Open Font License (`fonts/OFL.txt`); the icon's letter is traced from Noto Sans Devanagari. Code: MIT (`LICENSE`).

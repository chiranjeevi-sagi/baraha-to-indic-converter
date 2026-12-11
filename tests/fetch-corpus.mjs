// Download the KYVeda files the corpus tests read, into tests/corpus/.
//
//   node tests/fetch-corpus.mjs
//
// They are not committed: the KYVeda repository carries no licence, so this
// repository points at them instead of copying them.

import { mkdir, writeFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "corpus");
const BASE = "https://raw.githubusercontent.com/KYVeda/texts/HEAD/";

export const FILES = {
  // the same Taittiriya Samhita kanda in three spellings of Baraha
  "TS1_Sanskrit.brh": "saMhitA/01/TS 1 Sanskrit.brh",
  "TS1_Baraha.brh": "saMhitA/01/TS 1 Baraha.brh",
  "TS1_TamilLatha.brh": "saMhitA/01/TS 1 Tamil Latha.brh",
  "TS1_Malayalam.brh": "saMhitA/01/TS 1 Malayalam.brh",
  // KYVeda's own Unicode Devanagari of TS 1.1, with swaras
  "Samhita_1.1_Unicode.docx":
    "SIkShA/unicode of shanki mama + Vinaayaraam/padam, kraamam, jatai etc all in one/K1/Samhita 1.1 Aug24.docx",
  // Baraha's Latin export of TS 1
  "TS1_Latin.docx": "saMhitA/01/TS 1 Latin.docx",
  // more texts, both swara spellings
  "SivaStuti_Sanskrit.brh": "Shiva-Stuti/Siva Stuti Sanskrit.BRH",
  "SivaStuti_Tamil.brh": "Shiva-Stuti/Siva Stuti Tamil.BRH",
  "SivaStuti_Malayalam.brh": "Shiva-Stuti/Siva Stuti Malayalam.BRH",
  "Kalyana_Sanskrit.brh": "Kalyana Ashirvada Mantras/Kalyana Asheervadams-Sanskrit.brh",
  "Kalyana_Tamil.brh": "Kalyana Ashirvada Mantras/Kalyana Asheervadams-Tamil.brh",
  // Baraha's Tamil export of the same text (Unicode Tamil letters)
  "Kalyana_Tamil.docx": "Kalyana Ashirvada Mantras/Kalyana Asheervadams-Tamil.docx",
  "TA5-6_Sanskrit.brh": "AraNyaka/TA 5-6 Sanskrit.brh",
  // closes its English notes with a second <lang=eng>, sometimes without ">"
  "TA1-4_TamilLatha.brh": "AraNyaka/TA 1-4 Baraha Tamil Latha.brh",
  // closes its English note with <lang=san>
  "RashtraBrutam.brh": "udaka-shAnti/RashtraBrutam Jayadi.brh",
  // Baraha text in Arial, with a handful of signs in a BRH font
  "SivaStuti_Baraha.docx": "Shiva-Stuti/Siva Stuti Baraha.docx",
};

async function main() {
  await mkdir(OUT, { recursive: true });
  for (const [name, path] of Object.entries(FILES)) {
    const dest = join(OUT, name);
    try { await access(dest); console.log("have", name); continue; } catch {}
    const url = BASE + path.split("/").map(encodeURIComponent).join("/");
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    await writeFile(dest, Buffer.from(await res.arrayBuffer()));
    console.log("got ", name);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) main();

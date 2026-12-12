/* The page: read the box, convert as the reader types, show one script. */

(function () {
  "use strict";

  const $ = id => document.getElementById(id);
  const input = $("input"), output = $("output"), readAs = $("read-as");
  const inStatus = $("in-status"), outStatus = $("out-status");
  const tabs = [...document.querySelectorAll("#scripts [data-script]")];

  const NAMES = {
    baraha: "Baraha", devanagari: "Devanagari", iast: "IAST", telugu: "Telugu",
    tamil: "Tamil", kannada: "Kannada", malayalam: "Malayalam",
  };
  const LANG = {
    devanagari: "sa-Deva", iast: "sa-Latn", telugu: "sa-Telu", tamil: "sa-Taml",
    kannada: "sa-Knda", malayalam: "sa-Mlym",
  };
  const FILE_ERRORS = {
    notText: "That file is not a text file this page can read. Use a .brh, .txt or .docx file.",
    tooBig: "That file is too large (over 16 MB).",
    empty: "That file is empty.",
    docxUnsupported: "This browser cannot open .docx files. Open the .brh file instead, or paste the text.",
    legacyFont: "This .docx is typeset in Baraha's own fonts, so it holds no Unicode text. Attach the .brh file of the same name instead.",
  };

  /* ---------- light / dark ---------- */

  // <head> has already applied the saved theme or the system's. Until the
  // reader presses the switch, the page keeps following the system.
  const root = document.documentElement, themeBtn = $("theme");
  const system = matchMedia("(prefers-color-scheme: dark)");
  // the button names the mode it switches to
  const showTheme = () => {
    themeBtn.querySelector(".theme-text").textContent =
      root.dataset.theme === "dark" ? "Light mode" : "Dark mode";
  };
  themeBtn.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    localStorage.setItem("bic-theme", root.dataset.theme);
    showTheme();
  });
  system.addEventListener("change", () => {
    if (localStorage.getItem("bic-theme")) return;
    root.dataset.theme = system.matches ? "dark" : "light";
    showTheme();
  });
  showTheme();

  let target = localStorage.getItem("bic-script") || "devanagari";
  if (!Scripts.SCRIPTS.includes(target)) target = "devanagari";

  /* ---------- converting ---------- */

  let devanagari = "";
  let scheduled = 0;

  function convert() {
    scheduled = 0;
    const text = input.value;
    if (!text.trim()) {
      devanagari = "";
      render();
      inStatus.textContent = "";
      input.classList.remove("latin");
      return;
    }
    const from = readAs.value === "auto" ? Scripts.detect(text, Baraha.looksLikeBaraha) : readAs.value;
    devanagari = from === "baraha" ? Baraha.barahaToDevanagari(text) : Scripts.toDevanagari(text, from);
    input.classList.toggle("latin", from === "baraha" || from === "iast");
    inStatus.className = "status";
    inStatus.textContent = readAs.value === "auto" ? `Reading as ${NAMES[from]}.` : "";
    render();
  }

  const digits = $("digits");
  digits.checked = localStorage.getItem("bic-digits") !== "ascii";
  digits.addEventListener("change", () => {
    localStorage.setItem("bic-digits", digits.checked ? "native" : "ascii");
    render();
  });

  function render() {
    const deva = digits.checked ? Scripts.nativeDigits(devanagari) : devanagari;
    output.value = devanagari ? Scripts.fromDevanagari(deva, target) : "";
    output.dataset.script = target;
    output.lang = LANG[target];
    for (const t of tabs) {
      const on = t.dataset.script === target;
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
    }
    outStatus.textContent = "";
    outStatus.className = "status";
  }

  // Large files: wait for a pause in typing. Small ones: every keystroke.
  function schedule() {
    if (scheduled) clearTimeout(scheduled);
    scheduled = setTimeout(convert, input.value.length > 100000 ? 250 : 0);
  }

  input.addEventListener("input", schedule);
  readAs.addEventListener("change", convert);

  /* ---------- output script ---------- */

  function choose(script, focus) {
    target = script;
    localStorage.setItem("bic-script", script);
    render();
    if (focus) tabs.find(t => t.dataset.script === script).focus();
  }

  for (const t of tabs) t.addEventListener("click", () => choose(t.dataset.script));
  $("scripts").addEventListener("keydown", e => {
    const i = tabs.findIndex(t => t.dataset.script === target);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      choose(tabs[(i + step + tabs.length) % tabs.length].dataset.script, true);
    }
  });

  /* ---------- copy, download ---------- */

  $("copy").addEventListener("click", async () => {
    if (!output.value) return;
    try {
      await navigator.clipboard.writeText(output.value);
    } catch {
      output.select();                       // insecure page or old browser
      document.execCommand("copy");
    }
    outStatus.className = "status ok";
    outStatus.textContent = `Copied the ${NAMES[target]} text.`;
  });

  let fileStem = "converted";
  $("download").addEventListener("click", () => {
    if (!output.value) return;
    const url = URL.createObjectURL(new Blob([output.value], { type: "text/plain;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), {
      href: url, download: `${fileStem}-${target}.txt`,
    });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  /* ---------- files ---------- */

  async function load(file) {
    inStatus.className = "status";
    inStatus.textContent = `Opening ${file.name}…`;
    try {
      input.value = await Files.readFile(file);
      fileStem = file.name.replace(/\.[^.]+$/, "") || "converted";
      convert();
      inStatus.textContent = `${file.name}: ` + inStatus.textContent;
    } catch (err) {
      inStatus.className = "status warn";
      inStatus.textContent = FILE_ERRORS[err.code] || `Could not open ${file.name}.`;
    }
  }

  $("attach").addEventListener("click", () => $("file").click());
  $("file").addEventListener("change", e => {
    if (e.target.files[0]) load(e.target.files[0]);
    e.target.value = "";
  });

  input.addEventListener("dragover", e => {
    if ([...e.dataTransfer.types].includes("Files")) {
      e.preventDefault();
      input.classList.add("dragging");
    }
  });
  input.addEventListener("dragleave", () => input.classList.remove("dragging"));
  input.addEventListener("drop", e => {
    input.classList.remove("dragging");
    const file = e.dataTransfer.files[0];
    if (file) { e.preventDefault(); load(file); }
  });

  $("example").addEventListener("click", () => {
    input.value = "aqgnimI$LE puqrOhi#taM ~Myaqj~jasya# deqvamRuqtvija$M |\n" +
      "hoqtAra#M ratnaqdhAta#mam ||\n" +
      "iqShe tvoqrje tvA# vAqyava#H sthopAqyava#H stha deqvo va#H saviqtA prArpa#yatuq " +
      "SreShTha#tamAyaq karma#Naq A pyA#yaddhvamaGniyA devaBAqgamUrja#svatIqH " +
      "paya#svatIH praqjAva#tIranamIqvA a#yaqkShmA mA va#H steqna I#Sataq mA&GaSa(gm)#so " +
      "ruqdrasya# heqtiH pari# vo vRuNaktu dhruqvA aqsmin gopa#tau syAta baqhvIr " +
      "yaja#mAnasya paqSUn pA#hi || 1";
    fileStem = "example";
    convert();
    input.focus();
  });

  /* ---------- locate a selection in the other box ---------- */

  const pop = $("locate");
  let pointer = null;                      // where the last selection gesture ended
  let jumped = null;                       // the range a jump selected: not the reader's

  // y of character `pos` inside a textarea's content, measured on a copy
  function offsetOf(area, pos) {
    const cs = getComputedStyle(area);
    const div = document.createElement("div");
    for (const p of ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing",
      "paddingTop", "paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth",
      "tabSize", "wordBreak", "overflowWrap"]) div.style[p] = cs[p];
    Object.assign(div.style, {
      position: "absolute", visibility: "hidden", whiteSpace: "pre-wrap",
      boxSizing: "border-box", width: area.clientWidth + "px", top: "0", left: "-9999px",
    });
    div.textContent = area.value.slice(0, pos);
    const mark = document.createElement("span");
    mark.textContent = "​";
    div.append(mark);
    document.body.append(div);
    const y = mark.offsetTop;
    div.remove();
    return y;
  }

  function hidePop() { pop.hidden = true; }

  function offerLocate(area) {
    const { selectionStart: s, selectionEnd: e } = area;
    if (jumped && jumped.area === area && jumped.s === s && jumped.e === e) return hidePop();
    if (s === e || !output.value || !area.value.slice(s, e).trim()) return hidePop();
    pop.textContent = area === input ? `Show in ${NAMES[target]} text` : "Show in your text";
    pop.dataset.from = area.id;
    pop.hidden = false;
    const r = area.getBoundingClientRect();
    const at = pointer && Date.now() - pointer.t < 1500 ? pointer : { x: r.left + 16, y: r.top + 16 };
    const x = Math.min(Math.max(8, at.x + 8), innerWidth - pop.offsetWidth - 8);
    const y = at.y + 14 + pop.offsetHeight < innerHeight ? at.y + 14 : at.y - pop.offsetHeight - 14;
    Object.assign(pop.style, { left: x + "px", top: Math.max(8, y) + "px" });
  }

  pop.addEventListener("mousedown", e => e.preventDefault());   // keep the selection
  pop.addEventListener("click", () => {
    const from = $(pop.dataset.from), to = from === input ? output : input;
    const [s, e] = Locate.locate(from.value, to.value, from.selectionStart, from.selectionEnd);
    hidePop();
    jumped = { area: to, s, e };
    to.focus({ preventScroll: true });
    to.setSelectionRange(s, e);
    const y = offsetOf(to, s);
    to.scrollTop = Math.max(0, y - to.clientHeight / 3);
    const box = to.getBoundingClientRect();
    if (box.top < 0 || box.top > innerHeight - 80) to.scrollIntoView({ block: "center", behavior: "instant" });
  });

  for (const area of [input, output]) {
    area.addEventListener("pointerup", e => {
      jumped = null;                           // the reader's own gesture
      pointer = { x: e.clientX, y: e.clientY, t: Date.now() };
      setTimeout(() => offerLocate(area), 0);   // the selection settles after the event
    });
    area.addEventListener("keyup", e => {
      if (e.shiftKey || e.key === "Shift" || (e.key === "a" && (e.ctrlKey || e.metaKey))) {
        jumped = null;
        pointer = null;
        offerLocate(area);
      }
    });
    area.addEventListener("select", () => setTimeout(() => offerLocate(area), 0));
    area.addEventListener("scroll", hidePop);
  }
  input.addEventListener("input", hidePop);
  document.addEventListener("pointerdown", e => { if (e.target !== pop) hidePop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hidePop(); });
  addEventListener("resize", hidePop);
  addEventListener("scroll", hidePop, { passive: true });

  render();
  if (input.value) convert();              // a reload that kept the box
})();

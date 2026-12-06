"use strict";
(() => {
const FIRST_DAY = Date.UTC(2026, 10, 1);   // puzzle #1 = 1 November 2026
const $ = id => document.getElementById(id);
const norm = w => w.normalize("NFD").replace(/[̀-ͯ]/g, "");

const RANKS = [["Uovo",0],["Larva",.02],["Pupa",.05],["Apina",.08],["Esploratrice",.15],["Bottinatrice",.25],["Operaia",.4],["Mielaia",.5],["Genio",.7],["Ape regina",1]];

const T = {
 it:{hints:"Aiuti",days:"Altre partite",help:"Regole",del:"Cancella",enter:"Invio",share:"Condividi il risultato",credits:"Crediti",az:"A–Z",recent:"Recenti",
  legend:"Evidenziate: pangrammi. Verdi in corsivo: parole rare (bonus). Tocca una parola per la definizione.",
  none:"Ancora nessuna parola. Prova con quattro lettere.",found:n=>n===1?"1 parola trovata":`${n} parole trovate`,pts:n=>n===1?"1 punto":`${n} punti`,
  next:(n,r)=>`Ancora ${n} per ${r}`,queen:"Hai trovato tutte le parole principali!",genius:n=>`Genio! Ti mancano ${n} parole per diventare Ape regina`,
  short:"Troppo corta: servono 4 lettere",center:"Manca la lettera centrale",bad:"Lettere non ammesse",dup:"Già trovata",unknown:"Non è nel dizionario",long:"Troppo lunga",
  good:"Bene",great:"Ottima",wow:"Fantastica",pan:"Pangramma",bonusW:"Parola rara",oath:"Bestemmia",dark:"Tema scuro",light:"Tema chiaro",special:"Speciale bestemmie n.",specials:"Speciali bestemmie",specialNote:"In ognuna almeno un pangramma è una bestemmia, scritta in una sola parola. Qui le bestemmie contano per i livelli.",daily:"Partite quotidiane",
  today:"Oggi",puzzle:n=>`Partita n. ${n}`,free:"Partita libera",random:"Partita a caso",backToday:"Torna a oggi",play:"Gioca",solutions:"Soluzioni",
  ranks:"Livelli",solTitle:"Soluzioni",solNote:(a,b)=>`Hai trovato ${a} delle ${b} parole principali.`,
  hintIntro:(w,p,q)=>`Parole principali: ${w}. Punti: ${p}. Pangrammi: ${q}.`,hintGrid:"Parole ancora da trovare, per iniziale e lunghezza",hintTwo:"Prime due lettere",total:"Tot.",
  copied:"Risultato copiato",
  rules:`<p>Forma parole italiane con le sette lettere dell'alveare.</p><ul><li>Ogni parola ha almeno <b>4 lettere</b>.</li><li>Deve contenere la <b>lettera centrale</b> (gialla).</li><li>Le lettere si possono ripetere.</li><li>Gli accenti non contano: <i>citta</i> vale <i>città</i>.</li><li>Niente nomi propri, parole straniere con j, k, w, x, y, né insulti discriminatori. Parolacce e bestemmie (scritte in una sola parola) sono ammesse.</li></ul><p><b>Punti:</b> 4 lettere valgono 1 punto; le parole più lunghe valgono 1 punto per lettera. Un <b>pangramma</b> usa tutte e sette le lettere e vale 7 punti in più. C'è sempre almeno un pangramma.</p><p>I livelli si calcolano sulle parole di uso comune. Le parole rare del dizionario sono accettate e danno punti bonus. Per <b>Ape regina</b> servono tutte le parole comuni.</p><p>Tastiera: scrivi le lettere, Invio per confermare, Spazio per mescolare.</p>`},
 en:{hints:"Hints",days:"Other puzzles",help:"How to play",del:"Delete",enter:"Enter",share:"Share your result",credits:"Credits",az:"A–Z",recent:"Recent",
  legend:"Highlighted: panagrams. Green italics: rare bonus words. Tap a word for its definition.",
  none:"No words yet. Try a four-letter one.",found:n=>n===1?"1 word found":`${n} words found`,pts:n=>n===1?"1 point":`${n} points`,
  next:(n,r)=>`${n} more to reach ${r}`,queen:"You found every main word!",genius:n=>`Genius! ${n} words left to become Queen Bee (Ape regina)`,
  short:"Too short: 4 letters minimum",center:"Missing the centre letter",bad:"Letters not in the hive",dup:"Already found",unknown:"Not in the dictionary",long:"Too long",
  good:"Good",great:"Great",wow:"Amazing",pan:"Panagram",bonusW:"Rare word",oath:"Blasphemy",dark:"Dark mode",light:"Light mode",special:"Bestemmia special no.",specials:"Bestemmia specials",specialNote:"In each one, at least one panagram is a bestemmia, typed as one word. Here bestemmie count toward the ranks.",daily:"Daily puzzles",
  today:"Today",puzzle:n=>`Puzzle no. ${n}`,free:"Free play",random:"Random puzzle",backToday:"Back to today",play:"Play",solutions:"Solutions",
  ranks:"Ranks",solTitle:"Solutions",solNote:(a,b)=>`You found ${a} of the ${b} main words.`,
  hintIntro:(w,p,q)=>`Main words: ${w}. Points: ${p}. Panagrams: ${q}.`,hintGrid:"Words still to find, by first letter and length",hintTwo:"First two letters",total:"Tot.",
  copied:"Result copied",
  rules:`<p>Make Italian words from the seven letters in the hive.</p><ul><li>Words need at least <b>4 letters</b>.</li><li>They must use the <b>centre letter</b> (yellow).</li><li>Letters can be reused.</li><li>Accents are ignored: <i>citta</i> counts as <i>città</i>.</li><li>No proper names, foreign words with j, k, w, x, y, or slurs. Swear words and bestemmie (typed as one word) are allowed.</li></ul><p><b>Scoring:</b> a 4-letter word is 1 point; longer words score 1 point per letter. A <b>panagram</b> uses all seven letters and earns 7 extra points. There is always at least one.</p><p>Ranks are based on common words. Rare dictionary words are accepted for bonus points. <b>Ape regina</b> (Queen Bee) requires every common word.</p><p>Keyboard: type letters, Enter to submit, Space to shuffle.</p>`}
};

const mem = {};
const store = {
  get(k){ try { const v = localStorage.getItem("alveare." + k); if (v !== null) return JSON.parse(v); } catch {} return mem[k]; },
  set(k,v){ mem[k] = v; try { localStorage.setItem("alveare." + k, JSON.stringify(v)); } catch {} }
};

let lang = store.get("lang") === "en" ? "en" : "it";
const t = k => T[lang][k];
const COMMON = window.PAROLE_COMUNI.split(" "), EXTRA = window.PAROLE_EXTRA.split(" ");

const OATHS = new Set((window.PAROLE_BESTEMMIE || "").split(" "));

const todayIndex = () => { const d = new Date(); return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - FIRST_DAY) / 864e5)); };
const dateOf = i => new Date(FIRST_DAY + i * 864e5).toLocaleDateString(lang === "it" ? "it-IT" : "en-GB", {weekday:"long", day:"numeric", month:"long", timeZone:"UTC"});
const lettersFor = i => window.PUZZLES[i % window.PUZZLES.length];
const SPECIALS = window.SPECIALI || [];
const points = (key, letters) => (key.length === 4 ? 1 : key.length) + (isPan(key, letters) ? 7 : 0);
const isPan = (key, letters) => [...letters].every(c => key.includes(c));

function solve(letters) {
  const acc = {a:"à", e:"èé", i:"ì", o:"ò", u:"ù"};
  const re = new RegExp("^[" + [...letters].map(c => c + (acc[c] || "")).join("") + "]+$");
  const main = new Map(), extra = new Map();
  for (const [list, map] of [[COMMON, main], [EXTRA, extra]])
    for (const w of list) if (re.test(w)) { const k = norm(w); if (k.includes(letters[0])) map.set(k, w); }
  let max = 0; for (const k of main.keys()) max += points(k, letters);
  return {main, extra, max};
}

let P, input = "", sort = "az", toastTimer;

function load(mode, index) {
  const letters = mode === "special" ? SPECIALS[index] : lettersFor(index);
  P = {mode, index, letters, ...solve(letters), outer:[...letters.slice(1)]};
  if (mode === "special") {            // here the bestemmie count as main words
    for (const k of OATHS) if (P.extra.has(k)) { P.main.set(k, P.extra.get(k)); P.extra.delete(k); P.max += points(k, letters); }
  }
  P.found = (store.get("found." + letters) || []).filter(k => P.main.has(k) || P.extra.has(k));
  shuffle(); input = "";
  const hash = mode === "today" ? "" : mode === "day" ? "#g" + (index + 1) : mode === "special" ? "#b" + (index + 1) : "#x" + (index + 1);
  try { history.replaceState(null, "", location.pathname + location.search + hash); } catch {}
  render();
}
function fromHash() {
  const m = /^#([gxb])(\d+)$/.exec(location.hash), today = todayIndex();
  if (m) {
    const i = +m[2] - 1;
    if (m[1] === "b" && i >= 0 && i < SPECIALS.length) return load("special", i);
    if (m[1] === "g" && i >= 0 && i < today) return load("day", i);
    if (m[1] === "x" && i >= 0 && i < window.PUZZLES.length) return load("free", i);
  }
  load("today", today);
}

const word = k => P.main.get(k) || P.extra.get(k);
const score = () => P.found.reduce((s,k) => s + points(k, P.letters), 0);
const mainFound = () => P.found.filter(k => P.main.has(k)).length;
function rankIndex() {
  if (mainFound() === P.main.size) return RANKS.length - 1;
  const s = score(); let r = 0;
  for (let i = 0; i < RANKS.length - 1; i++) if (s >= Math.ceil(RANKS[i][1] * P.max)) r = i;
  return r;
}

function shuffle() {
  const a = P.outer, before = a.join("");
  do { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } } while (a.join("") === before);
}

const POS = [[0,0],[0,-.9],[.78,-.45],[.78,.45],[0,.9],[-.78,.45],[-.78,-.45]];
function renderHive() {
  $("hive").replaceChildren(...[P.letters[0], ...P.outer].map((c,i) => {
    const b = document.createElement("button");
    b.className = "cell" + (i ? "" : " center"); b.dataset.c = c;
    b.setAttribute("aria-label", c.toUpperCase());
    b.style.setProperty("--x", POS[i][0]); b.style.setProperty("--y", POS[i][1]);
    b.innerHTML = `<span><b>${c}</b></span>`;
    b.onclick = e => { type(c); if (e.detail) b.blur(); };
    return b;
  }));
}
function renderEntry() {
  const e = $("entry");
  e.replaceChildren(...[...input].map(c => { const s = document.createElement("span"); s.textContent = c; if (c === P.letters[0]) s.className = "c"; else if (!P.letters.includes(c)) s.className = "x"; return s; }));
  e.style.fontSize = input.length > 12 ? `${Math.max(1, 24 / input.length)}rem` : "";
}
const link = k => `<a href="https://it.wiktionary.org/wiki/${encodeURIComponent(word(k))}" target="_blank" rel="noopener" class="${isPan(k,P.letters) ? "pan" : ""} ${P.main.has(k) ? "" : "bonus"}">${word(k)}</a>`;
function renderProgress() {
  const r = rankIndex(), s = score();
  $("rank").textContent = RANKS[r][0];
  $("score").textContent = t("pts")(s);
  $("track").innerHTML = RANKS.map((_,i) => `<i class="${i < r ? "on" : i === r ? "now" : ""}"></i>`).join("");
  $("next").textContent = r === RANKS.length - 1 ? t("queen")
    : r === RANKS.length - 2 ? t("genius")(P.main.size - mainFound())
    : t("next")(t("pts")(Math.ceil(RANKS[r+1][1] * P.max) - s), RANKS[r+1][0]);
  const list = sort === "az" ? [...P.found].sort() : [...P.found].reverse();
  $("foundSummary").textContent = t("found")(P.found.length);
  $("foundList").innerHTML = list.length ? list.map(k => `<li>${link(k)}</li>`).join("") : `<li class="empty">${t("none")}</li>`;
  $("sortAz").setAttribute("aria-pressed", sort === "az"); $("sortNew").setAttribute("aria-pressed", sort === "new");
}
function renderThemeButton() { $("btnTheme").textContent = t(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); }
function render() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach(e => e.textContent = t(e.dataset.t));
  renderThemeButton();
  $("btnLang").textContent = lang === "it" ? "English" : "Italiano";
  $("btnLang").lang = lang === "it" ? "en" : "it";
  $("dateline").textContent = P.mode === "special" ? `${t("special")} ${P.index + 1}` : P.mode === "free" ? `${t("free")} ${P.index + 1}` : `${dateOf(P.index)}, ${t("puzzle")(P.index + 1).toLowerCase()}`;
  renderHive(); renderEntry(); renderProgress();
}

function toast(msg, cls = "") {
  const s = document.createElement("span"); s.textContent = msg; s.className = cls;
  $("toast").replaceChildren(s); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").replaceChildren(), cls === "great" ? 2800 : 1700);
}
function type(c) {
  if (input.length >= 19) { fail("long"); return; }
  input += c; renderEntry();
}
function fail(key) {
  toast(t(key)); const e = $("entry"); e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake");
  input = ""; setTimeout(renderEntry, 350);
}
function submit() {
  const k = input; if (!k) return;
  if ([...k].some(c => !P.letters.includes(c))) return fail("bad");
  if (k.length < 4) return fail("short");
  if (!k.includes(P.letters[0])) return fail("center");
  if (P.found.includes(k)) return fail("dup");
  if (!P.main.has(k) && !P.extra.has(k)) return fail("unknown");
  const before = rankIndex();
  P.found.push(k); store.set("found." + P.letters, P.found);
  const n = points(k, P.letters), after = rankIndex();
  const label = OATHS.has(k) ? t("oath") + (isPan(k, P.letters) ? ", " + t("pan").toLowerCase() : "") + "!" : isPan(k, P.letters) ? t("pan") + "!" : !P.main.has(k) ? t("bonusW") + "!" : t(k.length >= 7 ? "wow" : k.length > 4 ? "great" : "good") + "!";
  const up = after > before ? ` ${RANKS[after][0]}!` : "";
  toast(`${label} +${n}${up}`, isPan(k, P.letters) || after >= 8 && up ? "great" : "good");
  input = ""; renderEntry(); renderProgress();
}

function openDlg(title, html) {
  $("dlgTitle").textContent = title; $("dlgBody").innerHTML = html;
  const d = $("dlg"); if (!d.open) d.showModal(); d.scrollTop = 0;
}
function showRanks() {
  const r = rankIndex();
  openDlg(t("ranks"), `<table>${RANKS.map(([n,f],i) => `<tr class="${i === r ? "cur" : ""}"><td>${n}</td><td>${t("pts")(Math.ceil(f * P.max))}</td></tr>`).join("")}</table>`);
}
function showHints() {
  const keys = [...P.main.keys()], left = keys.filter(k => !P.found.includes(k));
  const lens = [...new Set(left.map(k => k.length))].sort((a,b) => a-b), firsts = [...new Set(left.map(k => k[0]))].sort();
  const count = (f, l) => left.filter(k => (!f || k[0] === f) && (!l || k.length === l)).length;
  const grid = `<div class="scroll"><table><tr><th></th>${lens.map(l => `<th>${l}</th>`).join("")}<th>${t("total")}</th></tr>` +
    [...firsts, ""].map(f => `<tr><th>${f ? f.toUpperCase() : t("total")}</th>${lens.map(l => `<td>${count(f,l) || "·"}</td>`).join("")}<td><b>${count(f)}</b></td></tr>`).join("") + "</table></div>";
  const two = {}; left.forEach(k => two[k.slice(0,2)] = (two[k.slice(0,2)] || 0) + 1);
  openDlg(t("hints"), `<p>${t("hintIntro")(P.main.size, P.max, keys.filter(k => isPan(k,P.letters)).length)}</p>` +
    (left.length ? `<h3>${t("hintGrid")}</h3>${grid}<h3>${t("hintTwo")}</h3><p>${Object.keys(two).sort().map(k => `<b>${k.toUpperCase()}</b> ${two[k]}`).join(", ")}</p>` : `<p>${t("queen")}</p>`));
}
function showSolutions(i) {
  const letters = lettersFor(i), s = solve(letters), got = new Set(store.get("found." + letters) || []);
  const keys = [...s.main.keys()].sort();
  openDlg(`${t("solTitle")}: ${dateOf(i)}`, `<p><b>${letters[0].toUpperCase()}</b> ${letters.slice(1).toUpperCase().split("").join(" ")}</p><p>${t("solNote")(keys.filter(k => got.has(k)).length, keys.length)}</p><ul class="words">${keys.map(k => `<li class="${got.has(k) ? "got" : "miss"}"><span class="${isPan(k,letters) ? "pan" : ""}">${s.main.get(k)}</span></li>`).join("")}</ul>`);
}
function specialList() {
  if (!SPECIALS.length) return "";
  return `<h3>${t("specials")}</h3><p>${t("specialNote")}</p><div class="row">${SPECIALS.map((_,i) => `<button class="btn" data-special="${i}" aria-label="${t("special")} ${i+1}">${i+1}</button>`).join("")}</div>`;
}
function showDays() {
  const today = todayIndex();
  let rows = "";
  for (let i = today; i >= Math.max(0, today - 30); i--) {
    const l = lettersFor(i);
    rows += `<li><div>${i === today ? t("today") : dateOf(i)}<small><b>${l[0]}</b> ${l.slice(1)}</small></div><div class="row"><button class="btn" data-day="${i}">${t("play")}</button>${i < today ? `<button class="btn" data-sol="${i}">${t("solutions")}</button>` : ""}</div></li>`;
  }
  openDlg(t("days"), `<div class="row"><button class="btn primary" data-random>${t("random")}</button>${P.mode !== "today" ? `<button class="btn" data-day="${today}">${t("backToday")}</button>` : ""}</div>${specialList()}<h3>${t("daily")}</h3><ul class="daylist">${rows}</ul>`);
}
$("dlgBody").onclick = e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.sol) return showSolutions(+b.dataset.sol);
  $("dlg").close();
  if (b.dataset.day) { const i = +b.dataset.day; load(i === todayIndex() ? "today" : "day", i); }
  else if (b.dataset.special) load("special", +b.dataset.special);
  else if ("random" in b.dataset) load("free", Math.random() * window.PUZZLES.length | 0);
};

async function share() {
  const url = location.protocol.startsWith("http") ? "\n" + location.href : "";
  const text = `Alveare, ${P.mode === "special" ? t("special") + " " + (P.index+1) : P.mode === "free" ? t("free") + " " + (P.index+1) : t("puzzle")(P.index+1)}\n${RANKS[rankIndex()][0]}: ${t("pts")(score())}, ${t("found")(P.found.length)}${url}`;
  try { await navigator.clipboard.writeText(text); toast(t("copied"), "good"); }
  catch { openDlg(t("share"), `<p style="white-space:pre-wrap">${text}</p>`); }
}

$("btnDel").onclick = () => { input = input.slice(0,-1); renderEntry(); };
$("btnEnter").onclick = submit;
$("btnShuffle").onclick = () => { shuffle(); renderHive(); };
$("btnHelp").onclick = () => openDlg(t("help"), t("rules"));
$("btnHints").onclick = showHints;
$("btnDays").onclick = showDays;
$("btnRanks").onclick = showRanks;
$("btnShare").onclick = share;
$("btnTheme").onclick = () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next; store.set("theme", next); renderThemeButton();
};
// until a choice is made, follow the device setting
window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
  if (!store.get("theme")) { document.documentElement.dataset.theme = e.matches ? "dark" : "light"; renderThemeButton(); }
});
$("btnLang").onclick = () => { lang = lang === "it" ? "en" : "it"; store.set("lang", lang); render(); };
$("foundToggle").onclick = () => { const o = document.querySelector(".found").classList.toggle("open"); $("foundToggle").setAttribute("aria-expanded", o); };
$("sortAz").onclick = () => { sort = "az"; renderProgress(); };
$("sortNew").onclick = () => { sort = "new"; renderProgress(); };

document.addEventListener("keydown", e => {
  if ($("dlg").open || e.ctrlKey || e.metaKey || e.altKey) return;
  const onControl = !input && e.target.closest && e.target.closest("button,a");   // mid-word, keys belong to the word
  if (e.key === "Enter") { if (onControl && e.target.matches(":focus-visible")) return; e.preventDefault(); submit(); }
  else if (e.key === "Backspace") { e.preventDefault(); input = input.slice(0,-1); renderEntry(); }
  else if (e.key === " ") { if (onControl && e.target.matches(":focus-visible")) return; e.preventDefault(); shuffle(); renderHive(); }
  else if (e.key.length === 1) {
    const c = norm(e.key.toLowerCase());
    if (/^[a-z]$/.test(c)) { if (document.activeElement) document.activeElement.blur(); type(c); const cell = document.querySelector(`.cell[data-c="${c}"]`); if (cell) { cell.classList.add("hit"); setTimeout(() => cell.classList.remove("hit"), 100); } }
  }
});
// pointer clicks should not leave focus on a control, so Enter keeps submitting the word
document.addEventListener("click", e => { const b = e.target.closest("main button"); if (b && e.detail) b.blur(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && P.mode === "today" && P.index !== todayIndex()) load("today", todayIndex()); });
window.addEventListener("hashchange", fromHash);

fromHash();
if (!store.get("seen")) { store.set("seen", true); openDlg(t("help"), t("rules")); }
})();

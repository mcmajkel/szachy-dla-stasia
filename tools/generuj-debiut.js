#!/usr/bin/env node
/**
 * Generator modułu „Debiut ♞", blok B (faza 10): pułapki z pierwszych ruchów.
 * Plan: SPEC-DEBIUTY.md §4, blok B.
 *
 *   B1 Co grozi?           wskaz-pole   grozba-mata
 *   B2 Obroń f7 / f2       ruch         obrona-przed-matem  (+ oceny dla słabych obron)
 *   B3 Obrona z tempem     ruch         obrona-z-rozwojem   (+ pulapki dla pozostałych obron)
 *   B4 Teraz ty matujesz   ruch         mat-w-1             (mat głupca, mat szewski, mat Legala)
 *   B5 Wisi w debiucie     ruch         wiszaca-bierka
 *
 * Pozycje powstają z prawdziwych ruchów od pozycji startowej: plan atakującego
 * (np. e4, Gc4, Hh5) przeplatany zwykłymi ruchami debiutowymi drugiej strony.
 * Każde „rozwiazania" liczy chess.js (funkcje z waliduj.js), więc lista jest kompletna.
 *
 * Osobny plik, jak generuj-faza8.js: nie rusza paczek 01–08 ani id ich zadań.
 *
 * Użycie:  node tools/generuj-debiut.js
 */
const { Chess } = require("chess.js");
const fs = require("fs");
const path = require("path");
const W = require("./waliduj.js");

/* ---------- deterministyczny random (powtarzalna paczka) ---------- */
let ziarno = 20261201;
function rnd() {
  ziarno = (ziarno * 1103515245 + 12345) & 0x7fffffff;
  return ziarno / 0x7fffffff;
}
const losowy = (t) => t[Math.floor(rnd() * t.length)];
function przetasuj(t) {
  const a = t.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

const uci = (m) => m.from + m.to + (m.promotion || "");
const LITERA_PL = { k: "K", q: "H", r: "W", b: "G", n: "S", p: "" };
const NAZWA_PL = { k: "króla", q: "hetmana", r: "wieżę", b: "gońca", n: "skoczka", p: "piona" };   // biernik
const MIANOWNIK = { k: "król", q: "hetman", r: "wieża", b: "goniec", n: "skoczek", p: "pion" };
const STAL = { k: "stał", q: "stał", r: "stała", b: "stał", n: "stał", p: "stał" };
const nowyId = (prefiks, n) => `${prefiks}-${String(n).padStart(2, "0")}`;
const PRZECIWNIK = { w: "białe", b: "czarne" };

function zapisPL(c, m) {
  if (m.flags.includes("k")) return "O-O";
  if (m.flags.includes("q")) return "O-O-O";
  c.move(m);
  const suf = c.isCheckmate() ? "#" : c.isCheck() ? "+" : "";
  c.undo();
  const bicie = m.captured ? "x" : "";
  const skad = m.piece === "p" && bicie ? m.from[0] : "";
  return `${LITERA_PL[m.piece]}${skad}${bicie}${m.to}${suf}`;
}
const ruchPL = (fen, r) => {
  const c = new Chess(fen);
  return zapisPL(c, c.moves({ verbose: true }).find((m) => uci(m) === r));
};

/** zapis partii po polsku: „1.e4 e5 2.Gc4 Sc6 3.Hh5" */
function partiaPL(san) {
  const c = new Chess();
  const out = [];
  san.forEach((s, i) => {
    const m = c.move(s);
    const suf = c.isCheckmate() ? "#" : c.isCheck() ? "+" : "";
    const zapis = (m.flags.includes("k") ? "O-O" : m.flags.includes("q") ? "O-O-O" :
      `${LITERA_PL[m.piece]}${m.piece === "p" && m.captured ? m.from[0] : ""}${m.captured ? "x" : ""}${m.to}`) + suf;
    out.push(i % 2 === 0 ? `${i / 2 + 1}.${zapis}` : zapis);
  });
  return out.join(" ");
}

/* ---------- zwykłe ruchy debiutowe (z wagami = jak często) ---------- */
const ZWYKLE = {
  // ruchy brzegowymi pionami są rzadkie — pozycja ma wyglądać jak z prawdziwej partii
  w: ["e4", "e4", "e4", "d4", "d3", "d3", "Nf3", "Nf3", "Nc3", "Nc3", "Bc4", "Be2", "Bb5", "c3", "c3", "h3", "a3", "g3", "Bd3", "Be3", "Bg5", "O-O", "O-O", "Qe2"],
  b: ["e5", "e5", "e5", "d6", "d6", "Nc6", "Nc6", "Nf6", "Nf6", "Bc5", "Be7", "Bb4", "c6", "c6", "h6", "a6", "g6", "Bd6", "Be6", "Bg4", "O-O", "O-O", "Qe7", "d5"],
};

/** ruch z puli zwykłych, który nie psuje planu (nie bije, nie daje szacha); null, gdy brak */
function zwyklyRuch(c, zakazane = []) {
  for (const s of przetasuj(ZWYKLE[c.turn()])) {
    if (zakazane.includes(s)) continue;
    const m = c.moves({ verbose: true }).find((x) => x.san === s || x.san === s + "+");
    if (!m || m.captured) continue;
    c.move(m);
    const szach = c.isCheck();
    c.undo();
    if (!szach) return m.san;
  }
  return null;
}

/* ---------- strefa: pola, które zostają jasne (reszta przyciemniona) ---------- */
function atakujacy(c, pole) {
  const wynik = [];
  for (const kolor of ["w", "b"]) wynik.push(...(c.attackers(pole, kolor) || []));
  return wynik;
}
function sasiedzi(pole) {
  const out = [];
  const k = pole.charCodeAt(0), r = +pole[1];
  for (let dk = -1; dk <= 1; dk++) for (let dr = -1; dr <= 1; dr++) {
    const kk = k + dk, rr = r + dr;
    if (kk >= 97 && kk <= 104 && rr >= 1 && rr <= 8) out.push(String.fromCharCode(kk) + rr);
  }
  return out;
}
/**
 * Strefa = bierki, które dziecko musi widzieć: wszystko, czym może ruszyć
 * (pola startowe `ruchy`), kluczowe pola `pola` i bierki strony `kolorAtaku`,
 * które te pola atakują. Pozostałe bierki aplikacja przyciemnia.
 */
function strefa(fen, { pola = [], ruchy = [], kolorAtaku, dodatkowe = [] }) {
  const c = new Chess(fen);
  const s = new Set([...pola, ...dodatkowe]);
  for (const r of ruchy) s.add(r.slice(0, 2));
  for (const k of [].concat(kolorAtaku)) for (const p of pola) for (const a of c.attackers(p, k) || []) s.add(a);
  return [...s].filter((p) => c.get(p)).sort();
}
/** figury (nie piony, nie król) strony `kolor`, które zeszły już z pola startowego */
function rozwiniete(c, kolor) {
  const START = kolor === "w" ? ["b1", "c1", "d1", "f1", "g1", "a1", "h1"] : ["b8", "c8", "d8", "f8", "g8", "a8", "h8"];
  return c.board().flat().filter((p) => p && p.color === kolor && !"pk".includes(p.type) && !START.includes(p.square)).map((p) => p.square);
}
const krolPole = (c, kolor) => c.board().flat().find((p) => p && p.type === "k" && p.color === kolor).square;
const inny = (k) => (k === "w" ? "b" : "w");

/* ---------- plany ataku na f7 / f2 ---------- */
const PLANY = {
  // atakujący: białe, cel f7
  w: [
    { wstep: ["e4"], plan: [["Bc4", "Qh5"], ["Qh5", "Bc4"], ["Bc4", "Qf3"], ["Qf3", "Bc4"]] },
  ],
  // atakujący: czarne, cel f2
  b: [
    { wstep: ["e5"], plan: [["Bc5", "Qh4"], ["Qh4", "Bc5"], ["Bc5", "Qf6"], ["Qf6", "Bc5"]] },
  ],
};

/**
 * Rozgrywa partię: atakujący gra swój plan, druga strona zwykłe ruchy.
 * Zwraca {c, san} w chwili, gdy grozi mat (obrońca na ruchu), albo null.
 */
function partiaZGrozba(atak) {
  const c = new Chess();
  const san = [];
  const { wstep, plan } = PLANY[atak][0];
  const kolejka = [...wstep, ...losowy(plan)];
  // atakujący czasem wtrąca jeden zwykły ruch przed hetmanem
  if (rnd() < 0.35) kolejka.splice(kolejka.length - 1, 0, null);
  let guard = 0;
  while (kolejka.length && guard++ < 20) {
    let s;
    if (c.turn() === atak) {
      s = kolejka.shift();
      if (s === null) s = zwyklyRuch(c, ["Nf3", "Nf6", "Qe2", "Qe7", "d4", "d5", "O-O"]);
    } else {
      // obrońca nie broni się „przypadkiem" zanim padnie groźba: bez Sf6/Sf3, g6/g3, He7/He2, d5/d4
      s = zwyklyRuch(c, ["Nf6", "Nf3", "g6", "g3", "Qe7", "Qe2", "d5", "d4", "h6", "h3", "Nh6", "Nh3", "O-O"]);
    }
    if (!s) return null;
    let m;
    try { m = c.move(s); } catch (e) { return null; }
    if (m.captured) return null;   // plan bez bić: hetman nie „wchodzi" biciem piona
    san.push(m.san);
  }
  if (c.turn() === atak) return null;
  return { c, san };
}

function grozbaOK(c) {
  const fen = c.fen();
  if (c.isCheck()) return false;
  const cel = c.turn() === "b" ? "f7" : "f2";
  const grozba = W.grozbaMata(fen);
  if (grozba.length !== 1 || grozba[0] !== cel) return false;
  if (W.matyW1(fen).length) return false;
  // obrońca nie może po prostu zbić hetmana — zadanie ma być o obronie f7
  const hetman = c.board().flat().find((p) => p && p.type === "q" && p.color !== c.turn());
  if (c.moves({ verbose: true }).some((m) => m.to === hetman.square)) return false;
  return true;
}

/* pozycje już użyte w paczce — B1, B2, B3 i B4 nie powtarzają tej samej pozycji */
const UZYTE = new Set();

/** zbiera unikalne pozycje z groźbą mata; połowa z atakiem białych, połowa czarnych */
function pozycjeZGrozba(ile, warunek = () => true) {
  const wynik = [];
  const widziane = UZYTE;
  for (let i = 0; i < 4000 && wynik.length < ile; i++) {
    const atak = wynik.length % 2 === 0 ? "w" : "b";
    const p = partiaZGrozba(atak);
    if (!p || !grozbaOK(p.c)) continue;
    const klucz = p.c.fen().split(" ").slice(0, 2).join(" ");
    if (widziane.has(klucz) || !warunek(p.c.fen())) continue;
    widziane.add(klucz);
    wynik.push(p);
  }
  return wynik;
}

/** komentarz do słabej obrony (pole `oceny` w B2, `pulapki` w B3) */
function komentarz(fen, r) {
  const rodzaj = W.slabaObrona(fen, r);
  if (rodzaj === "krol") return "Bronisz, ale król wyszedł na środek i stracił roszadę. Lepiej zasłonić pole albo bronić go figurą.";
  if (rodzaj === "hetman") return "Bronisz, ale hetman wyszedł za daleko za wcześnie. Przeciwnik będzie go gonił i zyska czas. Hetman czeka! 👸";
  if (rodzaj === "pion") return "Bronisz, ale oddajesz piona: przeciwnik go zbije. Poszukaj obrony bez straty.";
  if (rodzaj === "strata") {
    const c = new Chess(fen);
    c.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: "q" });
    const { zysk, ruch } = W.liczZysk(c.fen());
    const jak = ruch ? ruchPL(c.fen(), ruch) : null;
    return zysk >= 100
      ? `Ten ruch nie wystarczy: przeciwnik i tak da mata${jak ? `, zaczynając od ${jak}` : ""}. Poszukaj innej obrony.`
      : `Bronisz przed matem, ale przeciwnik wygra materiał${jak ? ` (zaczyna od ${jak})` : ""}. Poszukaj obrony bez straty.`;
  }
  return null;
}
/** czy wszystkie obrony da się jasno ocenić krótkim liczeniem (bez „niejasnych" gambitów) */
const obronyJasne = (fen) => W.obronyPrzedMatem(fen).every((r) => W.slabaObrona(fen, r) !== "niejasna");

/** dobre obrony, które warto pokazać jako przykład: najpierw figury, bez pionów f/g/h (lekcja z mata głupca) */
function przykladyObron(fen, dobre) {
  const c = new Chess(fen);
  const ruchy = dobre.map((r) => c.moves({ verbose: true }).find((m) => uci(m) === r));
  const atakujeHetmana = (m) => {
    c.move(m);
    const tak = c.board().flat().some((p) => p && p.type === "q" && p.color === c.turn() && W.atakujeZPola(c, m.to, p.square));
    c.undo();
    return tak;
  };
  const ok = ruchy.filter((m) => !(m.piece === "p" && "fgh".includes(m.from[0]) && !atakujeHetmana(m)));
  const szach = (m) => { c.move(m); const t = c.isCheck(); c.undo(); return t; };
  // najpierw figura do środka, potem pion goniący hetmana, hetman; na końcu brzeg i szachy
  const ranga = (m) => (szach(m) ? 5 : "nb".includes(m.piece) && !"ah".includes(m.to[0]) ? 0 : m.piece === "p" ? 1 : m.piece === "q" ? 2 : 3);
  return ok.sort((a, b) => ranga(a) - ranga(b)).slice(0, 3).map((m) => ruchPL(fen, uci(m)));
}

/* =========================================================
   B1 — Co grozi? (wskaz-pole)
   ========================================================= */
function generujCoGrozi({ ile, prefiks, poziom, faza }) {
  return pozycjeZGrozba(ile).map(({ c, san }, i) => {
    const fen = c.fen();
    const cel = W.grozbaMata(fen);
    const odwr = W.fenZOddanymRuchem(fen);
    const mat = W.matyW1(odwr)[0];
    const gram = c.turn();
    return {
      id: nowyId(prefiks, i + 1), faza, poziom, motyw: "grozba-mata", typ: "wskaz-pole",
      orientacja: gram === "w" ? "white" : "black",
      tytul: "Co grozi?",
      polecenie: `Przeciwnik szykuje mata. Dotknij pola, na którym chce go dać.`,
      fen, rozwiazania: cel,
      // jasne: okolice króla i wszystkie wyprowadzone figury przeciwnika — dziecko samo szuka, w co celują
      strefa: strefa(fen, { pola: [...cel, ...sasiedzi(krolPole(c, gram))], kolorAtaku: inny(gram), dodatkowe: rozwiniete(c, inny(gram)) }),
      partia: partiaPL(san),
      podpowiedz: `Popatrz, w co celują hetman i goniec przeciwnika. Oba patrzą na to samo pole obok twojego króla.`,
      wyjasnienie: `Grozi ${ruchPL(odwr, mat)} — mat na ${cel[0]}! Pole ${cel[0]} broni tylko król, a atakują je dwie bierki. Tak wygląda mat szewski.`,
    };
  });
}

/* =========================================================
   B2 — Obroń f7 / f2 (wszystkie obrony, słabe z komentarzem)
   ========================================================= */
function generujObron({ ile, prefiks, poziom, faza }) {
  // tylko pozycje z co najmniej jedną słabą obroną — żeby pole `oceny` miało co robić
  const pozycje = pozycjeZGrozba(ile, (fen) => obronyJasne(fen)
    && W.obronyPrzedMatem(fen).some((r) => W.slabaObrona(fen, r))
    && przykladyObron(fen, W.obronyPrzedMatem(fen).filter((r) => !W.slabaObrona(fen, r))).length >= 2);
  return pozycje.map(({ c, san }, i) => {
    const fen = c.fen();
    const cel = W.grozbaMata(fen)[0];
    const obrony = W.obronyPrzedMatem(fen);
    const oceny = {};
    for (const r of obrony) {
      const k = komentarz(fen, r);
      if (k) oceny[r] = k;
    }
    const dobre = obrony.filter((r) => !oceny[r]);
    const przyklady = przykladyObron(fen, dobre).join(", ");
    const odwr = W.fenZOddanymRuchem(fen);
    return {
      id: nowyId(prefiks, i + 1), faza, poziom, motyw: "obrona-przed-matem", typ: "ruch",
      orientacja: c.turn() === "w" ? "white" : "black",
      tytul: `Obroń ${cel}!`,
      polecenie: `Przeciwnik grozi matem na ${cel}. Zagraj ruch, który go powstrzyma.`,
      fen, rozwiazania: obrony, oceny,
      strefa: strefa(fen, { pola: [cel, krolPole(c, c.turn())], ruchy: obrony, kolorAtaku: inny(c.turn()) }),
      partia: partiaPL(san),
      podpowiedz: `Możesz zasłonić drogę hetmanowi albo gońcowi, przegonić hetmana albo dać ${cel} drugiego obrońcę.`,
      wyjasnienie: `Najlepsze obrony w tej pozycji to np. ${przyklady}: bronią ${cel} i niczego nie oddają.`,
    };
  });
}

/* =========================================================
   B3 — Obrona z tempem (obrona + rozwój albo atak na hetmana)
   ========================================================= */
function generujObronaZTempem({ ile, prefiks, poziom, faza }) {
  // SPEC-DEBIUTY §4 B3: cel to jedna odpowiedź
  // połowa zadań z odpowiedzią pionem (g6 goni hetmana), połowa skoczkiem (Sf6 wychodzi do środka)
  const rodzaj = (fen) => { const r = W.obronyZRozwojem(fen); return r.length === 1 ? new Chess(fen).get(r[0].slice(0, 2)).type : null; };
  const pozycje = [
    // (niejasne obrony nie przeszkadzają: w B3 dostają tylko ogólną pułapkę „szukamy obrony z tempem")
    ...pozycjeZGrozba(Math.ceil(ile / 2), (fen) => rodzaj(fen) === "p"),
    ...pozycjeZGrozba(Math.floor(ile / 2), (fen) => "nb".includes(rodzaj(fen) || "x")),
  ];
  return pozycje.map(({ c, san }, i) => {
    const fen = c.fen();
    const cel = W.grozbaMata(fen)[0];
    const dobre = W.obronyZRozwojem(fen);
    const pulapki = {};
    for (const r of W.obronyPrzedMatem(fen)) {
      if (dobre.includes(r)) continue;
      pulapki[r] = komentarz(fen, r) || "To broni, ale szukamy obrony, która przy okazji wyprowadza figurę do środka albo atakuje hetmana.";
    }
    const odwr = W.fenZOddanymRuchem(fen);
    return {
      id: nowyId(prefiks, i + 1), faza, poziom, motyw: "obrona-z-rozwojem", typ: "ruch",
      orientacja: c.turn() === "w" ? "white" : "black",
      tytul: "Obrona z tempem",
      polecenie: `Obroń ${cel} tak, żeby przy okazji wyprowadzić figurę albo zaatakować hetmana.`,
      fen, rozwiazania: dobre, pulapki,
      strefa: strefa(fen, { pola: [cel, krolPole(c, c.turn())], ruchy: W.obronyPrzedMatem(fen), kolorAtaku: inny(c.turn()) }),
      partia: partiaPL(san),
      podpowiedz: "Skoczek, który wychodzi do środka, może bronić tego pola. Pion albo figura może przegonić hetmana.",
      wyjasnienie: (() => {
        const m = c.moves({ verbose: true }).find((x) => uci(x) === dobre[0]);
        c.move(m);
        const goni = c.board().flat().some((p) => p && p.type === "q" && p.color === c.turn() && W.atakujeZPola(c, m.to, p.square));
        c.undo();
        return `${ruchPL(fen, dobre[0])} — bronisz ${cel} i ${goni ? "przeganiasz hetmana" : "wyprowadzasz figurę do środka"}. Dwa cele jednym ruchem!`;
      })(),
    };
  });
}

/* =========================================================
   B4 — Teraz ty matujesz
   ========================================================= */

/** mat głupca: strona broniąca gra f3/f4 + g4 (albo f6/f5 + g5), druga hetmanem matuje */
function generujMatGlupca({ ile, prefiks, poziom, faza }) {
  const wynik = [];
  const widziane = new Set();
  for (let i = 0; i < 3000 && wynik.length < ile; i++) {
    const ofiara = wynik.length % 2 === 0 ? "w" : "b";
    const slabe = ofiara === "w" ? [losowy(["f3", "f4"]), "g4"] : [losowy(["f6", "f5"]), "g5"];
    if (rnd() < 0.5) slabe.reverse();
    const otwarcie = ofiara === "w" ? losowy(["e5", "e6"]) : losowy(["e4", "e3"]);
    const c = new Chess();
    const san = [];
    const kolejkaO = [...slabe];
    let zwykleO = rnd() < 0.5 ? 1 : 0;
    let otw = false;
    let ok = true;
    for (let g = 0; g < 12 && (kolejkaO.length || !otw); g++) {
      let s;
      if (c.turn() === ofiara) {
        if (zwykleO && rnd() < 0.5) { s = zwyklyRuch(c, ["e4", "e5", "d4", "d5", "Nf3", "Nf6", "Bc4", "Bc5", "Be2", "Be7", "Qe2", "Qe7", "Nh3", "Nh6"]); zwykleO--; }
        else s = kolejkaO.shift();
      } else {
        if (!otw) { s = otwarcie; otw = true; }
        else s = zwyklyRuch(c, ["Qe2", "Qe7", "Be2", "Be7", "Bd3", "Bd6", "d4", "d5"]);
      }
      if (!s) { ok = false; break; }
      try { c.move(s); } catch (e) { ok = false; break; }
      san.push(s);
    }
    if (!ok || c.turn() === ofiara) continue;
    const fen = c.fen();
    const maty = W.matyW1(fen);
    if (maty.length !== 1) continue;
    const klucz = fen.split(" ")[0];
    if (widziane.has(klucz)) continue;
    widziane.add(klucz);
    const m = c.moves({ verbose: true }).find((x) => uci(x) === maty[0]);
    const krol = c.board().flat().find((p) => p && p.type === "k" && p.color === ofiara).square;
    wynik.push({
      id: nowyId(prefiks, wynik.length + 1), faza, poziom, motyw: "mat-w-1", typ: "ruch",
      orientacja: c.turn() === "w" ? "white" : "black",
      tytul: "Mat głupca",
      polecenie: `Przeciwnik odsłonił króla. Zamatuj w jednym ruchu!`,
      fen, rozwiazania: maty,
      strefa: strefa(fen, { pola: sasiedzi(krol), ruchy: maty, kolorAtaku: c.turn() }),
      partia: partiaPL(san),
      podpowiedz: "Piony przeciwnika odsunęły się od króla. Którą przekątną może przejść twój hetman?",
      wyjasnienie: `${zapisPL(c, m)} — mat głupca! Przeciwnik ruszył piony sprzed króla i otworzył przekątną. Dlatego na początku partii nie ruszamy pionów f i g.`,
    });
  }
  return wynik;
}

/** mat szewski: plan ataku + obrońca gra ruch, który nie broni; atakujący bije na f7/f2 z matem */
function generujMatSzewski({ ile, prefiks, poziom, faza }) {
  const wynik = [];
  const widziane = new Set();
  for (let i = 0; i < 4000 && wynik.length < ile; i++) {
    const atak = wynik.length % 2 === 0 ? "w" : "b";
    const p = partiaZGrozba(atak);
    if (!p || !grozbaOK(p.c)) continue;
    const { c, san } = p;
    const obrony = W.obronyPrzedMatem(c.fen());
    const zly = przetasuj(c.moves({ verbose: true })).find((m) => !obrony.includes(uci(m)) && !m.captured && ZWYKLE[c.turn()].includes(m.san));
    if (!zly) continue;
    c.move(zly);
    san.push(zly.san);
    const fen = c.fen();
    const maty = W.matyW1(fen);
    if (maty.length !== 1) continue;
    const klucz = fen.split(" ")[0];
    if (widziane.has(klucz)) continue;
    widziane.add(klucz);
    const m = c.moves({ verbose: true }).find((x) => uci(x) === maty[0]);
    const cel = m.to;
    wynik.push({
      id: nowyId(prefiks, wynik.length + 1), faza, poziom, motyw: "mat-w-1", typ: "ruch",
      orientacja: c.turn() === "w" ? "white" : "black",
      tytul: "Mat szewski",
      polecenie: `Przeciwnik nie obronił ${cel}. Zamatuj w jednym ruchu!`,
      fen, rozwiazania: maty,
      strefa: strefa(fen, { pola: sasiedzi(krolPole(c, inny(c.turn()))).concat([cel]), ruchy: maty, kolorAtaku: c.turn() }),
      partia: partiaPL(san),
      podpowiedz: `Hetman i goniec celują w to samo pole obok króla.`,
      wyjasnienie: `${zapisPL(c, m)} — mat szewski! Hetman bije na ${cel}, a goniec go broni, więc król nie może go zbić. Pamiętaj: to samo może spotkać ciebie — pilnuj ${atak === "w" ? "f2" : "f7"}.`,
    });
  }
  return wynik;
}

/** mat Legala — kilka wariantów tej samej idei, każdy sprawdzony silnikiem */
const LEGAL = [
  "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7",
  "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 h6 Nxe5 Bxd1 Bxf7+ Ke7",
  "e4 e5 Nf3 d6 Nc3 Bg4 Bc4 a6 Nxe5 Bxd1 Bxf7+ Ke7",
  "e4 e5 Nf3 d6 Bc4 Bg4 Nc3 Nd7 Nxe5 Bxd1 Bxf7+ Ke7",
];
function generujMatLegala({ prefiks, poziom, faza }) {
  const wynik = [];
  for (const linia of LEGAL) {
    const san = linia.split(" ");
    const c = new Chess();
    san.forEach((s) => c.move(s));
    const fen = c.fen();
    const maty = W.matyW1(fen);
    if (maty.length !== 1) throw new Error(`mat Legala: ${linia} daje ${maty.length} matów`);
    const m = c.moves({ verbose: true }).find((x) => uci(x) === maty[0]);
    wynik.push({
      id: nowyId(prefiks, wynik.length + 1), faza, poziom, motyw: "mat-w-1", typ: "ruch",
      orientacja: "white",
      tytul: "Mat Legala",
      polecenie: "Oddałeś hetmana, ale król czarnych jest w pułapce. Zamatuj w jednym ruchu!",
      fen, rozwiazania: maty,
      strefa: strefa(fen, { pola: sasiedzi("e7"), ruchy: maty, kolorAtaku: "w" }),
      partia: partiaPL(san),
      podpowiedz: "Król czarnych ma wokół siebie same własne bierki i pola pilnowane przez twoje figury. Został jeden skoczek.",
      wyjasnienie: `${zapisPL(c, m)} — mat Legala! Czarne zbiły hetmana, a w tym czasie twoje lekkie figury otoczyły króla. Rozwinięte figury są silniejsze niż samotny hetman.`,
    });
  }
  return wynik;
}

/* =========================================================
   B5 — Wisi w debiucie
   ========================================================= */
function generujWisi({ ile, prefiks, poziom, faza, minRuchow, maxRuchow }) {
  const wynik = [];
  const widziane = new Set();
  for (let i = 0; i < 6000 && wynik.length < ile; i++) {
    const c = new Chess();
    const san = [];
    const dl = minRuchow + Math.floor(rnd() * (maxRuchow - minRuchow + 1));
    let ok = true;
    for (let g = 0; g < dl; g++) {
      // ostatni ruch może być „błędem": dowolny nie-bijący ruch figurą
      let s;
      if (g === dl - 1) {
        // typowy dziecięcy błąd: skoczek albo goniec wchodzi do środka planszy
        const kand = przetasuj(c.moves({ verbose: true })).find((m) => !m.captured && "nb".includes(m.piece)
          && "cdef".includes(m.to[0]) && "3456".includes(m.to[1]));
        s = kand && kand.san;
      } else s = zwyklyRuch(c);
      if (!s) { ok = false; break; }
      try { c.move(s); } catch (e) { ok = false; break; }
      san.push(s);
    }
    if (!ok || c.isCheck()) continue;
    const fen = c.fen();
    if (W.matyW1(fen).length) continue;
    const bicia = W.biciaWiszacych(fen);
    if (bicia.length < 1 || bicia.length > 2) continue;
    // przynajmniej jedno bicie zabiera figurę (nie piona), a po żadnym nie ma mata na nas
    const wartosci = bicia.map((r) => c.get(r.slice(2, 4)).type);
    if (!wartosci.some((t) => "nbrq".includes(t))) continue;
    const bezpieczne = bicia.every((r) => {
      const d = new Chess(fen);
      d.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: "q" });
      return W.matyW1(d.fen()).length === 0;
    });
    if (!bezpieczne) continue;
    const klucz = fen.split(" ").slice(0, 2).join(" ");
    if (widziane.has(klucz)) continue;
    // za dużo bić naraz = za dużo jasnych bierek; 6-latek się gubi
    if (c.moves({ verbose: true }).filter((m) => m.captured).length > 3) continue;
    widziane.add(klucz);
    // wisi bierka, która właśnie się ruszyła — inaczej to nie „błąd przeciwnika", tylko przypadek
    const ostatni = c.history({ verbose: true }).pop().to;
    const glowne = bicia.find((r) => r.slice(2, 4) === ostatni);
    if (!glowne) continue;
    const ofiara = c.get(glowne.slice(2, 4));
    wynik.push({
      id: nowyId(prefiks, wynik.length + 1), faza, poziom, motyw: "wiszaca-bierka", typ: "ruch",
      orientacja: c.turn() === "w" ? "white" : "black",
      tytul: "Wisi w debiucie",
      polecenie: "Przeciwnik zostawił bierkę bez obrony. Zbij ją!",
      fen, rozwiazania: bicia,
      // jasne: wszystkie bicia (też te złe) i obrońcy celów — dziecko samo sprawdza, co wisi
      strefa: (() => {
        const wszystkieBicia = c.moves({ verbose: true }).filter((m) => m.captured).map(uci);
        return strefa(fen, { pola: wszystkieBicia.map((r) => r.slice(2, 4)), ruchy: wszystkieBicia, kolorAtaku: inny(c.turn()) });
      })(),
      partia: partiaPL(san),
      podpowiedz: `Sprawdź ostatni ruch przeciwnika. Czy ${MIANOWNIK[ofiara.type]} ma obrońcę?`,
      wyjasnienie: `${ruchPL(fen, glowne)} — ${MIANOWNIK[ofiara.type]} ${STAL[ofiara.type]} bez obrony. W debiucie każdy ruch sprawdzaj: czy moja bierka nie wisi?`,
    });
  }
  return wynik;
}

/* =========================================================
   złożenie paczki
   ========================================================= */
function main() {
  const faza = 10;
  console.log("FAZA 10 — Debiut, blok B: pułapki z pierwszych ruchów");
  const czesci = [
    // poziom 1 — zobaczyć groźbę, dać najprostszego mata
    generujCoGrozi({ ile: 10, prefiks: "d10a", poziom: 1, faza }),
    generujMatGlupca({ ile: 4, prefiks: "d10m", poziom: 1, faza }),
    // poziom 2 — obronić się, ukarać nieobronione f7/f2, zabrać wiszącą bierkę
    generujObron({ ile: 10, prefiks: "d10b", poziom: 2, faza }),
    generujMatSzewski({ ile: 4, prefiks: "d10s", poziom: 2, faza }),
    generujWisi({ ile: 4, prefiks: "d10w", poziom: 2, faza, minRuchow: 4, maxRuchow: 7 }),
    // poziom 3 — obrona z tempem, mat Legala, wiszące bierki później w partii
    generujObronaZTempem({ ile: 8, prefiks: "d10c", poziom: 3, faza }),
    generujMatLegala({ prefiks: "d10l", poziom: 3, faza }),
    generujWisi({ ile: 4, prefiks: "d10x", poziom: 3, faza, minRuchow: 7, maxRuchow: 10 }),
  ];
  czesci.forEach((cz) => console.log(`  ${cz.length ? cz[0].id.split("-")[0] : "?"}: ${cz.length}`));
  const zadania = czesci.flat();

  const meta = { id: "pakiet-10", nazwa: "Debiut: pulapki", faza, wersja: 1 };
  const naglowek =
`/* Debiut, blok B: pulapki z pierwszych ruchow (SPEC-DEBIUTY.md)
 * ${zadania.length} zadan — wygenerowane i zweryfikowane silnikiem (tools/generuj-debiut.js)
 * Kazde "rozwiazania" pochodzi z chess.js, wiec lista jest kompletna.
 * NIE edytowac recznie — patrz FORMAT-ZADAN.md
 */
ZADANIA_PAKIET(`;
  const plik = path.join(__dirname, "..", "zadania", "pakiet-10-debiut-pulapki.js");
  fs.writeFileSync(plik, naglowek + JSON.stringify({ ...meta, zadania }, null, 1) + ");\n", "utf8");
  console.log(`  → pakiet-10-debiut-pulapki.js: ${zadania.length} zadan\nTeraz: node tools/waliduj.js`);
}

if (require.main === module) main();
module.exports = { generujCoGrozi, generujObron, generujObronaZTempem, generujMatGlupca, generujMatSzewski, generujMatLegala, generujWisi, partiaZGrozba, grozbaOK };

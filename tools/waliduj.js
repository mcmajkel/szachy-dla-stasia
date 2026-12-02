#!/usr/bin/env node
/**
 * Walidator zadań — sprawdza, czy lista `rozwiazania` jest KOMPLETNA i POPRAWNA.
 *
 * Aplikacja nie zna zasad szachów (porównuje stringi UCI), więc każda pominięta
 * legalna odpowiedź = dziecko dostaje "spróbuj jeszcze raz" za dobry ruch.
 * Ten skrypt liczy prawdziwą odpowiedź silnikiem i porównuje z tym, co w paczce.
 *
 * Użycie:  node tools/waliduj.js [plik-paczki.js ...]
 *          node tools/waliduj.js            (waliduje wszystkie paczki w zadania/)
 */
const { Chess } = require("chess.js");
const fs = require("fs");
const path = require("path");

const KATALOG_ZADAN = path.join(__dirname, "..", "zadania");

/* ---------- silnikowe wyznaczanie rozwiązań ---------- */

function uci(m) {
  return m.from + m.to + (m.promotion ? m.promotion : "");
}

/** wszystkie ruchy dające mata */
function matyW1(fen) {
  const c = new Chess(fen);
  return c.moves({ verbose: true }).filter((m) => {
    c.move(m);
    const mat = c.isCheckmate();
    c.undo();
    return mat;
  }).map(uci);
}

/** wszystkie legalne ruchy (= wszystkie obrony, gdy jest szach) */
function wszystkieLegalne(fen) {
  return new Chess(fen).moves({ verbose: true }).map(uci);
}

/** bicia bierki, która nie jest broniona */
function biciaWiszacych(fen) {
  const c = new Chess(fen);
  const wynik = [];
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured) continue;
    c.move(m);
    // czy przeciwnik może odbić na tym polu?
    const odbicie = c.moves({ verbose: true }).some((r) => r.to === m.to);
    c.undo();
    if (!odbicie) wynik.push(uci(m));
  }
  return wynik;
}

/** ruchy atakujące >= 2 bierki przeciwnika naraz (widelec) */
function widelce(fen, minWartosc = 3) {
  const WARTOSC = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const c = new Chess(fen);
  const wynik = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const kolorOfiar = c.turn();
    // pola atakowane przez figurę, która właśnie się ruszyła
    const cele = [];
    for (const rzad of c.board()) {
      for (const pole of rzad) {
        if (!pole || pole.color !== kolorOfiar) continue;
        if (c.isAttacked(pole.square, kolorOfiar === "w" ? "b" : "w")) {
          // czy atakuje ją akurat ta figura z pola m.to?
          if (atakujeZPola(c, m.to, pole.square)) cele.push(pole.type);
        }
      }
    }
    c.undo();
    const cenne = cele.filter((t) => WARTOSC[t] >= minWartosc);
    if (cenne.length >= 2) wynik.push(uci(m));
  }
  return wynik;
}

/** czy figura stojąca na `from` atakuje pole `to` (geometrycznie, z blokadami) */
function atakujeZPola(chess, from, to) {
  const f = chess.get(from);
  if (!f) return false;
  const kol = (s) => s.charCodeAt(0) - 97;
  const rzd = (s) => parseInt(s[1], 10) - 1;
  const dk = kol(to) - kol(from);
  const dr = rzd(to) - rzd(from);
  const ak = Math.abs(dk), ar = Math.abs(dr);
  const wolneMiedzy = () => {
    const sk = Math.sign(dk), sr = Math.sign(dr);
    let k = kol(from) + sk, r = rzd(from) + sr;
    while (k !== kol(to) || r !== rzd(to)) {
      if (chess.get(String.fromCharCode(97 + k) + (r + 1))) return false;
      k += sk; r += sr;
    }
    return true;
  };
  switch (f.type) {
    case "n": return (ak === 1 && ar === 2) || (ak === 2 && ar === 1);
    case "k": return ak <= 1 && ar <= 1;
    case "p": return ak === 1 && dr === (f.color === "w" ? 1 : -1);
    case "r": return (dk === 0 || dr === 0) && wolneMiedzy();
    case "b": return ak === ar && wolneMiedzy();
    case "q": return (dk === 0 || dr === 0 || ak === ar) && wolneMiedzy();
  }
  return false;
}

const WARTOSC = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

/**
 * Ruchy dające szacha, po których bijąca bierka nie stoi za darmo pod biciem.
 * (Lekcja 6 metody: „daj szacha" — ale bez uczenia oddawania figur.)
 */
function szachyBezpieczne(fen) {
  const c = new Chess(fen);
  const out = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    if (c.isCheck()) {
      // czy przeciwnik może zbić szachującą bierkę bez straty?
      const zle = c.moves({ verbose: true }).some(
        (o) => o.to === m.to && WARTOSC[o.piece] <= WARTOSC[m.piece]
      );
      if (!zle) out.push(uci(m));
    }
    c.undo();
  }
  return out;
}

/** czy strona na ruchu ma bicie, które wygrywa materiał */
function maBicieNaMaterial(chess) {
  for (const m of chess.moves({ verbose: true })) {
    if (!m.captured) continue;
    if (WARTOSC[m.captured] > WARTOSC[m.piece]) return true;   // bierze cenniejszą
    chess.move(m);
    const odbicie = chess.moves({ verbose: true }).some((r) => r.to === m.to);
    chess.undo();
    if (!odbicie) return true;                                  // bierze za darmo
  }
  return false;
}

/**
 * Ruchy ratujące zagrożoną bierkę (lekcja 5: uciec / zbić atakującego /
 * obronić / zasłonić). Kryterium: po naszym ruchu przeciwnik nie ma już
 * bicia wygrywającego materiał.
 */
function ratunki(fen) {
  const c = new Chess(fen);
  const out = [];
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    const przeciwnikWygrywa = maBicieNaMaterial(c);
    c.undo();
    if (!przeciwnikWygrywa) out.push(uci(m));
  }
  return out;
}

/** pola z bierkami związanymi (nie mogą się ruszyć bez straty króla/hetmana za sobą) */
function polaZwiazane(fen) {
  const c = new Chess(fen);
  const wynik = [];
  for (const rzad of c.board()) {
    for (const pole of rzad) {
      if (!pole || pole.type === "k") continue;
      if (jestZwiazana(fen, pole.square)) wynik.push(pole.square);
    }
  }
  return wynik;
}

function jestZwiazana(fen, pole) {
  const c = new Chess(fen);
  const f = c.get(pole);
  if (!f) return false;
  // za bierką, na tej samej linii od atakującego, stoi król lub hetman
  const WARTOSC = { k: 100, q: 9 };
  const przeciwny = f.color === "w" ? "b" : "w";
  const kol = (s) => s.charCodeAt(0) - 97;
  const rzd = (s) => parseInt(s[1], 10) - 1;
  const kierunki = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
  for (const [dk, dr] of kierunki) {
    // szukamy atakującego po jednej stronie
    let k = kol(pole) + dk, r = rzd(pole) + dr, atakujacy = null;
    while (k >= 0 && k < 8 && r >= 0 && r < 8) {
      const s = String.fromCharCode(97 + k) + (r + 1);
      const p = c.get(s);
      if (p) {
        const liniowa = (dk === 0 || dr === 0) ? ["r","q"] : ["b","q"];
        if (p.color === przeciwny && liniowa.includes(p.type)) atakujacy = s;
        break;
      }
      k += dk; r += dr;
    }
    if (!atakujacy) continue;
    // a po przeciwnej stronie — coś cennego tego samego koloru co związana bierka
    k = kol(pole) - dk;
    r = rzd(pole) - dr;
    while (k >= 0 && k < 8 && r >= 0 && r < 8) {
      const s = String.fromCharCode(97 + k) + (r + 1);
      const p = c.get(s);
      if (p) {
        if (p.color === f.color && WARTOSC[p.type]) return true;
        break;
      }
      k -= dk;
      r -= dr;
    }
  }
  return false;
}

/* ---------- faza 8: roszada, bicie w przelocie, pat ---------- */

/** legalne roszady (UCI króla, np. e1g1) */
function roszady(fen) {
  return new Chess(fen).moves({ verbose: true })
    .filter((m) => m.flags.includes("k") || m.flags.includes("q")).map(uci);
}

/** legalne bicia w przelocie */
function wPrzelocie(fen) {
  return new Chess(fen).moves({ verbose: true }).filter((m) => m.flags.includes("e")).map(uci);
}

/** pytanie tak/nie: czy strona na ruchu może teraz zrobić roszadę */
function czyRoszada(fen) {
  return [roszady(fen).length ? "tak" : "nie"];
}

/** pytanie wyboru: stan pozycji dla strony na ruchu */
function matPatSzach(fen) {
  const c = new Chess(fen);
  if (c.isCheckmate()) return ["mat"];
  if (c.isStalemate()) return ["pat"];
  if (c.isCheck()) return ["szach"];
  return ["nic"];
}

/** ruchy, po których przeciwnik ma pata */
function ruchyDajacePata(fen) {
  const c = new Chess(fen);
  return c.moves({ verbose: true }).filter((m) => {
    c.move(m);
    const pat = c.isStalemate();
    c.undo();
    return pat;
  }).map(uci);
}

/* ---------- debiut, blok B: pułapki z pierwszych ruchów ---------- */

/** FEN z oddanym ruchem (ta sama pozycja, ruch ma druga strona); null, gdy strona na ruchu jest w szachu */
function fenZOddanymRuchem(fen) {
  const c = new Chess(fen);
  if (c.isCheck()) return null;
  const cz = fen.split(" ");
  cz[1] = cz[1] === "w" ? "b" : "w";
  cz[3] = "-";
  return cz.join(" ");
}

/** pola, na których przeciwnik dałby mata, gdyby to on był teraz na ruchu */
function grozbaMata(fen) {
  const odwr = fenZOddanymRuchem(fen);
  if (!odwr) return [];
  return [...new Set(matyW1(odwr).map((r) => r.slice(2, 4)))];
}

/** ruchy, po których przeciwnik nie ma mata w 1 (sens tylko, gdy grozbaMata jest niepusta) */
function obronyPrzedMatem(fen) {
  const c = new Chess(fen);
  return c.moves({ verbose: true }).filter((m) => {
    c.move(m);
    const mat = matyW1(c.fen()).length > 0;
    c.undo();
    return !mat;
  }).map(uci);
}

/**
 * Ile zyska strona na ruchu, bijąc na polu `pole` (wymiana do końca,
 * zawsze najtańszą bierką, z prawem przerwania). 0 = nic nie zyska.
 */
function wymianaNaPolu(c, pole) {
  const cel = c.get(pole);
  if (!cel) return 0;
  const bicia = c.moves({ verbose: true }).filter((o) => o.to === pole && o.captured);
  if (!bicia.length) return 0;
  bicia.sort((a, b) => WARTOSC[a.piece] - WARTOSC[b.piece]);
  const o = bicia[0];
  c.move(o);
  const zysk = (c.isCheckmate() ? 1000 : WARTOSC[cel.type]) - wymianaNaPolu(c, pole);
  c.undo();
  return Math.max(0, zysk);
}

/* ---------- krótkie liczenie wariantów (bez silnika, sam chess.js) ----------
 * Pytanie: ile materiału strona na ruchu wygra siłą w najbliższych ruchach?
 * Liczymy 3 półruchy: ruch wymuszający (bicie albo szach) — dowolna odpowiedź —
 * ruch wymuszający, a potem same bicia do uspokojenia pozycji. Mat = MAT.
 * To wystarcza, żeby złapać mat w 2 (Hxf7+ Kd7 Ge6#) i straty typu Hxe4+ i Hxh1,
 * a nie karze dobrych ruchów, po których wymiana kończy się na zero (np. d4 z odbiciem).
 */
const MAT = 100;
const GLEB_SPOKOJ = 8;
function material(c, kolor) {
  let w = 0;
  for (const rzad of c.board()) for (const p of rzad) {
    if (p && p.type !== "k") w += (p.color === kolor ? 1 : -1) * WARTOSC[p.type];
  }
  return w;
}
/** kolejność: najpierw bicie najcenniejszej bierki najtańszą (szybsze cięcia alfa-beta) */
function poBiciach(ruchy) {
  return ruchy.sort((a, b) => ((b.captured ? WARTOSC[b.captured] * 10 - WARTOSC[b.piece] : -100)
    - (a.captured ? WARTOSC[a.captured] * 10 - WARTOSC[a.piece] : -100)));
}
/** ocena z punktu widzenia strony na ruchu; tylko bicia (quiescence), stand-pat dozwolony */
function spokoj(c, alfa, beta, glebokosc) {
  const ja = c.turn();
  if (c.isCheckmate()) return -MAT;
  const stoj = material(c, ja);
  if (glebokosc === 0) return stoj;
  if (stoj >= beta) return stoj;
  if (stoj > alfa) alfa = stoj;
  for (const m of poBiciach(c.moves({ verbose: true }).filter((x) => x.captured))) {
    c.move(m);
    const w = -spokoj(c, -beta, -alfa, glebokosc - 1);
    c.undo();
    if (w >= beta) return w;
    if (w > alfa) alfa = w;
  }
  return alfa;
}
/** półruch strony, która szuka zysku: bicia i szachy (albo spokojny ruch = stand-pat) */
function wymuszajacy(c, alfa, beta, dalej) {
  if (c.isCheckmate()) return -MAT;
  // w szachu trzeba odpowiedzieć dowolnym ruchem — wtedy bez wybierania
  if (c.isCheck()) return obrona(c, alfa, beta, (c1, a1, b1) => spokoj(c1, a1, b1, GLEB_SPOKOJ));
  const stoj = spokoj(c, alfa, beta, GLEB_SPOKOJ);
  if (stoj >= beta) return stoj;
  if (stoj > alfa) alfa = stoj;
  for (const m of poBiciach(c.moves({ verbose: true }))) {
    c.move(m);
    if (!m.captured && !c.isCheck()) { c.undo(); continue; }
    const w = -dalej(c, -beta, -alfa);
    c.undo();
    if (w >= beta) return w;
    if (w > alfa) alfa = w;
  }
  return alfa;
}
/** półruch obrońcy: wszystkie ruchy */
function obrona(c, alfa, beta, dalej) {
  const ruchy = poBiciach(c.moves({ verbose: true }));
  if (!ruchy.length) return c.isCheck() ? -MAT : 0;
  for (const m of ruchy) {
    c.move(m);
    const w = -dalej(c, -beta, -alfa);
    c.undo();
    if (w >= beta) return w;
    if (w > alfa) alfa = w;
  }
  return alfa;
}
/**
 * Ile strona na ruchu w pozycji `fen` wygra siłą (punkty materiału, mat = 100)
 * i od jakiego ruchu zaczyna. {zysk: 0, ruch: null} = nic nie wygrywa.
 */
function liczZysk(fen) {
  const c = new Chess(fen);
  const start = material(c, c.turn());
  const poObronie = (c1, a1, b1) => obrona(c1, a1, b1, (c2, a2, b2) =>
    wymuszajacy(c2, a2, b2, (c3, a3, b3) => spokoj(c3, a3, b3, GLEB_SPOKOJ)));
  let najlepszy = { zysk: 0, ruch: null };
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    if (!m.captured && !c.isCheck()) { c.undo(); continue; }
    const w = -poObronie(c, -Infinity, Infinity);
    c.undo();
    const zysk = w >= MAT - 1 ? MAT : Math.max(0, w - start);
    if (zysk > najlepszy.zysk) najlepszy = { zysk, ruch: uci(m) };
  }
  return najlepszy;
}
const zyskWymuszony = (fen) => liczZysk(fen).zysk;
const ruchZysku = (fen) => liczZysk(fen).ruch;

/**
 * Obrona, która jest złym ruchem. Zwraca:
 *   "krol"     — król wychodzi (traci roszadę),
 *   "strata"   — przeciwnik i tak daje mata (np. w 2) albo wygrywa figurę / jakość,
 *   "pion"     — pion zasłania przekątną gońca (d5, d4, e6, e3), ale ginie (spec: „d5 oddaje piona"),
 *   "hetman"   — hetman wychodzi daleko (reguła „hetman czeka"),
 *   "niejasna" — krótkie liczenie widzi stratę piona, ale to może być gambit
 *                (np. d4 z kontrgrą); takich pozycji nie dajemy dziecku,
 *   null       — dobra obrona.
 */
/** czy ruch staje między gońcem przeciwnika a polem f7/f2 */
function zaslaniaGonca(c, m) {
  const cel = m.color === "b" ? "f7" : "f2";
  for (const rzad of c.board()) for (const p of rzad) {
    if (!p || p.color === m.color || p.type !== "b") continue;
    const k = (s) => s.charCodeAt(0) - 97, r = (s) => +s[1];
    const dk = Math.sign(k(cel) - k(p.square)), dr = Math.sign(r(cel) - r(p.square));
    if (Math.abs(k(cel) - k(p.square)) !== Math.abs(r(cel) - r(p.square))) continue;
    for (let i = 1, kk = k(p.square) + dk, rr = r(p.square) + dr; kk !== k(cel); i++, kk += dk, rr += dr) {
      if (String.fromCharCode(97 + kk) + rr === m.to) return true;
    }
  }
  return false;
}
const PAMIEC_SLABYCH = new Map();
function slabaObrona(fen, ruch) {
  const klucz = fen + "|" + ruch;
  if (!PAMIEC_SLABYCH.has(klucz)) PAMIEC_SLABYCH.set(klucz, slabaObronaLicz(fen, ruch));
  return PAMIEC_SLABYCH.get(klucz);
}
function slabaObronaLicz(fen, ruch) {
  const c = new Chess(fen);
  const m = c.moves({ verbose: true }).find((x) => uci(x) === ruch);
  if (!m) return null;
  if (m.piece === "k") return "krol";
  c.move(m);
  const zysk = zyskWymuszony(c.fen());
  c.undo();
  if (zysk >= 2) return "strata";
  if (zysk === 1) return m.piece === "p" && zaslaniaGonca(c, m) ? "pion" : "niejasna";
  const rzad = +m.to[1];
  if (m.piece === "q" && (m.color === "w" ? rzad >= 4 : rzad <= 5)) return "hetman";
  return null;
}

/**
 * Obrona z tempem (SPEC-DEBIUTY §4, B3 po przeglądzie 01.12): dobra obrona przed matem,
 * która jest ruchem piona, skoczka albo gońca atakującym hetmana przeciwnika,
 * albo ruchem skoczka/gońca na pole poza liniami a i h.
 */
function obronyZRozwojem(fen) {
  const c = new Chess(fen);
  const obrony = obronyPrzedMatem(fen);
  return c.moves({ verbose: true }).filter((m) => {
    if (!obrony.includes(uci(m))) return false;
    if (!"pnb".includes(m.piece)) return false;
    if (slabaObrona(fen, uci(m))) return false;
    if ("nb".includes(m.piece) && !"ah".includes(m.to[0])) return true;
    c.move(m);
    let atakHetmana = false;
    for (const rzad of c.board()) for (const p of rzad) {
      if (p && p.type === "q" && p.color === c.turn() && atakujeZPola(c, m.to, p.square)) atakHetmana = true;
    }
    c.undo();
    return atakHetmana;
  }).map(uci);
}

/* ---------- właściwa walidacja ---------- */

const SILNIK = {
  "mat-w-1": matyW1,
  "obrona-przed-szachem": wszystkieLegalne,
  "bicie": biciaWiszacych,
  "wiszaca-bierka": biciaWiszacych,
  "obron-bierke": ratunki,
  "daj-szacha": szachyBezpieczne,
  "widelec": widelce,
  "zwiazanie": polaZwiazane,
  "roszada": roszady,
  "w-przelocie": wPrzelocie,
  "czy-roszada": czyRoszada,
  "mat-pat-szach": matPatSzach,
  "grozba-mata": grozbaMata,
  "obrona-przed-matem": obronyPrzedMatem,
  "obrona-z-rozwojem": obronyZRozwojem,
};

/* motywy, w których zadanie ma sens tylko przy grożącym macie */
const WYMAGA_GROZBY = ["grozba-mata", "obrona-przed-matem", "obrona-z-rozwojem"];

function walidujZadanie(z) {
  const bledy = [];
  const ostrzezenia = [];

  // 1. FEN parsowalny?
  let c;
  try { c = new Chess(z.fen); }
  catch (e) { return { bledy: [`FEN nie do sparsowania: ${e.message}`], ostrzezenia }; }

  // 2. pola wymagane
  for (const p of ["id","faza","typ","fen","rozwiazania","polecenie","wyjasnienie"]) {
    if (z[p] === undefined) bledy.push(`brak pola "${p}"`);
  }
  if (!Array.isArray(z.rozwiazania) || z.rozwiazania.length === 0) {
    bledy.push("rozwiazania musi byc niepusta tablica");
  }

  // 3. liczba bierek — badania: 6-latek gubi sie przy zatloczonej planszy.
  //    Z polem `strefa` liczą się tylko bierki w strefie (reszta jest przyciemniona).
  const bierki = z.fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  if (z.strefa) {
    if (!Array.isArray(z.strefa) || z.strefa.some((p) => !/^[a-h][1-8]$/.test(p))) {
      bledy.push("strefa musi byc tablica pol, np. [\"f7\",\"h5\"]");
    } else {
      const wStrefie = z.strefa.filter((p) => c.get(p)).length;
      if (wStrefie > 9) ostrzezenia.push(`${wStrefie} bierek w strefie (zalecane <= 9)`);
      // bierka, którą trzeba ruszyć, nie może być przyciemniona
      const ruchy = [...(z.rozwiazania || []), ...Object.keys(z.oceny || {}), ...Object.keys(z.pulapki || {})];
      for (const r of ruchy) {
        if (z.typ === "wskaz-pole") { if (!z.strefa.includes(r)) bledy.push(`pole "${r}" poza strefa`); continue; }
        if (!z.strefa.includes(r.slice(0, 2))) bledy.push(`ruch "${r}": bierka z ${r.slice(0, 2)} poza strefa (bylaby przyciemniona)`);
      }
    }
  } else if (bierki > 7) ostrzezenia.push(`${bierki} bierek na planszy (dla 6-latka zalecane <= 7)`);

  // 3b. pytania wyboru: każda odpowiedź z rozwiazania musi być przyciskiem
  if (z.typ === "wybor") {
    const ids = (z.odpowiedzi || []).map((o) => o.id);
    if (ids.length < 2) bledy.push("typ wybor wymaga >= 2 odpowiedzi w polu odpowiedzi");
    for (const r of z.rozwiazania || []) if (!ids.includes(r)) bledy.push(`rozwiazanie "${r}" nie ma przycisku w odpowiedzi`);
  }

  // 3c. pulapki = złe ruchy z osobnym komunikatem.
  //     W zadaniach na mata (faza 8) to ruchy dające pata — i każdy taki ruch musi mieć komunikat.
  //     W innych motywach: legalny ruch, który nie jest rozwiązaniem.
  if (z.pulapki && z.motyw !== "mat-w-1") {
    const legalne = wszystkieLegalne(z.fen);
    for (const r of Object.keys(z.pulapki)) {
      if (!legalne.includes(r)) bledy.push(`pulapka "${r}" jest nielegalna`);
      if ((z.rozwiazania || []).includes(r)) bledy.push(`pulapka "${r}" jest jednoczesnie rozwiazaniem`);
    }
  } else if (z.pulapki) {
    const paty = ruchyDajacePata(z.fen);
    for (const r of Object.keys(z.pulapki)) {
      if (!paty.includes(r)) bledy.push(`pulapka "${r}" nie daje pata`);
      if ((z.rozwiazania || []).includes(r)) bledy.push(`pulapka "${r}" jest jednoczesnie rozwiazaniem`);
    }
    const brak = paty.filter((r) => !(r in z.pulapki));
    if (brak.length) bledy.push(`ruchy dajace pata bez komunikatu w pulapki: ${brak.join(", ")}`);
  }

  // 3c'. oceny = ruch zaliczony, ale z komentarzem zamiast „Brawo!" (np. obrona królem)
  if (z.oceny) {
    for (const r of Object.keys(z.oceny)) {
      if (!(z.rozwiazania || []).includes(r)) bledy.push(`ocena "${r}" nie jest rozwiazaniem`);
    }
    if (z.motyw === "obrona-przed-matem") {
      const niejasne = (z.rozwiazania || []).filter((r) => slabaObrona(z.fen, r) === "niejasna");
      if (niejasne.length) bledy.push(`obrony, ktorych krotkie liczenie nie rozstrzyga (gambit?): ${niejasne.join(", ")} — wybierz inna pozycje`);
      const slabe = (z.rozwiazania || []).filter((r) => { const x = slabaObrona(z.fen, r); return x && x !== "niejasna"; });
      const brak = slabe.filter((r) => !(r in z.oceny));
      const zbedne = Object.keys(z.oceny).filter((r) => !slabe.includes(r));
      if (brak.length) bledy.push(`slabe obrony bez komentarza w oceny: ${brak.join(", ")}`);
      if (zbedne.length) bledy.push(`oceny dla obron, ktore nie sa slabe: ${zbedne.join(", ")}`);
    }
  }
  if (WYMAGA_GROZBY.includes(z.motyw) && grozbaMata(z.fen).length === 0) {
    bledy.push("w tej pozycji przeciwnik nie grozi matem");
  }

  // 3d. ostatniRuch: musi pasować do pola przelotu z FEN
  if (z.ostatniRuch) {
    const ep = z.fen.split(" ")[3];
    const r = z.ostatniRuch;
    const ok = ep !== "-" && r[0] === ep[0] && r[2] === ep[0] && Math.abs(+r[1] - +r[3]) === 2 && c.get(r.slice(2, 4));
    if (!ok) bledy.push(`ostatniRuch "${r}" nie zgadza sie z polem przelotu "${ep}"`);
  }

  if (bledy.length) return { bledy, ostrzezenia };

  // 4. porownanie z silnikiem
  const silnik = SILNIK[z.motyw];
  if (!silnik) {
    ostrzezenia.push(`brak walidatora dla motywu "${z.motyw}" — sprawdzam tylko legalnosc`);
    if (z.typ !== "wskaz-pole" && z.typ !== "wybor") {
      for (const r of z.rozwiazania) {
        const legalne = wszystkieLegalne(z.fen);
        if (!legalne.includes(r)) bledy.push(`ruch "${r}" jest NIELEGALNY w tej pozycji`);
      }
    }
    return { bledy, ostrzezenia };
  }

  const prawdziwe = silnik(z.fen).sort();
  const podane = [...z.rozwiazania].sort();

  const brakujace = prawdziwe.filter((r) => !podane.includes(r));
  const nadmiarowe = podane.filter((r) => !prawdziwe.includes(r));

  if (brakujace.length) bledy.push(`BRAKUJACE rozwiazania: ${brakujace.join(", ")}`);
  if (nadmiarowe.length) bledy.push(`BLEDNE rozwiazania (silnik ich nie potwierdza): ${nadmiarowe.join(", ")}`);

  return { bledy, ostrzezenia };
}

/* ---------- uruchomienie ---------- */

function wczytajPaczke(plik) {
  const zadania = [];
  global.ZADANIA_PAKIET = (pak) => zadania.push(...pak.zadania);
  delete require.cache[require.resolve(plik)];
  const kod = fs.readFileSync(plik, "utf8");
  new Function("ZADANIA_PAKIET", kod)(global.ZADANIA_PAKIET);
  return zadania;
}

/* Pilnuje, żeby paczka nie zginęła offline: każdy plik z zadania/ musi być w <script> w index.html
   i na liście PLIKI w sw.js, a każdy wpis z PLIKI musi istnieć. Zwraca listę błędów. */
function sprawdzSpojnoscPlikow() {
  const KORZEN = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(KORZEN, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(KORZEN, "sw.js"), "utf8");
  const blokPliki = (sw.match(/var PLIKI = \[([\s\S]*?)\];/) || [])[1];
  if (!blokPliki) return ["sw.js: nie znaleziono listy PLIKI"];
  const wSw = new Set([...blokPliki.matchAll(/"([^"]+)"/g)].map((m) => m[1]));
  const wHtml = new Set([...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]));
  const naDysku = fs.readdirSync(KATALOG_ZADAN).filter((f) => f.endsWith(".js")).map((f) => "zadania/" + f);
  const bledy = [];
  for (const f of naDysku) {
    if (!wHtml.has(f)) bledy.push(`${f}: brak <script> w index.html`);
    if (!wSw.has(f)) bledy.push(`${f}: brak na liscie PLIKI w sw.js (nie zadziala offline)`);
  }
  for (const f of wHtml) if (!wSw.has(f)) bledy.push(`${f}: jest w index.html, brak w PLIKI w sw.js`);
  const katFigur = path.join(KORZEN, "figury");
  if (fs.existsSync(katFigur)) {
    for (const z of fs.readdirSync(katFigur, { withFileTypes: true }).filter((d) => d.isDirectory())) {
      for (const f of fs.readdirSync(path.join(katFigur, z.name)).filter((n) => /\.(svg|png)$/.test(n))) {
        if (!wSw.has(`figury/${z.name}/${f}`)) bledy.push(`figury/${z.name}/${f}: brak na liscie PLIKI w sw.js`);
      }
    }
    for (const m of html.matchAll(/\{id:"([a-z]+)",[^}]*ext:"(svg|png)"/g)) {
      for (const k of "wb") for (const b of "KQRBNP") {
        const f = `figury/${m[1]}/${k}${b}.${m[2]}`;
        if (!fs.existsSync(path.join(KORZEN, f))) bledy.push(`index.html: zestaw ${m[1]} nie ma pliku ${f}`);
      }
    }
  }
  for (const f of wSw) if (!fs.existsSync(path.join(KORZEN, f))) bledy.push(`sw.js: PLIKI zawiera nieistniejacy ${f}`);
  return bledy;
}

function main() {
  let pliki = process.argv.slice(2);
  if (!pliki.length) {
    if (!fs.existsSync(KATALOG_ZADAN)) { console.error("brak katalogu zadania/"); process.exit(1); }
    pliki = fs.readdirSync(KATALOG_ZADAN).filter((f) => f.endsWith(".js"))
      .map((f) => path.join(KATALOG_ZADAN, f));
  }

  let wszystkie = 0, zBledami = 0, zOstrzezeniami = 0;
  const widzianeId = new Set();

  for (const plik of pliki) {
    const zadania = wczytajPaczke(path.resolve(plik));
    console.log(`\n=== ${path.basename(plik)} — ${zadania.length} zadan ===`);
    for (const z of zadania) {
      wszystkie++;
      if (widzianeId.has(z.id)) { console.log(`  ✗ ${z.id}: ZDUPLIKOWANE id`); zBledami++; continue; }
      widzianeId.add(z.id);
      const { bledy, ostrzezenia } = walidujZadanie(z);
      if (bledy.length) {
        zBledami++;
        console.log(`  ✗ ${z.id} (${z.motyw || z.typ}): ${bledy.join(" | ")}`);
      } else if (ostrzezenia.length) {
        zOstrzezeniami++;
        console.log(`  ⚠ ${z.id}: ${ostrzezenia.join(" | ")}`);
      }
    }
  }

  if (!process.argv[2]) {
    const bledyPlikow = sprawdzSpojnoscPlikow();
    console.log(`\n=== index.html / sw.js / zadania/ ===`);
    bledyPlikow.forEach((b) => console.log(`  ✗ ${b}`));
    if (!bledyPlikow.length) console.log("  ✓ listy plikow sie zgadzaja");
    zBledami += bledyPlikow.length;
  }

  console.log(`\n--- PODSUMOWANIE ---`);
  console.log(`zadan: ${wszystkie}   bledow: ${zBledami}   ostrzezen: ${zOstrzezeniami}`);
  process.exit(zBledami ? 1 : 0);
}

if (require.main === module) main();
module.exports = { liczZysk, zyskWymuszony, ruchZysku, wymianaNaPolu, grozbaMata, obronyPrzedMatem, obronyZRozwojem, slabaObrona, fenZOddanymRuchem, roszady, wPrzelocie, czyRoszada, matPatSzach, ruchyDajacePata, matyW1, wszystkieLegalne, biciaWiszacych, widelce, polaZwiazane, szachyBezpieczne, ratunki, maBicieNaMaterial, walidujZadanie, atakujeZPola, WARTOSC };

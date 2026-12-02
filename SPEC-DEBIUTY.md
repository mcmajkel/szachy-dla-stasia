# Spec: moduł „Debiut" — nauka otwarć

Status: **plan zatwierdzony, plan ćwiczeń uzupełniony 01.12.2026**; **blok B zaimplementowany** (faza 10, 48 zadań, `tools/generuj-debiut.js`, 12.2026). Decyzje — §9. Co sprawdzone, a co jest domysłem — §10.

**Legenda statusów** (używana w całym dokumencie):

| Znak | Znaczenie |
|---|---|
| ✅ | **zweryfikowane**: sprawdzone w źródle albo policzone `chess.js` (`tools/node_modules`, v1.4); przy każdym podana data lub sposób |
| 🔶 | **domysł / propozycja**: rozsądne założenie albo moja propozycja, niczym niepotwierdzona; do decyzji albo do sprawdzenia na Stasiu |
| ❓ | **otwarte**: brakuje danych, żeby rozstrzygnąć |

## TL;DR

- **Zasady najpierw, warianty potem.** Moduł uczy 4 reguł debiutu (środek, rozwój, roszada, hetman czeka) i obrony przed dziecięcymi pułapkami (mat szewski, mat głupca). Dopiero na końcu przychodzą **4 krótkie linie** (3–6 własnych ruchów), pokazane jako przykłady tych reguł.
- **5 bloków, ok. 190 zadań i 4 linie z rozgałęzieniami** (≈ 40 ruchów dziecka w P1, ≈ 60 z gałęziami P2; §4.C). Bloki A–B i D korzystają z istniejących typów zadań. Blok C wymaga **jednego nowego typu `linia`**, w którym aplikacja sama odpowiada za przeciwnika ruchem z listy, bez silnika w przeglądarce.
- **Największe ryzyko:** pozycje debiutowe mają 28–32 bierki, a program (RESEARCH §1.2) trzyma 3–6. Łagodzimy to przyciemnianiem bierek nieistotnych i „mini-debiutami” z okrojonym materiałem (blok A, poziom 1).
- **Nowe z przeglądu 01.12:** trzy definicje motywów walidatora dawały inne odpowiedzi niż przykłady w planie (A1, A3, B3), a dwa istniejące motywy (`widelec`, `wiszaca-bierka`) w pozycjach debiutowych zaliczają ruchy przegrywające. Poprawki w §4 i §5, lista w §10.

---

## 1. Problem

Staś po fazie 8 zna wszystkie zasady i podstawową taktykę, ale partię zaczyna przypadkowymi ruchami. W partiach 6-latków przegrywa się najczęściej w pierwszych 5–10 ruchach: wiszącą bierką, matem szewskim albo królem, który został w środku. 🔶 (obserwacja rodzica i trenerów z blogów w §2, bez danych liczbowych). Aplikacja tego nie ćwiczy, bo każde zadanie to rzadka pozycja z jednym motywem ✅ (FORMAT-ZADAN §4: walidator ostrzega powyżej 7 bierek).

## 2. Co mówią źródła i co z tego bierzemy

| Ustalenie | Źródło | Status | Wniosek dla modułu |
|---|---|---|---|
| Stappenmethode uczy debiutu w **Kroku 2**, zeszyt *Plus*, lekcja „3+: The opening” (s. 169 podręcznika) | spis treści podręcznika trenera Kroku 2 (próbka PDF, s. 2) | ✅ tytuł i miejsce (26.11); ❓ **treści lekcji nie ma w próbce** | moduł idzie **po fazie 8**, a nie przed nią |
| W podstawowym Kroku 2 jest lekcja „6: The 3 golden rules” (s. 97) | jw. | ✅ tytuł (26.11); ❓ treści nie ma w próbce, więc **nie wiadomo, czy to zasady debiutu** | do sprawdzenia w pełnym podręczniku; jeśli tak, trzy reguły z metody zastępują nasze cztery |
| Krok 2 ma sens dopiero, gdy dziecko **stosuje Krok 1 w partiach**: „As long as the students are giving away a lot of pieces in their games, it is advisable to make a halt” | próbka, s. 5 | ✅ cytat (26.11) | blok A, C, D odblokowany po fazie 8 **i** po tym, jak rodzic potwierdzi, że Staś nie oddaje już bierek w partiach (przełącznik w panelu rodzica) |
| Powtórki „preferably not with the same positions, because you have to think when solving, not recall the solution from memory” | próbka, s. 153 | ✅ cytat (26.11) | powtórka w blokach A, B, D losuje **inne zadanie z tym samym motywem**, nie to samo; wyjątek: linie z bloku C, które z natury są pamięciowe |
| Zadania mieszane „most closely resemble an actual game”, ale są trudne dla prawie wszystkich dzieci na tym etapie | próbka, s. 154 | ✅ cytat (26.11) | blok D (ukarz błąd) idzie ostatni i bez podanego motywu dopiero na poziomie 3 |
| Nauka to nie tylko zeszyt: instrukcja, ćwiczenia, **granie** i **omawianie partii** | próbka, s. 7 | ✅ (26.11) | metryki §7 opierają się na partiach notowanych przez rodzica, a nie tylko na wyniku w aplikacji |
| Rdzeń zasad debiutu to kontrola środka, szybki rozwój i wczesna roszada | chess.com „Principles of the Opening”, Fine (streszczenie na lichess), blogi trenerów | 🔶 zbieżne w kilku źródłach, ale to blogi, nie badania | blok A = 4 reguły, każda z własną ikoną |
| Rozumieć zasady, a nie wkuwać warianty; konkretne linie dopiero jako przykłady | blog trenera na lichess, chessgaja | 🔶 opinia trenerów | linie dopiero w bloku C, krótkie, i każdy ruch ma swoje „dlaczego” |
| 6-latek: mało bierek, mało tekstu, 5–10 minut sesji | RESEARCH-I-PROGRAM.md §1.1–1.4 | ✅ już przyjęte w projekcie | porcja to 1 linia + 4 zadania; ikony zamiast zdań |

Cytaty i strony z próbki PDF sprawdzono 26.11.2026. Przegląd 01.12 nie mógł ich sprawdzić ponownie (serwer stappenmethode.nl niedostępny z chmury), więc opieram się na tamtym odczycie.

Do zrobienia przed implementacją bloku A: **przeczytać s. 97–105 (lekcja 6) i 169–175 (lekcja 3+) z pełnego podręcznika Kroku 2.** Próbka PDF (17 stron) ich nie zawiera. ❓

## 3. Cele i poza zakresem

**Cele**
- Dziecko zna 4 reguły (🎯 środek, 🐴 rozwój, 🏰 roszada, 👸 hetman czeka) i rozpoznaje ruch, który je łamie.
- Dziecko broni się przed matem szewskim i matem głupca, a samo je wykorzystuje, gdy przeciwnik pozwoli.
- Dziecko gra z pamięci po jednej linii białymi i czarnymi (przeciw 1.e4 i 1.d4), łącznie z typowymi odpowiedziami przeciwnika.

**Poza zakresem**
- Teoria głębsza niż 6–7 ruchów, gambity i nazwy wariantów (dla 6-latka to szum).
- Silnik w przeglądarce. Aplikacja zostaje bez zależności, a odpowiedzi przeciwnika są zapisane w danych.
- Ocena „najlepszego ruchu” silnikiem typu Stockfish. Rozwiązania liczy chess.js offline, tak jak dziś.
- Pierwsze ruchy białych inne niż 1.e4 i 1.d4 (1.Sf3, 1.c4 itd.) w liniach czarnymi. 🔶 Założenie: 6-latki grają je rzadko; jeśli Staś je spotka, wystarcza ustawienie z linii przeciw 1.d4.

---

## 4. Komplet ćwiczeń

Numeracja faz idzie dalej po fazie 8. W UI to jeden moduł „Debiut ♞” z pięcioma blokami (fazy 9–13), więc lista faz w zakładce Zadania nie puchnie.

**Liczby zadań** w kolumnie „Zadań” to 🔶 propozycja podziału sum z planu (60 / 45 / 45). Podział między poziomy 1/2/3 trzyma zasadę z FORMAT-ZADAN §3: każdy blok ma zadania na wszystkich trzech poziomach.

### Blok A — faza 9: Cztery reguły (60 zadań)

| # | Ćwiczenie | Typ | Motyw (walidator) | Przykład | Poz. | Zadań |
|---|---|---|---|---|---|---|
| A1 | **Zajmij środek.** Który ruch pionem zajmuje środek? | `ruch` | `srodek` *(nowy)*: **tylko ruchy piona na d4/e4/d5/e5** | pozycja startowa → `e2e4`, `d2d4` ✅ | 1 | 8 |
| A2 | **Pokaż pola środka** | `wskaz-pole` | — | tap d4, e4, d5, e5 | 1 | 4 |
| A3 | **Wyprowadź figurę.** Znajdź wszystkie ruchy rozwijające | `znajdz-wszystkie` | `rozwoj` *(nowy)*: ruch S/G z pierwszej linii na pole, które nie wisi **i nie leży na linii a ani h** | start → `g1f3`, `b1c3` ✅ | 1–2 | 10 |
| A4 | **Skoczek na brzegu.** Sf3 czy Sh3? | `wybor` | `wybor-staly` *(nowy, odpowiedź z danych)* | „Skoczek na brzegu widzi mało pól” | 1 | 6 |
| A5 | **Schowaj króla.** Zrób roszadę w pozycji z debiutu | `ruch` | `roszada` (istnieje) | po partii włoskiej → `e1g1` | 2 | 8 |
| A6 | **Hetman czeka.** Ruch hetmanem dostaje własny komunikat | `ruch` + `pulapki` | `rozwoj` | `d1h5` → „Hetman wyszedł za wcześnie — przeciwnik go przegoni z tempem” | 2 | 6 |
| A7 | **Kto jest lepiej rozwinięty?** | `wybor` | `liczenie-rozwoju` *(nowy)*: liczy S/G poza pierwszą linią i roszadę | „Białe / Czarne / Tak samo” | 2–3 | 8 |
| A8 | **Mini-debiut.** Na planszy tylko piony, skoczki i gońce (≤ 7 bierek w strefie gry); wyprowadź figurę do środka | `ruch` | `rozwoj` | okrojona pozycja startowa | 1 | 10 |

Poziomy: 1 — mini-debiuty i pozycja startowa (≈ 32 zadania); 2 — pozycje po 2–3 ruchach (≈ 20); 3 — po 5–6 ruchach, z jedną pułapką w tle (≈ 8). 🔶

**Poprawki definicji z przeglądu 01.12** (✅ policzone chess.js na pozycji startowej):
- **A1.** Pierwotna definicja `srodek` („ruchy piona na d4/e4/d5/e5 albo ruchy, które je atakują”) daje z pozycji startowej 8 odpowiedzi: c3, c4, d3, d4, e3, e4, f3, f4. Wtedy f3 „zajmuje środek”, co przeczy blokowi B (f3 to pierwszy krok do maty głupca). Zawężone do ruchów **na** pola środka: zostaje d4 i e4.
- **A3.** Pierwotna definicja `rozwoj` zalicza też Sa3 i Sh3, bo pola a3 i h3 nie są atakowane. Przykład w planie mówił „a nie Sa3, Sh3”, więc dochodzi warunek „nie na linię a/h”. Ten sam warunek przyda się w B3 (niżej).
- **A6.** Dzisiejszy walidator przyjmuje w `pulapki` **tylko ruchy dające pata** i zgłasza błąd dla każdego innego (✅ `tools/waliduj.js`, sekcja 3c). A6 wymaga rozszerzenia: pułapka może mieć rodzaj, np. `"pat"` albo `"zasada"` (§5).

### Blok B — faza 10: Pułapki z pierwszych ruchów (45 zadań)

| # | Ćwiczenie | Typ | Motyw | Przykład (sprawdzony chess.js) | Poz. | Zadań |
|---|---|---|---|---|---|---|
| B1 | **Co grozi?** Pokaż pole, na którym przeciwnik da mata | `wskaz-pole` | `grozba-mata` *(nowy)*: pole docelowe mata w 1 dla strony, która nie jest na ruchu | po 1.e4 e5 2.Gc4 Sc6 3.Hh5 → `f7` ✅ (jedyny mat: Hxf7#) | 1 | 8 |
| B2 | **Obroń f7.** Mat szewski grozi, zagraj obronę | `ruch` | `obrona-przed-matem` *(nowy)* | jw.; ✅ silnik daje dokładnie 8 obron: g6, He7, Hf6, Hg5, Hh4, Sh6, d5, Ke7 | 2 | 10 |
| B3 | **Obrona z tempem.** Obrona, która przy okazji atakuje hetmana albo rozwija figurę | `ruch` | `obrona-z-rozwojem` *(nowy, definicja poprawiona niżej)* | po 3.Hh5 → `g7g6` (atakuje hetmana); po 4.Hf3 → `g8f6` (rozwija i zasłania f7) ✅ | 3 | 6 |
| B4 | **Mat szewski / mat głupca / mat Legala — teraz ty matujesz** | `ruch` | `mat-w-1` (istnieje) | 1.f3 e5 2.g4 → `d8h4#` ✅; mat Legala → `c3d5#` ✅ (pozycja niżej) | 1–3 | 12 |
| B5 | **Wisi w debiucie.** Przeciwnik zostawił bierkę bez obrony | `ruch` | `wiszaca-bierka` (istnieje) | pozycje po 3–6 ruchach; **uwaga z D1 niżej** | 2–3 | 9 |

Pozycje do B4 (✅ chess.js, 01.12):
- **Mat głupca, czarne matują:** jest dokładnie **8 wariantów** dwóch ruchów białych pionami f i g przy 1…e5 lub 1…e6 (1.f3/f4/g4 + 2.g4/f3/f4). Wystarcza na 4 zadania bez powtórki tej samej pozycji. Przykład: `rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 2` → `d8h4`.
- **Mat szewski, białe matują:** po 1.e4 e5 2.Gc4 Sc6 3.Hh5 Sf6?? → `h5f7`. FEN `r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4`. 🔶 Kolejne warianty: hetman na f3 zamiast h5, inne czwarte ruchy czarnych (do wygenerowania).
- **Mat Legala:** 1.e4 e5 2.Sf3 d6 3.Gc4 Gg4 4.Sc3 g6 5.Sxe5 Gxd1 6.Gxf7+ Ke7 → `c3d5`. FEN `rn1q1bnr/ppp1kB1p/3p2p1/4N3/4P3/2N5/PPPP1PPP/R1BbK2R w KQ - 1 7`. To jedna pozycja; 🔶 na poziom 3, jedno zadanie.

⚠️ **Decyzja do podjęcia przy B2.** Silnik uznaje Ke7 i d5 za „obronę”, bo po nich nie ma mata w 1, ale to złe ruchy. Zgodnie z FORMAT-ZADAN §4 `rozwiazania` musi zawierać wszystkie 8 ruchów, więc dobrej odpowiedzi nigdy nie odrzucamy. Proponowane rozwiązanie: nowe pole **`oceny`**, czyli `{"e8e7": "Bronisz, ale król w środku to kłopot. Lepiej g6 albo He7."}`. Ruch się liczy, ale zamiast „Brawo!” dziecko dostaje komentarz. Tak samo dla `d7d5` (oddaje piona). 🔶 Do tej samej listy pasują Hg5 i Hh4 (hetman wychodzi wcześnie, reguła 👸).

**Poprawka definicji B3** (✅ chess.js, 01.12). Pierwotna definicja („obrona, która atakuje hetmana lub jest ruchem S/G”) daje po 3.Hh5 cztery odpowiedzi: g6, Hg5, Hh4 i Sh6, a po 4.Hf3 dwie: Sf6 i Sh6. Plan zakładał jedną. Poprawiona definicja: **obrona przed matem, która jest ruchem piona, skoczka lub gońca atakującym hetmana, albo ruchem skoczka lub gońca poza linie a i h**. Daje dokładnie jedną odpowiedź w czterech sprawdzonych pozycjach: po 3.Hh5 → g6, po 3.Hh5 g6 4.Hf3 → Sf6, po 3.Hf3 → Sf6, po 1.e4 e5 2.Hh5 Sc6 3.Gc4 → g6.

### Blok C — fazy 11–12: Moje pierwsze otwarcia (4 linie)

Repertuar dobrany tak, żeby każdy ruch dał się wytłumaczyć jedną z 4 reguł. Wszystkie linie i gałęzie poniżej ✅ legalne (chess.js, 23.11.2026 dla linii głównych, 01.12.2026 dla gałęzi).

| Linia | Kolor | Ruchy | Rozgałęzienia przeciwnika |
|---|---|---|---|
| **Partia czterech skoczków** (pierwsza) | białe | 1.e4 e5 2.Sf3 Sc6 3.Sc3 Sf6 4.Gb5 Gb4 5.O-O O-O | P1: 3…Gc5 |
| **Partia włoska** (druga) | białe | 1.e4 e5 2.Sf3 Sc6 3.Gc4 Gc5 4.c3 Sf6 5.d3 d6 6.O-O O-O | P1: 3…Sf6 (dwa skoczki); P2: 2…d6 |
| **Na 1.e4: e5 + skoczki** | czarne | 1.e4 e5 2.Sf3 Sc6 3.Gc4 Gc5 4.c3 Sf6 5.d3 d6 6.O-O O-O | P1: 2.Hh5, 3.d4, 3.Sc3; P2: 3.Gb5, 2.Gc4 |
| **Na 1.d4: d5, Sf6, e6, Ge7, O-O** | czarne | 1.d4 d5 2.c4 e6 3.Sc3 Sf6 4.Gg5 Ge7 5.e3 O-O | P1: 2.Gf4 (system londyński); P2: 2.Sf3 |

Na 1.d4 czarne nie uczą się konkretnego wariantu. Uczą się **ustawienia** (d5, Sf6, e6, Ge7, O-O), które działa prawie na wszystko, co gra 6-latek białymi. 🔶 („prawie na wszystko” to ocena, nie pomiar).

Linia czarnymi przeciw 1.e4 została wydłużona do roszady (w pierwotnym planie kończyła się na 3…Gc5), żeby każda linia kończyła się regułą 🏰. 🔶

#### C.1 Rozpisane ruchy dziecka

Kolumna „Reguła” to ikona, którą pokazuje tryb C1. Tekst „Dlaczego?” to 🔶 propozycja do przeczytania na głos; maks. jedno zdanie. Ruchy przeciwnika są w nawiasach.

**Partia czterech skoczków** (białe), 5 ruchów + 2 w gałęzi

| Krok | Ruch | Reguła | Dlaczego? |
|---|---|---|---|
| 1 | e4 | 🎯 | Pion staje na środku i otwiera drogę gońcowi i hetmanowi. |
| 2 | (…e5) Sf3 | 🐴 | Skoczek wychodzi i atakuje piona e5. |
| 3 | (…Sc6) Sc3 | 🐴 | Drugi skoczek wychodzi i pilnuje piona e4. |
| 4 | (…Sf6) Gb5 | 🐴 | Goniec wychodzi, żeby zrobić miejsce na roszadę. |
| 5 | (…Gb4) O-O | 🏰 | Król chowa się za pionami. |
| gał. 3…Gc5 | 4.Gb5, (…Sf6) 5.O-O | 🐴 🏰 | Ten sam plan: goniec, potem roszada. |

**Partia włoska** (białe), 6 ruchów + 7 w gałęziach

| Krok | Ruch | Reguła | Dlaczego? |
|---|---|---|---|
| 1 | e4 | 🎯 | jw. |
| 2 | (…e5) Sf3 | 🐴 | Skoczek atakuje piona e5. |
| 3 | (…Sc6) Gc4 | 🐴 | Goniec celuje w f7, najsłabsze pole czarnych. |
| 4 | (…Gc5) c3 | 🎯 | Pion przygotowuje d4, żeby mieć dwa piony na środku. |
| 5 | (…Sf6) d3 | 🐴 | Pion broni e4 i otwiera drogę drugiemu gońcowi. |
| 6 | (…d6) O-O | 🏰 | Król chowa się. |
| gał. 3…Sf6 | 4.d3 (…Gc5) 5.c3 (…d6) 6.O-O | 🐴 🎯 🏰 | ✅ kończy się **dokładnie tą samą pozycją** co linia główna (identyczny FEN), więc dziecko gra te same ruchy w innej kolejności. |
| gał. 2…d6 | 3.Gc4 (…Sf6) 4.Sc3 (…Ge7) 5.d3 (…O-O) 6.O-O | 🐴 🐴 🐴 🏰 | Bez nowych pomysłów: rozwój, potem roszada. |

**Czarne na 1.e4**, 6 ruchów + do 17 w gałęziach

| Krok | Ruch | Reguła | Dlaczego? |
|---|---|---|---|
| 1 | (1.e4) e5 | 🎯 | Też stawiamy piona na środku. |
| 2 | (2.Sf3) Sc6 | 🐴 | Skoczek wychodzi i broni piona e5. |
| 3 | (3.Gc4) Gc5 | 🐴 | Goniec wychodzi tak samo jak biały. |
| 4 | (4.c3) Sf6 | 🐴 | Skoczek wychodzi i atakuje piona e4. |
| 5 | (5.d3) d6 | 🐴 | Pion broni e5 i otwiera drogę gońcowi c8. |
| 6 | (6.O-O) O-O | 🏰 | Król chowa się. |
| gał. 2.Hh5 (P1) | 2…Sc6 (3.Gc4) 3…g6 (4.Hf3) 4…Sf6 | 🐴, obrona z B3, 🐴 | **Najważniejsza gałąź dla 6-latka**: to próba mata szewskiego. Sc6 broni e5, g6 przegania hetmana, Sf6 zasłania f7. ✅ Te same pozycje co B3, więc blok B przygotowuje tę gałąź. |
| gał. 3.d4 (P1) | 3…exd4 (4.Sxd4) 4…Sf6 (5.Sc3) 5…Gb4 (6.Sxc6) 6…bxc6 (7.Gd3) 7…O-O | 🎯 🐴 🐴 🎯 🏰 | Zbijamy piona ze środka i dalej rozwijamy figury. 🔶 Odbicie bxc6 to ruch w stronę środka. |
| gał. 3.Sc3 (P1) | 3…Sf6 (4.Gb5) 4…Gb4 (5.O-O) 5…O-O | 🐴 🐴 🏰 | ✅ Ta sama pozycja co w czterech skoczkach białymi, tylko z drugiej strony. |
| gał. 3.Gb5 (P2) | 3…Sf6 (4.d3) 4…Gc5 (5.O-O) 5…O-O | 🐴 🐴 🏰 | |
| gał. 2.Gc4 (P2) | 2…Sf6 (3.d3) 3…Sc6 (4.Sf3) 4…Gc5 | 🐴 🐴 🐴 | |

**Czarne na 1.d4**, 5 ruchów + 8 w gałęziach

| Krok | Ruch | Reguła | Dlaczego? |
|---|---|---|---|
| 1 | (1.d4) d5 | 🎯 | Pion staje na środku naprzeciwko białego. |
| 2 | (2.c4) e6 | 🎯 | Pion broni d5. |
| 3 | (3.Sc3) Sf6 | 🐴 | Skoczek wychodzi i też broni d5. |
| 4 | (4.Gg5) Ge7 | 🐴 | Goniec wychodzi i zasłania skoczka przed gońcem z g5. |
| 5 | (5.e3) O-O | 🏰 | Król chowa się. |
| gał. 2.Gf4 (P1) | 2…Sf6 (3.e3) 3…e6 (4.Sf3) 4…Ge7 (5.Gd3) 5…O-O | 🐴 🎯 🐴 🏰 | To samo ustawienie, inna kolejność. |
| gał. 2.Sf3 (P2) | 2…Sf6 (3.e3) 3…e6 (4.Gd3) 4…Ge7 (5.O-O) 5…O-O | 🐴 🎯 🐴 🏰 | jw. |

**Liczba ruchów dziecka** (✅ policzone z tabel wyżej): P1 = 5+2 + 6+3 + 6+3+5+3 + 5+4 = **42**, P2 dodaje 4 + 3+3 + 4 = **14**, razem **56**. 🔶 Wdrażamy najpierw P1; P2 tylko jeśli Staś spotka te ruchy w partiach.

#### C.2 Tryby

Tryby każdej linii (stopniowanie trudności = `poziom`):

| Tryb | Co robi dziecko | Poziom |
|---|---|---|
| C1 **Obejrzyj** | aplikacja gra ruch po ruchu; przy każdym ruchu ikona reguły (🎯🐴🏰👸) i przycisk „Dlaczego?” | 1 |
| C2 **Zagraj ze strzałką** | dziecko gra swoje ruchy, strzałka pokazuje figurę (nie pole) | 1 |
| C3 **Z pamięci** | bez strzałki; po 3 błędach podpowiedź jak dziś | 2 |
| C4 **Przeciwnik się zmienia** | aplikacja losuje odpowiedź przeciwnika z rozgałęzień | 3 |
| C5 **Dokończ linię** | start z pozycji w środku linii (np. po 3 ruchach) | 2–3 |

Ruchy dobre, ale inne niż w linii (np. Sc3 zamiast Gc4), dostają komentarz „Dobry ruch 🐴, ale w naszym otwarciu gramy teraz gońcem” i **nie liczą się jako błąd**. Wymaga to pola `alternatywy` na danym kroku.

#### C.3 Kolejność i powtórki (uzupełnione 01.12, 🔶)

| Krok | Co | Warunek przejścia |
|---|---|---|
| 1 | Czterech skoczków: C1 → C2 → C3 | linia „opanowana” (§7) |
| 2 | Czarne na 1.e4: C1 → C3, od razu z gałęzią 2.Hh5 | jw. |
| 3 | Partia włoska: C1 → C3 | jw. |
| 4 | Czarne na 1.d4: C1 → C3 | jw. |
| 5 | C4 i C5 dla wszystkich linii | po opanowaniu wszystkich czterech w C3 |

Powtórka linii w porcji dnia wybiera linię ćwiczoną najdawniej, ale nie częściej niż co 2 dni, co zgadza się z definicją „opanowana” w §7. Linie z bloku C są wyjątkiem od zasady „inne zadanie przy powtórce” (§2), bo uczą pamięci ruchów.

### Blok D — faza 13: Ukarz błąd przeciwnika (45 zadań)

Pozycje po 4–8 ruchach z prawdziwych, typowych błędów debiutowych. Dziecko znajduje jeden ruch:

| # | Motyw (istnieje) | Przykład sytuacji | Przykład sprawdzony (01.12) | Zadań |
|---|---|---|---|---|
| D1 | `wiszaca-bierka` | przeciwnik ruszył skoczka i odsłonił piona/gońca | ⚠️ patrz niżej | 15 |
| D2 | `widelec` | Sxf7 — widelec hetmana i wieży / Sd5 — widelec na c7 | 1.e4 e5 2.Sf3 Sc6 3.Gc4 Sf6 4.Sg5 d5 5.exd5 Sxd5 → `g5f7`; ⚠️ walidator zalicza też `g5e6` | 15 |
| D3 | `mat-w-1` | król w środku, otwarta linia e | pułapka Blackburne'a: …6.Wf1 Hxe4+ 7.Ge2 → `d4f3#` ✅ jedyny mat | 10 |
| D4 | `zwiazanie` | Gg5 wiąże Sf6 z hetmanem, Gb5 wiąże Sc6 | 1.d4 d5 2.c4 e6 3.Sc3 Sf6 4.Gg5 → pole `f6` ✅ jedyne | 5 |

**Dwa problemy istniejących motywów w pozycjach debiutowych** (✅ uruchomione funkcje z `tools/waliduj.js` na tych pozycjach, 01.12):
- **`widelec` nie sprawdza, czy figura atakująca jest bezpieczna.** W pozycji D2 zalicza też Se6, który „atakuje” hetmana i gońca, ale ginie po fxe6. Potrzebny wariant motywu `widelec-bezpieczny` (pole docelowe nie jest atakowane albo jest bronione) albo wpis Se6 w `oceny`.
- **`wiszaca-bierka` patrzy tylko na odbicie na tym samym polu.** Po 1.e4 e5 2.Sf3 Sc6 3.Gc4 Sf6 4.Sc3 Sd4 walidator podaje Sxe5 jako „bicie wiszącej bierki”, a to wejście w pułapkę Blackburne'a (4…Sd4 5.Sxe5? Hg5!). W fazach 1–7 to nie miało znaczenia, bo pozycje miały 3–6 bierek. Tutaj **ręczny przegląd każdej pozycji jest obowiązkowy**, a nie tylko zalecany.

Generator: rozgrywa w chess.js pierwsze ruchy z listy typowych ruchów debiutowych (ze zmiennym ziarnem, jak `generuj-faza8.js`) i zatrzymuje się, gdy pojawia się motyw z jedną albo dwiema odpowiedziami. 🔶 Proponowany dodatkowy filtr: po ruchu dziecka sprawdzić, czy przeciwnik nie ma mata w 1 ani bicia hetmana; to wyłapie pozycje typu Sxe5?/Hg5 automatycznie, ale nie zastąpi przeglądu.

### Blok E — pomost do partii (P2)

- **Wyścig rozwoju.** Zasady (🔶 propozycja, 01.12):
  - start z pozycji startowej, dziecko kontra aplikacja albo kontra rodzic na jednym telefonie;
  - dozwolone tylko ruchy, które spełniają `rozwoj` lub `srodek` z bloku A, i roszada; inne ruchy aplikacja blokuje z komunikatem i ikoną złamanej reguły;
  - bić nie wolno; jeśli strona nie ma dozwolonego ruchu, traci kolejkę;
  - wygrywa ten, kto pierwszy ma 4 figury lekkie poza pierwszą linią i zrobioną roszadę;
  - przeciwnik aplikacji gra losowy dozwolony ruch (bez silnika), więc dziecko wygrywa dość często. ❓ Czy to wystarczy, sprawdzi się na Stasiu.
- **Partia od pozycji po linii C** przez istniejący przycisk lichess (tylko przy włączonym przełączniku rodzica). ✅ Aplikacja już ma `lichessEditorUrl(fen)`: otwiera edytor lichess z zadaną pozycją, a stamtąd „Continue from here” → „Play with the computer” (index.html, ekran lichess). Wystarczy podać FEN z końca linii.
- **Rytuał przed ruchem w debiucie:** 3 pytania z RESEARCH §1.6 ✅ (sekcja istnieje) + 4. pytanie „Czy rozwijam figurę?”.

---

## 5. Zmiany techniczne

| Plik | Zmiana | Wielkość |
|---|---|---|
| `index.html` | nowy typ `linia`: stan kroku, automatyczna odpowiedź przeciwnika (z opóźnieniem ok. 600 ms i podświetleniem `ostatniRuch`), strzałka C2, losowanie gałęzi C4 | **duża**: główna praca |
| `index.html` | pola `oceny` i `alternatywy` (ruch zaliczony, inny komunikat); oba obok istniejących `pulapki` | mała |
| `index.html` | `FAZY` 9–13 z grupą „Debiut ♞”; blok B (faza 10) odblokowany po fazie 4, pozostałe bloki po fazie 8 albo ręcznie przez rodzica | **średnia** (było: mała), patrz niżej |
| `index.html` | **przyciemnianie bierek** spoza strefy zadania (`strefa: ["c4","f7","h5",...]`) | średnia |
| `index.html` | porcja dnia w module: 1 linia (powtórka najdawniej ćwiczonej) + 4 zadania z bieżącej fazy | mała |
| `index.html` | przełącznik rodzica „Staś nie oddaje już bierek w partiach” (warunek z §2) | mała |
| `tools/generuj-debiut.js` | nowy generator paczek 09–13 (osobny plik, tak jak faza 8, żeby nie ruszać id 01–07) | średnia |
| `tools/waliduj.js` | motywy `srodek`, `rozwoj`, `liczenie-rozwoju`, `grozba-mata`, `obrona-przed-matem`, `obrona-z-rozwojem`, `widelec-bezpieczny`; dla `linia`: legalność każdego kroku, ruchów z `alternatywy` i każdej gałęzi | średnia |
| `tools/waliduj.js` | `pulapki` z rodzajem (dziś każda pułapka musi dawać pata, inaczej błąd); `oceny` muszą być podzbiorem `rozwiazania`, a `alternatywy` nie mogą się z nim pokrywać | mała |
| `tools/waliduj.js` | ostrzeżenie „> 7 bierek” wyłączone dla faz 9–13, gdy zadanie ma `strefa` (inaczej każde zadanie z pełną planszą da ostrzeżenie) | mała |
| `sw.js` | 5 nowych paczek w `PLIKI`, podbicie `WERSJA` | mała |
| `scal.js` | bez zmian: postęp linii liczony per id kroku (`l-wloska-03`) | — |

**Odblokowanie nieliniowe** (✅ sprawdzone w kodzie 01.12). Dziś odblokowanie to jedna liczba `STATE.odblokowanaFaza`: faza jest zamknięta, gdy `f.id > STATE.odblokowanaFaza` (index.html ok. l. 1518), a ukończenie fazy podbija ją o 1 (ok. l. 662). „Faza 10 po fazie 4” się w tym nie mieści. 🔶 Propozycja: pole `wymaga` w `FAZY` (np. `{id:10, wymaga:4}`) i warunek `odblokowanaFaza >= wymaga` dla faz modułu; fazy 1–8 bez zmian. `scal.js` scala postęp per zadanie, więc nie trzeba go ruszać, ale trzeba to potwierdzić testem `tools/test-scal.js`.

Format `linia` (propozycja):

```js
{
  id: "l-wloska", faza: 11, poziom: 1, typ: "linia", tryb: "strzalka",
  orientacja: "white", tytul: "Partia włoska",
  start: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  kroki: [
    { ruch: "e2e4", regula: "srodek", dlaczego: "Pion zajmuje środek i otwiera drogę gońcowi." },
    { przeciwnik: ["e7e5"] },
    { ruch: "g1f3", regula: "rozwoj", alternatywy: { "b1c3": "Dobry ruch 🐴, ale tu gramy Sf3 — atakuje piona e5." } },
    { przeciwnik: ["b8c6"] },
    { ruch: "f1c4", regula: "rozwoj", dlaczego: "Goniec celuje w f7 — najsłabsze pole czarnych." }
  ]
}
```

🔶 Format gałęzi (uzupełnione 01.12): krok przeciwnika z kilkoma ruchami wskazuje dalszy ciąg każdej gałęzi:

```js
{ przeciwnik: ["f8c5", "g8f6"], galezie: { "g8f6": "l-wloska-dwa-skoczki" } }
```

Ruch bez wpisu w `galezie` idzie dalej linią główną. Gałąź to osobny obiekt `linia` ze `start` = FEN w punkcie rozgałęzienia, więc walidator sprawdza ją tak samo jak linię główną.

---

## 6. Kryteria akceptacji

- `node tools/waliduj.js` → `bledow: 0` dla paczek 09–13; każda linia i gałąź legalna od pozycji startowej.
- Każda definicja motywu daje w przykładach z §4 dokładnie te odpowiedzi, które podaje plan (test na pozycjach z §4, uzupełnione 01.12).
- Linia z bloku C przechodzi do końca na telefonie bez scrolla, a odpowiedź przeciwnika nie pozwala na tap w trakcie animacji (jak `locked` przy pułapkach).
- Ruch z `alternatywy` i z `oceny` nie zwiększa `wrongCount`.
- Tryb samolotowy: moduł działa w całości.
- Przy 32 bierkach strefa zadania jest czytelna: bierki spoza `strefa` przyciemnione, a na iPhonie SE pole ≥ 40 px.
- Fazy 1–8 odblokowują się dokładnie jak dziś (test regresji po zmianie odblokowania).

## 7. Metryki (z istniejącego panelu rodzica)

Progi poniżej to 🔶 ustalone w planie, nie wynikają ze źródeł.

- ≥ 80% zadań bloku B rozwiązanych czysto, zanim odblokuje się blok C.
- Linia „opanowana” = 3 przejścia z pamięci (C3) bez błędu w odstępie ≥ 2 dni.
- Test w prawdziwej partii (rodzic notuje): w 5 partiach z rzędu ani razu mat szewski przeciw Stasiowi, a roszada przed 10. ruchem w ≥ 3 z 5.

## 8. Kolejność wdrożenia

1. **Blok B** (pułapki): największa wartość w partiach, prawie wyłącznie istniejące typy. Nowe są motywy walidatora, pole `oceny` i odblokowanie nieliniowe.
2. **Blok A** (reguły): istniejące typy, nowe motywy, przyciemnianie bierek, `pulapki` z rodzajem.
3. **Typ `linia` + blok C**: główna praca w `index.html`; najpierw tryby C1–C3 i linie P1, potem C4–C5.
4. **Blok D**: generator z filtrem i ręcznym przeglądem; `widelec-bezpieczny`.
5. Blok E (P2).

## 9. Decyzje (23.11.2026)

| Pytanie | Decyzja | Konsekwencja w planie |
|---|---|---|
| Kiedy odblokować? | **Blok B po fazie 4** (mat w 1); bloki A, C, D po fazie 8 | B nie zależy od roszady; tylko B3 (obrona z tempem) używa pozycji z prawem do roszady, bez wymagania jej ruchu. Wymaga odblokowania nieliniowego (§5). |
| Repertuar białymi | **Najpierw czterech skoczków, potem włoska** | czterech skoczków jest symetryczna i opiera się tylko na regule rozwoju; włoska dochodzi jako druga linia (celowanie w f7) |
| 32 bierki | **Oba sposoby:** poziom 1 = mini-debiuty z okrojonym materiałem, od poziomu 2 pełna plansza z przyciemnianiem bierek spoza `strefa` | do sprawdzenia na Stasiu po bloku A; jeśli przyciemnianie nie wystarczy, mini-debiuty także na poziomie 2 |

Otwarte decyzje (nowe z 01.12):

| Pytanie | Propozycja |
|---|---|
| Zawężenie `srodek` (A1) i `rozwoj` (A3) | przyjąć poprawione definicje z §4 |
| Gałąź 2.Hh5 w linii czarnymi | P1, bo łączy się z blokiem B |
| Przegląd ręczny bloku D | obowiązkowy dla każdej pozycji, plus filtr z §4.D |

Otwarte: treść lekcji 6 „The 3 golden rules” i 3+ „The opening” — próbka PDF ich nie zawiera (sprawdzone 26.11.2026), potrzebny pełny podręcznik. ❓

## 10. Co jest zweryfikowane, a co jest domysłem (stan 01.12.2026)

**✅ Zweryfikowane**
- Legalność wszystkich linii i gałęzi z §4.C (chess.js; gałąź włoska 3…Sf6 i gałąź czarnymi 3.Sc3 dają identyczny FEN z linią główną).
- B1: jedyny mat to Hxf7#. B2: dokładnie 8 obron. B3: poprawiona definicja daje 1 odpowiedź w 4 pozycjach.
- B4: 8 wariantów mata głupca; mat szewski i mat Legala mają po jednym macie w podanych FEN.
- D2–D4: odpowiedzi istniejących motywów w podanych pozycjach (w tym błędne Se6 w D2 i Sxe5 w D1).
- A1 i A3: pierwotne definicje dają odpowiednio 8 ruchów i 4 ruchy skoczkami (Sa3, Sc3, Sf3, Sh3) z pozycji startowej.
- Kod: `pulapki` przyjmuje dziś tylko paty; odblokowanie to jedna liczba `odblokowanaFaza`; `lichessEditorUrl(fen)` już istnieje; RESEARCH §1.6 istnieje.
- Cytaty i strony z próbki Stappenmethode (odczyt 26.11.2026, nie powtórzony 01.12).

**🔶 Domysł lub propozycja**
- Liczby zadań na ćwiczenie i poziom.
- Teksty „Dlaczego?” i przypisanie ikon reguł do ruchów.
- Wybór gałęzi i podział P1/P2; zasady wyścigu rozwoju; format `galezie`; pole `wymaga`.
- Że 6-latki rzadko grają coś innego niż 1.e4/1.d4 i że ustawienie z 1.d4 działa „prawie na wszystko”.
- Progi w metrykach §7.
- Że cztery reguły (zamiast trzech z metody) są dobrym rdzeniem: oparte na blogach trenerów, nie na badaniach.

**❓ Otwarte**
- Treść lekcji 6 i 3+ z pełnego podręcznika Kroku 2.
- Czy przyciemnianie bierek wystarczy, żeby 6-latek widział motyw na pełnej planszy.

## Źródła

- [Stappenmethode — podręcznik trenera Krok 2 (opis)](https://www.stappenmethode.nl/en/material/step2/handleiding-stap-2/) i [próbka PDF](https://www.stappenmethode.nl/lesmateriaal/samples/en_lp_h2.pdf), przeczytana 26.11.2026: spis treści (s. 2), „The second Step” (s. 5–7), lekcja 7 (s. 106–110), „Additional workbooks” (s. 152–155), „Thinking ahead” (s. 221–222). Lekcji 6 i 3+ w próbce nie ma.
- [Stappenmethode — Krok 2](https://www.stappenmethode.nl/en/step2.php)
- [chess.com — The Principles of the Opening](https://www.chess.com/article/the-principles-of-the-opening)
- [lichess — Reuben Fine, Ideas Behind the Chess Openings: general principles](https://lichess.org/@/DIAChessClubStudies/blog/ideas-behind-the-chess-openings-by-reuben-fine-general-principles/t7trPiGw)
- [lichess — What are the best openings for beginners (perspektywa trenera)](https://lichess.org/@/John-Carre/blog/what-are-the-best-openings-for-beginners-a-chess-coach-perspective/XL4ILcHY)
- [lichess — 5–7 chess opening principles](https://lichess.org/@/Pawel_Chess_Coach/blog/5-7-chess-opening-principles-to-build-a-strong-foundation/k5ZIANmd)
- Linie i obrony z §4: sprawdzone lokalnie przez `chess.js` (`tools/node_modules`), 23.11.2026; gałęzie, pozycje B4 i D oraz definicje motywów: 01.12.2026.

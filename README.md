# NadiaLab

NadiaLab to ćwiczenia dla klasy szóstej, publikowane przez GitHub Pages z katalogu głównego gałęzi `main`. [Otwórz NadiaLab](https://savixsavix.github.io/nadialab-matematyka/)

Aplikację można uruchomić lokalnie poleceniem `python3 -m http.server 3000` i otworzyć pod adresem `http://localhost:3000`. Wystarczy serwer plików statycznych.

## Język polski · Części mowy

Dział oferuje teorię i 10 fiszek, quiz, odmianę, ćwiczenia w zdaniach, powtórki oraz próbny sprawdzian. Bank zawiera 116 autorskich zadań wyboru, odpowiedzi wpisywanych i układania zdań z wyrazów. Sprawdzian losuje 20 pytań z osobnych grup, obejmujących wszystkie 10 części mowy, kategorie gramatyczne, tworzenie form, stopniowanie i schemat zdań. Wynik i wyjaśnienia pojawiają się po ostatniej odpowiedzi.

Zakres materiału wyznacza podręcznik „Między nami”, język polski, klasa 6, Gdańskie Wydawnictwo Oświatowe, s. 14–16, wskazany w założeniach modułu. Definicje, przykłady i ćwiczenia są napisane samodzielnie. Uwzględniają m.in. nieodmienne zaimki, różnicę między stopniowaniem a odmianą oraz czas przyszły prosty i złożony.

Postępy zapisują się w przeglądarce pod kluczem `nadialab-polish-czesci-mowy-v1`. Błąd lub odsłonięcie podpowiedzi dodaje zadanie do powtórek. Poprawna odpowiedź bez pomocy usuwa zadanie z powtórek i oznacza je jako utrwalone. Matematyka i angielski korzystają ze swoich dotychczasowych kluczy.

## Dodawanie materiału

- `czesci-mowy.js` zawiera teorię, fiszki, bank zadań i grupy losowania. W `polski.js` są ekrany, sposób oceniania i zapis postępów. Style z `subjects.css` współdzielą angielski i polski.
- Nowy dział może dopisać obiekt do `window.polishUnits` w osobnym pliku danych ładowanym przed `polski.js`. Polski pokaże wtedy listę działów. Każdy dział ma własny identyfikator oraz oddzielny zapis postępów. Tablica `parts` zasila teorię i fiszki, a `theory` zawiera wprowadzenie i rozwinięcia. Bank grupuje zadania według trybu w `exercises`.
- Każde zadanie ma stały identyfikator, także po przeniesieniu między trybami. Do form wpisywanych dopisz uzasadnione warianty w `alternatives`. Zadania układane z wyrazów powinny mieć jedno rozwiązanie zgodne z podanym schematem. Podpowiedź wskazuje sposób rozumowania.
- `exam` zawiera 20 niepustych, rozłącznych grup zadań. Sprawdzian losuje po jednym z każdej grupy. Po zmianie materiału sprawdź każdy tryb, wynik sprawdzianu, oba kierunki aktualizacji powtórek i zapis po odświeżeniu.

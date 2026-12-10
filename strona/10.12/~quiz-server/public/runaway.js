// runaway.js – wpisz "runaway": obraz powoli pojawia się na całym ekranie,
// a w tle zaczyna grać muzyka

(function () {
    const HASLO = "runaway";                 // spacje są ignorowane ("run away" też działa)
    const PLIK_OBRAZU = "runaway.png";
    const PLIK_MUZYKI = "runaway.mp3";
    const TLO = "#DA1E2C";                   // kolor tła obrazu (uzupełnia boki, gdy ekran ma inne proporcje)
    const CZAS_POJAWIANIA_MS = 10000;        // jak długo obraz się pojawia
    const CZAS_ZNIKANIA_MS = 1500;           // jak długo znika po zamknięciu
    const GLOSNOSC_KONCOWA = 0.8;            // 0-1

    let bufor = "";
    let nakladka = null;
    let audio = null;
    let animacja = null;
    let zamyka = false;
    let zegarGlosnosci = null;
    let poprzedniOverflow = "";

    // wczytaj obraz z wyprzedzeniem, żeby pojawił się płynnie
    new Image().src = PLIK_OBRAZU;

    // czy ktoś właśnie pisze tekst (wtedy nie podsłuchujemy klawiszy)
    function czyPoleTekstowe(el) {
        if (!(el instanceof HTMLElement)) {
            return false;
        }

        if (
            el instanceof HTMLTextAreaElement ||
            el instanceof HTMLSelectElement ||
            el.isContentEditable
        ) {
            return true;
        }

        if (el instanceof HTMLInputElement) {
            // radio i checkbox nie służą do pisania (np. odpowiedzi w quizie)
            const bezTekstu = ["radio", "checkbox", "button", "submit", "reset"];
            return !bezTekstu.includes(el.type);
        }

        return false;
    }

    document.addEventListener("keydown", (zdarzenie) => {
        // Esc zamyka obraz
        if (zdarzenie.key === "Escape" && nakladka) {
            zamknij();
            return;
        }

        if (
            zdarzenie.repeat ||
            zdarzenie.ctrlKey ||
            zdarzenie.metaKey ||
            zdarzenie.altKey
        ) {
            return;
        }

        if (czyPoleTekstowe(zdarzenie.target)) {
            return;
        }

        // tylko pojedyncze znaki, bez spacji
        if (zdarzenie.key.length !== 1 || zdarzenie.key === " ") {
            return;
        }

        bufor = (bufor + zdarzenie.key.toLowerCase()).slice(-HASLO.length);

        if (bufor === HASLO && !nakladka) {
            bufor = "";
            uruchom();
        }
    });

    // płynna zmiana głośności w czasie
    function plynnaGlosnosc(od, doWartosci, czas, gdyKoniec) {
        cancelAnimationFrame(zegarGlosnosci);

        const start = performance.now();

        const krok = (teraz) => {
            if (!audio) {
                return;
            }

            const postep = Math.min(1, (teraz - start) / czas);
            audio.volume = Math.max(
                0,
                Math.min(1, od + (doWartosci - od) * postep)
            );

            if (postep < 1) {
                zegarGlosnosci = requestAnimationFrame(krok);
            } else if (gdyKoniec) {
                gdyKoniec();
            }
        };

        zegarGlosnosci = requestAnimationFrame(krok);
    }

    // komunikat na ekranie (np. gdy brakuje pliku)
    function pokazKomunikat(tekst) {
        if (!nakladka) {
            return;
        }

        const komunikat = document.createElement("div");
        komunikat.textContent = "Easter egg nie działa: " + tekst;
        komunikat.style.cssText = `
            position: absolute;
            left: 50%;
            bottom: 8%;
            transform: translateX(-50%);
            max-width: 600px;
            padding: 14px 20px;
            color: #fff;
            background: rgba(0, 0, 0, 0.6);
            border-radius: 12px;
            text-align: center;
            font: 16px/1.5 sans-serif;
        `;
        nakladka.appendChild(komunikat);
    }

    // krótka podpowiedź, jak zamknąć (po zakończeniu pojawiania się obrazu)
    function pokazPodpowiedz() {
        if (!nakladka || zamyka) {
            return;
        }

        const podpowiedz = document.createElement("div");
        podpowiedz.textContent = "Esc lub kliknięcie – zamknij";
        podpowiedz.style.cssText = `
            position: absolute;
            left: 50%;
            bottom: 14px;
            transform: translateX(-50%);
            color: rgba(255, 255, 255, 0.75);
            text-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
            font: 14px sans-serif;
            pointer-events: none;
        `;
        nakladka.appendChild(podpowiedz);

        const znikanie = podpowiedz.animate(
            [
                { opacity: 0 },
                { opacity: 1, offset: 0.15 },
                { opacity: 1, offset: 0.75 },
                { opacity: 0 }
            ],
            { duration: 4500 }
        );
        znikanie.onfinish = () => podpowiedz.remove();
    }

    function uruchom() {
        if (nakladka) {
            return;
        }
        zamyka = false;

        nakladka = document.createElement("div");
        nakladka.style.cssText = `
            position: fixed;
            inset: 0;
            z-index: 9999;
            background: ${TLO};
            opacity: 0;
            cursor: pointer;
        `;

        const obraz = document.createElement("img");
        obraz.src = PLIK_OBRAZU;
        obraz.alt = "";
        obraz.style.cssText = `
            display: block;
            width: 100%;
            height: 100%;
            object-fit: cover;
            pointer-events: none;
            user-select: none;
        `;
        obraz.addEventListener("error", () => {
            console.error("Nie udało się wczytać obrazu:", PLIK_OBRAZU);
            pokazKomunikat(
                `nie znaleziono pliku "${PLIK_OBRAZU}" (sprawdź nazwę i folder public).`
            );
        });
        nakladka.appendChild(obraz);
        document.body.appendChild(nakladka);

        // na czas pokazu strona pod spodem się nie przewija
        poprzedniOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";

        // powolne pojawianie się obrazu
        animacja = nakladka.animate(
            [{ opacity: 0 }, { opacity: 1 }],
            { duration: CZAS_POJAWIANIA_MS, easing: "ease-in", fill: "forwards" }
        );
        animacja.onfinish = pokazPodpowiedz;

        // muzyka wchodzi razem z obrazem (głośność rośnie od zera)
        audio = new Audio(PLIK_MUZYKI);
        audio.volume = 0;
        audio.addEventListener("error", () => {
            console.error("Nie udało się wczytać muzyki:", PLIK_MUZYKI);
            pokazKomunikat(
                `nie znaleziono pliku "${PLIK_MUZYKI}" (sprawdź nazwę i folder public).`
            );
        });
        audio.addEventListener("ended", zamknij);

        // wpisywanie liter to gest użytkownika, więc dźwięk może ruszyć od razu
        audio.play().catch((blad) => {
            console.warn("Odtwarzanie muzyki zablokowane lub nieudane:", blad);
        });
        plynnaGlosnosc(0, GLOSNOSC_KONCOWA, CZAS_POJAWIANIA_MS);

        nakladka.addEventListener("click", zamknij);

        // próba pełnego ekranu (przeglądarka może odmówić)
        if (nakladka.requestFullscreen) {
            nakladka.requestFullscreen().catch(() => {});
        }
    }

    function sprzatnij() {
        cancelAnimationFrame(zegarGlosnosci);

        if (audio) {
            audio.pause();
            audio = null;
        }

        if (nakladka) {
            nakladka.remove();
            nakladka = null;
        }

        animacja = null;
        document.documentElement.style.overflow = poprzedniOverflow;
        zamyka = false;
    }

    function zamknij() {
        if (!nakladka || zamyka) {
            return;
        }
        zamyka = true;

        if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
        }

        // zatrzymaj pojawianie się i zacznij znikać od obecnej przezroczystości
        const obecna = parseFloat(getComputedStyle(nakladka).opacity);
        const poczatek = Number.isNaN(obecna) ? 1 : obecna;

        if (animacja) {
            animacja.cancel();
        }
        nakladka.style.opacity = String(poczatek);

        const znikanie = nakladka.animate(
            [{ opacity: poczatek }, { opacity: 0 }],
            { duration: CZAS_ZNIKANIA_MS, fill: "forwards" }
        );
        znikanie.onfinish = sprzatnij;

        if (audio) {
            plynnaGlosnosc(audio.volume, 0, CZAS_ZNIKANIA_MS);
        }
    }

    // wyjście z pełnego ekranu (Esc) też zamyka pokaz
    document.addEventListener("fullscreenchange", () => {
        if (!document.fullscreenElement && nakladka && !zamyka) {
            zamknij();
        }
    });

    // ręczny test z konsoli: wpisz runaway()
    window.runaway = uruchom;
})();

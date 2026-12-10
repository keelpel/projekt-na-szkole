(function () {
    const KLUCZ = "motyw";
    const KLUCZ_POPRZEDNI = "motyw-poprzedni";
    const KLUCZ_CISZA = "muzyka-wyciszona";
    const KLUCZ_POZYCJA = "muzyka-pozycja";
    const HASLO = "femboy";
    const PLIK_MUZYKI = "yuumy.mp3";
    const GLOSNOSC = 0.5;
    const SLODKIE = ["💖", "🌸", "✨", "🎀", "💕", "🐾", "🍓", "🦋"];
    const PREFIKS_TYTULU = "💖 ";

    // Motywy widoczne w menu (femboy jest ukryty: włącza się wpisaniem hasła).
    // "tlo" i "akcent" służą tylko do narysowania kolorowej próbki w menu.
    const MOTYWY = [
        { id: "light",  nazwa: "Jasny",         ikona: "☀️", tlo: "#EAF6FF", akcent: "#3B9BE8" },
        { id: "dark",   nazwa: "Ciemny",        ikona: "🌙", tlo: "#231F33", akcent: "#8B6CF0" },
        { id: "ocean",  nazwa: "Ocean",         ikona: "🌊", tlo: "#0B2C3A", akcent: "#0A8FAE" },
        { id: "sunset", nazwa: "Zachód słońca", ikona: "🌇", tlo: "#2A1428", akcent: "#E8590C" },
        { id: "neon",   nazwa: "Neon",          ikona: "🌃", tlo: "#10101F", akcent: "#D4137B" },
        { id: "amoled", nazwa: "AMOLED",        ikona: "⚫", tlo: "#000000", akcent: "#3B7BEA" },
        { id: "retro",  nazwa: "Retro",         ikona: "🖥️", tlo: "#081208", akcent: "#178A31" },
        { id: "las",    nazwa: "Las",           ikona: "🌲", tlo: "#E4F0E4", akcent: "#2F8F4E" },
        { id: "sakura", nazwa: "Sakura",        ikona: "🌸", tlo: "#FFEAF0", akcent: "#D94F76" },
        { id: "kawa",   nazwa: "Kawa",          ikona: "☕", tlo: "#EFE5D9", akcent: "#A0522D" }
    ];

    const ZNANE_MOTYWY = MOTYWY.map((m) => m.id).concat("femboy");

    function znanyMotyw(id) {
        return ZNANE_MOTYWY.includes(id);
    }

    const html = document.documentElement;
    const bezRuchu =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function odczyt(klucz) {
        try { return localStorage.getItem(klucz); } catch { return null; }
    }

    function zapis(klucz, wartosc) {
        try { localStorage.setItem(klucz, wartosc); } catch {}
    }

    function usun(klucz) {
        try { localStorage.removeItem(klucz); } catch {}
    }

    // motyw ustawiamy od razu (skrypt jest w <head>), żeby strona nie mrugała
    const systemCiemny =
        window.matchMedia("(prefers-color-scheme: dark)").matches;

    const zapisanyMotyw = odczyt(KLUCZ);

    html.dataset.theme = znanyMotyw(zapisanyMotyw)
        ? zapisanyMotyw
        : (systemCiemny ? "dark" : "light");

    let przycisk = null;
    let przyciskMuzyki = null;
    let menu = null;

    /* ---------------- muzyka ---------------- */

    let audio = null;
    let czekaNaInterakcje = false;

    function wyciszona() {
        return odczyt(KLUCZ_CISZA) === "1";
    }

    function pobierzAudio() {
        if (audio) {
            return audio;
        }

        audio = new Audio(PLIK_MUZYKI);
        audio.loop = true;
        audio.volume = GLOSNOSC;

        // wznów od miejsca, w którym muzyka była na poprzedniej stronie
        const pozycja = parseFloat(odczyt(KLUCZ_POZYCJA));
        if (pozycja > 0) {
            audio.addEventListener("loadedmetadata", () => {
                if (pozycja < audio.duration) {
                    audio.currentTime = pozycja;
                }
            }, { once: true });
        }

        audio.addEventListener("play", odswiezPrzyciskMuzyki);
        audio.addEventListener("pause", odswiezPrzyciskMuzyki);
        return audio;
    }

    function graj() {
        if (wyciszona()) {
            return;
        }

        pobierzAudio().play().catch((blad) => {
            if (blad && blad.name === "NotAllowedError") {
                // przeglądarka wymaga kliknięcia – ruszymy przy pierwszej interakcji
                czekajNaInterakcje();
            } else {
                console.error("Nie udało się odtworzyć muzyki:", PLIK_MUZYKI, blad);
            }
        });
    }

    function czekajNaInterakcje() {
        if (czekaNaInterakcje) {
            return;
        }
        czekaNaInterakcje = true;

        const start = (zdarzenie) => {
            // kliknięcie samego przycisku muzyki obsługuje on sam
            if (
                zdarzenie.target instanceof Element &&
                zdarzenie.target.closest(".przycisk-muzyki")
            ) {
                return;
            }

            czekaNaInterakcje = false;
            document.removeEventListener("pointerdown", start);
            document.removeEventListener("keydown", start);

            if (html.dataset.theme === "femboy") {
                graj();
            }
        };

        document.addEventListener("pointerdown", start);
        document.addEventListener("keydown", start);
    }

    function zatrzymajMuzyke() {
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
        usun(KLUCZ_POZYCJA);
    }

    // zapamiętaj pozycję przy zmianie strony
    window.addEventListener("pagehide", () => {
        if (audio && !audio.paused) {
            zapis(KLUCZ_POZYCJA, String(audio.currentTime));
        }
    });

    function odswiezPrzyciskMuzyki() {
        if (!przyciskMuzyki) {
            return;
        }

        const gra = audio && !audio.paused;
        przyciskMuzyki.textContent = gra ? "🔊" : "🔇";
        przyciskMuzyki.setAttribute(
            "aria-label",
            gra ? "Wycisz muzykę" : "Włącz muzykę"
        );
    }

    function przelaczMuzyke() {
        if (audio && !audio.paused) {
            zapis(KLUCZ_CISZA, "1");
            audio.pause();
        } else {
            zapis(KLUCZ_CISZA, "0");
            graj();
        }
        odswiezPrzyciskMuzyki();
    }

    /* ---------------- słodkie ozdobniki ---------------- */

    let interwalSlodyczy = null;

    function losowy(lista) {
        return lista[Math.floor(Math.random() * lista.length)];
    }

    function wypuscSlodycz() {
        if (document.hidden || !document.body) {
            return;
        }

        const el = document.createElement("span");
        el.className = "slodki-unosi";
        el.textContent = losowy(SLODKIE);
        el.style.left = (Math.random() * 95) + "vw";
        el.style.fontSize = (16 + Math.random() * 22) + "px";
        el.style.animationDuration = (7 + Math.random() * 6) + "s";
        el.addEventListener("animationend", () => el.remove());
        document.body.appendChild(el);
    }

    function startSlodyczy() {
        if (bezRuchu || interwalSlodyczy) {
            return;
        }
        interwalSlodyczy = setInterval(wypuscSlodycz, 1200);
    }

    function stopSlodyczy() {
        clearInterval(interwalSlodyczy);
        interwalSlodyczy = null;
        document
            .querySelectorAll(".slodki-unosi, .slodki-klik")
            .forEach((el) => el.remove());
    }

    // iskierki w miejscu kliknięcia
    document.addEventListener("click", (zdarzenie) => {
        if (bezRuchu || html.dataset.theme !== "femboy" || !document.body) {
            return;
        }

        const el = document.createElement("span");
        el.className = "slodki-klik";
        el.textContent = losowy(SLODKIE);
        el.style.left = zdarzenie.clientX + "px";
        el.style.top = zdarzenie.clientY + "px";
        el.addEventListener("animationend", () => el.remove());
        document.body.appendChild(el);
    });

    function ustawTytul(femboy) {
        if (femboy && !document.title.startsWith(PREFIKS_TYTULU)) {
            document.title = PREFIKS_TYTULU + document.title;
        } else if (!femboy && document.title.startsWith(PREFIKS_TYTULU)) {
            document.title = document.title.slice(PREFIKS_TYTULU.length);
        }
    }

    /* ---------------- motywy ---------------- */

    function zastosujEfekty() {
        const femboy = html.dataset.theme === "femboy";

        if (przyciskMuzyki) {
            przyciskMuzyki.hidden = !femboy;
        }

        ustawTytul(femboy);

        if (femboy) {
            startSlodyczy();
            graj();
        } else {
            stopSlodyczy();
            zatrzymajMuzyke();
        }

        odswiezPrzyciskMuzyki();
    }

    function odswiezPrzycisk() {
        if (!przycisk) {
            return;
        }

        const femboy = html.dataset.theme === "femboy";

        przycisk.textContent = femboy ? "💖" : "🎨";
        przycisk.setAttribute("aria-label", "Wybierz motyw");
    }

    function ustawMotyw(nowy) {
        html.dataset.theme = nowy;
        zapis(KLUCZ, nowy);
        odswiezPrzycisk();
        odswiezMenu();
        zastosujEfekty();
    }

    function wylaczFemboy() {
        const poprzedni = odczyt(KLUCZ_POPRZEDNI);

        ustawMotyw(
            znanyMotyw(poprzedni) && poprzedni !== "femboy" ? poprzedni : "light"
        );
    }

    /* ---------------- menu wyboru motywu ---------------- */

    function zbudujMenu() {
        menu = document.createElement("div");
        menu.className = "menu-motywow";
        menu.setAttribute("role", "menu");
        menu.hidden = true;

        const tytul = document.createElement("p");
        tytul.className = "menu-motywow-tytul";
        tytul.textContent = "Wybierz motyw";
        menu.appendChild(tytul);

        MOTYWY.forEach((motyw) => {
            const opcja = document.createElement("button");
            opcja.type = "button";
            opcja.className = "motyw-opcja";
            opcja.dataset.motyw = motyw.id;
            opcja.setAttribute("role", "menuitemradio");

            const probka = document.createElement("span");
            probka.className = "motyw-probka";
            probka.style.background =
                `linear-gradient(135deg, ${motyw.tlo} 50%, ${motyw.akcent} 50%)`;

            const nazwa = document.createElement("span");
            nazwa.className = "motyw-nazwa";
            nazwa.textContent = `${motyw.ikona} ${motyw.nazwa}`;

            const ptaszek = document.createElement("span");
            ptaszek.className = "motyw-ptaszek";
            ptaszek.textContent = "✓";

            opcja.appendChild(probka);
            opcja.appendChild(nazwa);
            opcja.appendChild(ptaszek);

            opcja.addEventListener("click", () => {
                ustawMotyw(motyw.id);
                pokazMenu(false);
            });

            menu.appendChild(opcja);
        });

        document.body.appendChild(menu);
        odswiezMenu();
    }

    // zaznacza aktualny motyw (przy motywie femboy nic nie jest zaznaczone)
    function odswiezMenu() {
        if (!menu) {
            return;
        }

        const aktualny = html.dataset.theme;

        menu.querySelectorAll(".motyw-opcja").forEach((opcja) => {
            const wybrany = opcja.dataset.motyw === aktualny;
            opcja.classList.toggle("wybrany", wybrany);
            opcja.setAttribute("aria-checked", String(wybrany));
        });
    }

    function pokazMenu(pokaz) {
        if (!menu) {
            return;
        }

        menu.hidden = !pokaz;
        przycisk.setAttribute("aria-expanded", String(pokaz));
    }

    // przycisk w rogu otwiera i zamyka menu
    function przelaczPrzyciskiem() {
        pokazMenu(menu.hidden);
    }

    // kliknięcie poza menu albo Esc zamyka je
    document.addEventListener("click", (zdarzenie) => {
        if (
            menu && !menu.hidden &&
            !menu.contains(zdarzenie.target) &&
            !przycisk.contains(zdarzenie.target)
        ) {
            pokazMenu(false);
        }
    });

    document.addEventListener("keydown", (zdarzenie) => {
        if (zdarzenie.key === "Escape" && menu && !menu.hidden) {
            pokazMenu(false);
        }
    });

    // wpisanie "femboy" włącza (albo wyłącza) motyw femboy
    function przelaczFemboy() {
        const aktualny = html.dataset.theme;

        if (aktualny === "femboy") {
            wylaczFemboy();
        } else {
            zapis(KLUCZ_POPRZEDNI, aktualny);
            usun(KLUCZ_POZYCJA);   // muzyka za każdym razem od początku
            ustawMotyw("femboy");
        }
    }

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

    let bufor = "";

    document.addEventListener("keydown", (zdarzenie) => {
        if (zdarzenie.ctrlKey || zdarzenie.metaKey || zdarzenie.altKey) {
            return;
        }

        if (czyPoleTekstowe(zdarzenie.target)) {
            return;
        }

        if (zdarzenie.key.length !== 1) {
            return;
        }

        bufor = (bufor + zdarzenie.key.toLowerCase()).slice(-HASLO.length);

        if (bufor === HASLO) {
            bufor = "";
            przelaczFemboy();
        }
    });

    document.addEventListener("DOMContentLoaded", () => {
        przycisk = document.createElement("button");
        przycisk.type = "button";
        przycisk.className = "przycisk-motywu";
        przycisk.addEventListener("click", przelaczPrzyciskiem);

        przyciskMuzyki = document.createElement("button");
        przyciskMuzyki.type = "button";
        przyciskMuzyki.className = "przycisk-motywu przycisk-muzyki";
        przyciskMuzyki.hidden = true;
        przyciskMuzyki.addEventListener("click", przelaczMuzyke);

        document.body.appendChild(przycisk);
        document.body.appendChild(przyciskMuzyki);

        zbudujMenu();
        odswiezPrzycisk();
        zastosujEfekty();
    });
})();

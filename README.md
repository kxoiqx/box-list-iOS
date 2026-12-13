# Spis Pudełek (iOS & Web)

Lekka, hostowana lokalnie aplikacja do domowej inwentaryzacji i śledzenia zawartości pudełek z generatorem kodów QR. Zbudowana w oparciu o Node.js, SQLite oraz czysty HTML/CSS/JS, a następnie spakowana jako natywna aplikacja na iOS za pomocą Capacitora — zaprojektowana tak, aby można ją było skompilować w chmurze przez GitHub Actions bez konieczności posiadania komputera Mac.

---

## Funkcje

* **Zarządzanie pudełkami i przedmiotami:** Organizuj rzeczy według pudełek, pomieszczeń i kategorii wraz z ilością oraz opcjonalnymi notatkami.
* **Błyskawiczne filtrowanie:** Szybko wyszukuj pudełka po pomieszczeniu lub kategorii.
* **Etykiety z kodami QR:** Automatycznie generuj i drukuj kody QR dla każdego pudełka — zeskanowanie etykiety telefonem otwiera dokładną listę jego zawartości.
* **Brak zewnętrznej konfiguracji bazy danych:** Wykorzystuje wbudowaną bazę SQLite (`sql.js`) zapisywaną w jednym lokalnym pliku.
* **Natywna aplikacja na iOS:** Zbuduj niepodpisany plik `.ipa` bezpośrednio w GitHub Actions i zainstaluj go na iPhonie za pomocą programu Sideloadly lub AltStore.

---

## Wykorzystane technologie

* **Backend:** Node.js, Express, `sql.js` (SQLite)
* **Frontend:** HTML5, CSS3, Vanilla JavaScript, `qrcode.js`
* **Mobile / CI:** Capacitor, GitHub Actions (`macos-latest`)

---

## Pierwsze kroki (Serwer lokalny)

1. **Sklonuj repozytorium:**
   ```bash
   git clone https://github.com/kxoiqx/spis-pudelek-iOS.git
   cd spis-pudelek-iOS
   ```

2. **Zainstaluj Node Package Manager:**
   ```bash
   npm install
   ```

3. **Uruchom serwer:**
   ```bash
   npm start
   ```
   Serwer uruchomi się pod adresem `http://localhost:3000` i automatycznie utworzy lokalny plik bazy danych `pudelka.sqlite`.

4. **Sprawdź swój lokalny adres IP:**
   * **Windows:** Wpisz `ipconfig` w terminalu i odczytaj swój **Adres IPv4** (np. `192.168.1.100`).
   * **macOS / Linux:** Wpisz `ifconfig` lub `ip a`.

---

## Budowanie i instalacja aplikacji na iOS (bez komputera Mac)

1. **Utwórz plik `capacitor.config.json`** w głównym folderze projektu (plik jest ignorowany przez Git, więc Twój lokalny adres IP pozostaje prywatny):
   ```json
   {
     "appId": "com.example.boxlist",
     "appName": "Spis pudełek",
     "webDir": "public",
     "server": {
       "url": "http://TWOJE_LOKALNE_IP:3000",
       "cleartext": true
     }
   }
   ```
   *(Zastąp `TWOJE_LOKALNE_IP` adresem IPv4 swojego komputera w domowej sieci Wi-Fi).*

2. **Zbuduj plik `.ipa` w GitHub Actions:**
   * Dodaj swój plik `capacitor.config.json` do prywatnego forka/gałęzi lub dostosuj plik workflow.
   * Przejdź do zakładki **Actions** w swoim repozytorium na GitHubie.
   * Wybierz **Build iOS IPA** i kliknij **Run workflow**.
   * Po zakończeniu budowania pobierz artefakt **`iOS-App-IPA`** i rozpakuj go, aby uzyskać plik `App.ipa`.

3. **Zainstaluj aplikację na iPhonie (Sideloading):**
   * Zainstaluj program Sideloadly (lub AltStore) na Windowsie lub macOS.
   * Podłącz iPhone'a kablem USB, przeciągnij plik `App.ipa` do okna Sideloadly i podpisz go swoim darmowym kontem Apple ID.
   * Na iPhonie przejdź do **Ustawienia → Ogólne → VPN i zarządzanie urządzeniami**, aby zaufać swojemu certyfikatowi deweloperskiemu, a następnie włącz **Tryb dewelopera** w sekcji **Prywatność i ochrona**.
   * Przy pierwszym uruchomieniu aplikacji zezwól na dostęp do **Sieci lokalnej**, aby aplikacja mogła komunikować się z Twoim serwerem Node.js.

---

## Prywatność i bezpieczeństwo

* Baza danych (`*.sqlite`) oraz lokalna konfiguracja sieciowa (`capacitor.config.json`) są wykluczone za pomocą pliku `.gitignore`, dzięki czemu prywatne spisy rzeczy i lokalne adresy IP nigdy nie trafiają do repozytorium.
* Upewnij się, że zapora sieciowa (Firewall) na Twoim komputerze zezwala na przychodzące połączenia TCP na porcie `3000` w ramach prywatnej sieci domowej.

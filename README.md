# Masterklima CRM – app

A Masterklima CRM telepíthető (PWA) felülete. Nyilvános, mert nincs benne titok: jelszó, kulcs vagy ügyféladat.
Az adatok a védett Supabase-adatbázisban vannak, és csak Google-belépés után, jogosultság-ellenőrzéssel érhetők el.

- `index.html` – belépés és indulás
- `app.js` – Google-belépés, szerverhívások, offline tár és feltöltési sor
- `sw.js` – az app héjának offline tárolása
- `config.js` – nyilvános beállítások (szerver címe, Google-belépés azonosítója)

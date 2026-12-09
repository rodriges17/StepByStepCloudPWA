# Cloud-Backend einrichten

Für eine Neuinstallation der Cloud-PWA und der Android-App. Die Datenbankmigrationen liegen unter [supabase/migrations](supabase/migrations/), die Funktion unter [supabase/functions/cloud](supabase/functions/cloud/). Die PWA verwendet die öffentliche Projektkonfiguration in [pwa/cloud-config.js](pwa/cloud-config.js).

## Einrichtung im Dashboard

1. Im SQL Editor alle Dateien unter `supabase/migrations/` in aufsteigender Reihenfolge einmalig ausführen. Jede ist eine Transaktion.
2. Authentication → URL Configuration: Site URL und erlaubte Redirect URL auf `https://rodriges17.github.io/StepByStepCloudPWA/` setzen. Deaktiviere die öffentliche Selbstregistrierung, wenn Konten nur durch die Plattformverwaltung angelegt werden sollen.
3. Edge Function `cloud` anlegen und den vollständigen Inhalt von `supabase/functions/cloud/index.ts` übernehmen. Gateway-JWT-Prüfung deaktivieren (`verify_jwt = false`), damit öffentliche Bibliotheksaufrufe möglich sind. Die Funktion validiert Nutzertokens selbst über Supabase Auth und prüft jede Aktion serverseitig. Diese Prüfung nicht entfernen.
4. Function Secrets setzen: `CLOUD_ADMIN_EMAIL` = deine Admin-E-Mail, `CLOUD_BOOTSTRAP_TOKEN` = neue zufällige geheime Zeichenfolge mit mindestens 32 Zeichen. Supabases standardmäßige serverseitige `SUPABASE_URL`, `SUPABASE_ANON_KEY` und `SUPABASE_SERVICE_ROLE_KEY` müssen vorhanden sein. Keine dieser administrativen Angaben im Chat teilen.
5. Die Function im Dashboard testen mit POST-JSON: `{"action":"bootstrap","payload":{"token":"DEIN_EINRICHTUNGSCODE"}}`. Sie erzeugt den ersten Administrator und gibt dessen einmaligen persönlichen Anmeldelink zurück. Es wird keine E-Mail verschickt. Link öffnen oder in der PWA unter Cloud-Speicher → Anmeldung → Mit persönlichem Link anmelden einfügen. Bestätige das angezeigte Konto. In einer installierten iPhone-PWA den Link dort einfügen, damit die Sitzung in genau dieser App liegt.
6. Nach Erfolg den Bootstrap-Token löschen. Weitere Bootstrap-Versuche werden auch durch die bereits vorhandene Admin-Zuweisung gesperrt. Den Anmeldelink nicht öffentlich posten.

CLI-Alternative für die Function: nach Anmeldung `supabase functions deploy cloud --project-ref tzaprobvauikssnpiucl --no-verify-jwt`.

## Betrieb

- Verhalten von Figuren, Bibliotheken und Medienbereinigung: [Cloud-Speicher](docs/CLOUD-SPEICHER.md).
- Plattformrollen, Berechtigungen und Anmeldelinks: [Personen und Zugriff](docs/PEOPLE-ACCESS.md) und [Admin-Anmeldung](docs/ADMIN-ANMELDUNG.md).
- Überwache Speicherverbrauch und Abrufvolumen im Supabase-Dashboard. Die über die App verwalteten Kontingente ersetzen die Projektgrenzen von Supabase nicht.

## Validierung

Lokale Datenbanktests nutzen PostgreSQL über PGlite mit nachgebildetem Auth-/Storage-Schema. Browser-Cloud-Tests simulieren die API ausdrücklich; sie ersetzen keine eingerichtete Supabase-Instanz. Vor Freigabe für Testpersonen echte Anmeldung, Storage-RLS, Upload, Download, Quotenfehler, Sperre und private Mitgliedschaft im Zielprojekt testen. Auf echten iPhone-/Android-Geräten und mit echten WhatsApp-Links zusätzlich prüfen.

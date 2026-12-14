# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primär der Autor, der die Prüfung Claude Certified Architect – Foundations (CCAR-F) wiederholt. Er lernt in kurzen
Einheiten, häufig am Smartphone (installierte PWA), gelegentlich am Rechner. Sekundär: andere CCAR-F-Kandidaten, die die
öffentlich gehostete Seite nutzen. Die App muss für sie ohne Erklärung des Autors verständlich sein.

## Product Purpose

Eine Übungs-App für die CCAR-F-Prüfung: kurze Lernrunden, nach jeder Antwort eine Erklärung, und die App merkt sich,
welche Fragen schwerfallen. Erfolg heißt: der Lernende erkennt seine schwachen Domänen und Task Statements und geht
besser vorbereitet in die Prüfung. Die Bereitschaftsanzeige und die Bestehensgrenze sind nur Orientierung, kein
Versprechen.

## Positioning

Keine bloße Fragensammlung, sondern eine Lernschleife mit Quellenbezug: Leitner-Boxen (1 bis 5), "Guessed" zählt in allen
Statistiken als nicht richtig, jede Erklärung nennt ein Quellenzitat, dazu Lernnotizen mit Deep Dive und Build-it-Übung
je Task Statement. Alles läuft lokal im Browser, ohne Konto und ohne Server.

## Operating Context

- Gehostet auf GitHub Pages (`/ccar-f-study/`), als PWA installierbar und offline nutzbar.
- Fortschritt liegt in localStorage (Schlüssel `ccarf.*`), pro Gerät und Browser getrennt; Export und Wiederherstellung
  über eine Backup-Datei in den Einstellungen.
- Nutzung: kurze Runden (5 bis 20 Fragen), Diagnose (20 Fragen), Prüfungssimulation (60 Fragen, 120 Minuten, Szenarien),
  Lernnotizen, Karteikarten, Statistik, Suche, eigene Kataloge per JSON.
- Veröffentlichung automatisch per GitHub Actions bei neuer Version in `package.json`.

## Capabilities and Constraints

- TypeScript (strict), React, Vite; reines CSS in `src/styles.css`; Hash-Routen.
- Oberflächentexte nur Englisch, kein deutsches UI.
- Gespeicherte Daten dürfen nie brechen: Fragen-, Katalog- und `progressId`-Kennungen veröffentlichter Fragen bleiben
  unverändert.
- Mobile Safe Areas sind Pflicht (`viewport-fit=cover`, `env(safe-area-inset-*)`); neue fixierte Leisten, Toasts oder
  Modals am Rand müssen sie nutzen.
- Hover-Farben nur in `@media (hover: hover)`.
- Keine neue Abhängigkeit ohne Begründung und Zustimmung des Autors.
- Texte des Exam Guide (Beispielfragen, Szenarien) sind rechtlich nicht für ein öffentliches Repo geklärt; keinen weiteren
  Exam-Guide-Text ergänzen.

## Brand Commitments

Inoffizielles Community-Lernmittel, nicht mit Anthropic verbunden. Dieser Hinweis, die Kennzeichnung der Fragen als
KI-entworfen und der Verzicht auf echte oder vertrauliche Prüfungsinhalte sind verbindlich. Kein eigenes Logo oder
Markenversprechen über die vorhandenen App-Icons (`public/icons/`) hinaus.

## Evidence on Hand

- 179 Kernfragen (`src/data/core/`) mit Quellenzitaten, Zweitprüfung durch KI (kein Check durch einen Menschen).
- Lernnotizen und Deep Dives für alle 30 Task Statements, Karteikarten, zwölf Exam-Guide-Beispielfragen.
- Keine Nutzerzahlen, Rezensionen oder Testimonials vorhanden; keine erfinden.

## Product Principles

1. **Ehrlich über Unsicherheit:** Geratene Antworten zählen nicht als richtig; Bereitschaft und Bestehensgrenze sind
   Orientierung, kein Versprechen; KI-Herkunft der Inhalte bleibt sichtbar.
2. **Quelle vor Behauptung:** Erklärungen und Notizen führen zur Originalquelle, damit der Lernende selbst prüfen kann.
3. **Kurz und fokussiert:** Eine Lernrunde passt in eine Pause; der nächste sinnvolle Schritt ist immer klar.
4. **Fortschritt gehört dem Lernenden:** Lokal, ohne Konto, nie gelöscht durch ein Update; Backup ist einfach.
5. **Handy zuerst:** Bedienung mit Daumen, sichere Ränder, offline nutzbar.

## Accessibility & Inclusion

Keine besonderen Vorgaben bekannt. Orientierung an WCAG AA (Kontrast, Tastaturbedienung, reduzierte Bewegung) als
Richtlinie, nicht als harte Anforderung. Hell- und Dunkelmodus sind vorhanden.

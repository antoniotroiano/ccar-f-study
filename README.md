# CCAR-F Study

A practice app for the **Claude Certified Architect – Foundations (CCAR-F)** exam. Short learning rounds, an explanation after every answer, and the app remembers which questions you find hard. Runs in the browser on phone and desktop, needs no server and no account.

> **Unofficial.** A community learning aid, not affiliated with, endorsed by or sponsored by Anthropic. The questions were drafted by AI and can contain mistakes: check anything you doubt against the official Exam Guide and documentation. The ready indicator and the pass line are only guides, not a promise for the real exam.

## Use it

Open **https://antoniotroiano.github.io/ccar-f-study/** in a browser. To install it like an app:

- **iPhone (Safari):** Share, then Add to Home Screen.
- **Android (Chrome):** menu, then Install app.
- **Computer (Chrome or Edge):** install icon in the address bar.

An installed app on the iPhone has its own storage, separate from Safari. Use **Export progress** and **Restore from backup** to move your progress into it.

## Run it locally

The app is built with Vite, React and TypeScript, so opening `index.html` by double-click no longer works. Install
[Node.js](https://nodejs.org/), then in the repository folder:

```
npm install
npm run dev
```

and open the address it prints (it ends in `/ccar-f-study/`). `npm run build` followed by `npm run preview` serves the
production build, including the service worker for the offline mode.

## What it does

- **Learning rounds** of 5 to 20 questions with the reason why an answer is right or wrong. You rate each right answer Guessed, Unsure or Sure, and five boxes (Leitner system) bring weak questions back.
- **Practice my mistakes, weak domains, one scenario or one task statement.**
- **Diagnostic:** 20 questions that show which domains to practise first.
- **Exam simulation:** 60 questions in 120 minutes, or without a time limit, or with an explanation after each answer. A scenario exam picks 4 of the 6 scenarios like the real one.
- **Notes** (study notes) for all 30 task statements, with exam traps and links to the docs (written by AI, not independently reviewed), a deep dive and a Build it exercise for each of them, a practice question in every topic, and a **search** over notes and explanations.
- **Cards** (flashcards) for plain facts by domain (written by AI, not independently reviewed). Nothing is saved.
- **Stats** (statistics) per domain and task statement, weak areas and a ready indicator.
- **Your own catalogs** from a JSON file (template and AI prompt on the Help page), **backup** of your progress to a file, a **Settings** page, light and dark theme, works offline once installed.

The full description is on the Help page inside the app.

## Your data

Everything stays in your browser. Nothing is sent to a server. Progress is separate on every device and browser, so use **Export progress** (in Settings) and **Restore from backup** to move it or keep a copy. A restore merges and deletes nothing. A new version of the app never deletes your progress. Clearing the browser data, a private window or a different web address starts with empty data.

## Content and rights

- The core catalog was drafted by AI. It quotes short passages of the official Exam Guide as sources and is not a copy of real exam questions. A script checks the quotes, and a second AI review compared every question with the cached docs. That is not a check by a person, so a question can still contain a mistake; each question shows its review state after you answer.
- `src/data/exam-guide-samples.ts` contains the twelve sample questions printed in the Exam Guide. Their rights belong to Anthropic. To leave them out, delete the file and remove it from `src/data/catalogs.ts`.
- The official Exam Guide, cached documentation pages and personal score reports are not part of this repository.
- Keep your own catalogs free of real, confidential exam content. The exam rules forbid sharing it.

## License

No license has been chosen yet. Until one is added, all rights are reserved by the author.

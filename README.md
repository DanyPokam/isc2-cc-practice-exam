# ISC2 CC Practice Exam 🔐

A browser-based practice exam for the **ISC2 Certified in Cybersecurity (CC)** certification — built with vanilla HTML, CSS, and JavaScript. No frameworks, no backend, no account required.

🔗 **[Live Demo](https://DanyPokam.github.io/isc2-cc-practice-exam/)**

---

## Features

- **145 practice questions** across all 5 CC domains
- **Configurable tests** — choose number of questions and time limit
- **Countdown timer** with visual warnings at 5 min and 1 min
- **Question navigator** — jump to any question, flag for review
- **Keyboard shortcuts** — arrow keys to navigate, 1–4 to answer, F to flag
- **Detailed review** after submission — correct answers + explanations
- **Test history** saved locally in your browser
- **Study Reference** — built-in cheatsheet covering key concepts, traps, ports, OSI layers

---

## Domains Covered

| Domain | Title | Questions |
|--------|-------|-----------|
| D1 | Security Principles | 51 |
| D2 | Business Continuity, DR & IR | 18 |
| D3 | Access Controls Concepts | 22 |
| D4 | Network Security | 32 |
| D5 | Security Operations | 22 |

---

## Run Locally

You need [Node.js](https://nodejs.org) installed.

```bash
# Clone the repository
git clone https://github.com/DanyPokam/isc2-cc-practice-exam.git

# Navigate into the project
cd isc2-cc-practice-exam

# Start the local server
npm start
```

Then open **http://localhost:3000** in your browser.

> ⚠️ Do not open `index.html` directly — the app uses `fetch()` to load questions, which requires a local server.

---

## Project Structure

```
isc2-cc-practice-exam/
├── index.html          # Single-page app — all 4 views
├── css/
│   └── style.css       # All styles including dark mode
├── js/
│   └── app.js          # All logic — timer, scoring, history
├── questions.json      # 145 questions with answers and explanations
├── package.json        # npm start script
└── .github/
    └── workflows/
        └── deploy.yml  # Auto-deploy to GitHub Pages
```

---

## Tech Stack

- Vanilla HTML, CSS, JavaScript — no frameworks
- No build step required
- `npx serve` for local development
- GitHub Pages for hosting

---

## Pass Threshold

The ISC2 CC exam requires a passing score. This app uses a **70% threshold** to determine Pass / Fail, consistent with standard CC exam preparation guidelines.

---

## License

MIT — free to use, modify, and share.

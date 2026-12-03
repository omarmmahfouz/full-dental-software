---
inclusion: always
---

# The CIA dental system: rules for every task

The full notes for this project are in `CLAUDE.md` at the root. Read them before any change:

#[[file:CLAUDE.md]]

The most important rules, in short (if they ever disagree with `CLAUDE.md`, `CLAUDE.md` wins):

## What this is
- A Django system for four places: the Cairo Implant Academy (CIA), the Cairo Implant Center (CIC),
  El Khadem Dental Clinic (`PVT`, files `EK-…`) and the dental lab (`LAB`, `apps/lab`).
- It runs on the clinic's own server or PC, offline, with no cloud. Fonts, icons and scripts stay in
  `static/vendor`: never load anything from the internet in a page.

## How the owner works
- The owner writes quick English with typos. Answer in plain English (or Egyptian Arabic when asked),
  and ask only when truly blocked.
- For a numbered list of changes (a "round"): build every point, add tests, add the Arabic translations,
  add demo data, update `README.md` and the checklists in `docs/`, then end with a plain report:
  what each point does, how to test it, and honest limits.

## Language
- Secretaries and the stock manager use Arabic (right to left); dentists, the heads and the owner use English.
  Messages to patients (WhatsApp, printed instructions) are Arabic.
- Write English in code and templates (`gettext` / `{% trans %}`), then translate in
  `locale/ar/LC_MESSAGES/django.po`: 100% translated, no fuzzy entries, 6 plural forms, keep `%(name)s`,
  `%%` and `{}` as they are, and commit the compiled `.mo`.

## Never
- Never commit patient data: `data/`, `.env` and `*.sqlite3` stay out of git.
- Never render user text with `|safe`.
- Never put model or tool names in commits or code.
- Never delete receipts or payments: they are corrected, cancelled or refunded (`billing/receipts.py`).
- Never call `account(patient)` in a loop (10,000 patients must stay quick; see "Speed" in `CLAUDE.md`).

---
inclusion: always
---

# Working on this project from Kiro

## The branch
- All the work is on the branch `claude/cairo-implant-academy-system-jqrd1f`.
  Run `git pull` before starting, and push when done, so Kiro and Claude Code never work on old code.
- Do not let two AI helpers change the same branch at the same time.
- Do not open a pull request unless the owner asks.

## Safety
- Work on a copy of the code with the sample data only, never on the clinic's real server or its `data/` folder.
- Ask before running anything that deletes files, changes the database of a real clinic, or pushes.

## Setting up on Windows (once)
- The easiest way: double-click `trial-windows.bat`. It makes `.venv`, installs everything and fills the sample data
  (all logins use the password `demo12345`: owner, headcia, dentist1, secretary, khadem, labhead...).
- After that, run commands with `.venv\Scripts\python` (on Mac / Linux: `.venv/bin/python`) and set
  `DJANGO_DEBUG=1` first (PowerShell: `$env:DJANGO_DEBUG="1"`; cmd: `set DJANGO_DEBUG=1`).

## Before pushing
1. Tests: `.venv\Scripts\python manage.py test apps --parallel 4` (about 4 minutes; GitHub runs the same on every push).
   Test files must import with `apps.…` (for example `from apps.billing.models import Bill`), never relative
   (`from .models`), or GitHub fails.
2. No missing migrations: `.venv\Scripts\python manage.py makemigrations --check --dry-run`.
3. Translations: `makemessages -l ar --ignore=.venv --ignore=staticfiles`, fill every new entry, then
   `compilemessages -l ar`.
4. Every page as every role: `.venv\Scripts\python manage.py check_pages` on the sample data must end with
   "0 with a problem".
5. `python -m pyflakes apps` shows nothing.
6. Pages work by touch at 768–1024 px with no sideways scrolling.

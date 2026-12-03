---
inclusion: fileMatch
fileMatchPattern: ["apps/**/*.py", "templates/**/*.html", "static/js/*.js", "static/css/*.css"]
---

# Code conventions (short; the details are in CLAUDE.md)

- Forms use `StyledForm` / `StyledModelForm` with `fieldsets`; dates are dd/mm/yyyy, times in 15-minute steps;
  patients are chosen with `PatientLookupField`.
- Give a view its roles with `role_required` (or `RoleRequiredMixin.allowed_roles`), not with
  `if not has_role(...)` inside it, so the links know who can open the page. Roles are in `apps/core/roles.py`.
- Each place sees only its own patients: use `Patient.objects.here()` / `visible_patients`, and
  `branch_for_user(user)` for the place worked in now.
- Notifications go through `apps/core/notify.py` with `gettext_lazy` text and `params`; news about a patient uses
  `notify_place`.
- Stock changes go only through `stock.services.record_movement`; lab case changes only through `lab/services.py`.
- Page titles: `<h1><i class="bi …"></i> …</h1>`. Add a hint for each new main page in `apps/core/hints.py`.
- Show pictures with `{{ file|preview }}` and `loading="lazy"`, never the original in a grid.
- No `transform`, `filter` or `backdrop-filter` on an element that holds pop-ups or the side menu.
- JavaScript is plain, in `static/js/app.js`, with no build step. Motion respects `prefers-reduced-motion`.
- Long lists get pages (`Paginator`); add new main pages to `SpeedTests` in `apps/core/tests.py`.

# Sharing the project and putting it online

This system was built to run on the clinic's own server, on the clinic network, with no internet
([deployment.md](deployment.md)). This page is for the person who helps the owner put it **online** for the trial,
and for that person's Claude. Read it before changing anything on the server.

## 1. Getting the code

- The repository: https://github.com/omarmmahfouz/full-dental-software. It is **public**: anyone can read and clone
  it. Nothing private is in it. Patients, uploads, backups, `.env` and `*.sqlite3` are never committed (`.gitignore`).
- All the work is on the branch **`claude/cairo-implant-academy-system-jqrd1f`** (GitHub's default branch).
- **Work in your own copy, never in this repository.** The owner does not add helpers to it. On GitHub press
  *Fork* (a public copy under your account), or make a private copy with *Import repository*
  (https://github.com/new/import, giving it the repository's address above). Your Claude works and pushes there only. The copy has the same
  branch and the same `CLAUDE.md`: where it says to push to that branch, it means the branch of your copy. A change
  comes back here only if the owner asks for it (a pull request from your copy, which the owner accepts or not).
- With Claude Code, open your copy and let it read `CLAUDE.md` first: how the owner works, the code map, the
  tests and the checks to run before pushing. Then point it at this page.
- Never send, upload or commit `.env`, the `data` folder, a database file or a backup ZIP. They hold patients'
  files and passwords.

## 2. Two things to decide first

**Who can reach the server**
- **Through a VPN (the safest)**: the server is rented online, but only the staff's devices reach it, with
  Tailscale or WireGuard installed on each PC and tablet. Tailscale's `100.64.x` addresses are already allowed, so
  `ALLOWED_NETWORKS` stays as it is and nobody else even sees the login page. The VPN encrypts the traffic. The
  camera inside the page (the ID card, *Report a problem*) still needs an HTTPS address; without one, the tablet's
  own camera opens instead.
- **Open to everyone**: a domain name, HTTPS, and `ALLOWED_NETWORKS=*`. Anyone in the world can then reach the login
  page, so the passwords and the login lock are all that protect the patients' files.

**Sample data or real patients**
- The README and the checklists publish the sample logins and the password `demo12345`. On a server that anyone
  can reach, load the sample data with **another password** and give it only to the testers:
  `docker compose exec web python manage.py load_demo_data --password <a long password>`. The sample data also
  unticks *people with an easy password must change it* (Settings → Clinic options): tick it again.
- Real patients' files are health data. Keeping them on a rented server is the owner's decision. Keep the server
  updated, and copy the backups off it every day (part 4).

## 3. The settings for an online server

Use Docker ([deployment.md, Option A](deployment.md#option-a--docker-recommended-linux-or-windows-with-docker-desktop))
on a Linux server. In `.env`:

```
DJANGO_DEBUG=0
DJANGO_SECRET_KEY=<a long random string: python -c "import secrets; print(secrets.token_urlsafe(50))">
DB_PASSWORD=<another long random string>
DJANGO_ALLOWED_HOSTS=cia.example.com
DJANGO_CSRF_TRUSTED_ORIGINS=https://cia.example.com
DJANGO_HTTPS=1
# Only when the server is open to everyone (leave it out with a VPN):
ALLOWED_NETWORKS=*
```

**HTTPS, and the trap with a second proxy.** Our nginx (`deploy/nginx/nginx.conf`) listens on port 80 only, and it
tells the system `X-Forwarded-Proto $scheme` and `X-Real-IP $remote_addr`.
- **Best**: give our nginx the certificate itself. Add a `listen 443 ssl` server with a Let's Encrypt certificate
  (certbot), publish port 443 in `docker-compose.yml`, and make port 80 only redirect to https.
- **If another proxy handles HTTPS in front of it** (Caddy, Cloudflare, the host's load balancer, `tailscale serve`),
  nginx must pass on that proxy's headers, not its own (nginx's `set_real_ip_from` + `real_ip_header`, and the
  proxy's `X-Forwarded-Proto`). Otherwise:
  - the system sees every page as plain http and, with `DJANGO_HTTPS=1`, sends the browser round in circles;
  - every visitor has the proxy's address. The security log cannot tell devices apart, and nginx's limit of 10
    logins a minute is shared by everyone. Twenty wrong passwords from anyone close the login for everybody
    (`LOGIN_IP_LOCK_AFTER`). A proxy on the same machine also has a private address, so the clinic-network rule
    lets the whole internet in.

Then:

```bash
docker compose up -d --build
docker compose exec web python manage.py createsuperuser
docker compose exec web python manage.py security_check
```

`security_check` (also *Settings → Security and health*) must show the network, HTTPS and passwords as right. Open
only ports 80/443 (and SSH) in the server's firewall; the database has no port outside Docker, so keep it that way.

## 4. Backups on a rented server

The nightly ZIP and PostgreSQL's copy stay in `./backups` **on the same server**. If the server is lost, they are
lost with it. Copy `./backups` somewhere else every day (another server or the clinic's PC). The ZIP is not
encrypted, so keep the copy somewhere safe. The photos' copy goes to `FILES_BACKUP_HOST_DIR`: put it on another disk.

## 5. Updates

On the server, `sh deploy/update-docker.sh` makes a backup, takes the new version from GitHub (`git pull` of the
branch the server is on) and restarts. Try a new version on a test copy first
([deployment.md, Test copy](deployment.md#test-copy)).

# Varnam Saree — Production Deployment SOP

**Goal:** run the Varnam Saree website on our own server, deployed automatically from GitHub.

| Item | Value |
|---|---|
| Server | `103.181.21.150` (Ubuntu 22.04 / 24.04) |
| Storefront | https://varnamsaree.com (www redirects here) |
| Admin panel | https://admin.varnamsaree.com |
| Code | GitHub, company organisation (Phase 1) |
| Deploys | Every push to `main` deploys automatically through GitHub Actions |

```
 Developer ── git push main ──▶ GitHub ──▶ GitHub Actions (lint ✔)
                                               │  SSH (key only)
                                               ▼
  Visitor ──▶ DNS ──▶ 103.181.21.150 ── nginx :443 (Let's Encrypt SSL)
                                          ├─ varnamsaree.com        ─┐
                                          ├─ admin.varnamsaree.com  ─┼─▶ Next.js app 127.0.0.1:3100 (PM2)
                                          └─ /uploads/* (photos from disk)          │
                                                                                    ▼
                                                                PostgreSQL 16 (localhost only)
```

Server folder layout (created in Phase 3):

```
/var/www/varnam/
├── repo.git/            bare copy of the GitHub repo (read-only deploy key)
├── releases/<time-sha>/ one folder per deploy (last 5 kept)
├── current  →           symlink to the live release
├── shared/.env          production secrets (never in git)
├── shared/uploads/      product photos uploaded from the admin panel
└── backups/             nightly database + photo backups
```

**How a deploy works** (`deploy/deploy.sh`):
1. The new release is built in its own folder while the old one keeps serving.
2. Only after a successful build does `current` switch over and PM2 reload.
3. If the new version fails its health check, the script switches back automatically.

A failed deploy never takes the site down.

---

## Who does what

| Phase | Owner | Time |
|---|---|---|
| 0. Security first | Server owner | 5 min |
| 1. Move the GitHub repo | GitHub org admin | 10 min |
| 2. DNS records | **DNS team** | 10 min (+ propagation) |
| 3–7. Server setup | DevOps | 60–90 min |
| 8. Move data (products, photos) | DevOps + developer PC | 20 min |
| 9. First deploy | DevOps | 15 min |
| 10. nginx + SSL | DevOps (needs DNS done) | 15 min |
| 11. CI/CD | GitHub org admin + DevOps | 20 min |
| 12. Go-live checks | Everyone | 20 min |
| 13. Backups | DevOps | 10 min |

Phase 2 (DNS) can start right away, in parallel with Phases 3–9.

Placeholders used below:
- `<ORG>`: the company GitHub organisation.
- `<REPO>`: the repo name, e.g. `varnam-saree`.

---

## Phase 0 — Security first (do this before anything else)

The server password was shared in a chat, so treat it as exposed.

1. Log in and change it:
   ```bash
   ssh malgotech@103.181.21.150
   passwd
   ```
2. Do not keep server passwords in chats, docs or the repo. Phase 3 switches the server to SSH keys only.

---

## Phase 1 — Move the code to the company GitHub

The code is currently at `github.com/SurenRonnie/saree`. Choose one option.

### Option A — Transfer the repo (recommended: keeps history, and GitHub redirects the old URL)
1. Make sure the SurenRonnie account is a member of `<ORG>` with permission to create repositories.
2. Open `github.com/SurenRonnie/saree` → **Settings** → **General**, scroll to the bottom (Danger Zone) and click **Transfer ownership**.
3. Choose `<ORG>` and, if you like, rename the repo to `<REPO>`. Confirm.
4. In the org, set **Visibility: Private**.

### Option B — Create a new repo and push
1. In `<ORG>`, create a new **private, empty** repository `<REPO>` (no README).
2. On the developer PC, run:
   ```powershell
   cd D:\Surendar\saree\web
   git remote set-url origin https://github.com/<ORG>/<REPO>.git
   git push -u origin main
   ```

### After either option
1. Point every developer PC at the new URL:
   ```powershell
   git remote set-url origin https://github.com/<ORG>/<REPO>.git
   git remote -v
   ```
2. Commit and push the deployment files: `deploy/` and `.github/workflows/deploy.yml`. They must be on `main` before Phase 9.
3. **Disconnect Vercel.** If the repo was linked to Vercel, open Vercel → the project → **Settings** → **Git** → **Disconnect**. Otherwise every push also triggers a Vercel build, which fails without its database.
4. Optional: add branch protection to `main` (Settings → Branches) so the Lint check must pass before merging.

---

## Phase 2 — DNS records (for the DNS team)

Add these at the registrar / DNS provider for **varnamsaree.com**:

| Type | Name / Host | Value | TTL |
|---|---|---|---|
| A | `@` | `103.181.21.150` | 300 |
| A | `www` | `103.181.21.150` | 300 |
| A | `admin` | `103.181.21.150` | 300 |

Rules:
- **Remove** any existing A, AAAA or CNAME records for `@`, `www` and `admin`, such as parking-page or "coming soon" records. Two A records for the same name breaks SSL.
- **Do not add AAAA (IPv6) records** unless DevOps confirms the server has IPv6.
- **Do not touch** MX, TXT, SPF or DKIM records (email).
- **If DNS is on Cloudflare:** set the three records to **DNS only (grey cloud)** until Phase 10 is finished. Afterwards you may turn the proxy on, with SSL/TLS mode **Full (strict)**.
- Once the site is live, TTL can be raised to 3600.

Check propagation from any PC. All three must answer `103.181.21.150`:
```bash
nslookup varnamsaree.com 8.8.8.8
nslookup www.varnamsaree.com 8.8.8.8
nslookup admin.varnamsaree.com 8.8.8.8
```
You can also use https://dnschecker.org.

---

## Phase 3 — Server base setup

> **Shared server (other projects already running)?** Then:
> - do **not** run `apt upgrade` or reboot without agreeing a window with the other projects;
> - install only the packages that are missing;
> - do **not** enable `ufw` if it is currently inactive, since it could block their ports;
> - never delete existing nginx sites;
> - check port 3100 and PostgreSQL 5432 first, using `sudo ss -ltnp`.

Log in as `malgotech`, which needs sudo.

### 3.1 Check the machine
```bash
lsb_release -a        # Ubuntu 22.04 or 24.04 expected
nproc; free -h; df -h # need ≥ 2 CPU, ≥ 4 GB RAM (or 2 GB + swap), ≥ 20 GB free disk
```

### 3.2 Update and install packages
```bash
sudo apt update && sudo apt -y upgrade
sudo timedatectl set-timezone Asia/Kolkata
sudo apt -y install git curl build-essential nginx postgresql postgresql-contrib \
                    certbot ufw fail2ban unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades   # choose "Yes": automatic security updates
```

### 3.3 Swap (needed if RAM is under 8 GB; the Next.js build is memory-hungry)
```bash
sudo fallocate -l 4G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

### 3.4 Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'      # ports 80 and 443
sudo ufw enable
sudo ufw status
```
PostgreSQL (5432) and the app (3100) stay closed to the internet.

### 3.5 Deploy user and folders
The app runs as a dedicated user `deploy` without sudo, never as root or `malgotech`.
```bash
sudo adduser --disabled-password --gecos "" deploy
sudo mkdir -p /var/www/varnam/{releases,shared/uploads,backups}
sudo chown -R deploy:deploy /var/www/varnam
```

### 3.6 SSH keys for the team, then switch off password login
On **your own PC**, create a key once (press Enter for the defaults):
```powershell
ssh-keygen -t ed25519 -C "your-name@company"
```

Copy your public key to the server.

Windows PowerShell:
```powershell
type $env:USERPROFILE\.ssh\id_ed25519.pub | ssh malgotech@103.181.21.150 "mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 700 ~/.ssh && chmod 600 ~/.ssh/authorized_keys"
```

Mac / Linux:
```bash
ssh-copy-id malgotech@103.181.21.150
```

To let a team member log in as `deploy` too, run this on the server:
```bash
sudo mkdir -p /home/deploy/.ssh
echo "<their id_ed25519.pub line>" | sudo tee -a /home/deploy/.ssh/authorized_keys
sudo chown -R deploy:deploy /home/deploy/.ssh && sudo chmod 700 /home/deploy/.ssh && sudo chmod 600 /home/deploy/.ssh/authorized_keys
```

**Open a second terminal and confirm** that `ssh malgotech@103.181.21.150` logs in **without asking for a password**. Only then turn off password logins:
```bash
sudo tee /etc/ssh/sshd_config.d/99-varnam-hardening.conf >/dev/null <<'EOF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
EOF
sudo sshd -t && sudo systemctl reload ssh
```
Keep the current session open until a fresh key login works.

fail2ban is already active with the default SSH jail. Check it with:
```bash
sudo fail2ban-client status sshd
```

---

## Phase 4 — Node.js 24 and PM2 (as `deploy`)

```bash
sudo -iu deploy
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.nvm/nvm.sh
nvm install 24 && nvm alias default 24
npm install -g pm2
node -v && pm2 -v
pm2 startup systemd -u deploy --hp /home/deploy
```
The last command prints a `sudo env PATH=... pm2 startup ...` line. Type `exit` to go back to `malgotech` and **run that printed line** there. This makes the site start again after a reboot.

---

## Phase 5 — PostgreSQL database

```bash
# make a strong password (hex = no characters that need escaping in a URL); save it in the team password manager
openssl rand -hex 24

sudo -u postgres psql <<'EOF'
CREATE ROLE varnam LOGIN PASSWORD 'PASTE_THE_PASSWORD_HERE';
CREATE DATABASE varnam OWNER varnam;
EOF

sudo ss -ltnp | grep 5432     # must show 127.0.0.1:5432 only (not 0.0.0.0)
```

---

## Phase 6 — Production `.env` (as `deploy`)

```bash
sudo -iu deploy
openssl rand -base64 48      # → AUTH_SECRET
nano /var/www/varnam/shared/.env
```

Paste this and fill in the values:
```dotenv
DATABASE_URL="postgresql://varnam:<DB_PASSWORD>@127.0.0.1:5432/varnam?schema=public"
DATABASE_URL_UNPOOLED="postgresql://varnam:<DB_PASSWORD>@127.0.0.1:5432/varnam?schema=public"

# signs admin sessions and encrypts API keys saved in Admin → Settings (keep it secret, never change casually)
AUTH_SECRET="<output of openssl rand -base64 48>"

NEXT_PUBLIC_SITE_URL="https://varnamsaree.com"
NEXT_PUBLIC_STORE_ORIGIN="https://varnamsaree.com"
NEXT_PUBLIC_ADMIN_HOST="admin.varnamsaree.com"

# product photos are stored on this server
UPLOAD_DIR="/var/www/varnam/shared/uploads"

# only used by `npm run db:seed` to create the first admin on an empty database
ADMIN_EMAIL="<admin login email>"
ADMIN_PASSWORD="<strong password>"

# optional — AI features (can also be added later in Admin → Settings → AI)
NVIDIA_API_KEY=""
```

Then lock the file down:
```bash
chmod 600 /var/www/varnam/shared/.env
```

Notes:
- **Do not set `BLOB_READ_WRITE_TOKEN`.** If it is set, photo uploads go to Vercel Blob instead of this server.
- **`NEXT_PUBLIC_*` values are baked in at build time.** After changing one, redeploy (Phase 14).
- **If `AUTH_SECRET` changes:** everyone is logged out, and any API keys saved in Admin → Settings (NVIDIA, Shiprocket) must be entered again.

---

## Phase 7 — Let the server read the GitHub repo (as `deploy`)

```bash
sudo -iu deploy
ssh-keygen -t ed25519 -f ~/.ssh/github_deploy -N "" -C "varnam-server-deploy"
cat ~/.ssh/github_deploy.pub
```

GitHub → `<ORG>/<REPO>` → **Settings** → **Deploy keys** → **Add deploy key**:
- **Title:** `varnam-server`
- **Key:** paste the line printed above
- Leave **Allow write access** **unticked**

Back on the server:
```bash
cat >> ~/.ssh/config <<'EOF'
Host github.com
  IdentityFile ~/.ssh/github_deploy
  IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
ssh-keyscan github.com >> ~/.ssh/known_hosts
ssh -T git@github.com            # "Hi <ORG>/<REPO>! You've successfully authenticated…"

git clone --bare git@github.com:<ORG>/<REPO>.git /var/www/varnam/repo.git
```

---

## Phase 8 — Move the products, photos and settings

Everything entered in the admin so far (52 sarees, categories, banners, settings, the admin user) lives in the developer PC's local database. The photos live in `storage/uploads`. Copy both to the server.

### 8.1 On the developer PC (PowerShell)
Before exporting, check the admin for test orders, reviews or messages and delete them.
```powershell
cd D:\Surendar\saree\web
# plain SQL: restores into any PostgreSQL 14/15/16 (Ubuntu 22.04 ships 14)
docker exec varnam-db pg_dump -U varnam -d varnam --format=plain --no-owner --no-privileges --no-comments -f /tmp/varnam.sql
docker cp varnam-db:/tmp/varnam.sql .\varnam.sql
scp .\varnam.sql malgotech@103.181.21.150:/tmp/varnam.sql
scp -r .\storage\uploads malgotech@103.181.21.150:/tmp/varnam-uploads
Remove-Item .\varnam.sql
```

### 8.2 On the server (as `malgotech`)
Restore **as the `varnam` user** so it owns every table. It asks for the DB password from Phase 5.
```bash
psql -h 127.0.0.1 -U varnam -d varnam -v ON_ERROR_STOP=1 -q -f /tmp/varnam.sql
sudo cp -r /tmp/varnam-uploads/. /var/www/varnam/shared/uploads/
sudo chown -R deploy:deploy /var/www/varnam/shared/uploads
psql -h 127.0.0.1 -U varnam -d varnam -c 'select count(*) as products from "Product";'   # expect 52
rm -f /tmp/varnam.sql; sudo rm -rf /tmp/varnam-uploads
```

After this, the admin login on the live site is **the same email and password as on the local admin**.

> **Alternative — start with an empty shop:** skip 8.1 and 8.2. After Phase 9, run `cd /var/www/varnam/current && npm run db:seed` as `deploy`. It loads the demo catalogue and creates the admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

---

## Phase 9 — First deploy (manual, as `deploy`)

The deployment files must already be on `main` (Phase 1).

```bash
sudo -iu deploy
git --git-dir=/var/www/varnam/repo.git fetch origin '+refs/heads/*:refs/remotes/origin/*'
git --git-dir=/var/www/varnam/repo.git show origin/main:deploy/deploy.sh > /tmp/deploy.sh
bash /tmp/deploy.sh origin/main
```

This takes 3–8 minutes. It ends with `✔ Deployed <sha>`. Then check:
```bash
pm2 status                                  # varnam → online
curl -sI http://127.0.0.1:3100/ | head -1   # HTTP/1.1 200 OK
pm2 logs varnam --lines 50                  # no errors
```

---

## Phase 10 — nginx and SSL

**DNS from Phase 2 must already point to the server.** Check with `nslookup`.

### 10.1 Temporary HTTP site, used only to obtain the certificate
```bash
sudo mkdir -p /var/www/certbot
sudo tee /etc/nginx/sites-available/varnam-bootstrap.conf >/dev/null <<'EOF'
server {
    listen 80;
    server_name varnamsaree.com www.varnamsaree.com admin.varnamsaree.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 200 "Varnam - setting up\n"; }
}
EOF
# (never delete sites-enabled/default on a shared server — other projects may use it)
sudo ln -sf /etc/nginx/sites-available/varnam-bootstrap.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 10.2 One certificate for all three names
```bash
sudo certbot certonly --webroot -w /var/www/certbot \
  -d varnamsaree.com -d www.varnamsaree.com -d admin.varnamsaree.com \
  --email <ops-email@company> --agree-tos --no-eff-email
```

### 10.3 Install the real site config from the repo
```bash
R=/var/www/varnam/current/deploy/nginx
sudo cp $R/varnamsaree.conf /etc/nginx/sites-available/varnamsaree.conf
sudo cp $R/varnam-app.conf  /etc/nginx/snippets/varnam-app.conf
sudo cp $R/varnam-ssl.conf  /etc/nginx/snippets/varnam-ssl.conf
sudo rm -f /etc/nginx/sites-enabled/varnam-bootstrap.conf
sudo ln -sf /etc/nginx/sites-available/varnamsaree.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### 10.4 Automatic certificate renewal
```bash
sudo tee /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh >/dev/null <<'EOF'
#!/bin/sh
systemctl reload nginx
EOF
sudo chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
sudo certbot renew --dry-run          # must say "Congratulations, all simulated renewals succeeded"
```

nginx can read the photos because `/var/www/varnam` is world-readable by default. If photos return 403, run:
```bash
sudo chmod o+rx /var/www/varnam /var/www/varnam/shared /var/www/varnam/shared/uploads
```

---

## Phase 11 — CI/CD: automatic deploy on every push to `main`

The workflow `.github/workflows/deploy.yml`:
1. Runs **Lint**.
2. SSHes into the server as `deploy` and runs `deploy/deploy.sh <commit>`.
3. Smoke-tests both domains.

### 11.1 A key that GitHub Actions uses to log in (on the server, as `deploy`)
```bash
sudo -iu deploy
ssh-keygen -t ed25519 -f ~/.ssh/github_actions -N "" -C "github-actions-deploy"
cat ~/.ssh/github_actions.pub >> ~/.ssh/authorized_keys
cat ~/.ssh/github_actions          # copy the whole PRIVATE key, including BEGIN/END lines
```
After saving it in GitHub (11.2), delete the private key from the server:
```bash
shred -u ~/.ssh/github_actions
```

### 11.2 GitHub secrets and the deploy switch
Open `<ORG>/<REPO>` → **Settings** → **Secrets and variables** → **Actions**.

**Secrets** (New repository secret):

| Name | Value |
|---|---|
| `SSH_HOST` | `103.181.21.150` |
| `SSH_USER` | `deploy` |
| `SSH_PORT` | `22` |
| `SSH_PRIVATE_KEY` | the private key from 11.1 |
| `SSH_KNOWN_HOSTS` | the output of `ssh-keyscan -p 22 103.181.21.150`, run on your own PC |

**Variables** tab (New repository variable):

| Name | Value |
|---|---|
| `DEPLOY_ENABLED` | `true` |

Until `DEPLOY_ENABLED` is `true`, pushes only run Lint and never touch the server.

Optional: under **Settings** → **Environments** → **production**, add *Required reviewers* so someone must approve each deploy.

### 11.3 Test it
GitHub → **Actions** → **Deploy to production** → **Run workflow** on `main`. You can also push a small commit. All three steps should go green, and `pm2 status` on the server shows a fresh uptime.

---

## Phase 12 — Go-live checklist

**Storefront — https://varnamsaree.com**
- [ ] Padlock shows a valid certificate. `http://` and `www.` both redirect to `https://varnamsaree.com`.
- [ ] Home, collections, a product page, search, cart and checkout all load.
- [ ] Product photos load (open one: the URL is `/uploads/products/…webp`).
- [ ] Place a test COD order, find it in the admin, then cancel or delete it.
- [ ] The contact form and newsletter signup arrive in the admin (Messages / Newsletter).
- [ ] https://varnamsaree.com/admin redirects to https://admin.varnamsaree.com.

**Admin — https://admin.varnamsaree.com**
- [ ] It opens the login page. After login, the dashboard shows.
- [ ] Edit a product price, and the storefront shows the new price right away.
- [ ] Upload a photo to a product (tests `UPLOAD_DIR` and permissions).
- [ ] The **Storefront** button opens https://varnamsaree.com.
- [ ] Settings → store details, shipping and COD are correct for launch.

**Server**
- [ ] `sudo reboot`, then after about 1 minute the site is back (PM2 startup worked).
- [ ] `sudo ufw status` shows only 22, 80 and 443.
- [ ] Password SSH login is refused.

---

## Phase 13 — Backups (as `deploy`)

```bash
sudo -iu deploy
crontab -e
```
Add this line:
```
0 2 * * * bash /var/www/varnam/current/deploy/backup.sh >> /var/www/varnam/backups/backup.log 2>&1
```

Every night at 2 AM this saves the database (`db-*.dump`) and the photos (`uploads-*.tar.gz`) in `/var/www/varnam/backups`, keeping 14 days.

Test it once by hand:
```bash
bash /var/www/varnam/current/deploy/backup.sh
```

**Copy backups off the server regularly**, at least weekly: to another server, object storage, or Google Drive. A backup kept only on the same machine does not protect against losing that machine.

To restore a database backup (this overwrites the live data):
```bash
pg_restore --clean --if-exists --no-owner -h 127.0.0.1 -U varnam -d varnam /var/www/varnam/backups/db-YYYYMMDD-HHMM.dump
```

---

## Phase 14 — Day-to-day operations

| Task | How |
|---|---|
| Deploy new code | Merge or push to `main`. The deploy is automatic; watch it in GitHub → Actions. |
| Redeploy without a code change | GitHub → Actions → Deploy to production → **Run workflow** |
| Roll back to the previous release | On the server as `deploy`: `bash /var/www/varnam/current/deploy/deploy.sh --rollback` |
| View app logs | `pm2 logs varnam` (live) or `pm2 logs varnam --lines 200` |
| View web server logs | `sudo tail -f /var/log/nginx/access.log /var/log/nginx/error.log` |
| Restart the app | `pm2 restart varnam` |
| Change a secret (DB password, AI key) | Edit `/var/www/varnam/shared/.env`, then run `pm2 reload varnam --update-env` |
| Change a `NEXT_PUBLIC_*` value | Edit `.env`, then **redeploy** (these values are baked in at build) |
| Which version is live? | `cat /var/www/varnam/current/REVISION` |
| Disk usage | `df -h`, `du -sh /var/www/varnam/*` |

Notes:
- **Rollback switches the code only.** Database migrations are not undone. Fix forward if a migration was the problem.
- **Run only one app instance.** Never scale PM2 to cluster mode or several instances: admin edits refresh the page cache inside the single running process.

### EkomX integration (Admin → EkomX)

The store sends its orders to EkomX for fulfilment (API base https://api.ekomx.com/v1) and reads orders, shipment tracking and the catalogue back from it. Everything (token, base URL, matching, status rules, toggles) is managed in **Admin → EkomX**. The token is stored encrypted in the database, never in `.env`.

One-time server setup (as `deploy`):

1. Add a cron secret to the shared env and reload:
   `echo "CRON_SECRET=$(openssl rand -hex 32)" >> /var/www/varnam/shared/.env && pm2 reload varnam --update-env`
2. Make the script executable and schedule it every 15 minutes:
   `chmod +x /var/www/varnam/current/deploy/ekomx-cron.sh`
   `(crontab -l 2>/dev/null; echo '*/15 * * * * /var/www/varnam/current/deploy/ekomx-cron.sh >> /var/www/varnam/shared/ekomx-cron.log 2>&1') | crontab -`
3. Check it: `/var/www/varnam/current/deploy/ekomx-cron.sh` prints `{"skipped":"not connected"} HTTP 200` until a token is added.

In the admin:
- **Connection & sync:** paste the base URL and the seller token from EkomX → *Verify & connect*. Both scopes should show a tick. Tokens expire after 90 days; the page warns 14 days before.
- **Matching:** EkomX stores the WooCommerce order id of the orders it imported. Choose whether that id corresponds to our order number or S.No, or link orders by hand (Orders tab or the order page).
- **Status rules:** IT → Shipped, OFD → Out for delivery, DL → Delivered by default. Moves are forward only.
- **Catalogue:** compares by SKU; review and apply stock/price changes, or turn on *Apply catalogue on schedule*.

Logs: `tail /var/www/varnam/shared/ekomx-cron.log`. A failed run also shows on the EkomX page under *Last run failed*.

**Sending orders to EkomX** (seller key with `orders:write` and `orders:cancel`):
1. Register the store as a seller on EkomX and finish KYC. EkomX then issues keys in the seller dashboard (Developer integrations).
2. Test first: create a **sandbox key**, click *Use sandbox* on the Connection tab, paste the key, *Verify & connect*. Sandbox test SKUs from EkomX can be used on a test order.
3. Turn on **Send store orders to EkomX** and choose *After I confirm the order* (recommended) or *As soon as it is placed*. COD orders can go straight away; online orders only after payment is confirmed.
4. Every product SKU must match the SKU on EkomX; a wrong SKU shows as an error on the order page and in the sync result.
5. Prices sent to EkomX include the discount and shipping/COD fees spread over the items, so the amount EkomX collects on COD equals the store order total.
6. Go live: replace the key with a production key and click *Use production*. Cancelling a store order also cancels it on EkomX when it has not been dispatched; otherwise the order page shows why.
On each order page, **Send to EkomX** sends one order immediately; sending twice is safe (EkomX keeps one order per order number).

---

## Phase 15 — Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| certbot: "unauthorized" or "NXDOMAIN" | DNS not pointing here yet, or an old A/AAAA record remains | `nslookup` the 3 names; remove extra records; retry after propagation |
| 502 Bad Gateway | App not running | `pm2 status`, `pm2 logs varnam`; check `/var/www/varnam/shared/.env` |
| Deploy fails at `npm run build` with "JavaScript heap out of memory" or "Killed" | Not enough RAM | Add or enlarge swap (3.3) |
| Deploy fails at `prisma migrate deploy` | Wrong `DATABASE_URL`, or Postgres down | `sudo systemctl status postgresql`; test `psql "<DATABASE_URL>" -c 'select 1'` |
| Product photos 404 | Uploads not copied, or wrong `UPLOAD_DIR` | `ls /var/www/varnam/shared/uploads/products`; redo 8.2 |
| Photos 403 | Folder permissions | `chmod o+rx` command at the end of Phase 10 |
| Photo upload in the admin fails | `UPLOAD_DIR` missing or not writable by `deploy` | `sudo chown -R deploy:deploy /var/www/varnam/shared/uploads` |
| Admin login loops back to the login page | Site not on HTTPS (cookie is HTTPS-only), or wrong `NEXT_PUBLIC_ADMIN_HOST` | Finish Phase 10; check `.env` and redeploy |
| GitHub Action: "Permission denied (publickey)" | Wrong `SSH_PRIVATE_KEY` or user | Repeat 11.1–11.2; `SSH_USER` must be `deploy` |
| GitHub Action: "Host key verification failed" | `SSH_KNOWN_HOSTS` empty or outdated | Re-run `ssh-keyscan` and update the secret |
| Deploy job is skipped | Deploy switch is off | Set the variable `DEPLOY_ENABLED=true` (11.2) |
| nginx: "address family not supported" on `[::]:443` | Server has no IPv6 | Delete the `listen [::]:…` lines in `varnamsaree.conf`, then `sudo nginx -t && sudo systemctl reload nginx` |

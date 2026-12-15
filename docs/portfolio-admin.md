# Portfolio administration

The Next.js server uses the built-in SQLite module in **Node 22.13 or later**.
It stores the activation record, daily traffic counters and comments outside the
application bundle. The site can run without a database. The administration
route and public comment forms require an administrator password.

## Nix deployment

The flake launcher provides the Git revision from `self.rev`. When the server
starts with a different revision, it stores the activation time in SQLite. A
restart with the same revision keeps the existing date. Switching back to an
older revision records the time of that activation. The footer links the short
commit to GitHub and formats the recorded time in the Paris time zone.

The bundled NixOS module uses systemd's `StateDirectory=portfolio`. On the
existing Home Manager services in `nixos-config`, the same launcher defaults to
`${XDG_STATE_HOME:-$HOME/.local/state}/portfolio/$PORT`, so ports 3001 and 3002
use separate databases. Keep these directories on persistent storage. A custom
service can use an absolute `PORTFOLIO_STATE_DIR` and an exact 40-character
`PORTFOLIO_REVISION` at runtime. Development builds without a Git revision
omit the deployment line.

Create a long random password through your secret manager. The Home Manager
services read it from `admin-password` in their state directory if no systemd
credential is configured. Keep the file readable only by the service user
(`0600`) and out of Git and the Nix store. For the NixOS module, point
`services.portfolio.adminPasswordFile` at an existing runtime secret, which
systemd loads as a credential. An explicit `PORTFOLIO_ADMIN_PASSWORD_FILE`
also works. Passwords must have at least 24 characters. Password changes
invalidate existing admin sessions.

Open `/admin` on the site's HTTPS origin. The dashboard uses an HTTP-only
session cookie restricted to the admin path. Keep the existing mTLS protection
on the test site.

## What is collected

- The site aggregates page views by day (UTC), path and referring hostname.
  The referring URL path and query are dropped in the browser. The database
  stores no visitor ID, IP address or tracking cookie. Do Not Track and
  Global Privacy Control disable counting where present.
- A reading completion means the end of the article entered the viewport.
  It is an estimate based on page openings, not unique visitors, and can be
  influenced by bots or skipped browser requests. Traffic rows roll off after
  90 days when a new event arrives.
- A comment stores a nickname, text, date, article and language. Only approved
  comments are returned by the public endpoint. The administrator can approve
  or delete submissions in `/admin`. The form needs no email or external account.

Back up `portfolio.sqlite3` with SQLite's backup facility or with the service
stopped. The packaged application expects one Node service per state directory.

## Local review

```sh
export PORTFOLIO_STATE_DIR="$(mktemp -d)"
export PORTFOLIO_REVISION="$(git rev-parse HEAD)"
export PORTFOLIO_ADMIN_PASSWORD="$(openssl rand -hex 24)"
npm run dev -- --hostname 127.0.0.1 --port 3100
```

In the shell that started the server, use the generated password for the local
login. The public home page and blog footer show the activation, and the admin
dashboard reports visits made with tracking enabled. Post a comment from an
article, then approve it in the dashboard and refresh the article to see it.

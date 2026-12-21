# Heaven's Light Mail

Official self-hosted webmail & IMAP stack for **`@heavenslight.online`** (`https://email.heavenslight.online`).

## Open-Source License & Upstream Attribution

Heaven's Light Mail is built directly on top of **[SnappyMail](https://github.com/the-djmaze/snappymail)** (licensed under **GNU AGPL-3.0-or-later**) and **[Dovecot](https://www.dovecot.org/)** (MIT / LGPL-2.1).

In full compliance with **GNU AGPL-3.0-or-later**, all rebranding, custom themes, domain routing configuration, and container build definitions used to run `email.heavenslight.online` are published openly in this repository under the same AGPL-3.0-or-later license.

## What Was Customized

- **`snappymail/themes/HeavensLight/`**: Custom Heaven's Light dark/light theme, SVG cross + envelope emblem, favicon, and AGPL-3.0 footer attribution.
- **`snappymail/domains/heavenslight.online.json`**: Pre-configured `@heavenslight.online` domain pointing IMAP to internal `dovecot:143` and authenticated SMTP submission to `host.docker.internal:2587` (relayed via Cloudflare Email Sending / DKIM-signed HTTPS bridge).
- **`snappymail/custom-entrypoint.sh`**: Sets `Heaven's Light Mail` title, default domain (`heavenslight.online`), default `HeavensLight` theme, and enables multi-account switching for shared staff mailboxes (`support@`, `info@`, etc.).
- **`dovecot/`**: Lightweight Alpine Dovecot IMAP + LMTP Maildir server using salted `{SSHA512}` passwd-file authentication synced with the Heaven's Light Employee Operations Panel.

## Running Locally / Self-Hosting

```bash
mkdir -p /mnt/storage/mail/maildirs /mnt/storage/mail/snappymail-data /mnt/storage/mail/auth
touch /mnt/storage/mail/auth/users.passwd
docker compose up -d --build
```

Webmail listens on `127.0.0.1:8083` (proxied behind Cloudflare Tunnel / HTTPS reverse proxy).

## Security Note

No mailbox passwords, API tokens, private keys, or live emails are stored in this repository. Runtime credentials live solely on the host filesystem (`/mnt/storage/mail/auth/users.passwd`).

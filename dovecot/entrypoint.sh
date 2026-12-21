#!/bin/sh
set -eu

mkdir -p /var/mail/vhosts/heavenslight.online /run/dovecot
chown -R vmail:vmail /var/mail/vhosts

if [ ! -f /etc/dovecot/auth/users.passwd ]; then
    echo "[WARN] /etc/dovecot/auth/users.passwd not present yet"
fi

exec /usr/sbin/dovecot -F

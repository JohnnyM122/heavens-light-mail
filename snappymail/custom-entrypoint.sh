#!/bin/sh
set -eu

DATA_DIR="/var/lib/snappymail/_data_/_default_"
CFG_FILE="${DATA_DIR}/configs/application.ini"
DOMAINS_DIR="${DATA_DIR}/domains"

# Initialize default SnappyMail data directory if first boot
if [ ! -f "${CFG_FILE}" ]; then
    mkdir -p "${DATA_DIR}"
    chown -R www-data:www-data /var/lib/snappymail/
    su - www-data -s /bin/sh -c 'php /snappymail/index.php' > /tmp/hl-init.out 2>&1 || true
fi

mkdir -p "${DOMAINS_DIR}"

# Always ensure heavenslight.online domain routes to Dovecot IMAP + local Cloudflare SMTP bridge
cp /opt/hl-mail/domains/heavenslight.online.json "${DOMAINS_DIR}/heavenslight.online.json"

# Remove sample/external provider defaults so staff only see heavenslight.online cleanly
rm -f "${DOMAINS_DIR}/gmail.com.json" \
      "${DOMAINS_DIR}/outlook.com.json" \
      "${DOMAINS_DIR}/yahoo.com.json" \
      "${DOMAINS_DIR}/default.json.dist" 2>/dev/null || true

# Apply Heaven's Light Mail branding and defaults into application.ini (AGPL-3.0 compliant)
if [ -f "${CFG_FILE}" ]; then
    php -r '
        $file = $argv[1];
        $ini = file_get_contents($file);
        $setKey = function(string $content, string $section, string $key, string $value): string {
            $pattern = "/(\[" . preg_quote($section, "/") . "\][^\[]*?)^" . preg_quote($key, "/") . "\s*=.*$/ms";
            $replacement = "\${1}" . $key . " = " . $value;
            if (preg_match($pattern, $content)) {
                return preg_replace($pattern, $replacement, $content, 1);
            }
            $secPattern = "/(\[" . preg_quote($section, "/") . "\]\r?\n)/";
            if (preg_match($secPattern, $content)) {
                return preg_replace($secPattern, "\${1}" . $key . " = " . $value . "\n", $content, 1);
            }
            return $content . "\n[" . $section . "]\n" . $key . " = " . $value . "\n";
        };
        $ini = $setKey($ini, "webmail", "title", "\"Heaven\x27s Light Mail\"");
        $ini = $setKey($ini, "webmail", "loading_description", "\"Heaven\x27s Light Mail\"");
        $ini = $setKey($ini, "webmail", "theme", "\"HeavensLight\"");
        $ini = $setKey($ini, "webmail", "allow_themes", "On");
        $ini = $setKey($ini, "webmail", "allow_additional_accounts", "On");
        $ini = $setKey($ini, "webmail", "allow_additional_identities", "On");
        $ini = $setKey($ini, "webmail", "attachment_size_limit", "25");
        $ini = $setKey($ini, "webmail", "min_refresh_interval", "1");
        $ini = $setKey($ini, "login", "default_domain", "\"heavenslight.online\"");
        $ini = $setKey($ini, "login", "determine_user_domain", "Off");
        $ini = $setKey($ini, "login", "sign_me_auto", "\"DefaultOn\"");
        $ini = $setKey($ini, "login", "login_description", "\"Official @heavenslight.online Webmail — Open-Source (AGPL-3.0)\"");
        $ini = $setKey($ini, "branding", "login_powered", "Off");
        file_put_contents($file, $ini);
    ' "${CFG_FILE}"
fi

chown -R www-data:www-data /var/lib/snappymail/

# Proxy /hl-avatar/ to the Heaven's Light avatar service so avatars stay same-origin ('self') under SnappyMail's strict CSP
if [ -f /etc/nginx/nginx.conf ] && ! grep -q "location \^~ /hl-avatar/" /etc/nginx/nginx.conf; then
    php -r '
        $conf = file_get_contents("/etc/nginx/nginx.conf");
        $block = "    location ^~ /hl-avatar/ {\n"
               . "      proxy_pass http://host.docker.internal:3000/api/mail-avatars/;\n"
               . "      proxy_set_header Host \$host;\n"
               . "      proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;\n"
               . "      proxy_set_header X-Forwarded-Proto https;\n"
               . "      client_max_body_size 4M;\n"
               . "    }\n\n    location ^~ /data";
        $updated = preg_replace("/\s*location \^~ \/data/", "\n" . $block, $conf, 1);
        if ($updated && $updated !== $conf) {
            file_put_contents("/etc/nginx/nginx.conf", $updated);
        }
    '
fi

exec /entrypoint.sh

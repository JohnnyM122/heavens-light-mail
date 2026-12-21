FROM djmaze/snappymail:latest

# Install Heaven's Light Mail custom AGPL-3.0 theme, branding assets, and Login template
COPY themes/HeavensLight /tmp/hl-theme/HeavensLight
COPY templates/Login.html /tmp/hl-templates/Login.html
COPY templates/Index.html /tmp/hl-templates/Index.html
COPY domains/heavenslight.online.json /opt/hl-mail/domains/heavenslight.online.json
COPY custom-entrypoint.sh /custom-entrypoint.sh

RUN set -eu; \
    SM_VER="$(ls /snappymail/snappymail/v | head -n 1)"; \
    cp -r /tmp/hl-theme/HeavensLight "/snappymail/snappymail/v/${SM_VER}/themes/HeavensLight"; \
    sed "s|snappymail/v/3.3.3/|snappymail/v/${SM_VER}/|g" /tmp/hl-templates/Login.html > "/snappymail/snappymail/v/${SM_VER}/app/templates/Views/User/Login.html"; \
    sed "s|snappymail/v/3.3.3/|snappymail/v/${SM_VER}/|g" /tmp/hl-templates/Index.html > "/snappymail/snappymail/v/${SM_VER}/app/templates/Index.html"; \
    cp /tmp/hl-theme/HeavensLight/images/favicon.svg "/snappymail/snappymail/v/${SM_VER}/static/favicon.svg" 2>/dev/null || true; \
    cp /tmp/hl-theme/HeavensLight/images/favicon.ico "/snappymail/snappymail/v/${SM_VER}/static/favicon.ico" 2>/dev/null || true; \
    cp /tmp/hl-theme/HeavensLight/images/community-logo.png "/snappymail/snappymail/v/${SM_VER}/static/apple-touch-icon.png" 2>/dev/null || true; \
    chown -R www-data:www-data "/snappymail/snappymail/v/${SM_VER}/themes/HeavensLight" "/snappymail/snappymail/v/${SM_VER}/app/templates/Views/User/Login.html" "/snappymail/snappymail/v/${SM_VER}/app/templates/Index.html" "/snappymail/snappymail/v/${SM_VER}/static"; \
    chmod -R a+rX "/snappymail/snappymail/v/${SM_VER}/themes/HeavensLight" "/snappymail/snappymail/v/${SM_VER}/app/templates/Views/User/Login.html" "/snappymail/snappymail/v/${SM_VER}/app/templates/Index.html" "/snappymail/snappymail/v/${SM_VER}/static/favicon.svg" "/snappymail/snappymail/v/${SM_VER}/static/favicon.ico" "/snappymail/snappymail/v/${SM_VER}/static/apple-touch-icon.png"; \
    rm -rf /tmp/hl-theme /tmp/hl-templates; \
    chmod +x /custom-entrypoint.sh

CMD ["/custom-entrypoint.sh"]

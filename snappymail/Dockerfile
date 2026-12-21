FROM djmaze/snappymail:latest

# Install Heaven's Light Mail custom AGPL-3.0 theme and branding overlays
COPY themes/HeavensLight /tmp/hl-theme/HeavensLight
COPY domains/heavenslight.online.json /opt/hl-mail/domains/heavenslight.online.json
COPY custom-entrypoint.sh /custom-entrypoint.sh

RUN set -eu; \
    SM_VER="$(ls /snappymail/snappymail/v | head -n 1)"; \
    cp -r /tmp/hl-theme/HeavensLight "/snappymail/snappymail/v/${SM_VER}/themes/HeavensLight"; \
    cp /tmp/hl-theme/HeavensLight/images/favicon.svg "/snappymail/snappymail/v/${SM_VER}/static/favicon.svg" 2>/dev/null || true; \
    chown -R www-data:www-data "/snappymail/snappymail/v/${SM_VER}/themes/HeavensLight"; \
    rm -rf /tmp/hl-theme; \
    chmod +x /custom-entrypoint.sh

CMD ["/custom-entrypoint.sh"]

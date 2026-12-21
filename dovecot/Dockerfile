FROM alpine:3.21

RUN apk add --no-cache dovecot dovecot-lmtpd \
    && addgroup -g 5000 vmail \
    && adduser -D -u 5000 -G vmail -h /var/mail/vhosts -s /sbin/nologin vmail \
    && mkdir -p /var/mail/vhosts /run/dovecot \
    && chown -R vmail:vmail /var/mail/vhosts

COPY dovecot.conf /etc/dovecot/dovecot.conf
COPY entrypoint.sh /usr/local/bin/dovecot-entrypoint.sh
RUN chmod +x /usr/local/bin/dovecot-entrypoint.sh

EXPOSE 143 24

ENTRYPOINT ["/usr/local/bin/dovecot-entrypoint.sh"]

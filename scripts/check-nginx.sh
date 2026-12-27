#!/usr/bin/env bash
# Validate the site in isolation. Never load or change the host configuration.
set -Eeuo pipefail
umask 077
tmp="$(mktemp -d)"
trap 'rm -rf -- "$tmp"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost \
  -keyout "$tmp/test.key" -out "$tmp/test.crt" >/dev/null 2>&1
sed -e 's#REPLACE_WITH_CERTIFICATE_CHAIN#test.crt#g' \
    -e 's#REPLACE_WITH_CERTIFICATE_KEY#test.key#g' \
    -e 's#/var/log/nginx/##g' \
    "$(dirname "$0")/../ops/nginx/astrotools.conf" > "$tmp/site.conf"
cat > "$tmp/nginx.conf" <<'CONFIG'
pid nginx.pid;
error_log stderr;
events {}
http {
    access_log off;
    client_body_temp_path client;
    proxy_temp_path proxy;
    fastcgi_temp_path fastcgi;
    uwsgi_temp_path uwsgi;
    scgi_temp_path scgi;
    include site.conf;
}
CONFIG
nginx -t -e stderr -p "$tmp/" -c "$tmp/nginx.conf"

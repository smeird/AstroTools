# ADR-001: Run Next.js behind nginx

- Status: Accepted
- Date: 29 July 2026
- Updated: 27 December 2026

## Context

Astrotools needs server rendering, typed server and browser code, and catalogue
access. The production site uses nginx as the only internet-facing endpoint. The
repository must match that deployment.

## Decision

Build one strict TypeScript application with the Next.js App Router and React.
Run its standalone output under systemd with Node.js 24.18.0 on
`127.0.0.1:3100`. The service runs as a dedicated unprivileged account and loads
secrets from outside the repository.

nginx terminates TLS, redirects HTTP requests to HTTPS except for certificate
validation, sets request limits and response headers, and forwards requests to
the fixed loopback upstream. It sets the host to the configured server name and
replaces client-supplied forwarding information. Node trusts forwarding
information only from local nginx. See the
[server configuration](../../ops/nginx/astrotools.conf).

## Consequences

- One language and validation model spans browser, server, and tests.
- Validate the installed configuration with `nginx -t` before any approved
  reload. Application releases and nginx changes require separate operational
  review.
- Direct public exposure of the Next.js port is unsupported.
- A static React/PHP split and Vinext/OpenAI Sites runtime are rejected because
  they add deployment or language boundaries without Release 1 value.

## References

- [Next.js self-hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [Next.js Node.js deployment](https://nextjs.org/docs/app/getting-started/deploying)
- [nginx HTTP proxy module](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)

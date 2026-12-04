---
title: "Trusted HTTPS for Local DDEV Projects With Let's Encrypt and DNS-01"
pubDate: 2026-12-15
summary: If you own a domain, the DDEV router can get real Let's Encrypt certificates for your local projects, so every browser, runtime and container trusts them without mkcert.
author: Kristof Torfs
featureImage:
  src: /img/blog/2026/12/banner-letsencrypt-dns01.svg
  srcDark: /img/blog/2026/12/banner-letsencrypt-dns01-dark.svg
  alt: "Let's Encrypt, Locally"
categories:
  - Guides
  - Community
---

We wanted every DDEV site on our team to have a certificate that everything trusts out of the box. Browsers were never the hard part. The trouble was `curl`, PHP, Node.js, Java and Python, each with its own trust store, on the host and in containers. With mkcert, that means installing and maintaining a local CA on every machine, in every runtime, for every teammate. A real Let's Encrypt certificate needs none of that.

_This post is based on Kristof's setup, which he first described in [a DDEV issue](https://github.com/ddev/ddev/issues/9156#issuecomment-7046843286). The DDEV maintainers reproduced it and wrote it up with him._

## Why DNS-01

DDEV already supports Let's Encrypt with `use_letsencrypt`, but that is meant for [hosting](https://docs.ddev.com/en/stable/users/topics/hosting/) on a server that the internet can reach. It uses the TLS-ALPN challenge, and Let's Encrypt can't reach a router that only listens on `127.0.0.1`.

The DNS-01 challenge doesn't need to reach your machine at all. Traefik, which runs in DDEV's router, proves that you control the domain by creating a TXT record through your DNS provider's API. All it needs is a domain you own, with DNS at a provider that Traefik [supports](https://doc.traefik.io/traefik/https/acme/#providers). Ours is on Cloudflare, and the examples use `ddev.example.com` as DDEV's top-level domain.

Everything below is global configuration in `~/.ddev`. Nothing changes in your projects, and you need DDEV v1.26.0 or later for Mailpit to work with this setup.

## 1. A public wildcard to localhost

Add two DNS records that point the subdomain and everything under it to `127.0.0.1`. In Cloudflare, set both to **DNS only** (the grey cloud), because Cloudflare's proxy can't forward to `127.0.0.1`.

| Type | Name                 | Content     |
| ---- | -------------------- | ----------- |
| A    | `ddev.example.com`   | `127.0.0.1` |
| A    | `*.ddev.example.com` | `127.0.0.1` |

Because the names resolve publicly, DDEV doesn't need to touch `/etc/hosts`, and every developer on the team can use the same top-level domain. Each one reaches their own machine.

## 2. Give the router a DNS API token

Create a Cloudflare API token from the "Edit zone DNS" template, limited to your one zone. There's no need for the global API key. Put it in `~/.ddev/router-compose.cloudflare.yaml`, and make the file readable only by you with `chmod 600`:

```yaml
services:
  ddev-router:
    environment:
      - CF_DNS_API_TOKEN=<token>
```

The filename has to start with `router-compose.` for DDEV to merge it into the router's configuration. Other providers use other variable names, listed in [Traefik's provider table](https://doc.traefik.io/traefik/https/acme/#providers).

## 3. Switch the resolver to a DNS challenge

With `use_letsencrypt`, the DDEV router defines a certificate resolver named `acme-tlsChallenge` and uses it on every project router. Keep the name and replace the challenge in `~/.ddev/traefik/static_config.cloudflare.yaml`:

```yaml
certificatesResolvers:
  acme-tlsChallenge:
    acme:
      tlsChallenge: null
      dnsChallenge:
        provider: cloudflare
        resolvers:
          - "1.1.1.1:53"
          - "1.0.0.1:53"
```

DDEV merges `static_config.*.yaml` files into its own static configuration and keeps the keys it already has, so `tlsChallenge: null` is needed to remove the TLS challenge. The `resolvers` make Traefik check for the TXT record on public DNS rather than through your local resolver.

## 4. Global configuration

```bash
ddev config global --use-letsencrypt --project-tld=ddev.example.com --router-bind-all-interfaces=false
ddev poweroff
ddev start
```

`router_bind_all_interfaces: false` is the default, and keeps the router listening on `127.0.0.1` only. You don't need `letsencrypt_email`; Let's Encrypt no longer sends expiry email, and issued our certificates with an empty address. `ddev poweroff` is needed because `ddev restart` doesn't recreate the router.

The first start of each new hostname takes 10–20 seconds longer while Traefik gets the certificate. Until then, Traefik serves its own default certificate, so an early `curl` fails verification. After that, `curl` trusts the site with no `-k`:

```text
$ curl -sv -o /dev/null https://d11.ddev.example.com/ 2>&1 | grep -E "issuer|verify"
*   issuer: C=US; O=Let's Encrypt; CN=YR2
* OpenSSL verify result: 0
```

Mailpit at `https://d11.ddev.example.com:8026/` gets a trusted certificate as well. Traefik renews the certificates on its own.

## Optional: one wildcard certificate

As set up so far, every project hostname gets its own certificate. That has two side effects. Every hostname is published in the [Certificate Transparency](https://certificate.transparency.dev/) logs, so anyone can look up your project names on [crt.sh](https://crt.sh/). Many projects or many machines can also reach the Let's Encrypt [limit](https://letsencrypt.org/docs/rate-limits/) of 50 certificates per registered domain per week.

A wildcard certificate avoids both. Traefik requests one for a router that names the domains, which you can add in `~/.ddev/traefik/custom-global-config/wildcard-cert.yaml`:

```yaml
http:
  routers:
    wildcard-ddev-example-com:
      rule: Host(`ddev.example.com`)
      entryPoints:
        - http-443
      service: ping@internal
      tls:
        certResolver: acme-tlsChallenge
        domains:
          - main: "*.ddev.example.com"
            sans:
              - ddev.example.com
```

Traefik got the wildcard within seconds of the next `ddev start`. It only requests a certificate for a hostname that no stored certificate covers, so projects started after that are served the wildcard and get no certificate of their own. Certificates issued before the wildcard stay in Traefik's `acme.json` and keep being renewed.

## What doesn't work

- A wildcard covers one label. `*.ddev.example.com` doesn't cover `pgadmin.myproject.ddev.example.com`, which gets its own certificate.
- Wildcard `additional_hostnames`, such as `*.foo`, don't work with `use_letsencrypt`. DDEV switches their router rule from `HostRegexp()` to `Host()`, and Traefik then asks Let's Encrypt for a certificate for the regular expression, which it refuses.
- `additional_fqdns` outside your domain can't get a certificate this way.
- Getting and renewing certificates needs internet access. Once a certificate is stored, sites work offline as long as their names resolve.
- Some routers and DNS servers, Fritz!Box among them, block public names that resolve to `127.0.0.1`. This affects `ddev.site` too, and [our Fritz!Box post](fritzbox-routers-and-ddev.md) has the fixes.
- Each machine must create its own key. Don't copy `acme.json` or a certificate key between machines. Let's Encrypt revokes certificates whose key has been distributed.
- Traefik keeps serving the stored certificates after you turn `use_letsencrypt` off. That does no harm, but it can be confusing when you debug certificates later.

mkcert can stay installed. Nothing uses its CA any more for these sites.

The steps are also in the DDEV docs, under [Custom TLS Certificates](https://docs.ddev.com/en/stable/users/extend/custom-tls-certificates/). If you try this with another DNS provider or on Linux, Windows or WSL2, tell us how it went in [Discord](/s/discord) or on [the issue](https://github.com/ddev/ddev/issues/9163).

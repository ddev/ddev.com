---
title: "What's New in DDEV for TYPO3 Folks: January 2027"
pubDate: 2027-01-15
summary: "An update for TYPO3 developers: three new ways to pull a production database and fileadmin into DDEV, a TYPO3 14 quickstart, a workaround for extension repositories with a `.Build/public` docroot on Apache, the PHP and nginx security news, DDEV v1.25.5 and v1.25.6, the DDEV GUI and new defaults coming in v1.26.0, the annual planning meeting, and why sponsorship matters."
author: Randy Fay
featureImage:
  src: /img/blog/2027/01/typo3-ddev-january-2027-roundup.png
  alt: "TYPO3 and DDEV logos in falling snow on a dark blue background, with the title What's New in DDEV for TYPO3 Folks, January 2027"
categories:
  - Announcements
  - Community
---

<!-- textlint-disable no-todo,terminology -->

:::warning[TODO before submission (delete this box)]

Drafted December 2, 2026. Add items as they come up, and check these before sending it to news.typo3.com:

- [ ] Extension developers on Apache: has [ddev/ddev#9170](https://github.com/ddev/ddev/issues/9170) been fixed, and in which release? Update or drop the workaround.
- [ ] v1.26.0: if it's released, turn "Coming in v1.26.0" into a release section with a link to the release post, and check the defaults against what shipped ([ddev/ddev#8846](https://github.com/ddev/ddev/issues/8846)).
- [ ] DDEV GUI: is it still experimental, and is there a docs page or blog post to link to?
- [ ] Annual review and planning meeting: fill in the date and times, and link the agenda discussion.
- [ ] Sponsorship: update the monthly figure, the percentage, and the agency count.
- [ ] Ten years of DDEV: add the anniversary plans once they're announced.
- [ ] New DDEV releases or security advisories in December and January.
- [ ] New TYPO3-related add-ons, posts, and talks since December 2: check the [November/December newsletter](https://github.com/ddev/ddev.com/pull/793), the [add-on registry](https://addons.ddev.com/), t3forum, news.typo3.com, TYPO3 Slack, and the DDEV Discord.
- [ ] Updates to the tools covered here: Snapshot (0.9.0 beta when drafted), ddev-typo3-deployer-pull (v3.0.1), ddev-sql-sync, and t3wtk-quickstart-shell.
- [ ] TODO: add more items here as they come up.

:::

<!-- textlint-enable no-todo,terminology -->

Here's the January TYPO3-with-DDEV news. In October the theme was databases inside DDEV: snapshots, seeds, and a database per branch. This quarter, the TYPO3 community built tools for the step before that, getting a copy of the production database and `fileadmin` onto your machine.

## Table of Contents

## Extension Developers on Apache: `.Build/public` Returns 403 in v1.25.6

If you develop a TYPO3 extension and your repository has a DDEV config with `docroot: .Build/public` (or `.build/public`) and `webserver_type: apache-fpm`, DDEV v1.25.6 answers every request with a 403. That's the layout the [TYPO3 testing tutorial](https://docs.typo3.org/m/typo3/reference-coreapi/main/en-us/Testing/Tutorial/Enetcache.html) describes, and extensions such as bootstrap_package, news, powermail, and the TYPO3 blog extension use it.

The cause is a security change in v1.25.6: Apache now denies hidden directories, and its `<DirectoryMatch>` is checked against the path on disk, `/var/www/html/.Build/public/`, so it matches `.Build`. nginx matches only the URL, so `nginx-fpm` isn't affected. Thanks to Marcus Schwemer for [reporting it in ddev/ddev#9170](https://github.com/ddev/ddev/issues/9170), where you can follow the fix.

Until then, the quickest workaround is to switch your own checkout to nginx without changing the configuration your team shares. `.ddev/config.local.yaml` is ignored by Git:

```yaml
# .ddev/config.local.yaml
webserver_type: nginx-fpm
```

Then run `ddev restart`. If you need Apache, remove the `#ddev-generated` line from `.ddev/apache/apache-site.conf` and add your build directory to the exception in the `DirectoryMatch` line, for example `<DirectoryMatch "/\.(?!well-known(?:/|$)|thumbs(?:/|$)|[Bb]uild(?:/|$))">`. Put the `#ddev-generated` line back once a DDEV release fixes it, so DDEV can update the file again.

## Three Ways to Pull Production Data into DDEV

DDEV's [`ddev pull`](https://docs.ddev.com/en/stable/users/providers/) has long had providers for hosting platforms, but most TYPO3 sites are on servers you reach over SSH, and teams wrote their own scripts. Three new tools package that work.

### Snapshot, a TYPO3 extension from yellow-twins

[Snapshot](https://github.com/yellow-twins/snapshot) is a TYPO3 extension, installed with `require-dev`, that pulls the database and `fileadmin` from any environment you configure in `.snapshot.yaml`. It exports the database with `typo3 database:export` on the server, copies files with rsync, and anonymizes frontend and backend users, including password hashes, by default. For when you have backend access but no SSH, it also has a backend module, off unless you turn it on with environment variables, and protected by an IP allowlist, required MFA, and single-use download tokens.

It ships a DDEV add-on with three commands:

```bash
ddev add-on get yellow-twins/snapshot
ddev snapshot-doctor --from=stage   # checks tools, SSH, and database access
ddev snapshot-pull --from=live
```

Snapshot is in public beta (0.9.0) and targets TYPO3 13.4 and 14. Despite the name, it's unrelated to `ddev snapshot`, and the two fit together: pull with Snapshot, then `ddev snapshot --name=seed` keeps that database as the [seed](https://ddev.com/blog/ddev-snapshots/) for the rest of your team.

### ddev-typo3-deployer-pull, from Eric Harrer

If you deploy with [Deployer](https://deployer.org/), Eric Harrer's [ddev-typo3-deployer-pull](https://github.com/ErHaWeb/ddev-typo3-deployer-pull) adds a `typo3-deployer` provider:

```bash
ddev add-on get ErHaWeb/ddev-typo3-deployer-pull
ddev pull typo3-deployer
```

It reads your hosts from a `.hosts.yml` inventory, the same one your `deploy.php` imports, and exports the database with TYPO3 Console in the deployed release, so no database credentials are stored in the project. `--skip-db`, `--skip-files`, and `--environment` choose what to pull and from where. It replaces your local database and doesn't anonymize anything, so take a `ddev snapshot` first and only pull data you're allowed to have locally.

Eric explains it in [Syncing a TYPO3 Database and Uploads with DDEV](https://www.eric-harrer.de/en/news/syncing-a-typo3-database-and-uploads-with-ddev), and in German on [t3forum](https://t3forum.net/d/1174-ddev-add-on-typo3-datenbank-und-upload-verzeichnisse-vom-server-synchronisieren), where he asks for test reports from Windows and Linux.

### ddev-sql-sync, for any server you can SSH into

Ajith Thampi Joseph's [ddev-sql-sync](https://github.com/atj4me/ddev-sql-sync) isn't TYPO3-specific: it brings the shape of `drush sql-sync @prod @self` to any MySQL or MariaDB server, with named aliases in one file and preflight checks with `--dry-run`. A TYPO3 project uses its generic `php` platform, so give the alias a `database:` block or a `dump:` command such as `vendor/bin/typo3 database:export`, and a `sanitize:` SQL file for `be_users` and `fe_users`. [SQL Sync for DDEV](https://ddev.com/blog/sql-sync-ddev-addon/) has the details.

All three need SSH access to the server. With DDEV v1.25.5 or later, `ddev config global --ssh-agent-upstream=host` lets the containers use the SSH agent you already run (the macOS agent, 1Password, Secretive, or a YubiKey), so there are no key files to add with `ddev auth ssh`.

## A TYPO3 14 Quickstart from Connetation

Connetation's [t3wtk-quickstart-shell](https://github.com/connetation/t3wtk-quickstart-shell) is a TYPO3 14 project template built on their TYPO3 Web Toolkit packages. Clone it and run one command:

```bash
git clone https://github.com/connetation/t3wtk-quickstart-shell.git my-project
cd my-project
ddev setup-project
```

`ddev setup-project` asks for the project name, admin account, and languages, runs `composer install` and `typo3 setup`, copies the sitepackage into `packages/` for you to change, builds its CSS, and starts a fresh Git history. The template also has `ddev make-element` to scaffold content elements, `ddev pull-db` and `ddev pull-config` for a deployed site, and a Deployer and GitLab CI setup. There's a [live demo](https://demosite.connetation.at) of the result.

## PHP2Shell, nginx2root, and the Security Releases

October and November were busy for security:

- **PHP2Shell.** On October 21, PHP fixed two critical vulnerabilities that let a single request run code on any server running PHP. [DDEV v1.25.5](https://ddev.com/blog/release-v1-25-5/) shipped the fixed PHP five days later, for every version from 5.6 to 8.5, thanks to Ondřej Surý's packages. Local projects weren't reachable from the internet, but projects shared with `ddev share` were, and so were your production servers. [PHP2Shell: What DDEV Users Need to Know](https://ddev.com/blog/php2shell-what-ddev-users-need-to-know/) has the details.
- **PHP's November 19 releases** fixed 17 more advisories, and [DDEV v1.25.6](https://ddev.com/blog/release-v1-25-6/) ships them along with PHP 8.6.0.
- **nginx2root** doesn't put normal DDEV use at risk, because DDEV's nginx doesn't use the vulnerable features and Traefik sits in front of it. [Is DDEV Affected by nginx2root?](https://ddev.com/blog/ddev-and-nginx2root/) says what to check if you've customized nginx.
- **nginx now denies what `.htaccess` denies on Apache.** In v1.25.6, PHP files in directories DDEV's nginx config denies, such as `vendor/` in a TYPO3 project, no longer run, thanks to [@Atesca](https://github.com/Atesca). This is the same change that caused the `.Build` problem above on Apache.

The PHP2Shell week showed how much PHP depends on a few people. Ondřej Surý packages PHP for most of the PHP world in his free time, and The PHP Foundation has one staff member and 14 mostly part-time contractors. The [October newsletter](https://ddev.com/blog/ddev-october-2026-newsletter/#standing-on-the-shoulders-of-giants) has their stories and how to support them.

## What Else Is New in v1.25.5 and v1.25.6

- `ddev` with no arguments opens a rebuilt TUI that shows each project's database addresses, snapshots, ports, and add-ons with updates, and opens the project in PhpStorm with `p`.
- Interactive `ddev config` is a form that shows what DDEV detected, so you can change the PHP version, database, or web server before saving.
- `ddev restart -s redis` recreates only the services you name, which is quicker when you're working on a Solr or Redis configuration.
- `ddev share` prints a QR code for the tunnel URL, and `ddev launch --qr` prints one for the project, so you can open a TYPO3 site on your phone.
- `ddev import-db` and `ddev export-db` handle zstd, and `ddev export-db -f db.sql.zst` picks the format from the extension.
- Global hooks in `~/.ddev/global_config.yaml` run for every project, and `pre-delete` and `post-delete` hooks are new, thanks to [@wazum](https://github.com/wazum).
- Each project now has its own Composer, npm, and Yarn caches and shell history, so the first `composer install` after upgrading downloads everything again.
- PHP 8.6.0 is available with `ddev config --php-version=8.6`. In v1.25.6, Xdebug, APCu, Redis, and a few other extensions aren't built for it yet.

## Coming in v1.26.0

<!-- textlint-disable no-todo,terminology -->

TODO: update this section if v1.26.0 is out by the time this is submitted.

<!-- textlint-enable no-todo,terminology -->

The next release is planned as v1.26.0, and it's already taking shape in DDEV's `main` branch:

- **A DDEV GUI.** The experimental `ddev gui` opens a desktop app for macOS, Linux, and Windows, including DDEV in WSL2, with a tray menu and notifications when a job finishes. `ddev gui --browser` opens the same interface in a browser. It does what `ddev tui` does: start, stop, restart, and delete projects, open the site and Mailpit, follow logs, manage add-ons and snapshots, and turn Xdebug and XHGui on and off. To try it now, `ddev utility download-ddev --head` downloads the latest `main` build, with the app, into `~/tmp/ddev-download-ddev/` without touching your installed DDEV.
- **PHP 8.6 with the usual extensions,** including Xdebug, XHProf, APCu, and Redis.
- **New defaults.** The plan in [ddev/ddev#8846](https://github.com/ddev/ddev/issues/8846) is PHP 8.5 for new projects, a newer Node.js, and `omit_project_name_by_default: true`, so a new `.ddev/config.yaml` takes the project name from its directory. PHP 8.2 is planned to leave the base web image, so a TYPO3 13 project on PHP 8.2 would get it installed when DDEV builds its web image, the way PHP 8.1 and older are now. Existing projects keep the `php_version` in their `.ddev/config.yaml`.
- **TYPO3's current `fileadmin/` headers on nginx.** The TYPO3 nginx template now sends the same Content-Security-Policy headers as TYPO3's own `fileadmin/.htaccess`, including a separate policy for SVG files and `sandbox` ([ddev/ddev#9168](https://github.com/ddev/ddev/pull/9168)), so `nginx-fpm` and `apache-fpm` behave alike.

## Catching Up

- [Advanced coder.ddev.com Techniques](https://ddev.com/blog/coder-ddev-com-contributor-training/) is the recording of the November 11 contributor training, on the `freeform` template, the Coder CLI and SSH, and running Claude Code in an isolated cloud workspace. [TYPO3 on coder.ddev.com](https://ddev.com/blog/typo3-coder-ddev-com/) shows the TYPO3 side.
- [Giving an AI Agent Its Own Linux User (Without Breaking DDEV)](https://ddev.com/blog/giving-an-ai-agent-its-own-linux-user/) by Steffen Maechtel runs a coding agent as a separate user on WSL2, sharing one DDEV setup.
- [ddev-php-debugger](https://github.com/agence-adeliom/ddev-php-debugger) by Adeliom replaces Xdebug with php-debugger, a step-debugging-only fork that costs much less when it's loaded but not in use, so a TYPO3 backend isn't slowed down between debugging sessions. `ddev xdebug on` works as before. It needs PHP 8.2 or later: `ddev add-on get agence-adeliom/ddev-php-debugger`.
- [Video Uploads in DDEV](https://ddev.com/blog/video-uploads-ffmpeg-ddev/) adds FFmpeg to the web container, raises PHP's upload limits, and transcodes in a background worker, which applies to a TYPO3 site that accepts video.
- DDEV turns ten in February: the [first commit](https://github.com/ddev/ddev/commit/c8f946d4fa72996c19e9d1a796f66549699e4c8f) is dated February 3, 2017. Send us your stories, and tell us about the oldest TYPO3 project you still run in DDEV.

<!-- textlint-disable no-todo,terminology -->

- TODO: add other news from December and January here.

<!-- textlint-enable no-todo,terminology -->

## Join the Annual Review and Planning Meeting

Each year the DDEV advisory group looks back at the year and decides what to work on next, and the meeting is open to everyone. This year's runs for two hours, on **REPLACE_ME date, at REPLACE_ME US Mountain / REPLACE_ME CET**, on [Zoom](https://us02web.zoom.us/j/7315692237?pwd=RHR6NUkwb0g5WXIzS2NOcXRucCthZz09). If TYPO3 work needs something from DDEV in 2027, this is the place to say so. The agenda will be in [GitHub Discussions](https://github.com/orgs/ddev/discussions), where you can add to it ahead of time.

## Why Your DDEV Sponsorship Matters

DDEV is maintained by two people, Stas Zhuk and me, working on it every day, and that is only possible because of sponsorship. Two security releases in four weeks, a diagnosis of the `.Build` problem above on the day it was reported, and quick answers in Discord all come from that time. DDEV and its trademark belong to the community-governed DDEV Foundation, with TYPO3's Benni Mack on its [Board of Directors](https://ddev.com/blog/board-of-directors-established/), so the money goes to the project, not to a company.

As of early December, sponsorship is about $10,363/month, 86.4% of our $12,000/month goal. The gap is about $1,640 a month, so 17 agencies at the $100 Featured tier would close it.

That's our ask to TYPO3 agencies. If your team runs DDEV on every project and your company isn't a sponsor yet, please take this to whoever owns the budget. At $100/month, your logo goes in the [DDEV README](https://github.com/ddev/ddev#featured-sponsors) and on ddev.com, your whole team gets [coder.ddev.com](https://coder.ddev.com), and you get a year of [Diffy](https://diffy.website/) Pro. At $500/month, DDEV's Tip of the Day thanks you by name in thousands of terminals every day, and your bug reports get priority. Freelancers and individuals can start at $25/month.

Annual payment works too: €1,200 a year counts as the $100 tier. [Sponsor on GitHub or PayPal](https://ddev.com/sponsor), or [contact us](https://ddev.com/contact#sponsorship) to get an invoice your accounting department can pay.

## Tell Us What You're Building

Most of this update came from TYPO3 developers who built something and told us about it, and the 403 above was reported the day after a release. If you're working on something DDEV-related in the TYPO3 world, or have hit a rough edge, find us on the [DDEV Discord](https://ddev.com/s/discord) or any of the other [support channels](https://docs.ddev.com/en/stable/users/support/).

Happy new year, and thanks for nearly a decade of collaboration between DDEV and TYPO3.

---

DDEV is free and open source, and the people and companies who use it pay for its development. There's no company behind it selling licenses. If DDEV is part of how you work, please help underwrite it: individual developers, agencies that use it on client work, and hosting companies whose customers develop with it locally. [Sponsor DDEV](https://ddev.com/sponsor), or [contact us](https://ddev.com/contact#sponsorship) to talk about what fits your organization.

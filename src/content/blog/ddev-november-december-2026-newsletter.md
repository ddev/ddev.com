---
title: "DDEV November/December 2026: Thank You, NEDCamp! v1.25.6 with PHP 8.6.0, a DDEV GUI on the Way, Ten Years of DDEV"
pubDate: 2026-12-07
summary: "November/December 2026 DDEV Newsletter: thanks to New England Drupal Camp for a $1,781 donation, DDEV v1.25.6 with PHP 8.6.0 and a form for `ddev config`, quickstarts for Laravel Go and Laravel Rust, a DDEV GUI and new defaults coming in v1.26.0, Apple Container and Kiri support, ten years of DDEV in February, new add-ons for TYPO3 sync, SQL sync, and php-debugger, and tutorials and talks from around the web."
author: Randy Fay
featureImage:
  src: "/img/blog/2026/12/nedcamp-check.jpg"
  alt: "Two people on stage at New England Drupal Camp holding a large ceremonial check for $1,781 made out to the DDEV Foundation, dated November 14, 2026, with the memo Keep up the great work!"
categories:
  - Newsletters
---

Thank you, [New England Drupal Camp↗](https://nedcamp.org/)! NEDCamp presented the DDEV Foundation with a $1,781 donation at the camp on November 14, the check in the photo above, and is now a featured sponsor. NEDCamp [announced it on LinkedIn↗](https://www.linkedin.com/posts/nedcamp2026-nedcamp-ddev-share-7529310180203712514-SxUY/), thanking its sponsors, attendees, and volunteers for making it possible and encouraging others to support DDEV too.

What happened around DDEV in November and early December:

- [Releases](#releases)
- [Laravel Go and Rust Quickstarts](#laravel-go-and-rust-quickstarts)
- [Coming Docker Providers: Apple Container and Kiri](#coming-docker-providers-apple-container-and-kiri)
- [Coming in v1.26.0: a DDEV GUI and New Defaults](#coming-in-v1260-a-ddev-gui-and-new-defaults)
- [Ten Years of DDEV](#ten-years-of-ddev)
- [Add-on Alley](#add-on-alley)
- [Shout-outs](#shout-outs)
- [Reading List](#reading-list)
- [Watch Party](#watch-party)
- [Governance](#governance)
- [Sponsorship](#sponsorship)
- [That's a Wrap](#thats-a-wrap)

## Releases

- [DDEV v1.25.6](release-v1-25-6.md) (November 20): PHP 8.6.0 and the PHP security releases of November 19, a form for interactive `ddev config`, new tables in `ddev list` and `ddev describe`, cache volumes for each project, and nginx deny rules that match what each CMS's `.htaccess` denies on Apache.
- [Is DDEV Affected by nginx2root?](ddev-and-nginx2root.md): normal DDEV use isn't at risk, and the post says what to check if you've customized nginx or exposed DDEV to a network.

## Laravel Go and Rust Quickstarts

The DDEV docs now have quickstarts for the first betas of [Laravel Go↗](https://docs.ddev.com/en/stable/users/quickstart/#laravel-go-generic) and [Laravel Rust↗](https://docs.ddev.com/en/stable/users/quickstart/#laravel-rust-generic). Both work with DDEV v1.25.6 and run `laravel dev` with PostgreSQL and Vite hot reload.

## Coming Docker Providers: Apple Container and Kiri

Two new experimental Docker providers for macOS have support in DDEV's `main` branch, and both will be in the next release:

- [Apple Container↗](https://github.com/apple/container), Apple's own runtime, which runs each container in its own lightweight VM. DDEV reaches it through [socktainer↗](https://github.com/socktainer/socktainer), which serves a Docker-compatible API. It needs macOS 26 or later on Apple silicon, and support is incomplete, since Apple Container never set out to be Docker-compatible. It landed in [ddev/ddev#8656↗](https://github.com/ddev/ddev/pull/8656).
- [Kiri↗](https://github.com/libracoder/kiri), a new free runtime that serves the Docker API and runs containers in one small Linux VM. Kiri 0.3.0 fixed the problems that kept DDEV projects from starting, so DDEV v1.25.6 already works with it. [ddev/ddev#9167↗](https://github.com/ddev/ddev/pull/9167) makes DDEV detect Kiri as its own provider, so `ddev version` shows `docker-platform kiri`. We've tested it on Apple silicon, not yet on Intel Macs, Linux, or Windows.

Both run in our nightly tests. Setup for each is in [Docker Installation↗](https://docs.ddev.com/en/stable/users/install/docker-installation/), under macOS. To try Apple Container now, or Kiri with the new detection, install a build of `main` with `ddev utility download-ddev --head` or one of the other ways in [Testing Latest Commits on HEAD↗](https://docs.ddev.com/en/stable/developers/building-contributing/#testing-latest-commits-on-head), and keep your current provider for day-to-day work. Tell us what you find in [Discord↗](/s/discord) or the [issue queue↗](https://github.com/ddev/ddev/issues).

## Coming in v1.26.0: a DDEV GUI and New Defaults

The next major release is v1.26.0. Here's some of what's planned, and some of it is already in `main`, where you can [try it now↗](https://docs.ddev.com/en/stable/developers/building-contributing/#testing-latest-commits-on-head):

- A DDEV GUI. `ddev gui` will open an experimental app for macOS, Windows, and Linux that starts, stops, and restarts projects, opens their sites and Mailpit, and shows what each action prints. It keeps a menu in the system tray or the macOS menu bar, and `ddev gui --browser` opens the same interface in a browser tab. The app runs the `ddev` you already have, so the window and your terminal always show the same projects. It's in `main` now. Read [DDEV GUI (Experimental)↗](https://docs.ddev.com/en/latest/users/usage/gui/) to install it and see what it does.
- Apple Container and Kiri, described [above](#coming-docker-providers-apple-container-and-kiri).
- PHP 8.5 becomes the default for new projects, and Node.js 26 the default Node.js version. Existing projects keep the versions in their `.ddev/config.yaml`. Node.js 26 no longer bundles `corepack`, so for projects with `corepack_enable: true`, including new Drupal 10 and 11 projects, DDEV installs it from npm when it builds the web image.
- The global `omit_project_name_by_default` setting becomes `true`, so by default `ddev config` leaves the `name` out of `.ddev/config.yaml` and the project takes its name from its directory.

The full list is in the [v1.26.0 milestone↗](https://github.com/ddev/ddev/milestone/82).

### Thanks to Everyone Who Built a GUI First

People have been building interfaces on top of the DDEV CLI for years, and they helped us understand what users wanted. Thanks to AkibaAT for the [PhpStorm DDEV Integration plugin↗](https://plugins.jetbrains.com/plugin/18813-ddev-integration), Biati Digital for [DDEV Manager for VS Code↗](https://marketplace.visualstudio.com/items?itemName=biati.ddev-manager), Klemens Arro for [DDEVBar↗](https://klemens.ee/ddevbar/), VonLoxx for [DDEV Manager↗](https://github.com/DDEV-Manager/ddev-manager), ChaosKing for [DDEV GUI↗](https://github.com/theChaosCoder/ddev-gui), damms005 for [DevWorkspace Pro↗](https://devworkspacepro.com/), dave-agilepixel for [DDEVUI↗](https://github.com/dave-agilepixel/DDEV-Apple-GUI), shiv122 for [ddev-ui↗](https://github.com/shiv122/ddev-ui), Bison Digital for [DDrovr↗](https://ddrovr.com/), lemachinarbo for [ddev-clim↗](https://github.com/lemachinarbo/ddev-clim), jaayala03 for [Stackyard↗](https://github.com/jaayala03/stackyard), Rupert Germann for [Localhost Manager↗](https://github.com/rupertgermann/localhost-manager), and Rajab Natshah for [Webship Workspace↗](https://natshah.com/blog/webship-workspace-npm-one-workspace-many-connected-spaces).

## Ten Years of DDEV

The first commit in the DDEV repository is dated [February 3, 2017↗](https://github.com/ddev/ddev/commit/c8f946d4fa72996c19e9d1a796f66549699e4c8f), so DDEV turns ten in February. We want to celebrate with the community, and we'd like your ideas for how. Post them in [Discord↗](/s/discord) or [GitHub Discussions↗](https://github.com/orgs/ddev/discussions), and send your DDEV stories along with them: how you started using DDEV, the oldest project you still run with it, or a photo from a camp or meetup.

## Add-on Alley

- [ddev-sql-sync↗](https://github.com/atj4me/ddev-sql-sync) by Ajith Thampi Joseph brings Drush-style `sql-sync` to any server you can reach over SSH, with aliases and sanitizing on by default. Read [SQL Sync for DDEV](sql-sync-ddev-addon.md).
- [ddev-typo3-deployer-pull↗](https://github.com/ErHaWeb/ddev-typo3-deployer-pull) by Eric Harrer adds `ddev pull typo3-deployer`, which copies a TYPO3 database and the `upload_dirs` from a server, with `--skip-db`, `--skip-files`, and `--environment` options. It reads the hosts from your Deployer `.hosts.yml` and exports the database with TYPO3 Console on the server, so no database credentials are stored in the project. It needs DDEV v1.25.0 or later, and Eric has tested it on macOS but not yet on Windows or Linux. Eric explains it in [Syncing a TYPO3 Database and Uploads with DDEV↗](https://www.eric-harrer.de/en/news/syncing-a-typo3-database-and-uploads-with-ddev) and, in German, on [t3forum↗](https://t3forum.net/d/1174-ddev-add-on-typo3-datenbank-und-upload-verzeichnisse-vom-server-synchronisieren), where he asks for test reports.
- [ddev-boa↗](https://github.com/omega8cc/ddev-boa) by Omega8.cc is for Drupal sites hosted on BOA, the Ægir-based hosting stack. `ddev pull boa` copies a site's database and files into a local DDEV project over the site owner's limited shell account, with the SSH key they already use, so there's no API token and nothing to install on the server. There's no `ddev push boa`: the add-on never writes to the live site, by design.
- [ddev-php-debugger↗](https://github.com/agence-adeliom/ddev-php-debugger) by Adeliom replaces Xdebug with php-debugger, a step-debug-only fork with much less overhead when it's loaded but not in use. `ddev xdebug on` works as before. It needs PHP 8.2 or later: `ddev add-on get agence-adeliom/ddev-php-debugger`.

## Shout-outs

- [Steffen Maechtel↗](https://github.com/steffenmaechtel) fixed custom commands losing their group-write bit and ACLs in v1.25.6, and wrote [Giving an AI Agent Its Own Linux User (Without Breaking DDEV)](giving-an-ai-agent-its-own-linux-user.md) about running a coding agent as its own user on WSL2.
- [Atesca↗](https://github.com/Atesca) found that PHP files in denied directories could still run, so v1.25.6 now puts the nginx deny rules before the PHP location.

## Reading List

Drupal:

- [Deploying Drupal: a new book on shipping Drupal sites↗](https://www.velir.com/news/2026/11/30/deploying-drupal-a-new-book-on-shipping-drupal-sites): Kevin Quillen of Velir announces his book [Deploying Drupal↗](https://deployingdrupal.com/), out December 15 on Leanpub, Lulu, and Amazon. It starts with DDEV on your machine (chapter 1 is "Deploying DDEV"), where you lint, analyze, test, and build the project, then runs the same checks in GitHub Actions on every pull request, deploys to Acquia, Pantheon, Upsun, or your own server, and smoke-tests production with Playwright. The examples use Drupal 12 and apply to Drupal 10 and 11.
- [Rick and Migraty↗](https://gitlab.com/davidjguru/rick-and-migraty) by David Rodríguez (davidjguru) is a Drupal 11 migration playground that imports Rick and Morty data into custom entities, set up to clone and run with `ddev start`.
- [Beyond Batch and Queue: Temporal integration with Drupal↗](https://www.tag1.com/blog/temporal-integration-with-drupal/) by Károly Négyesi of Tag1 runs the Temporal workflow engine next to Drupal with the `tag1consulting/ddev-temporalio` add-on.

WordPress:

- [Pollora local development environments↗](https://pollora.dev/getting-started/local-environments/): Pollora, a WordPress framework built on Laravel, creates a DDEV project with `pollora new example-app --ddev`.

TYPO3:

- [Syncing a TYPO3 Database and Uploads with DDEV↗](https://www.eric-harrer.de/en/news/syncing-a-typo3-database-and-uploads-with-ddev) by Eric Harrer, covered in [Add-on Alley](#add-on-alley).

Craft CMS:

- [Custom DDEV Commands↗](https://craftquest.io/lessons/custom-ddev-commands) on CraftQuest, by Ryan Irelan, writes a command that opens the Craft control panel, using `DDEV_HOSTNAME` and the `## Description:` header that `ddev help` shows.

Symfony:

- [Local Symfony development in DDEV↗](https://www.id-sign.com/en/advice/local-symfony-development-in-ddev) from iD-SIGN starts a project with `ddev config --project-type=symfony --docroot=public`, with PHP 8.5 and PostgreSQL 18, and covers `ddev console`, Mailpit, Xdebug, snapshots, Vite HMR through `web_extra_exposed_ports`, and Messenger workers through `web_extra_daemons`.

Everything else:

- [Vibe-Code Your Own Local Dev Environment, or Use DDEV? What's the Difference](vibe-code-your-own-or-use-ddev.md): starting nginx, PHP-FPM, and a database is the easy part. What DDEV adds is everything after the first project. Robert Menetray responded with [Building your own dev environment with AI (and why I stick with DDEV)↗](https://menetray.com/en/blog/building-your-own-dev-environment-ai-and-why-i-stick-ddev): setting it up is easy, maintaining it is another story, and he describes his own setup with DDEV and Git worktrees on a home server.
- [Inspecting my local projects on mobile↗](https://thanasispsarros.com/nerd-snipes/inspecting-my-local-projects-on-mobile) by Thanasis Psarros adds a `ddev lan` host command to test DDEV sites and Vite dev servers from a phone on the same network, on Windows with WSL2.

Docker providers:

- Kiri's own [Kiri vs Colima↗](https://runkiri.com/blog/posts/kiri-vs-colima/) and [Docker Desktop alternatives compared↗](https://runkiri.com/blog/posts/docker-desktop-alternatives-compared/) compare it with OrbStack, Colima, Podman, Rancher Desktop, and Docker Desktop, using Kiri's benchmarks, not DDEV's. Our nightly numbers for each provider are in [Docker Provider Performance, 2026](docker-performance.md).

## Watch Party

- [Advanced coder.ddev.com Techniques](coder-ddev-com-contributor-training.md): the November 11 contributor training on Drupal issue workspaces, the `freeform` template, the Coder CLI and SSH, and running Claude Code in an isolated cloud workspace. Recording and slides are in the post.
- [First Look at MCP Server in Drupal CMS↗](https://www.youtube.com/watch?v=0UV0S286UAw&t=317s) from WebWash is a live stream that sets up the MCP Server module on a local DDEV site, which skips the OAuth setup a remote site needs. Claude Code then connects to the site through Drush, creates a content type with fields and test content, and builds pages in Drupal Canvas.

---

## Governance

- Join us for the most important DDEV advisory group meeting, open to everybody, **January 13, 2027, 9:00–11:00 AM US Mountain / 11:00 AM–1:00 PM US Eastern / 17:00–19:00 CET**, an hour later than usual. It's our annual two-hour meeting, where we review 2026 and talk through plans for 2027.
  [Add to Google Calendar](https://calendar.google.com/calendar/render?action=TEMPLATE&text=DDEV%20Annual%20Review%20and%20Planning%3A%20Board%20and%20Advisory%20Group&dates=20270113T160000Z/20270113T180000Z&details=DDEV%20Annual%20Review%20and%20Planning%3A%20Board%20and%20Advisory%20Group%0ALink%3A%20https%3A%2F%2Fus02web.zoom.us%2Fj%2F7315692237%3Fpwd%3DRHR6NUkwb0g5WXIzS2NOcXRucCthZz09%0AMeeting%20ID%3A%20731%20569%202237%0APasscode%3A%2012345&location=Online&trp=true) • See the [agenda](https://github.com/orgs/ddev/discussions/9294). We love to hear from our community!

---

## Sponsorship

We so appreciate all of you supporting the project!

**October 2026**: ~$10,239/month (85.3% of goal)

**December 2026**: ~$10,368/month (86.4% of goal)

If DDEV has helped your team, consider sponsoring. → [Become a sponsor↗](/sponsor)

[Contact us](/contact) to discuss sponsorship options that work for your organization.

---

## That's a Wrap

Built an add-on, written a post, given a talk, or made a tool on top of DDEV? Tell us in [Discord↗](/s/discord) and it may show up in the next newsletter.

- [Blog↗](https://ddev.com/blog/)
- [LinkedIn↗](https://www.linkedin.com/company/ddev-foundation)
- [Mastodon↗](https://fosstodon.org/@ddev)
- [Bluesky↗](https://bsky.app/profile/ddev.bsky.social)
- [Discord↗](/s/discord)

Compiled and edited with assistance from Claude Code.

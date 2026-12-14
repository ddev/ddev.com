---
title: "What's New and What's Coming in the DDEV Plugin for PhpStorm and IntelliJ IDEA"
pubDate: 2026-12-14
summary: The DDEV Integration plugin for JetBrains IDEs now runs interpreters through ddev exec, supports IDE versions 2025.1 through 2026.3, and has service and database terminals, with a project tool window, snapshots, ddev share, and WordPress support in review.
author: Akiba
featureImage:
  src: /img/blog/2026/12/ddev-intellij-plugin-improvements.svg
  alt: Illustration of a JetBrains-style IDE window with a DDEV Projects tool window listing running projects, a DDEV config.yaml in the editor, a DDEV PHP interpreter badge, and a DDEV web terminal running drush status
categories:
  - Announcements
---

:::note[From the editor]
When Akiba ([@AkibaAT](https://github.com/AkibaAT)) started sending pull requests to the [DDEV Integration plugin](https://plugins.jetbrains.com/plugin/18813-ddev-integration) in 2024, the plugin was already part of many PhpStorm users' daily work, and it needed someone to keep it current with every JetBrains release. Akiba took that on, moved the plugin into the [DDEV organization](https://github.com/ddev/ddev-intellij-plugin) on GitHub and on the JetBrains Marketplace, and has been maintaining it ever since.

What stands out to me is how far ahead of JetBrains Akiba works. Support for each new IDE version shows up while it is still in EAP, deprecated APIs get replaced before JetBrains removes them, and the plugin now ships separate builds so that people on older IDEs keep getting fixes. When users report problems, fixes arrive fast: when PHP quality tools broke in 1.3.0 on December 10, the fix was released less than three hours after the report.

And now there is a big wave of new features on the way. Here is Akiba to explain what's changed and what's coming.

— Randy Fay
:::

The DDEV Integration plugin connects PhpStorm, IntelliJ IDEA Ultimate, and the other JetBrains IDEs to your DDEV projects. It configures the PHP and Node.js interpreters, the database connection, and a DDEV terminal for you, and lets you run DDEV actions from the IDE. This post covers what changed in the last few releases, what is merged for the next one, and the larger set of features that is in review now.

## Keeping Up With JetBrains

JetBrains ships three IDE releases a year, and each one deprecates or changes APIs that plugins depend on. If a plugin falls behind, users who upgrade their IDE lose it, and that has happened to this plugin in the past.

- [1.2.9](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.2.9) added support for 2026.2 and moved the build to Gradle 9 and a current IntelliJ Platform Gradle plugin.
- [1.2.10](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.2.10) added 2026.3, fixed the DDEV terminal after JetBrains changed the `PtyProcessTtyConnector` constructor, and replaced deprecated APIs that are scheduled for removal.
- 1.2.10 also extended support down to 2025.1. The plugin is now published as two builds, one for 2025.1 through 2025.3 and one for 2026.1 through 2026.3, so users who have not upgraded their IDE receive updates again.

Every pull request now runs the test suite on Linux, macOS, and Windows against both build variants. Since [#579](https://github.com/ddev/ddev-intellij-plugin/pull/579), the tests also fail when the IDE logs an exception on a background thread, which JUnit had been reporting as a pass, and prereleases are only published after the tests pass.

## Interpreters Run Through `ddev exec` (1.3.0)

The biggest change in [1.3.0](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.3.0) is how the PHP and Node.js remote interpreters reach your containers. They used to be configured as Docker Compose interpreters pointed at DDEV's generated compose file, which meant the plugin needed the IDE's Docker plugin, and the IDE ran your own `docker compose` binary against a file that is internal to DDEV ([#555](https://github.com/ddev/ddev-intellij-plugin/issues/555)).

Now the interpreters run through `ddev exec`, the same way you would run a command yourself. The Docker plugin is no longer required, and the startup check for Docker is gone, since DDEV already knows whether it can reach Docker. Composer uses the DDEV PHP interpreter too, so the separate DDEV Composer executor from earlier versions was removed.

Other fixes in 1.3.0:

- The DDEV terminal starts through the IDE's terminal plugin on 2026.x, including for WSL projects. This fixed a `ClassCastException` in PhpStorm 2026.3 with WSL2 ([#548](https://github.com/ddev/ddev-intellij-plugin/issues/548)).
- The database data source keeps the settings you changed across DDEV restarts, is only configured while the project is running, and refreshes its schema when its configuration changes. That last fix was the first contribution from [@FluffyDiscord](https://github.com/FluffyDiscord).

[1.3.1](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.3.1) followed two days later. PHP quality tools failed with `File name too long` on the new interpreter ([#576](https://github.com/ddev/ddev-intellij-plugin/issues/576)), and the PHP server configuration was skipped for projects whose primary URL has no hostname ([#496](https://github.com/ddev/ddev-intellij-plugin/issues/496)).

## Fewer IDE Error Popups

If a DDEV command failed, for example because Docker was not running, the plugin used to raise an IDE error on every status poll, and you saw the red error icon in the corner over and over. Since 1.2.10, a failing DDEV command shows one notification with the error DDEV reported. Failed update checks and binary lookups are logged as warnings, and the plugin no longer refreshes the virtual file system on every poll.

## Merged for the Next Release

These changes are on `main` and will go out in the next release.

- **`ddev` from your `PATH`.** The plugin finds `ddev` on your `PATH` instead of saving the detected path into `.idea/DdevIntegration.xml`, which used to end up in shared project settings. A custom binary path is now a local override in `workspace.xml`. If you set a custom path that is not on your `PATH`, enter it again under **Settings → Tools → DDEV Integration** after upgrading.
- **The DDEV interpreter is selected on first setup.** When you install the plugin into a project that already has a local PHP interpreter, the DDEV interpreter and DDEV Composer are now selected, instead of you having to delete `.idea` or pick them by hand ([#442](https://github.com/ddev/ddev-intellij-plugin/issues/442)). Interpreters you chose yourself are left alone.
- **Service and database terminals.** Next to the DDEV web terminal, you can open a `mysql` or `psql` terminal, or `ddev ssh -s <service>` into any other service, from the IDE. This closes a request from 2022 ([#28](https://github.com/ddev/ddev-intellij-plugin/issues/28)).
- **Container commands in the IDE terminal.** You can list commands such as `wp`, `drush`, or `vendor/bin/*`, per project or for all DDEV projects. The plugin puts small launchers on the `PATH` of the IDE terminal, so typing `drush status` in a local terminal tab runs it in the web container, in the matching directory, with the exit code preserved. The launchers never start a stopped project.
- **No credentials in logs.** Log messages and error reports no longer include command arguments, raw command output, or database passwords.

## In Review: The Next Wave

I built most of the following on an `alpha` branch over the last few months, and I'm now splitting it into reviewable pull requests. They are open now and will land over the next releases.

- **DDEV Projects tool window** ([#573](https://github.com/ddev/ddev-intellij-plugin/pull/573)): a tree of all your DDEV projects with their status, URLs, paths, and services, with start, stop, restart, stop-others, and open-in-new-window actions.
- **Database snapshots, import, and export** ([#569](https://github.com/ddev/ddev-intellij-plugin/pull/569)): create, restore, and delete snapshots, run `ddev import-db` and `ddev export-db`, and open the database in the IDE's Database tool window, phpMyAdmin, Adminer, or a desktop client such as TablePlus, Sequel Ace, DBeaver, or HeidiSQL.
- **`ddev share` from the IDE** ([#568](https://github.com/ddev/ddev-intellij-plugin/pull/568)): choose ngrok, cloudflared, or a custom share provider, get a notification with the public URL to open or copy, and stop sharing from the IDE.
- **Quick actions and add-ons** ([#570](https://github.com/ddev/ddev-intellij-plugin/pull/570)): toggle Xdebug, change the PHP, Node.js, or database version and the web server type, install and remove DDEV add-ons, rename a project with an automatic snapshot and restore, and run `ddev mutagen reset` or free up disk space.
- **New project wizard** ([#571](https://github.com/ddev/ddev-intellij-plugin/pull/571)): run `ddev config` on a directory with a detected or chosen project type, or create a new project from a CMS recipe.
- **WordPress support** ([#572](https://github.com/ddev/ddev-intellij-plugin/pull/572)): toggle `WP_DEBUG`, open `wp-config.php` and the debug log, fix the table prefix and site URLs after a database import, and make `ddev share` work with WordPress's stored site URL.
- **Run configurations for custom commands** ([#575](https://github.com/ddev/ddev-intellij-plugin/pull/575)): each custom command in `.ddev/commands/` becomes a Run Configuration in a `DDEV` folder, so you can run and rerun it from the toolbar.
- **Projects in subfolders** ([#562](https://github.com/ddev/ddev-intellij-plugin/pull/562)): open a subdirectory of a DDEV project in the IDE and the plugin still finds `.ddev/config.yaml` above it.
- **Opt-in auto start and stop** ([#566](https://github.com/ddev/ddev-intellij-plugin/pull/566)): start the DDEV project when you open it in the IDE, and stop it when the last IDE window using it closes.
- **Install and update DDEV** ([#567](https://github.com/ddev/ddev-intellij-plugin/pull/567)): install DDEV from the IDE with Homebrew, or update a Homebrew-managed DDEV from the new-version notification.

If one of these matters to you, a comment or a test on the pull request helps it land sooner.

## Documentation and a New Marketplace Page

With this many new features, the README and the Marketplace page no longer describe the plugin well. Once the feature PRs above are merged, two documentation tasks follow:

- A documentation site for the plugin, built with [Zensical](https://zensical.org/) and published on GitHub Pages with each stable release ([#581](https://github.com/ddev/ddev-intellij-plugin/issues/581)). It will cover installation and supported IDEs, a guide with screenshots for each feature, a settings reference, troubleshooting for binary detection and WSL2, and the release channels.
- An updated [JetBrains Marketplace page](https://plugins.jetbrains.com/plugin/18813-ddev-integration) ([#580](https://github.com/ddev/ddev-intellij-plugin/issues/580)), with a current feature list, new screenshots of the current JetBrains UI, a link to the documentation site, and a new introduction video to replace the old one.

## Try Prereleases

Prereleases are published to the JetBrains Marketplace beta and alpha channels. To get them, open **Settings → Plugins**, click the gear icon, choose **Manage Plugin Repositories**, and add one of these URLs:

```text
https://plugins.jetbrains.com/plugins/beta/list
https://plugins.jetbrains.com/plugins/alpha/list
```

The beta channel follows `main`, so it gets the changes above before a stable release. The alpha channel gets the newer features first and is expected to break now and then.

Please report problems and ideas in the [issue queue](https://github.com/ddev/ddev-intellij-plugin/issues), or find me as `akiba.at` in the [DDEV Discord](/s/discord).

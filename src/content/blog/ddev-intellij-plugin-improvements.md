---
title: "What's New and What's Coming in the DDEV Plugin for PhpStorm and IntelliJ IDEA"
pubDate: 2026-12-19
summary: The DDEV Integration plugin for JetBrains IDEs now runs interpreters through ddev exec, supports IDE versions 2025.1 through 2026.3, and adds database snapshots and service terminals, with ddev share, add-ons, Xdebug toggle, and opt-in auto-start in review.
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

- [1.2.9](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.2.9) added support for 2026.2 and updated the build to a current IntelliJ Platform Gradle plugin.
- [1.2.10](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.2.10) added 2026.3, fixed the DDEV terminal after JetBrains changed the `PtyProcessTtyConnector` constructor, and replaced deprecated APIs that are scheduled for removal.
- 1.2.10 also extended support down to 2025.1. The plugin is now published as two builds, one for 2025.1 through 2025.3 and one for 2026.1 through 2026.3, so users who have not upgraded their IDE receive updates again.

Every pull request now runs the test suite on Linux, macOS, and Windows against both build variants, and releases are verified against PhpStorm, IntelliJ IDEA Ultimate, WebStorm, and DataGrip. Since [#579](https://github.com/ddev/ddev-intellij-plugin/pull/579), the tests also fail when the IDE logs an exception on a background thread, which JUnit had been reporting as a pass, and prereleases are only published after the tests pass.

## Interpreters Run Through `ddev exec` (1.3.0)

The biggest change in [1.3.0](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.3.0) is how the PHP and Node.js remote interpreters reach your containers. They used to be configured as Docker Compose interpreters pointed at DDEV's generated compose file, which meant the plugin needed the IDE's Docker plugin, and the IDE ran your own `docker compose` binary against a file that is internal to DDEV ([#555](https://github.com/ddev/ddev-intellij-plugin/issues/555)).

Now the interpreters run through `ddev exec`, the same way you would run a command yourself. The Docker plugin is no longer required, you no longer need to configure Docker inside the IDE (which helps with setups like OrbStack, Colima, Rancher Desktop, and WSL2), and the startup check for Docker is gone. Existing Docker Compose interpreters and legacy DDEV Composer configs migrate automatically, and Composer now uses the DDEV PHP interpreter directly, so the separate DDEV Composer executor from earlier versions was removed.

Other fixes in 1.3.0:

- The DDEV terminal starts through the IDE's terminal plugin on 2026.x, including for WSL projects. This fixed a `ClassCastException` in PhpStorm 2026.3 with WSL2 ([#548](https://github.com/ddev/ddev-intellij-plugin/issues/548)).
- The database data source keeps the settings you changed across DDEV restarts, is only configured while the project is running, and refreshes its schema when its configuration changes. That last fix was the first contribution from [@FluffyDiscord](https://github.com/FluffyDiscord).

[1.3.1](https://github.com/ddev/ddev-intellij-plugin/releases/tag/1.3.1) followed two days later, fixing PHP quality tools failing with `File name too long` on the new interpreter ([#576](https://github.com/ddev/ddev-intellij-plugin/issues/576)) and skipping PHP server configuration for projects whose primary URL has no hostname ([#496](https://github.com/ddev/ddev-intellij-plugin/issues/496)).

## Fewer IDE Error Popups

If a DDEV command failed, for example because Docker was not running, the plugin used to raise an IDE error on every status poll, and you saw the red error icon in the corner over and over. Since 1.2.10, a failing DDEV command shows one notification with the error DDEV reported. Failed update checks and binary lookups are logged as warnings, and the plugin no longer refreshes the virtual file system on every poll.

## Merged for the Next Release

These changes are on `main` and will go out in the next release.

- **`ddev` from your `PATH`.** The plugin finds `ddev` on your `PATH` instead of saving the detected path into `.idea/DdevIntegration.xml`, which used to end up in shared project settings. A custom binary path is now a local override in `workspace.xml`. If you set a custom path that is not on your `PATH`, enter it again under **Settings → Tools → DDEV Integration** after upgrading.
- **The DDEV interpreter is selected on first setup.** When you install the plugin into a project that already has a local PHP interpreter, the DDEV interpreter and DDEV Composer are now selected, instead of you having to delete `.idea` or pick them by hand ([#442](https://github.com/ddev/ddev-intellij-plugin/issues/442)). Interpreters you chose yourself are left alone.
- **Service and database terminals.** Next to the DDEV web terminal, you can open a `mysql` or `psql` terminal, or `ddev ssh -s <service>` into any other service, from the IDE. This closes a request from 2022 ([#28](https://github.com/ddev/ddev-intellij-plugin/issues/28)).
- **Container commands in the IDE terminal.** You can pick from suggested tools such as `wp` and `drush`, binaries discovered in your project's `vendor/bin/`, or your own command names and container paths, per project or for all DDEV projects. The plugin puts small launchers on the `PATH` of new IDE terminal tabs, so typing `drush status` in a local terminal runs it in the web container, in the matching directory, with host project paths in arguments translated to container paths and the exit code preserved. The launchers work across macOS, Linux, WSL, and Windows, and never start a stopped project.
- **Database snapshots, import, and export** ([#569](https://github.com/ddev/ddev-intellij-plugin/pull/569)). Under **Tools → DDEV → Database**, you can create, restore (including sibling Git worktree snapshots), and clear snapshots, and run `ddev import-db` and `ddev export-db`.
- **Projects in subfolders** ([#562](https://github.com/ddev/ddev-intellij-plugin/pull/562)). Open a subdirectory of a DDEV project in the IDE and the plugin still finds `.ddev/config.yaml` above it, closing a request from 2022 ([#113](https://github.com/ddev/ddev-intellij-plugin/issues/113)).
- **No more intercepted `ddev` terminal commands** ([#582](https://github.com/ddev/ddev-intellij-plugin/pull/582)). Typing `ddev` commands in the IDE terminal now runs directly in your shell instead of being redirected into the Run tool window.
- **No credentials in logs.** Log messages and error reports no longer include command arguments, raw command output, or database passwords.

## In Review: The Next Wave

Several more features are open for review now and will land over the next releases:

- **`ddev share` from the IDE** ([#587](https://github.com/ddev/ddev-intellij-plugin/pull/587)): choose ngrok, cloudflared, or a custom share provider, get a notification with the public URL to open or copy, and stop sharing from the IDE.
- **State-aware Xdebug toggle** ([#588](https://github.com/ddev/ddev-intellij-plugin/pull/588)): turn Xdebug on or off from the IDE while reflecting whether it is currently enabled.
- **Install and remove DDEV add-ons** ([#589](https://github.com/ddev/ddev-intellij-plugin/pull/589)): browse, install, and remove DDEV add-ons under **Tools → DDEV → Add-ons**, with a shortcut to open an add-on's GitHub repository before installing.
- **Restart banner for `.ddev/` edits** ([#590](https://github.com/ddev/ddev-intellij-plugin/pull/590)): saving `.ddev/config.yaml` or other `.ddev/` configuration files while DDEV is running shows an editor banner with a one-click **Restart DDEV** action.
- **Opt-in auto-start on open** ([#586](https://github.com/ddev/ddev-intellij-plugin/pull/586)): optionally start a stopped DDEV project in the background when you open it in a trusted IDE window.

Two larger features are planned next once these land: a **DDEV Projects** tool window showing all your DDEV projects with status, URLs, and lifecycle actions, and a run configuration type for custom `.ddev/commands/` scripts ([#14](https://github.com/ddev/ddev-intellij-plugin/issues/14)).

If one of these matters to you, a comment or a test on the pull request helps it land sooner.

## Documentation and a New Marketplace Page

With this many new features, the README and the Marketplace page no longer describe the plugin well. Once the feature PRs above are merged, two documentation tasks follow:

- A documentation site for the plugin, built with [Zensical](https://zensical.org/) and published on GitHub Pages with each stable release ([#581](https://github.com/ddev/ddev-intellij-plugin/issues/581)). It will cover installation and supported IDEs, a guide with screenshots for each feature, a settings reference, troubleshooting for binary detection and WSL2, and the release channels.
- An updated [JetBrains Marketplace page](https://plugins.jetbrains.com/plugin/18813-ddev-integration) ([#580](https://github.com/ddev/ddev-intellij-plugin/issues/580)), with a current feature list, new screenshots of the current JetBrains UI, a link to the documentation site, and a new introduction video to replace the old one.

## Try Prereleases

Beta prereleases are published nightly from `main` to the JetBrains Marketplace beta channel whenever new changes have landed. To get them, open **Settings → Plugins**, click the gear icon, choose **Manage Plugin Repositories**, and add this URL:

```text
https://plugins.jetbrains.com/plugins/beta/18813
```

Using the plugin-specific URL opts only the DDEV Integration plugin into beta builds, rather than every plugin you have installed.

Please report problems and ideas in the [issue queue](https://github.com/ddev/ddev-intellij-plugin/issues), or find me as `akiba.at` in the [DDEV Discord](/s/discord).

---
title: "DDEV Plans for 2027"
pubDate: 2027-01-15
summary: "What we want to work on in 2027: DDEV beyond PHP, support for coding agents, security and verifiable releases, more frequent releases with smaller downloads, the budget, and a more active Board."
author: Randy Fay
categories:
  - Community
---

<!--
Scaffold notes, not shown on the page. Remove before publication.

- TODO: feature image, public/img/blog/2027/01/
- TODO: link the 2026 review post once it exists
- TODO: remove the "This is a draft" callout and update the meeting paragraph after January 13
- TODO: set pubDate to the real publication date
-->

:::note[This is a draft, and we want your comments]
We're asking for comments before we publish this. Tell us what's missing, what's wrong, and what matters most to you in the [January 13 meeting discussion](https://github.com/orgs/ddev/discussions/9294) or in [Discord](/s/discord).
:::

We'll go through these plans at the annual DDEV Advisory Group and Board meeting on **January 13, 2027, 9:00–11:00 AM US Mountain / 11:00 AM–1:00 PM US Eastern / 17:00–19:00 CET**. It's open to everybody, and the [agenda](https://github.com/orgs/ddev/discussions/9294) is on GitHub.

Every year turns out a bit different than we planned. In 2026 we didn't plan for [PHP2Shell](php2shell-what-ddev-users-need-to-know.md), and it showed us what we need to do better when a security fix can't wait. Your requests and upstream changes will move this list around too.

## Beyond PHP

DDEV already runs more than PHP. There are [quickstarts](https://docs.ddev.com/en/stable/users/quickstart/) for Wagtail (Python), Laravel Go, and Laravel Rust, and [Node.js can be the primary web server](https://docs.ddev.com/en/stable/users/extend/customization-extendibility/#using-nodejs-as-ddevs-primary-web-server). But most people know DDEV as a PHP tool, and most of our users come from PHP communities.

We'd like to change that in 2027, and we don't know yet how best to do it. We'd like your thoughts on these questions:

- If you work on projects that aren't PHP, do you use DDEV for them? If not, what stopped you?
- Which languages or frameworks should we concentrate on first?
- Is the gap in features, in documentation, or in people not knowing it's possible?

## Coding Agents

Many of you now run a coding agent in a DDEV project every day. We want agents to know how to use DDEV without being taught in each project.

- Skills that teach an agent to work in a DDEV project. Our [agent-skills](https://github.com/ddev/agent-skills) repository is for DDEV maintainers today. What should a set for DDEV users cover?
- MCP servers that run inside a project, such as [Laravel Boost](https://github.com/ddev/ddev/issues/7556).
- Sandboxing, so an agent can work on a project without access to everything else on your computer. This was on the [2026 list](2026-plans.md) and still [has no issue of its own](https://github.com/ddev/ddev/issues/8790). For now, there's a post on [giving an agent its own Linux user](giving-an-ai-agent-its-own-linux-user.md) on WSL2.

## AI and the DDEV Project

AI also changes how we maintain DDEV, and we want to talk about it openly.

- **How does it affect us personally?** <!-- TODO(rfay): your words here. What has changed for you and Stas, good and bad? -->
- **How do we use it effectively?** We use it for code, reviews, and documentation. We need to work out where it saves maintainer time and where it creates more to review.
- **How do we use it safely?** That includes what an agent can reach on a maintainer's computer, which credentials it can use, and who reviews what it writes.

## Security

DDEV runs on your computer with access to your code and, often, your credentials. We want to make it harder for anyone to tamper with a DDEV release, and to be ready if it happens.

### Incident Response Playbook

We want a written plan for a real incident, such as a compromised DDEV binary or Docker image, and we want to practice it. Andrew Berry suggested this at a Board meeting, and [ddev/ddev#9371](https://github.com/ddev/ddev/issues/9371) has the scenarios and a proposed outline. If you've done incident response, please comment there.

### Releases You Can Verify

- **Pinned dependencies**: Our image builds still use floating inputs such as `debian:trixie-slim` and "latest" downloads, so two builds of the same commit can differ. [ddev/ddev#9398](https://github.com/ddev/ddev/issues/9398) is the plan for recording and pinning them.
- **Reproducible builds**: Anyone should be able to rebuild a release from source and get the same file. We'll start with the `ddev` binaries, in [ddev/ddev#9396](https://github.com/ddev/ddev/issues/9396).
- **Immutable releases**: Once published, a release shouldn't be changeable, even by us. That covers [GitHub releases](https://github.com/ddev/ddev/issues/8393) and [Docker images](https://github.com/ddev/ddev/issues/9077).

### Audit and Credentials

- **Security audit**: <!-- TODO(rfay): outside audit, or our own? Of the code, the release pipeline, or account access? --> We'd like an audit in 2027. If you know of a program that funds audits for open-source projects, please tell us.
- **Password and token rotation**: We want a written policy for who holds which credentials, how often they're rotated, and what happens when somebody leaves.

## More Frequent Releases, Smaller Downloads

We shipped seven releases in 2026, v1.25.0 through v1.25.6, about seven weeks apart. A fixed PHP or nginx normally reaches you only with a new DDEV release, so we'd like to release more often, and perhaps [ship image security fixes without waiting for a release](https://github.com/ddev/ddev/issues/9174).

Download size is the obstacle. `ddev-webserver` is one flattened layer, so each new version is a download of about 420 MB, even when one script changed. The plan in [ddev/ddev#9398](https://github.com/ddev/ddev/issues/9398) is to share layers between releases, so you download only what changed.

Would you upgrade more often if upgrades were smaller, or would more releases be a nuisance?

## Budget

[Upsun's sponsorship ends](upsun-sponsorship-ends.md) with December 2026. That leaves recurring sponsorship at about $9,200/month, 77% of our $12,000/month goal, and the shortfall comes out of maintainer pay. We need a 2027 budget that starts from there.

- **Maintainers**: Paying Stas and Randy comes first.
- **Travel**: Which conferences are worth attending, and how much should the Foundation spend on them? <!-- TODO(rfay): candidate events and a figure -->
- **Contractors**: Is there work we should pay somebody else to do? <!-- TODO(rfay): what work, and a figure -->

You can help by [sponsoring DDEV](/sponsor), or by asking your employer to include it in their 2027 budget.

## Board of Directors

The [Board](board-of-directors-established.md) was established in December 2025. In 2027 we want it to take a stronger part in overseeing the Foundation.

- **Officers**: Decide which officers the Foundation needs, what each is responsible for, and who fills each role. Mike Anello is Treasurer now.
- **Engagement**: Work out what the Board should review regularly, such as finances, security, and priorities, and how members take part between meetings.

## Ten Years of DDEV

The [first commit](https://github.com/ddev/ddev/commit/c8f946d4fa72996c19e9d1a796f66549699e4c8f) in the DDEV repository is dated February 3, 2017, so DDEV turns ten in February. How should we celebrate? Send us your ideas and your DDEV stories.

## Carried Over from 2026

Some of the [2026 plans](2026-plans.md) aren't done. [ddev/ddev#8790](https://github.com/ddev/ddev/issues/8790) lists the ones that had no issue of their own. Tell us which of these still matter to you:

- Building [`mkcert`'s work into DDEV](https://github.com/ddev/ddev/issues/7460), so there's no separate tool to install
- Using real certificates instead of the `mkcert` CA
- Making `ddev list`, `ddev describe`, and `ddev launch` work from inside the web container
- Moving Mutagen into the container

## Recognized Risks

<!-- TODO(rfay): carried over from the 2026 plans and updated. Check that each still says what you want. -->

We're a very small organization, so we try to pay attention to the risks. Most of these are the same as last year.

- Key maintainer Stas lives in a very volatile situation in Ukraine. Physical, communication, and financial transfer risks are always possible.
- Randy is not young and can always face new risks.
- Funding is short of the goal, and we depend on a small number of organizations for much of it.
- Any of our maintainers can become overworked or discouraged, or burn out. We talk about this and try to prevent it.
- Mutagen is a critical part of DDEV and is in maintenance-only mode. Its future is not clear.
- We support many environments, and testing them all takes a lot of work and expertise. Going beyond PHP could add to that.
- People may use AI to [build their own development environment](vibe-code-your-own-or-use-ddev.md) instead of using DDEV.

## Tell Us What You Think

What would you add, drop, or move to the top? Comment in the [meeting discussion](https://github.com/orgs/ddev/discussions/9294), talk to us in [Discord](/s/discord), or [send us a message](/contact). Better yet, come to the meeting on January 13.

Earlier plans and reviews: [2026 plans](2026-plans.md), [2025 review](2025-review.md), [2025 plans and 2024 review](2025-plans.md), [2024 plans](2024-plans.md).

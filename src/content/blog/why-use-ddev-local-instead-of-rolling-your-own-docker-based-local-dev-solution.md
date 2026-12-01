---
title: "Why use DDEV instead of rolling your own Docker-based local dev solution?"
pubDate: 2022-12-22
modifiedDate: 2026-12-01
modifiedComment: "Added the DDEV Foundation, a link to the newer comparison with native and vibe-coded local development tools, and updated the PHP version range to 5.6-8.6."
summary: The benefits of using DDEV instead of a custom Docker setup for local development.
author: Randy Fay
featureImage:
  src: /img/blog/2020/12/ddevdocker.png
  alt: DDEV and Docker logos side by side, with the words “and/or” between them
  shadow: true
categories:
  - DevOps
---

If you know something about Docker, you know that you can throw one or two Docker images together and get yourself a working local development environment. There are plenty of nginx and PHP images out there on [hub.docker.com](https://hub.docker.com), and you can do lots and lots of things with them. So why use [DDEV](https://docs.ddev.com), a tool that runs on Docker, when you could roll your own Docker solution for local development? I’ll try to make a comparison. Of course, I’m biased in favor of DDEV. (These days the question is often about a tool that runs PHP and a database directly on your computer, maybe one written with an AI agent. I covered that in [Vibe-Code Your Own Local Dev Environment, or Use DDEV? What's the Difference](vibe-code-your-own-or-use-ddev.md). The same reasoning applies whether you or an AI wrote the configuration.)

### **Custom Docker or docker-compose solution:**

- You have complete control and can customize as much as you want to.
- You do all the development and you do it your way.
- You do all the support to handle your team’s problems and needs.
- You get to determine what features you’ll work on.
- You can potentially make the configuration match your deployment environment more exactly than an off-the-shelf product like DDEV.

### **DDEV:**

- [Open-source project](https://github.com/ddev/ddev) with no vendor lock-in, owned by the [DDEV Foundation](/foundation), a [US 501(c)(3) nonprofit](501c3.md).
- Has already undergone more than 10 years of development, adding requested features and collaborating with community contributors. Consider [sponsoring DDEV](/sponsor) to help keep it going.
- Explicit support for [many CMS types](https://docs.ddev.com/en/stable/users/quickstart/), including Drupal, Backdrop, TYPO3, Magento, Laravel, WordPress, Shopware and generic PHP, HTML, JavaScript, and Python projects. DDEV will set up basic settings files for you so you’re set up in moments, but you can [turn feature that off](controlling-cms-settings-files-in-ddev-local.md) when you don’t need it.
- Support for nearly all versions of both MySQL, MariaDB, and PostgreSQL.
- Native support for macOS (Apple Silicon and Intel), Windows, WSL2, Linux, both AMD64 and ARM64 architectures, great for diverse teams.
- Out-of-the-box support for both Nginx and Apache and PHP 5.6-8.6.
- Trusted HTTPS for every project.
- Import, export, and snapshot databases.
- Run or start as many projects as you want to, all at the same time, depending on the resources you have available. Each project can have different PHP version, use apache instead of nginx, etc.
- SSH integration (ssh-agent bundled so you can use your keys inside the container for accessing hosts or private composer repositories.
- Composer support built into the web container and accessed with `ddev composer`.
- [Xdebug step-debugging](https://docs.ddev.com/en/stable/users/debugging-profiling/step-debugging/) out of the box. Run `ddev xdebug on` and go.
- Add-ons for facilities not built into core DDEV, like Elasticsearch, Apache Solr, Redis, and lots more.

[![DDEV, PhpStorm and Xdebug video and blog post](/img/blog/2020/12/screen-shot-2020-12-28-at-12.49.31-pm.png)](ddev-local-phpstorm-and-xdebug-debugging.md)

- Integration with [Upsun](https://docs.ddev.com/en/stable/users/providers/upsun/) (formerly Platform.sh), [Pantheon.io](https://docs.ddev.com/en/stable/users/providers/pantheon/), [Lagoon](https://docs.ddev.com/en/stable/users/providers/lagoon/), and [Acquia Cloud](https://docs.ddev.com/en/stable/users/providers/acquia/).
- `ddev share` lets you show work in progress to anyone anywhere in the world.
- Respect for other tools and production environments: DDEV doesn’t reconfigure your computer or require exact versions of Docker, etc.
- Extensive customization available, including [maintained add-ons with automated tests](https://docs.ddev.com/en/stable/users/extend/additional-services/).
- Custom commands based on shell scripts, that can be added as team needs grow.
- Outstanding open-source community with [support in many channels](https://docs.ddev.com/en/stable/users/support/).
- **Team lead gets the day off**! This is perhaps the biggest of the many benefits of DDEV, and perhaps the most important. When you use a standardized, supported solution, your team leads don’t spend all their time helping everybody else keep the development environment going. It’s the same on every platform, project configurations get checked in, and mostly people work on things instead of spending their time keeping the environment going (or extending it).

There are significant benefits of building and maintaining your own Docker-based dev environment, but I think you’ll have more free time with DDEV!

Read the [DDEV documentation](https://docs.ddev.com/en/stable/) to get started.

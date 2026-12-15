# Benjamin Roget — Engineering portfolio

A bilingual portfolio and technical notebook about the software I build, from a Java test platform at Numih France to experiments with Rust, NixOS and Bitcoin.

[Portfolio in English](https://portfolio.qgroget.com/en) · [Portfolio en français](https://portfolio.qgroget.com/fr) · [Technical notes](https://portfolio.qgroget.com/en/blog) · [Download CV (EN)](https://portfolio.qgroget.com/resume.pdf) · [Télécharger le CV (FR)](https://portfolio.qgroget.com/resume-fr.pdf)

![French homepage showing the CV download, the interactive ASCII cube and the chapter navigation](docs/img/portfolio-home.webp)

## Explore the portfolio

- **An interactive ASCII cube.** The renderer is written in Rust and compiled to WebAssembly. A canvas draws the result as the cube moves between chapters. You can turn it by dragging and explore the technologies shown on its faces. On mobile, the page scrolls normally and keeps a smaller cube in the introduction. [How the cube works](https://portfolio.qgroget.com/en/blog/ascii-cube-journey)
- **Experience and projects.** The portfolio covers the automated test platform I worked on at Numih France, my NixOS infrastructure, and personal projects including a Bitcoin light client, an embedded Rust wallet prototype, a Java ray tracer and a chat application. [Numih case study](https://portfolio.qgroget.com/en/blog/automated-testing-framework) · [NixOS notes](https://portfolio.qgroget.com/en/blog/nixos-2026-reproducible) · [Bitcoin light client](https://portfolio.qgroget.com/en/blog/min-btc-node)
- **Technical notes in French and English.** The articles explain how the projects work, why I made particular choices and where the implementations still have limits. [Browse the technical notes](https://portfolio.qgroget.com/en/blog)

## Run locally

The frontend uses **Next.js 16, React 19 and TypeScript**. Use **Node.js 22.13 or later** and npm. The Rust/WASM package is checked in, so you can run the frontend with the commands below.

```sh
git clone https://github.com/Strange500/nextPortfolio.git
cd nextPortfolio
npm ci
npm run dev
```

Open [the English homepage](http://localhost:3000/en) or [the French homepage](http://localhost:3000/fr). With Nix installed, run `nix develop` before `npm ci` to use the project's pinned development tools.

| To change | Start here |
| --- | --- |
| Homepage chapters and navigation | [PortfolioNarrative.tsx](components/PortfolioNarrative.tsx) and [ScrollCubeScene.tsx](components/ScrollCubeScene.tsx) |
| Technical notes and translations | Matching MDX files in [data/posts/en](data/posts/en) and [data/posts/fr](data/posts/fr) |
| Cube renderer | [Rust source](https://github.com/Strange500/ascii-cube-rs), pinned in [flake.nix](flake.nix) and packaged under [wasm-cube](wasm-cube/) |
| CV content and PDF generation | [CV pipeline](scripts/README.md). Run `npm run resume` with WeasyPrint available to regenerate the two default CVs. |

The [development guide](docs/local-development.md) covers the exact WASM rebuild, `npm run build`, the standalone server and browser checks.

## Deployment and administration

The production portfolio runs as a standalone Next.js server on NixOS. [nixos-config](https://github.com/Strange500/nixos-config) pins the site revision and defines separate services for production and the private preview. The footer displays the time the running revision was activated and links to its Git commit.

The private dashboard at `/admin` shows aggregate traffic, views and reading completion by article and language, and the comment moderation queue. Comments are enabled when the server has an administrator password. Approved comments appear below the article in the language in which they were submitted. The [administration guide](docs/portfolio-admin.md) describes the SQLite storage, password configuration and local review.

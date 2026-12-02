# Overrides npm de sécurité

## `@tailwindcss/oxide` → `tar`

L'alerte Dependabot [#288](https://github.com/Strange500/nextPortfolio/security/dependabot/288)
(GHSA-25mm-r35j-6hgm / CVE-2026-140252) affecte `tar@7.5.23`.
La première version corrigée annoncée est `8.0.0`.

`@tailwindcss/postcss@4.1.11` utilise `@tailwindcss/oxide@4.1.11`, qui
exige `tar@^7.4.3`. `npm update tar` ne peut donc pas atteindre la version 8
(il reste en 7.5.24). L'override est limité à ce parent et impose `tar@^8.0.5`.
Le verrou résout 8.0.5. Aucun override ne cible minimatch ou KaTeX.

`tar@8` requiert Node >=22, déjà utilisé dans la CI et le paquet Nix.
Le hash `npmDepsHash` de `flake.nix` est recalculé avec `prefetch-npm-deps`.

### Compatibilité et limite connue

L'installation standard avec les binaires natifs optionnels d'Oxide et le build
Next.js ont été validés avec Node 22 et npm 10. TypeScript et les tests locaux
sans navigateur passent également.

**Attention avant fusion :** tar 8 remplace les streams Node par des Web Streams.
Le script d'installation d'Oxide 4.1.11 conserve un chemin de secours de
 téléchargement manuel utilisant `.pipe(extract(...))`, incompatible avec cette
nouvelle API. Ce chemin n'est pas emprunté lors de l'installation standard testée,
mais l'override ne garantit pas les installations privées de binaires optionnels.
Une mise à niveau coordonnée de Tailwind/PostCSS/Oxide supprimant ce vieux chemin
est préférable à terme ; ne pas considérer la réussite du build comme une
validation de ce téléchargement de secours.

Retirer l'override quand la chaîne amont accepte tar >=8 ou n'utilise plus tar,
après validation de l'installation standard et du chemin de secours concerné.

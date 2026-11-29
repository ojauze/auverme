import { execFileSync } from "node:child_process";

/**
 * Date de dernière modification réelle de chaque page, pour le sitemap.
 *
 * La date vient du dernier commit ayant touché les fichiers qui composent la
 * page, et non de la date de build : un sitemap dont tous les `lastmod`
 * changent à chaque déploiement n'apporte aucune information à Google, et finit
 * par être ignoré. L'audit SEO du 2026-08-29 relevait déjà ce défaut.
 *
 * Seuls les fichiers de CONTENU sont pris en compte. Une retouche de gabarit ou
 * de style ne modifie pas le fond de la page et ne doit donc pas rajeunir
 * toutes les URLs d'un coup.
 */

/** Chemins qui composent chaque page, relatifs à la racine du dépôt. */
const SOURCES = {
  "/": ["src/content/homepage", "src/content/instagram", "src/content/events"],
  "/about/": ["src/content/about"],
  "/accompagnement/": ["src/content/pages/accompagnement.md"],
  "/accompagnement/haut-potentiel/": [
    "src/content/pages/accompagnement/haut-potentiel.md",
  ],
  "/accompagnement/tdah/": ["src/content/pages/accompagnement/tdah.md"],
  "/accompagnement/troubles-dys/": [
    "src/content/pages/accompagnement/troubles-dys.md",
  ],
  "/actualites/": ["src/content/events", "src/content/instagram"],
  "/contact/": ["src/content/contact"],
  "/faq/": ["src/content/pages/faq.md"],
  "/orthopedagogue-ou-orthophoniste/": [
    "src/content/pages/orthopedagogue-ou-orthophoniste.md",
  ],
  "/partenariats/": ["src/content/partenariats"],
  "/temoignages/": ["src/content/temoignages"],
};

const git = (args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

/**
 * Un clone superficiel ne contient qu'un commit : toutes les pages
 * hériteraient de la même date, ce qui serait faux. Mieux vaut alors n'émettre
 * aucun lastmod — l'absence d'information vaut mieux qu'une information
 * trompeuse, que Google finirait par ignorer sur l'ensemble du sitemap.
 */
let disponible = false;
try {
  disponible = git(["rev-parse", "--is-shallow-repository"]) === "false";
  if (!disponible) {
    console.warn(
      "[lastmod] dépôt superficiel : aucun lastmod émis. " +
        "Ajouter `fetch-depth: 0` au checkout de la CI.",
    );
  }
} catch {
  console.warn("[lastmod] git indisponible : aucun lastmod émis.");
}

const cache = new Map();

/** Date ISO du dernier commit touchant la page, ou undefined. */
export function lastmodPour(pathname) {
  if (!disponible) return undefined;
  if (cache.has(pathname)) return cache.get(pathname);

  const chemins = SOURCES[pathname];
  let date;
  if (chemins) {
    try {
      const sortie = git(["log", "-1", "--format=%cI", "--", ...chemins]);
      if (sortie) date = sortie;
    } catch {
      // Chemin absent de l'historique : on n'invente pas de date.
    }
  }
  cache.set(pathname, date);
  return date;
}

export default lastmodPour;

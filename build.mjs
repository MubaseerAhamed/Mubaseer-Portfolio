import "./validate.mjs";
import {
  mkdirSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
const out = "dist/";
rmSync(out, { force: true, recursive: true });
for (const d of ["logos", "images", "data"])
  mkdirSync(out + d, { recursive: true });
const projects = JSON.parse(readFileSync("data/projects.json"));
for (const f of new Set([
  "index.html",
  "form.html",
  "404.html",
  "script.js",
  "theme.js",
  "style.css",
  "projects.mjs",
  "data/projects.json",
  "DM-Sans-LICENSE.txt",
  "dm-sans.woff2",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
  ...[
    "studio.svg",
    "portrait.webp",
    "leaf.svg",
    "journey.svg",
    "social.png",
    "fallback.svg",
    ...Array.from({ length: 4 }, (_, i) => "skill" + i + ".svg"),
  ].map((s) => "images/" + s),
  ...projects.map((p) => p.image).filter(Boolean),
]))
  copyFileSync(f, out + f);
copyFileSync("node_modules/devicon/LICENSE", out + "logos/LICENSE.txt");
"html5 css3 javascript react tailwindcss nodejs express mongodb mysql java python powerbi git github vscode vercel"
  .split(" ")
  .forEach((name, i) => {
    const file = out + "logos/" + i + ".svg";
    if (name === "powerbi")
      writeFileSync(
        file,
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 48"><rect x="2" y="20" width="12" height="28" rx="2"/><rect x="16" y="10" width="12" height="38" rx="2"/><rect x="30" width="12" height="48" rx="2"/></svg>',
      );
    else
      copyFileSync(
        "node_modules/devicon/icons/" + name + "/" + name + "-original.svg",
        file,
      );
  });
const escapeText = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const certificates = JSON.parse(readFileSync("data/certificates.json"))
  .map((c) => {
    if (
      !c.title ||
      !c.issuer ||
      !/^\d{4}-\d{2}-\d{2}$/.test(c.date) ||
      !/^images\/[\w-]+\.webp$/.test(c.preview) ||
      (c.link && new URL(c.link).protocol !== "https:")
    )
      throw Error("Check certificate fields");
    copyFileSync(c.preview, out + c.preview);
    return (
      '<article data-in="up"><img loading="lazy" src="/' +
      c.preview +
      '" alt="Certificate preview"><h3>' +
      escapeText(c.title) +
      "</h3><p>" +
      escapeText(c.issuer) +
      " · " +
      c.date +
      "</p>" +
      (c.link
        ? '<a href="' + escapeText(c.link) + '">Verify credential</a>'
        : "") +
      "</article>"
    );
  })
  .join("");
const metadata = projects.map((p) => ({
  "@context": "https://schema.org",
  "@type": "CreativeWork",
  name: p.title,
  description: p.summary,
  url: p.live || p.source,
  keywords: p.stack,
}));
writeFileSync(
  out + "index.html",
  readFileSync("index.html", "utf8")
    .replace("<!--credentials-->", () =>
      certificates
        ? '<section class="wrap"><h2>Certifications</h2><div class="grid">' +
          certificates +
          "</div></section>"
        : "<!--credentials-->",
    )
    .replace(
      "</head>",
      () =>
        '<script type="application/ld+json">' +
        JSON.stringify(metadata).replaceAll("<", "\\u003c") +
        "</script></head>",
    ),
);

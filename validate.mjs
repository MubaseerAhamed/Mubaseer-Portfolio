import { readFileSync, existsSync } from "node:fs";
import { validate } from "./projects.mjs";
const projects = validate(
  JSON.parse(
    readFileSync(new URL("./data/projects.json", import.meta.url), "utf8"),
  ),
);
for (const { image } of projects)
  if (image && !existsSync(new URL(image, import.meta.url)))
    throw Error("Missing " + image);
console.log(projects.length + " valid projects");

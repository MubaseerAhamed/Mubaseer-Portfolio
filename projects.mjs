const root = new URL("./", import.meta.url);
export const fallback = "images/fallback.svg";
export const url = (path) => new URL(path, root).href;
export function problem(p) {
  if (!p || typeof p !== "object") return "Invalid record.";
  for (const key of ["title", "category", "summary", "slug"]) {
    if (typeof p[key] !== "string" || !p[key].trim())
      return "Enter a " + key + ".";
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug)) return "Invalid slug.";
  if (
    !Array.isArray(p.stack) ||
    !p.stack.length ||
    p.stack.some((x) => typeof x !== "string" || !x.trim())
  )
    return "Enter skills separated by commas.";
  if (
    typeof p.featured !== "boolean" ||
    !Number.isSafeInteger(p.order) ||
    p.order < 1
  )
    return "Invalid placement.";
  for (const key of ["image", "alt", "live", "source", "details"])
    if (p[key] !== undefined && typeof p[key] !== "string")
      return "Invalid " + key;
  if (
    p.image &&
    !/^(images|assests)\/[a-zA-Z0-9][\w .-]*\.(webp|jpg|jpeg|png)$/i.test(
      p.image,
    )
  )
    return "Use a local image such as images/demo.webp.";
  if (p.source && !/^https:\/\/github\.com\/[^/]+\/[^/]+/i.test(p.source))
    return "Use a GitHub repository URL.";
  if (p.image && !p.alt?.trim())
    return "Describe the image for screen readers.";
  for (const key of ["live", "source"])
    if (p[key]) {
      try {
        let u = new URL(p[key]);
        if (
          !/^https:\/\/[^/\s\\]/i.test(p[key]) ||
          u.username ||
          u.password ||
          /[\s\\]/.test(p[key])
        )
          throw Error();
      } catch {
        return "Enter a valid HTTPS " + key + " URL.";
      }
    }
}
export function validate(list) {
  if (!Array.isArray(list) || list.length > 150)
    throw Error("Expected a list.");
  const seen = new Set();
  let featured = false;
  for (const p of list) {
    const issue = problem(p);
    if (
      Object.keys(p).some(
        (k) =>
          !"title category summary slug stack image alt details date featured order live source"
            .split(" ")
            .includes(k),
      ) ||
      (p.date && !/^\d{4}-\d\d-\d\d$/.test(p.date)) ||
      JSON.stringify(p).length > 9000 ||
      (p.image && !p.image.startsWith("images/"))
    )
      throw Error("Invalid project fields");
    if (issue) throw Error(issue);
    if (seen.has(p.slug) || seen.has(p.order))
      throw Error("Duplicate slug or order.");
    if (featured && p.featured) throw Error("Feature only one project.");
    seen.add(p.slug);
    seen.add(p.order);
    featured ||= p.featured;
  }
  return list;
}
export async function load() {
  const r = await fetch(url("data/projects.json"), { cache: "no-store" });
  if (!r.ok) throw Error("Could not load projects.");
  return validate(await r.json()).sort((a, b) => a.order - b.order);
}
export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function action(label, fn, cls) {
  const b = el("button", label, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function links(p) {
  const group = el("div", "", "actions");
  for (const [k, label] of [
    ["live", "Live demo"],
    ["source", "Source"],
  ])
    if (p[k]) {
      const a = el("a", label, k === "live" ? "solid" : "");
      a.href = p[k];
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      group.append(a);
    }
  return group;
}
function details(p, trigger) {
  const d = el("dialog"),
    head = el("div", "", "row");
  d.setAttribute("aria-label", p.title);
  head.append(
    el("h3", p.title),
    action("Close ×", () => d.close(), "outline"),
  );
  d.append(
    head,
    el("p", p.category + (p.date ? " · " + p.date : "")),
    el("p", p.details || p.summary),
    el("p", p.stack.join(" · ")),
    links(p),
  );
  d.onclose = () => {
    d.remove();
    trigger.focus();
  };
  d.onkeydown = (e) => {
    if (e.key !== "Tab") return;
    const controls = d.querySelectorAll("button,a");
    const first = controls[0],
      last = controls[controls.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  document.body.append(d);
  d.showModal();
}
export function card(p, preview) {
  const item = el("article", "", p.featured ? "card featured" : "card"),
    frame = el("div", "", "cover"),
    img = el("img");
  img.loading = "lazy";
  img.alt = p.image ? p.alt : "";
  img.onerror = () => {
    img.onerror = null;
    img.src = url(fallback);
    img.alt = "";
  };
  img.src = preview || url(p.image || fallback);
  frame.append(img);
  const group = links(p);
  group.prepend(action("Details", (e) => details(p, e.currentTarget)));
  item.append(
    frame,
    el("h3", p.title),
    el("p", p.summary),
    el("small", p.stack.join(" · ")),
    group,
  );
  return item;
}

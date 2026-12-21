import { load, card } from "./projects.mjs";
const get = (id) => document.getElementById(id);
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const direction = {
  left: "translateX(-62px)",
  right: "translateX(62px)",
  up: "translateY(52px)",
};
const observer =
  "IntersectionObserver" in window &&
  new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.intersectionRatio >= 0.15) {
          const node = e.target;
          observer.unobserve(node);
          node.style.opacity = "";
          if (!motion.matches)
            node.animate(
              [
                { opacity: 0, transform: direction[node.dataset.in] || "none" },
                { opacity: 1, transform: "none" },
              ],
              { duration: 1200, easing: "cubic-bezier(.22,1,.36,1)" },
            );
        }
    },
    { threshold: 0.15 },
  );
function reveal(node) {
  if (
    !observer ||
    motion.matches ||
    !node.animate ||
    node.offsetHeight > innerHeight * 4
  )
    return;
  observer.observe(node);
  node.style.opacity = 0;
}
function home() {
  get("year").textContent = new Date().getFullYear();
  const menu = get("menu"),
    nav = get("nav");
  function toggle(open) {
    menu.setAttribute("aria-expanded", String(open));
    if (open) nav.querySelector("a").focus({ preventScroll: true });
  }
  menu.onclick = () => toggle(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
      toggle(false);
      menu.focus();
    }
  });
  for (const type of ["click", "focusin"])
    document.addEventListener(type, (e) => {
      if (
        !menu.contains(e.target) &&
        (!nav.contains(e.target) || type === "click")
      )
        toggle(false);
    });
  const links = [...nav.children];
  function active() {
    let current = links
      .filter(
        (a) =>
          get(a.hash.slice(1)).getBoundingClientRect().top <=
          Math.max(
            document.querySelector("header").offsetHeight + 24,
            innerHeight * 0.36,
          ),
      )
      .pop();
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2)
      current = links.at(-1);
    for (const a of links)
      if (a === current) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
  }
  active();
  addEventListener("hashchange", active);
  new ResizeObserver(active).observe(document.body);
  addEventListener("scroll", active, { passive: true });
  document.querySelectorAll("[data-in]").forEach(reveal);
  const list = get("list"),
    query = get("query"),
    category = get("category");
  load()
    .then((items) => {
      items.sort((a, b) => Number(b.featured) - Number(a.featured));
      for (const name of new Set(items.map((p) => p.category)))
        category.add(new Option(name, name));
      function render(animate) {
        const visible = items.filter(
          (p) =>
            (!category.value || p.category === category.value) &&
            [p.title, p.summary, p.category, ...p.stack]
              .join(" ")
              .toLowerCase()
              .includes(query.value.trim().toLowerCase()),
        );
        list.replaceChildren(...visible.map((p) => card(p)));
        if (animate)
          for (const n of list.children) {
            n.dataset.in = "up";
            reveal(n);
          }
        get("result").textContent = visible.length
          ? ""
          : "No projects found. Try another category or search term.";
      }
      render(true);
      query.oninput = category.onchange = () => render(false);
      if (location.hash && get(location.hash.slice(1)))
        get(location.hash.slice(1)).scrollIntoView({ behavior: "instant" });
    })
    .catch(
      () =>
        (get("result").textContent =
          "Unable to load projects. Please refresh to try again."),
    );
}
if (get("menu")) home();
const form = document.querySelector("form");
if (form)
  form.onsubmit = async (e) => {
    e.preventDefault();
    const button = form.querySelector("button"),
      status = form.querySelector("p");
    if (button.disabled) return;
    for (const input of form.querySelectorAll("input,textarea"))
      if (!input.value.trim()) {
        status.textContent = "Please complete every field.";
        input.focus();
        return;
      }
    button.disabled = true;
    status.textContent = "Sending…";
    try {
      const r = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form),
        signal: AbortSignal.timeout(20000),
      });
      if (!r.ok) throw Error();
      form.reset();
      status.textContent = "Thank you! Your message was sent.";
    } catch {
      status.textContent =
        "Could not confirm delivery. Please try again or use the email link.";
    } finally {
      button.disabled = false;
    }
  };

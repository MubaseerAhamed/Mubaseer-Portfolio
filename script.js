import { load, card, el, action } from "./projects.mjs";
const $ = (s) => document.querySelector(s);
const menu = $("#menu"),
  nav = $("nav"),
  motion = $("#motion"),
  skills = $(".skills"),
  pref = matchMedia("(prefers-reduced-motion:reduce)");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", open);
  if (!open && nav.contains(document.activeElement)) menu.focus();
}
menu.onclick = () => toggleMenu(menu.getAttribute("aria-expanded") !== "true");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    toggleMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", (e) => {
  if (e.target !== menu && menu.getAttribute("aria-expanded") === "true")
    toggleMenu(false);
});
document.addEventListener("focusin", (e) => {
  if (!e.target.closest("header")) toggleMenu(false);
});
matchMedia("(min-width:1024px)").onchange = () => toggleMenu(false);
let clone = skills.firstElementChild.cloneNode(true);
clone.setAttribute("aria-hidden", "true");
skills.append(clone);
function setMotion(pause) {
  document.body.classList.toggle("paused", pause);
  document.body.classList.toggle("motion-enabled", !pause);
  motion.textContent = pause ? "▶" : "Ⅱ";
  motion.title = pause ? "Resume motion" : "Pause motion";
  motion.setAttribute("aria-label", motion.title);
}
setMotion(pref.matches);
pref.onchange = () => setMotion(pref.matches);
motion.onclick = () => setMotion(!document.body.classList.contains("paused"));
const observer = new IntersectionObserver((entries) =>
  entries.forEach(({ target, isIntersecting }) => {
    target.classList.toggle("offscreen", !isIntersecting);
    if (isIntersecting) target.classList.add("seen");
  }),
);
document.querySelectorAll("section,.skills").forEach((section) => {
  if (["about", "experience", "contact"].includes(section.id))
    section.classList.add("reveal");
  observer.observe(section);
});
const input = $("#query"),
  filters = $("#filters"),
  cards = $("#cards"),
  reset = $("#reset");
let all = [],
  category = null;
function draw() {
  let q = input.value.trim().toLowerCase();
  let matches = all
    .filter(
      (p) =>
        (!category || category === p.category) &&
        [p.title, p.category, p.summary, p.details, ...p.stack]
          .join(" ")
          .toLowerCase()
          .includes(q),
    )
    .sort((a, b) => Number(b.featured) - Number(a.featured));
  reset.hidden = !category && !q;
  $("#count").textContent =
    matches.length +
    " project" +
    (matches.length === 1 ? "" : "s") +
    (q ? " matching “" + input.value.trim() + "”" : "");
  cards.replaceChildren(...matches.map((p) => card(p)));
  if (!matches.length)
    cards.append(
      el(
        "p",
        all.length
          ? "Try a different skill or clear the filters."
          : "No projects yet. Check back soon.",
        "empty",
      ),
    );
}
function choose(cat) {
  category = cat;
  for (const b of filters.children)
    b.setAttribute("aria-pressed", b.dataset.category === (cat || ""));
  draw();
}
async function init() {
  try {
    all = await load();
    filters.replaceChildren();
    for (const cat of [null, ...new Set(all.map((p) => p.category))]) {
      const b = action(cat || "All", () => choose(cat));
      b.dataset.category = cat || "";
      filters.append(b);
    }
    choose(null);
    input.oninput = draw;
  } catch {
    $("#count").textContent = "Projects are unavailable.";
    const a = el("a", "Visit my GitHub");
    a.href = "https://github.com/MubaseerAhamed";
    filters.replaceChildren(action("Retry", init), a);
  }
}
init();
reset.onclick = () => {
  input.value = "";
  choose(null);
  filters.firstChild.focus();
};
$(".controls form").onsubmit = (e) => {
  e.preventDefault();
  location.hash = "projects";
  $("#projects").focus();
  $("#projects").scrollIntoView();
};
$("#copy").onclick = async () => {
  const address = $("footer a");
  try {
    await navigator.clipboard.writeText(address.textContent);
    $("#notice").textContent = "Email copied";
  } catch {
    const r = document.createRange();
    r.selectNodeContents(address);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    $("#notice").textContent = "Email selected. Copy it manually.";
  }
};

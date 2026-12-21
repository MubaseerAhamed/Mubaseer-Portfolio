(() => {
  const root = document.documentElement,
    system = matchMedia("(prefers-color-scheme: dark)");
  let choice;
  try {
    choice = localStorage.getItem("portfolio-theme");
  } catch {}
  function apply() {
    const dark = choice ? choice === "dark" : system.matches;
    root.dataset.theme = dark ? "dark" : "light";
    const button = document.querySelector(".theme");
    if (button)
      button.setAttribute(
        "aria-label",
        dark ? "Switch to light mode" : "Switch to dark mode",
      );
  }
  apply();
  system.addEventListener("change", apply);
  document.addEventListener("DOMContentLoaded", () => {
    const button =
      document.querySelector("header .theme") ||
      document.createElement("button");
    button.type = "button";
    button.className = "theme";
    button.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';
    const header = document.querySelector("header");
    if (!header) document.body.prepend(button);
    apply();
    let timer;
    button.onclick = () => {
      root.classList.add("switching");
      choice = root.dataset.theme === "light" ? "dark" : "light";
      try {
        localStorage.setItem("portfolio-theme", choice);
      } catch {}
      apply();
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove("switching"), 350);
    };
    if (header) {
      const compact = () => header.classList.toggle("compact", scrollY > 12);
      compact();
      addEventListener("scroll", compact, { passive: true });
      new ResizeObserver(() =>
        root.style.setProperty("--bar", header.offsetHeight + "px"),
      ).observe(header);
    }
  });
})();

import { card, action, el, validate } from "/projects.mjs";
const get = (id) => document.getElementById(id),
  form = get("edit"),
  status = get("status");
let csrf,
  draft,
  index,
  stale = false;
async function request(name, data) {
  const res = await fetch(
    "/admin?action=" + name,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF": csrf },
          body: JSON.stringify(data),
        }
      : {},
  );
  const body = await res
    .json()
    .catch(() => ({
      message: "Session expired or request too large. Sign in again.",
    }));
  if (!res.ok) throw Error(body.message);
  return body;
}
function cancel() {
  form.hidden = true;
  get("sample").replaceChildren();
  get("error").textContent = "";
  get("publish").disabled = stale;
}
function edit(i) {
  index = i;
  cancel();
  form.reset();
  form.hidden = false;
  get("publish").disabled = true;
  const p = draft.projects[i];
  if (p)
    for (const k in p) {
      const field = form.elements.namedItem(k);
      if (field)
        if (k === "featured") field.checked = p[k];
        else field.value = k === "stack" ? p[k].join(", ") : p[k];
    }
  form.elements.title.focus();
}
function save(next) {
  next.projects.forEach((p, i) => (p.order = i + 1));
  validate(next.projects);
  const data = JSON.stringify(next);
  if (new Blob([data]).size > 3900000)
    throw Error("Draft too large. Publish smaller batches.");
  sessionStorage.setItem("draft", data);
  draft = next;
  cancel();
  render();
  status.textContent =
    "Draft saved in this tab." +
    (stale ? " Main has changed. Reconcile before publishing." : "");
}
function render() {
  const list = get("entries");
  list.replaceChildren();
  draft.projects.forEach((p, i) => {
    const row = el("article", "", "row");
    row.append(
      el("strong", i + 1 + ". " + p.title + (p.featured ? " ★" : "")),
      action("Edit", () => edit(i)),
    );
    for (const n of [-1, 1])
      if (draft.projects[i + n])
        row.append(
          action(n < 0 ? "Move up" : "Move down", () => {
            const next = structuredClone(draft);
            next.projects.splice(i + n, 0, ...next.projects.splice(i, 1));
            save(next);
          }),
        );
    row.append(
      action("Delete", () => {
        if (!confirm("Remove " + p.title + " from the draft list?")) return;
        const next = structuredClone(draft);
        next.projects.splice(i, 1);
        delete next.uploads[p.slug];
        save(next);
      }),
    );
    list.append(row);
  });
}
async function update(preview) {
  if (!form.reportValidity()) return;
  try {
    const next = structuredClone(draft),
      old = next.projects[index];
    const p = {
      ...old,
      ...Object.fromEntries(new FormData(form)),
      slug: old?.slug || "project-" + crypto.randomUUID(),
      order: index + 1,
      featured: form.elements.featured.checked,
    };
    p.stack = p.stack.split(",").map((t) => t.trim());
    const file = get("upload").files[0];
    if (file) {
      if (
        file.size > 2097152 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error("Choose a PNG, JPEG or WebP under 2 MB.");
      const reader = new FileReader();
      next.uploads[p.slug] = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }
    const data = next.uploads[p.slug];
    if (data && !p.alt.trim()) throw Error("Describe the thumbnail.");
    if (p.featured) next.projects.forEach((q) => (q.featured = false));
    next.projects[index] = p;
    validate(next.projects);
    if (preview) {
      const sample = get("sample");
      sample.replaceChildren(
        card(p, data ? "data:image/webp;base64," + data : undefined),
      );
      sample.scrollIntoView();
    } else save(next);
  } catch (e) {
    get("error").textContent = e.message;
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  update(false);
};
get("preview").onclick = () => update(true);
get("new").onclick = () => edit(draft.projects.length);
get("cancel").onclick = cancel;
get("discard").onclick = () => {
  if (confirm("Discard all changes in this tab?")) {
    sessionStorage.removeItem("draft");
    location.reload();
  }
};
get("logout").onclick = async () => {
  try {
    sessionStorage.removeItem("draft");
    await request("logout", {});
    location.replace("/admin");
  } catch (e) {
    status.textContent = e.message;
  }
};
get("publish").onclick = async () => {
  if (!confirm("Submit the saved project list to GitHub for production?"))
    return;
  get("controls").inert = true;
  status.textContent = "Submitting…";
  try {
    const r = await request("publish", draft);
    sessionStorage.removeItem("draft");
    status.textContent = r.message;
    get("controls").hidden = true;
    status.append(action("Reload", () => location.reload()));
  } catch (e) {
    status.textContent = e.message;
  } finally {
    get("controls").inert = false;
  }
};
try {
  const data = await request("data");
  csrf = data.csrf;
  draft = JSON.parse(sessionStorage.getItem("draft")) || {
    sha: data.sha,
    projects: data.projects,
    uploads: {},
  };
  stale = data.sha !== draft.sha;
  status.textContent = stale
    ? "Main changed. Keep a copy of your edits and discard the outdated draft before reapplying them."
    : "Signed in as Mubaseer Ahamed";
  get("controls").hidden = false;
  cancel();
  render();
} catch (e) {
  status.textContent = e.message;
}

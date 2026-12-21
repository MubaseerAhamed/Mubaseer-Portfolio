import { card, action, el, validate } from "/projects.mjs";
const get = (id) => document.getElementById(id),
  form = get("edit"),
  status = get("status");
let original = [],
  live,
  csrf,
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
  const body = await res.json().catch(() => ({
    message: "Session expired or request too large. Sign in again.",
  }));
  if (!res.ok) throw Error(body.message);
  return body;
}
function cancel() {
  form.hidden = true;
  get("sample").replaceChildren();
  get("error").textContent = "";
  get("publish").disabled = stale || !sessionStorage.getItem("draft");
  get("entries").inert = false;
  get("new").disabled = false;
  get("discard").disabled = !sessionStorage.getItem("draft");
}
function edit(i) {
  index = i;
  cancel();
  form.reset();
  form.hidden = false;
  get("publish").disabled = true;
  get("entries").inert = true;
  get("new").disabled = true;
  get("discard").disabled = true;
  const p = draft.projects[i];
  get("heading").textContent = p ? "Edit project" : "New project";
  showThumb(p);
  if (p)
    for (const k in p) {
      const field = form.elements.namedItem(k);
      if (field)
        if (k === "featured") field.checked = p[k];
        else field.value = k === "stack" ? p[k].join(", ") : p[k];
    }
  form.elements.title.focus();
  form.scrollIntoView({ block: "start" });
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
const imageOf = (p) =>
  draft.uploads[p.slug]
    ? "data:image/webp;base64," + draft.uploads[p.slug]
    : p.image
      ? "https://mubaseer-portfolio.vercel.app/" + p.image
      : "/images/fallback.svg";
function showThumb(p) {
  const img = get("thumb");
  img.hidden = !p;
  if (p) img.src = imageOf(p);
}
const changed = (p) =>
  !!draft.uploads[p.slug] ||
  JSON.stringify(p) !== JSON.stringify(original.find((q) => q.slug === p.slug));
function render() {
  const items = draft.projects;
  get("stats").replaceChildren(
    ...Object.entries({
      "Total projects": items.length,
      Featured: items.filter((p) => p.featured).length,
      Drafts: items.filter(changed).length,
      Published: live?.failed
        ? "Unverified"
        : (live?.projects.length ?? "Checking…"),
      "Last successful publication": live?.date
        ? new Date(live.date).toLocaleString()
        : live
          ? "Unverified"
          : "Checking…",
    }).map(([label, n]) => {
      const stat = el("div", label);
      stat.append(el("strong", String(n)));
      return stat;
    }),
  );
  const query = get("search").value.toLowerCase().trim();
  const list = get("entries");
  list.replaceChildren();
  draft.projects.forEach((p, i) => {
    if (
      ![p.title, p.category, ...p.stack].join(" ").toLowerCase().includes(query)
    )
      return;
    const row = el("article", "", "row");
    const img = el("img");
    img.alt = "";
    img.src = imageOf(p);
    const label = el("div");
    label.append(
      el("strong", p.title + (p.featured ? " ★" : "")),
      el(
        "small",
        p.category +
          " · " +
          (changed(p)
            ? "Draft"
            : live?.projects.some(
                  (q) => JSON.stringify(q) === JSON.stringify(p),
                )
              ? "Published"
              : "On GitHub"),
      ),
    );
    row.append(img, label);
    row.append(action("Edit", () => edit(i)));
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
  if (!list.childElementCount) list.append(el("p", "No matching projects."));
}
async function update(preview) {
  if (form.inert || !form.reportValidity()) return;
  form.inert = true;
  get("error").textContent = "Preparing project…";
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
      const bitmap = await createImageBitmap(file);
      if (bitmap.width * bitmap.height > 16000000)
        throw Error("Maximum image size is 16 megapixels.");
      const scale = Math.min(1, 1280 / bitmap.width, 800 / bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const compressed = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.9),
      );
      const reader = new FileReader();
      next.uploads[p.slug] = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result.split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(compressed);
      });
    }
    const data = next.uploads[p.slug];
    if (data && !p.alt.trim()) throw Error("Describe the thumbnail.");
    if (p.featured) next.projects.forEach((q) => (q.featured = false));
    next.projects[index] = p;
    validate(next.projects);
    get("error").textContent = "";
    if (preview) {
      const sample = get("sample");
      sample.replaceChildren(
        card(p, data ? "data:image/webp;base64," + data : undefined),
      );
      sample.scrollIntoView();
    } else save(next);
  } catch (e) {
    get("error").textContent = e.message;
  } finally {
    form.inert = false;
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
get("search").oninput = render;
get("tech").onchange = (e) => {
  const field = form.elements.stack;
  field.value = [
    ...new Set(
      [...field.value.split(",").map((t) => t.trim()), e.target.value].filter(
        Boolean,
      ),
    ),
  ].join(", ");
  e.target.value = "";
};
const drop = get("drop"),
  upload = get("upload");
drop.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add("over");
};
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove("over");
  upload.files = e.dataTransfer.files;
  upload.onchange();
};
upload.onchange = () => {
  const f = upload.files[0];
  const img = get("thumb");
  if (img.src.startsWith("blob:")) URL.revokeObjectURL(img.src);
  if (!f) return showThumb(draft.projects[index]);
  if (
    f.size > 2097152 ||
    !["image/png", "image/jpeg", "image/webp"].includes(f.type)
  ) {
    get("error").textContent = "Use a JPEG, PNG or WebP up to 2 MB.";
    upload.value = "";
    return showThumb(draft.projects[index]);
  }
  get("error").textContent = "";
  img.hidden = false;
  img.src = URL.createObjectURL(f);
};
get("publish").onclick = () => {
  const box = get("changes");
  box.replaceChildren();
  for (const p of draft.projects.filter(changed)) {
    box.append(
      el("p", p.order + ". " + p.title + (p.featured ? " · Featured" : "")),
      card(p, imageOf(p)),
    );
  }
  for (const p of original)
    if (!draft.projects.some((q) => q.slug === p.slug))
      box.append(el("p", "Delete " + p.title));
  if (!box.childElementCount) {
    status.textContent = "No changes to publish.";
    return;
  }
  get("review").showModal();
};
get("back").onclick = () => get("review").close();
get("confirm").onclick = async () => {
  get("review").close();
  get("controls").inert = true;
  get("new").disabled = true;
  status.textContent = "Validating images and checking GitHub for conflicts…";
  try {
    const r = await request("publish", draft);
    sessionStorage.removeItem("draft");
    status.textContent = r.message;
    get("controls").hidden = true;
    if (r.digest) {
      for (let n = 0; n < 12; n++) {
        await new Promise((resolve) => setTimeout(resolve, 5000));
        const check = await request("live").catch(() => null);
        if (check?.digest === r.digest && check?.sha === r.sha && check?.date) {
          status.textContent =
            "Published Successfully. Live project data verified.";
          break;
        }
      }
    }
    status.append(action("Reload", () => location.reload()));
  } catch (e) {
    status.textContent = e.message;
    get("new").disabled = false;
  } finally {
    get("controls").inert = false;
  }
};
try {
  const data = await request("data");
  original = data.projects;
  for (const name of new Set([
    ...original.flatMap((p) => p.stack),
    "React",
    "Node.js",
    "Python",
    "Power BI",
    "MySQL",
  ]))
    get("tech").add(new Option(name, name));
  for (const name of new Set(original.map((p) => p.category)))
    get("categories").append(new Option(name, name));

  csrf = data.csrf;
  draft = JSON.parse(sessionStorage.getItem("draft")) || {
    sha: data.sha,
    projects: structuredClone(data.projects),
    uploads: {},
  };
  stale = data.sha !== draft.sha;
  status.textContent = stale
    ? "Main changed. Keep a copy of your edits and discard the outdated draft before reapplying them."
    : "Signed in as Mubaseer Ahamed";
  get("controls").hidden = false;
  request("live")
    .then((data) => {
      live = data;
      render();
    })
    .catch(() => {
      live = { projects: [], date: null, failed: true };
      render();
      status.textContent =
        "Live verification unavailable. Check your connection.";
    });
  cancel();
  render();
} catch (e) {
  status.textContent = e.message;
}

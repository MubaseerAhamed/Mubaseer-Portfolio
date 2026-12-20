import { el, action, card, load, validate, problem } from "../projects.mjs";
const $ = (s) => document.querySelector(s),
  form = $("form"),
  fields = form.elements;
const storageKey = "portfolio-draft-v2";
let list = [],
  base = "",
  editing = null,
  dirty = false,
  history = [],
  imageURL = "",
  pending = false;
const status = (msg) => ($("#state").textContent = msg);
const warn = (msg) => ($("#alert").textContent = msg);
const json = JSON.stringify;
function slugFor(title) {
  const root =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "project";
  let slug = root,
    i = 2;
  while (list.some((p) => p.slug === slug)) slug = root + "-" + i++;
  return slug;
}
function read() {
  const obj = Object.fromEntries(
    [...new FormData(form)].map(([key, value]) => [key, value.trim()]),
  );
  obj.stack = obj.stack
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  obj.featured = fields.featured.checked;
  obj.slug = editing || slugFor(obj.title);
  obj.order = list.find((p) => p.slug === editing)?.order || list.length + 1;
  return obj;
}
function draft() {
  return { base, list, editing, form: dirty ? read() : null };
}
function save() {
  $("#output").hidden = true;
  $("#result").textContent = "";
  try {
    localStorage.setItem(storageKey, json(draft()));
    status("Draft saved on this device. Changes are not published.");
  } catch {
    status("Storage unavailable. Download a backup before leaving.");
  }
}
function preview() {
  const p = read();
  if (imageURL) {
    fields.image.value = p.image = "images/" + p.slug + ".webp";
    $("#webp").download = p.slug + ".webp";
  }
  $("#issue").textContent = dirty ? problem(p) || "" : "";
  const safe = {
    ...p,
    title: p.title || "Project title",
    summary: p.summary || "Your summary appears here.",
  };
  if (problem(p)) {
    safe.live = "";
    safe.source = "";
    safe.image = "";
  }
  $("#preview").replaceChildren(card(safe, imageURL));
}
function clearImage() {
  $("#webp").removeAttribute("href");
  imageURL = "";
  $("#webp").hidden = true;
  $("#file").value = "";
  fields.image.readOnly = false;
}
function fill(p = null) {
  clearImage();
  form.reset();
  dirty = false;
  editing = p?.slug || null;
  $("#heading").textContent = p ? "Edit project" : "New project";
  if (p)
    for (const key of [
      "title",
      "summary",
      "stack",
      "category",
      "details",
      "live",
      "source",
      "image",
      "alt",
    ]) {
      fields[key].value = key === "stack" ? p.stack.join(", ") : p[key] || "";
    }
  fields.featured.checked = !!p?.featured;
  preview();
}
function discard() {
  return !dirty || confirm("Discard unsaved form changes?");
}
function start(p) {
  if (!discard()) return;
  fill(p);
  save();
  fields.title.focus();
  fields.title.scrollIntoView({ block: "center" });
}
function change(fn) {
  history.push(structuredClone(list));
  fn();
  list.forEach((p, i) => (p.order = i + 1));
  draw();
  save();
}
function draw() {
  $("#undo").disabled = !history.length;
  const rows = list.map((p, i) => {
    const row = el("li"),
      buttons = el("div", "", "actions");
    const move = (delta) =>
      change(() => {
        list.splice(i, 1);
        list.splice(i + delta, 0, p);
      });
    const up = action("↑", () => move(-1)),
      down = action("↓", () => move(1));
    up.disabled = !i;
    down.disabled = i === list.length - 1;
    up.setAttribute("aria-label", "Move " + p.title + " up");
    down.setAttribute("aria-label", "Move " + p.title + " down");
    buttons.append(
      action("Edit", () => start(p)),
      up,
      down,
      action(p.featured ? "Unfeature" : "Feature", () => {
        if (editing && !discard()) return;
        change(() => {
          const on = !p.featured;
          list.forEach((x) => (x.featured = false));
          p.featured = on;
          if (editing) fill();
        });
      }),
      action("Remove", () => {
        if (!confirm("Remove " + p.title + " from the draft list?")) return;
        change(() => {
          if (editing === p.slug) fill();
          list.splice(i, 1);
        });
      }),
    );
    row.append(el("strong", p.title + (p.featured ? " ★" : "")), buttons);
    return row;
  });
  $("ol").replaceChildren(...rows);
  preview();
}
form.oninput = (e) => {
  if (e.target.id === "file") return;
  dirty = true;
  preview();
  save();
};
form.onsubmit = (e) => {
  e.preventDefault();
  const p = read();
  if (pending || problem(p)) {
    $("#issue").textContent = pending
      ? "Wait for image conversion."
      : problem(p);
    return;
  }
  if (
    imageURL &&
    !confirm("Have you downloaded the WebP? Saving clears the temporary image.")
  )
    return;
  change(() => {
    if (p.featured) list.forEach((x) => (x.featured = false));
    if (editing) list[list.findIndex((x) => x.slug === editing)] = p;
    else list.push(p);
    fill();
  });
  $("ol").scrollIntoView({ block: "center" });
};
$("#add").onclick = () => start();
$("#cancel").onclick = () => {
  if (discard()) {
    fill();
    save();
  }
};
$("#undo").onclick = () => {
  if (!discard()) return;
  list = history.pop();
  fill();
  draw();
  save();
};
$("#file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  clearImage();
  pending = true;
  $("#file").disabled = true;
  try {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 15000000
    )
      throw Error();
    const bitmap = await createImageBitmap(file);
    const canvas = el("canvas"),
      ratio = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas
      .getContext("2d")
      .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const data = canvas.toDataURL("image/webp", 0.85);
    if (!data.startsWith("data:image/webp;")) throw Error();
    imageURL = data;
    $("#webp").href = data.replace("image/webp", "application/octet-stream");
    $("#webp").hidden = false;
    fields.image.readOnly = true;
    dirty = true;
    preview();
    save();
  } catch {
    $("#issue").textContent = "Choose a valid PNG, JPEG or WebP under 15 MB.";
  } finally {
    pending = false;
    $("#file").disabled = false;
  }
};
function download(name, text) {
  const a = el("a");
  a.download = name;
  a.href = "data:application/json;charset=utf-8," + encodeURIComponent(text);
  document.body.append(a);
  a.click();
  a.remove();
}
function backup() {
  download("portfolio-draft-backup.json", json(draft(), null, 2));
}
$("#backup").onclick = backup;
const stale =
  "The deployed list has changed. Back up your draft, refresh and reconcile changes before using GitHub.";
async function init(reset = false) {
  let current;
  try {
    current = await load();
  } catch {
    warn(
      "Cannot load projects. Retry with Refresh & reset or visit the GitHub repository.",
    );
    return;
  }
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem(storageKey));
  } catch {}
  if (reset && (stored || !$("#workspace").hidden)) {
    if (
      !confirm(
        "Download a JSON backup and replace the draft with the deployed list?",
      )
    )
      return;
    if ($("#workspace").hidden)
      download("portfolio-old-draft.json", json(stored, null, 2));
    else backup();
    stored = null;
  }
  warn("");
  history = [];
  base = json(current);
  list = current;
  fill();
  if (stored) {
    try {
      list = validate(stored.list);
      base = stored.base;
      if (stored.form) {
        fill(stored.form);
        editing = stored.editing;
        dirty = true;
      } else if (stored.editing)
        fill(list.find((x) => x.slug === stored.editing));
      if (json(current) !== base) warn(stale);
    } catch {
      warn("Unreadable draft. Download a backup before resetting.");
      $("#backup").onclick = () => download("old-draft.json", json(stored));
      return;
    }
  }
  $("#workspace").hidden = false;
  draw();
  if (reset) save();
  else
    status(
      stored
        ? "Local draft restored. Check image uploads before export."
        : "Loaded the deployed list. Save each form to the draft before exporting.",
    );
}
$("#refresh").onclick = () => init(true);
async function exportList(copy) {
  const result = $("#result"),
    out = $("#output");
  out.hidden = true;
  try {
    const current = await load();
    if (json(current) !== base) {
      warn(stale);
      result.textContent = stale;
      return;
    }
    if (dirty || pending) {
      result.textContent = "Save or discard your open form first.";
      return;
    }
    const text = json(validate(list), null, 2) + "\n";
    if (copy) {
      try {
        await navigator.clipboard.writeText(text);
        result.textContent =
          "List copied. Review the GitHub diff before committing.";
      } catch {
        out.hidden = false;
        out.value = text;
        out.select();
        result.textContent =
          "Clipboard unavailable. Press Ctrl+C to copy the selected list.";
      }
    } else {
      download("projects.json", text);
      result.textContent = "JSON downloaded. No changes published.";
    }
  } catch (e) {
    result.textContent =
      "Export stopped. Check your connection and data. " + e.message;
  }
}
$("#copy").onclick = () => exportList(true);
$("#download").onclick = () => exportList(false);
init();

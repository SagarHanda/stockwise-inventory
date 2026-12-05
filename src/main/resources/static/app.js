"use strict";

const $ = (id) => document.getElementById(id);
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});
const number = new Intl.NumberFormat("en-IN");
const levels = ["In stock", "Low stock", "Out of stock"];
const colors = ["good", "low", "out"];
const views = {
  overview: [
    "Overview",
    "Inventory overview",
    "A live snapshot of your products and stock levels.",
  ],
  catalog: [
    "Product catalog",
    "Product catalog",
    "Browse, filter and manage your inventory.",
  ],
  restock: [
    "Restock queue",
    "Restock queue",
    "Products at or below their reorder level, with empty shelves first.",
  ],
};
let products = [],
  page = 1,
  view,
  editing,
  mode,
  toastTimer,
  loadId = 0;
let loaded = false;
function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function level(p) {
  return p.quantity === 0 ? 2 : p.quantity <= p.reorderLevel ? 1 : 0;
}
function priority(a, b) {
  return (
    level(b) - level(a) ||
    a.quantity - b.quantity ||
    a.name.localeCompare(b.name)
  );
}
function message(text) {
  $("toast").textContent = text;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4000);
}
async function api(path = "", method = "GET", body) {
  const response = await fetch("/api/products" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const details = await response.json().catch(() => ({}));
    throw new Error(
      details.message ||
        "Request failed (" + response.status + "). Please retry.",
    );
  }
  return response.status === 204 ? null : response.json();
}
async function load() {
  const request = ++loadId;
  try {
    const data = await api();
    if (request !== loadId) return;
    products = data;
    loaded = true;
    const selected = $("category").value;
    const names = [...new Set(products.map((p) => p.category))].sort();
    $("category").replaceChildren(
      new Option("All categories", ""),
      ...names.map((s) => new Option(s, s)),
    );
    if (names.includes(selected)) $("category").value = selected;
    render();
  } catch (error) {
    if (request !== loadId) return;
    $("empty").textContent = loaded
      ? "Refresh failed. Showing last loaded data."
      : "Inventory could not load. Use Refresh to retry.";
    message(error.message);
  }
}
function render() {
  if (!loaded) return;
  const counts = levels.map(
    (_, i) => products.filter((p) => level(p) === i).length,
  );
  const pending = products.filter(level).sort(priority);
  const totals = [
    ["▦", "Total products", number.format(products.length)],
    [
      "▤",
      "Units on hand",
      number.format(products.reduce((n, p) => n + p.quantity, 0)),
    ],
    [
      "₹",
      "Inventory value",
      money.format(
        products.reduce(
          (n, p) => n + Math.round(p.unitPrice * 100) * p.quantity,
          0,
        ) / 100,
      ),
    ],
    ["⚑", "Need restock", number.format(pending.length)],
  ];
  $("metrics").innerHTML = totals
    .map(
      ([icon, label, value]) =>
        '<article class="metric"><label><i aria-hidden="true">' +
        icon +
        "</i>" +
        label +
        "</label><strong>" +
        value +
        "</strong></article>",
    )
    .join("");
  $("healthy").textContent =
    (products.length ? Math.round((100 * counts[0]) / products.length) : 0) +
    "%";
  $("bar").innerHTML = counts
    .map((n, i) =>
      n ? '<span class="' + colors[i] + '" style="flex:' + n + '"></span>' : "",
    )
    .join("");
  $("legend").innerHTML = levels
    .map(
      (s, i) =>
        '<span class="' +
        colors[i] +
        '"><i></i>' +
        s +
        " · " +
        counts[i] +
        "</span>",
    )
    .join("");
  $("priorities").innerHTML =
    pending
      .slice(0, 3)
      .map(
        (p) =>
          '<button class="priority" data-adjust="' +
          p.id +
          '">' +
          escapeHtml(p.name) +
          "<span>" +
          p.quantity +
          " left ↗</span></button>",
      )
      .join("") || '<p class="small">All stock levels are healthy.</p>';
  const query = $("search").value.trim().toLowerCase();
  const filtered = (view === "restock" ? pending : products).filter(
    (p) =>
      (p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query)) &&
      (!$("category").value || p.category === $("category").value) &&
      (!$("status").value || levels[level(p)] === $("status").value),
  );
  const size = 6,
    pages = Math.max(1, Math.ceil(filtered.length / size));
  page = Math.max(1, Math.min(page, pages));
  const offset = (page - 1) * size;
  $("rows").innerHTML = filtered
    .slice(offset, offset + size)
    .map((p) => {
      const i = level(p);
      return (
        '<tr><td><div class="product"><span class="tile t' +
        (p.id % 4) +
        '" aria-hidden="true">' +
        escapeHtml(p.name[0]) +
        "</span><div><strong>" +
        escapeHtml(p.name) +
        '</strong><small class="sku">' +
        escapeHtml(p.sku) +
        "</small></div></div></td><td>" +
        escapeHtml(p.category) +
        "</td><td>" +
        number.format(p.quantity) +
        "</td><td>" +
        money.format(p.unitPrice) +
        '</td><td><span class="badge ' +
        colors[i] +
        '">' +
        levels[i] +
        '</span></td><td><div class="actions"><button data-adjust="' +
        p.id +
        '">Adjust</button><button data-edit="' +
        p.id +
        '">Edit</button></div></td></tr>'
      );
    })
    .join("");
  $("empty").textContent = filtered.length
    ? ""
    : products.length
      ? "No products match this view."
      : "Add your first product to start tracking stock.";
  $("count").textContent = filtered.length
    ? offset +
      1 +
      "–" +
      Math.min(offset + size, filtered.length) +
      " of " +
      filtered.length +
      " products"
    : "0 products";
  $("page").textContent = page + " / " + pages;
  $("prev").disabled = page === 1;
  $("next").disabled = page === pages;
}
function navigate() {
  const hash = location.hash.slice(1);
  view = Object.hasOwn(views, hash) ? hash : "overview";
  const [label, title, subtitle] = views[view];
  $("crumb").textContent = label;
  $("title").textContent = title;
  $("subtitle").textContent = subtitle;
  $("tableTitle").textContent =
    view === "restock" ? "Products to replenish" : "Product catalog";
  $("overview").hidden = view !== "overview";
  document.querySelectorAll("nav a").forEach((a) => {
    const active = a.hash === "#" + view;
    a.classList.toggle("active", active);
    if (active) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  $("search").value = $("category").value = $("status").value = "";
  $("status").options[1].disabled = view === "restock";
  page = 1;
  render();
}
function field(key, label, value, attributes, wide = false) {
  return (
    '<label class="' +
    (wide ? "wide" : "") +
    '">' +
    label +
    '<input name="' +
    key +
    '" value="' +
    escapeHtml(value ?? "") +
    '" required ' +
    attributes +
    "></label>"
  );
}
function openForm(action, product) {
  mode = action;
  editing = product;
  const p = product || {};
  $("modalTitle").textContent = {
    add: "Add product",
    edit: "Edit product",
    adjust: "Adjust stock",
    remove: "Delete product?",
  }[mode];
  $("save").textContent = {
    add: "Add product",
    edit: "Save changes",
    adjust: "Apply adjustment",
    remove: "Delete product",
  }[mode];
  $("formError").textContent = "";
  document.querySelector(".delete")?.remove();
  if (mode === "adjust") {
    $("fields").innerHTML =
      "<p><strong>" +
      escapeHtml(p.name) +
      "</strong><br>" +
      p.quantity +
      " units on hand · reorder at " +
      p.reorderLevel +
      '</p><label>Movement<select name="direction"><option value="1">Receive stock</option><option value="-1">Issue stock</option></select></label>' +
      field(
        "units",
        "Units",
        1,
        'type="number" min="1" max="1000000" step="1"',
      );
  } else if (mode === "remove") {
    $("fields").innerHTML =
      "<p>Permanently delete <strong>" +
      escapeHtml(p.name) +
      "</strong> (" +
      escapeHtml(p.sku) +
      ") from inventory?</p>";
  } else {
    $("fields").innerHTML =
      field("name", "Product name", p.name, 'maxlength="100"', true) +
      field(
        "sku",
        "SKU",
        p.sku,
        'maxlength="32" pattern="[A-Za-z0-9][A-Za-z0-9_\\-]{0,31}" title="Letters, numbers, underscores or hyphens"',
      ) +
      field(
        "category",
        "Category",
        p.category,
        'maxlength="60" list="categories"',
      ) +
      '<datalist id="categories">' +
      [...new Set(products.map((x) => x.category))]
        .map((x) => '<option value="' + escapeHtml(x) + '">')
        .join("") +
      "</datalist>" +
      field(
        "quantity",
        "Quantity on hand",
        p.quantity ?? 0,
        'type="number" min="0" max="1000000" step="1"',
      ) +
      field(
        "reorderLevel",
        "Reorder level",
        p.reorderLevel ?? 5,
        'type="number" min="0" max="1000000" step="1"',
      ) +
      field(
        "unitPrice",
        "Unit price (₹)",
        p.unitPrice ?? "",
        'type="number" min="0" max="9999999999.99" step="0.01"',
        true,
      );
    if (mode === "edit") {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "delete danger";
      button.textContent = "Delete";
      button.onclick = () => openForm("remove", p);
      $("cancel").before(button);
    }
  }
  if (!$("dialog").open) $("dialog").showModal();
  ($("fields").querySelector("input,select") || $("cancel")).focus();
}
$("form").onsubmit = async (event) => {
  event.preventDefault();
  if ($("save").disabled) return;
  const form = Object.fromEntries(new FormData(event.target));
  const path = editing ? "/" + editing.id : "";
  $("save").disabled = $("cancel").disabled = $("close").disabled = true;
  const del = document.querySelector(".delete");
  if (del) del.disabled = true;
  try {
    if (mode === "remove")
      await api(path + "?version=" + editing.version, "DELETE");
    else if (mode === "adjust")
      await api(path + "/adjustments", "POST", {
        delta: Number(form.units) * Number(form.direction),
        version: editing.version,
      });
    else
      await api(path, editing ? "PUT" : "POST", {
        ...form,
        sku: form.sku.trim(),
        name: form.name.trim(),
        category: form.category.trim(),
        quantity: Number(form.quantity),
        reorderLevel: Number(form.reorderLevel),
        unitPrice: Number(form.unitPrice),
        version: editing?.version,
      });
    $("dialog").close();
    message(
      {
        add: "Product added",
        edit: "Changes saved",
        adjust: "Stock updated",
        remove: "Product deleted",
      }[mode],
    );
    await load();
  } catch (error) {
    $("formError").textContent = error.message;
  } finally {
    $("save").disabled = $("cancel").disabled = $("close").disabled = false;
    if (del) del.disabled = false;
  }
};
$("dialog").addEventListener("cancel", (e) => {
  if ($("save").disabled) e.preventDefault();
});
$("add").onclick = () => openForm("add");
$("close").onclick = $("cancel").onclick = () => $("dialog").close();
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-adjust],[data-edit]");
  if (!b) return;
  const p = products.find(
    (x) => x.id === Number(b.dataset.adjust || b.dataset.edit),
  );
  if (p) openForm(b.dataset.adjust ? "adjust" : "edit", p);
});
$("prev").onclick = () => {
  page--;
  render();
};
$("next").onclick = () => {
  page++;
  render();
};
for (const id of ["search", "category", "status"])
  $(id).addEventListener("input", () => {
    page = 1;
    render();
  });
$("refresh").onclick = load;
$("date").textContent = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
}).format(new Date());
window.addEventListener("hashchange", navigate);
navigate();
load();

/* ══════════════════════════════════════════════════════════
   SmartMIS  –  app.js
   All CRUD ops + edit modal + orders fully wired
   ══════════════════════════════════════════════════════════ */

const API_BASE = "http://localhost:5000/api";

// ── State ────────────────────────────────────────────────────────────────────
let currentPage = "dashboard";
let employees   = [];
let products    = [];
let orders      = [];
let stats       = {};
let editingId   = null;   // tracks which employee is being edited

// ── Boot ─────────────────────────────────────────────────────────────────────
window.onload = async () => {
  await loadData();
  render();
};

// ── Data layer ───────────────────────────────────────────────────────────────
async function api(path, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

async function loadData() {
  try {
    [employees, products, orders, stats] = await Promise.all([
      api("/employees"),
      api("/products"),
      api("/orders"),
      api("/stats"),
    ]);
  } catch (err) {
    console.error("Load error:", err);
    showToast("Could not reach the server – is Flask running?", "error");
  }
}

// ── Navigation ───────────────────────────────────────────────────────────────
function navigate(page, el) {
  currentPage = page;
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
  el.classList.add("active");
  document.getElementById("route").innerText =
    page.charAt(0).toUpperCase() + page.slice(1);
  render();
}

// ── Render ───────────────────────────────────────────────────────────────────
function render() {
  const content = document.getElementById("content");
  content.innerHTML = "";

  if (currentPage === "dashboard") renderDashboard(content);
  if (currentPage === "employees") renderEmployees(content);
  if (currentPage === "inventory") renderInventory(content);
  if (currentPage === "orders")    renderOrders(content);
}

// ── Dashboard ────────────────────────────────────────────────────────────────
function renderDashboard(el) {
  el.innerHTML = `
    <div class="grid four">
      <div class="stat">
        <span class="stat-icon">💰</span>
        <h3>Revenue</h3>
        <p>R ${(stats.revenue || 0).toLocaleString("en-ZA", {minimumFractionDigits:2})}</p>
      </div>
      <div class="stat">
        <span class="stat-icon">📦</span>
        <h3>Orders</h3>
        <p>${stats.orders || 0}</p>
      </div>
      <div class="stat">
        <span class="stat-icon">👤</span>
        <h3>Employees</h3>
        <p>${stats.employees || 0}</p>
      </div>
      <div class="stat ${stats.low_stock > 0 ? "warn" : ""}">
        <span class="stat-icon">⚠️</span>
        <h3>Low Stock Items</h3>
        <p>${stats.low_stock || 0}</p>
      </div>
    </div>

    <div class="grid two" style="margin-top:16px">
      <div class="card">
        <h3>Recent Orders</h3>
        <table>
          <tr><th>Customer</th><th>Total</th><th>Status</th></tr>
          ${orders.slice(0,5).map(o => `
            <tr>
              <td>${o.customer}</td>
              <td>R ${parseFloat(o.total).toLocaleString("en-ZA",{minimumFractionDigits:2})}</td>
              <td><span class="badge ${badgeClass(o.status)}">${o.status}</span></td>
            </tr>
          `).join("") || "<tr><td colspan='3' class='empty'>No orders yet</td></tr>"}
        </table>
      </div>

      <div class="card">
        <h3>Team</h3>
        <table>
          <tr><th>Name</th><th>Role</th><th>Status</th></tr>
          ${employees.slice(0,5).map(e => `
            <tr>
              <td>${e.name}</td>
              <td>${e.role}</td>
              <td><span class="badge ${badgeClass(e.status)}">${e.status}</span></td>
            </tr>
          `).join("") || "<tr><td colspan='3' class='empty'>No employees yet</td></tr>"}
        </table>
      </div>
    </div>
  `;
}

// ── Employees ────────────────────────────────────────────────────────────────
function renderEmployees(el) {
  el.innerHTML = `
    <div class="card">
      <h3>Add Employee</h3>
      <div class="form-row">
        <input id="e-name"   placeholder="Full Name" />
        <input id="e-role"   placeholder="Role" />
        <input id="e-dept"   placeholder="Department" />
        <select id="e-status">
          <option value="">-- Status --</option>
          <option>Active</option>
          <option>On Leave</option>
          <option>Inactive</option>
        </select>
        <button onclick="addEmployee()">+ Add</button>
      </div>
    </div>

    <div class="card">
      <h3>Employee List <span class="count">${employees.length}</span></h3>
      <table>
        <tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th><th>Actions</th></tr>
        ${employees.length ? employees.map(e => `
          <tr>
            <td>${e.name}</td>
            <td>${e.role}</td>
            <td>${e.dept}</td>
            <td><span class="badge ${badgeClass(e.status)}">${e.status}</span></td>
            <td class="actions">
              <button class="btn-sm" onclick="openEditModal(${e.id},'${esc(e.name)}','${esc(e.role)}','${esc(e.dept)}','${esc(e.status)}')">✏️ Edit</button>
              <button class="btn-sm danger" onclick="deleteEmployee(${e.id})">🗑 Delete</button>
            </td>
          </tr>
        `).join("") : `<tr><td colspan="5" class="empty">No employees found</td></tr>`}
      </table>
    </div>
  `;
}

// ── Inventory ────────────────────────────────────────────────────────────────
function renderInventory(el) {
  el.innerHTML = `
    <div class="card">
      <h3>Add Product</h3>
      <div class="form-row">
        <input id="p-name"  placeholder="Product Name" />
        <input id="p-price" placeholder="Price (R)" type="number" step="0.01" />
        <input id="p-stock" placeholder="Stock Qty"  type="number" />
        <button onclick="addProduct()">+ Add</button>
      </div>
    </div>

    <div class="card">
      <h3>Products <span class="count">${products.length}</span></h3>
      <table>
        <tr><th>Name</th><th>Price</th><th>Stock</th><th>Actions</th></tr>
        ${products.length ? products.map(p => `
          <tr class="${p.stock < 10 ? "low-stock-row" : ""}">
            <td>${p.name}</td>
            <td>R ${parseFloat(p.price).toLocaleString("en-ZA",{minimumFractionDigits:2})}</td>
            <td>${p.stock < 10 ? `⚠️ ${p.stock}` : p.stock}</td>
            <td class="actions">
              <button class="btn-sm danger" onclick="deleteProduct(${p.id})">🗑 Delete</button>
            </td>
          </tr>
        `).join("") : `<tr><td colspan="4" class="empty">No products found</td></tr>`}
      </table>
    </div>
  `;
}

// ── Orders ───────────────────────────────────────────────────────────────────
function renderOrders(el) {
  el.innerHTML = `
    <div class="card">
      <h3>New Order</h3>
      <div class="form-row">
        <input id="o-customer" placeholder="Customer Name" />
        <input id="o-total"    placeholder="Total (R)" type="number" step="0.01" />
        <select id="o-status">
          <option value="">-- Status --</option>
          <option>Pending</option>
          <option>Processing</option>
          <option>Completed</option>
          <option>Cancelled</option>
        </select>
        <button onclick="addOrder()">+ Add</button>
      </div>
    </div>

    <div class="card">
      <h3>Orders <span class="count">${orders.length}</span></h3>
      <table>
        <tr><th>ID</th><th>Customer</th><th>Total</th><th>Status</th><th>Date</th><th>Actions</th></tr>
        ${orders.length ? orders.map(o => `
          <tr>
            <td>#${o.id}</td>
            <td>${o.customer}</td>
            <td>R ${parseFloat(o.total).toLocaleString("en-ZA",{minimumFractionDigits:2})}</td>
            <td>
              <select class="status-select" onchange="updateOrderStatus(${o.id}, this.value)">
                ${["Pending","Processing","Completed","Cancelled"].map(s =>
                  `<option ${o.status===s?"selected":""}>${s}</option>`
                ).join("")}
              </select>
            </td>
            <td>${o.created_at ? new Date(o.created_at).toLocaleDateString("en-ZA") : "—"}</td>
            <td class="actions">
              <span class="badge ${badgeClass(o.status)}">${o.status}</span>
            </td>
          </tr>
        `).join("") : `<tr><td colspan="6" class="empty">No orders found</td></tr>`}
      </table>
    </div>
  `;
}

// ── Employee CRUD ─────────────────────────────────────────────────────────────
async function addEmployee() {
  const data = {
    name:   val("e-name"),
    role:   val("e-role"),
    dept:   val("e-dept"),
    status: val("e-status"),
  };
  if (!data.name || !data.role || !data.dept || !data.status)
    return showToast("Please fill in all fields", "error");

  try {
    await api("/employees/add", { method:"POST", body: JSON.stringify(data) });
    showToast("Employee added ✓");
    await loadData(); render();
  } catch (e) { showToast("Failed to add employee", "error"); }
}

async function deleteEmployee(id) {
  if (!confirm("Delete this employee?")) return;
  try {
    await api(`/employees/delete/${id}`, { method:"DELETE" });
    showToast("Employee deleted");
    await loadData(); render();
  } catch (e) { showToast("Delete failed", "error"); }
}

// ── Edit Modal ────────────────────────────────────────────────────────────────
function openEditModal(id, name, role, dept, status) {
  editingId = id;
  document.getElementById("edit-name").value   = name;
  document.getElementById("edit-role").value   = role;
  document.getElementById("edit-dept").value   = dept;
  document.getElementById("edit-status").value = status;
  document.getElementById("modal").classList.remove("hidden");
}

function closeModal() {
  editingId = null;
  document.getElementById("modal").classList.add("hidden");
}

async function saveEdit() {
  const data = {
    name:   document.getElementById("edit-name").value,
    role:   document.getElementById("edit-role").value,
    dept:   document.getElementById("edit-dept").value,
    status: document.getElementById("edit-status").value,
  };
  if (!data.name || !data.role) return showToast("Name and role required", "error");

  try {
    await api(`/employees/update/${editingId}`, { method:"PUT", body: JSON.stringify(data) });
    showToast("Employee updated ✓");
    closeModal();
    await loadData(); render();
  } catch (e) { showToast("Update failed", "error"); }
}

// ── Product CRUD ──────────────────────────────────────────────────────────────
async function addProduct() {
  const data = {
    name:  val("p-name"),
    price: parseFloat(val("p-price")),
    stock: parseInt(val("p-stock")),
  };
  if (!data.name || isNaN(data.price) || isNaN(data.stock))
    return showToast("Please fill in all fields", "error");

  try {
    await api("/products/add", { method:"POST", body: JSON.stringify(data) });
    showToast("Product added ✓");
    await loadData(); render();
  } catch (e) { showToast("Failed to add product", "error"); }
}

async function deleteProduct(id) {
  if (!confirm("Delete this product?")) return;
  try {
    await api(`/products/delete/${id}`, { method:"DELETE" });
    showToast("Product deleted");
    await loadData(); render();
  } catch (e) { showToast("Delete failed", "error"); }
}

// ── Order CRUD ────────────────────────────────────────────────────────────────
async function addOrder() {
  const data = {
    customer: val("o-customer"),
    total:    parseFloat(val("o-total")),
    status:   val("o-status"),
  };
  if (!data.customer || isNaN(data.total) || !data.status)
    return showToast("Please fill in all fields", "error");

  try {
    await api("/orders/add", { method:"POST", body: JSON.stringify(data) });
    showToast("Order created ✓");
    await loadData(); render();
  } catch (e) { showToast("Failed to create order", "error"); }
}

async function updateOrderStatus(id, status) {
  try {
    await api(`/orders/status/${id}`, { method:"PUT", body: JSON.stringify({ status }) });
    showToast("Status updated ✓");
    await loadData();
    // re-render without full rebuild to avoid resetting dropdown focus
  } catch (e) { showToast("Update failed", "error"); }
}

// ── Utilities ─────────────────────────────────────────────────────────────────
function val(id) {
  return (document.getElementById(id)?.value || "").trim();
}

function esc(str) {
  return String(str).replace(/'/g, "\\'");
}

function badgeClass(status) {
  const map = {
    "Active": "green", "Completed": "green",
    "On Leave": "yellow", "Processing": "yellow", "Pending": "yellow",
    "Inactive": "red", "Cancelled": "red",
  };
  return map[status] || "grey";
}

let toastTimer;
function showToast(msg, type = "success") {
  const t = document.getElementById("toast");
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3000);
}

// Close modal on backdrop click
document.addEventListener("click", e => {
  if (e.target.id === "modal") closeModal();
});

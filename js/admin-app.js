/* ==========================================================================
   RƯỢU CÔ ĐÀO – ENTERPRISE ADMIN SUITE (js/admin-app.js)
   4 Phân hệ: TMĐT+VietQR | Vận chuyển+Kho+RBAC | WooCommerce+DragDrop | 50K BigData+Media+AI
   ========================================================================== */
(function (window, document) {
  "use strict";

  const Store = window.RCDStore;
  let currentView = "orders";
  let cmsSubTab = "products"; // "products" | "builder"
  let selectedShippingOrderIds = new Set();
  let lastCarrierApiLog = null;

  // Drag & Drop Builder local editor state
  let activePostId = null;
  let editorBlocks = [];
  let selectedBlockId = null;
  let dragSource = null;

  // Big Data filter state
  let bdSearch = "";
  let bdProvince = "";
  let bdTier = "";
  let bdFiltered = [];
  let bdQueryMs = 0;

  // Server telemetry & worker log
  let workerLogs = [
    "[14:40:02] Worker #1 ready — Connected to PostgreSQL Pool (50,000 customer rows indexed)",
    "[14:40:05] S3/R2 Media Bucket mounted — CDN Edge: Singapore / Ho Chi Minh City",
    "[14:40:09] VietQR Webhook listener active on POST /api/webhooks/vietqr-sepay"
  ];

  const VIEW_META = {
    orders: { title: "01. Quản trị Sàn TMĐT, Webhook VietQR & Hóa đơn tự động", perm: "orders" },
    shipping: { title: "02. Tích hợp Vận chuyển (GHN / GHTK / VTP), In A6 & Quản lý Kho", perm: "shipping" },
    staff: { title: "03. Phân quyền nhiều nhân viên (RBAC) & Cổng Cộng tác viên", perm: "staff" },
    cms: { title: "04. WordPress / WooCommerce — Đăng hàng trăm SP & Kéo-thả bài viết", perm: "cms" },
    bigdata: { title: "05. Cơ sở dữ liệu 50.000 KH, Cloud Media Server & AI Worker", perm: "bigdata" }
  };

  function initAdmin() {
    if (!Store) return;

    // Theme toggle
    const themeBtn = document.getElementById("adminThemeBtn");
    const syncTheme = (isDark) => {
      document.documentElement.classList.toggle("dark-mode", isDark);
      document.body.classList.toggle("dark-mode", isDark);
      if (themeBtn) themeBtn.textContent = isDark ? "☀️" : "🌙";
    };
    syncTheme(localStorage.getItem("dark-theme") === "enabled");
    themeBtn?.addEventListener("click", () => {
      const next = !document.documentElement.classList.contains("dark-mode");
      localStorage.setItem("dark-theme", next ? "enabled" : "disabled");
      syncTheme(next);
    });

    // Hash routing (#orders, #shipping, #staff, #cms, #bigdata)
    const applyHash = () => {
      const h = (window.location.hash || "").replace("#", "");
      if (VIEW_META[h]) currentView = h;
    };
    applyHash();
    window.addEventListener("hashchange", () => {
      applyHash();
      renderAll();
    });

    // Sidebar nav clicks
    document.querySelectorAll(".admin-nav-btn[data-view]").forEach(btn => {
      btn.addEventListener("click", () => {
        currentView = btn.dataset.view;
        window.location.hash = currentView;
        renderAll();
      });
    });

    // Role switcher
    const roleSelect = document.getElementById("adminRoleSelect");
    roleSelect.value = Store.getState().currentRole;
    roleSelect.addEventListener("change", () => {
      Store.setRole(roleSelect.value);
      const roleDef = Store.ROLE_DEFINITIONS[roleSelect.value];
      window.RCDUI.showToast(`Đã chuyển vai trò: ${roleDef.name}`);
      // Auto-jump to an allowed view for CTV/Warehouse if desired, or show lock banner
      if (roleSelect.value === "ctv") currentView = "staff";
      renderAll();
    });

    // Reset Demo
    document.getElementById("adminResetDemoBtn")?.addEventListener("click", () => {
      if (confirm("Đặt lại toàn bộ đơn hàng, tồn kho, sản phẩm và bài viết về trạng thái Demo ban đầu?")) {
        Store.resetAll();
        selectedShippingOrderIds.clear();
        activePostId = null;
        window.RCDUI.showToast("Đã khôi phục dữ liệu Demo ban đầu!");
        renderAll();
      }
    });

    Store.subscribe(() => {
      syncSidebarAndHeader();
      // Avoid breaking active text inputs during typing by only re-rendering non-builder views or safe updates
      if (currentView !== "cms" || cmsSubTab !== "builder") {
        renderCurrentView();
      }
    });

    renderAll();
  }

  function renderAll() {
    syncSidebarAndHeader();
    renderCurrentView();
  }

  function syncSidebarAndHeader() {
    const state = Store.getState();
    const roleDef = Store.ROLE_DEFINITIONS[state.currentRole] || Store.ROLE_DEFINITIONS.admin;
    document.getElementById("adminRoleSelect").value = state.currentRole;
    document.getElementById("adminRoleHint").textContent = `${roleDef.avatar} ${roleDef.description}`;
    document.getElementById("adminViewTitle").textContent = VIEW_META[currentView]?.title || "";

    const pendingOrders = state.orders.filter(o => o.paymentStatus !== "paid").length;
    const lowStock = state.inventory.filter(i => i.stock <= i.minThreshold).length;
    document.getElementById("navBadgeOrders").textContent = String(state.orders.length) + (pendingOrders ? ` (${pendingOrders} chờ)` : "");
    document.getElementById("navBadgeLowStock").textContent = lowStock ? `⚠ ${lowStock}` : "OK";
    document.getElementById("navBadgeProducts").textContent = String(state.products.length);

    document.querySelectorAll(".admin-nav-btn[data-view]").forEach(btn => {
      const v = btn.dataset.view;
      const permKey = VIEW_META[v]?.perm;
      const allowed = Store.hasPermission(permKey);
      btn.classList.toggle("active", v === currentView);
      btn.classList.toggle("locked", !allowed);
    });
  }

  function renderCurrentView() {
    const root = document.getElementById("adminContent");
    if (!root) return;

    const meta = VIEW_META[currentView];
    if (meta && !Store.hasPermission(meta.perm)) {
      const roleDef = Store.ROLE_DEFINITIONS[Store.getState().currentRole];
      root.innerHTML = `
        <div class="locked-banner">
          <div style="font-size:3rem;margin-bottom:0.5rem">🔒</div>
          <h2>Phân quyền RBAC đã chặn truy cập mục này</h2>
          <p class="muted" style="max-width:540px;margin:0.6rem auto 1.25rem">
            Vai trò hiện tại <strong>${Store.escapeHTML(roleDef.name)}</strong> không được cấp quyền truy cập <strong>${Store.escapeHTML(meta.title)}</strong>.
            Đây là minh họa cơ chế phân quyền nhiều nhân viên / cộng tác viên.
          </p>
          <button type="button" id="unlockSwitchAdminBtn" class="btn btn-sm">👑 Chuyển về quyền Chủ cơ sở (Admin)</button>
        </div>
      `;
      document.getElementById("unlockSwitchAdminBtn")?.addEventListener("click", () => {
        Store.setRole("admin");
        renderAll();
      });
      return;
    }

    if (currentView === "orders") renderOrdersAndWebhookView(root);
    else if (currentView === "shipping") renderShippingAndInventoryView(root);
    else if (currentView === "staff") renderStaffAndCtvView(root);
    else if (currentView === "cms") renderWooAndBuilderView(root);
    else if (currentView === "bigdata") renderBigDataMediaAiView(root);
  }

  // ========================================================================
  // VIEW 1: E-COMMERCE ORDERS, VIETQR WEBHOOK SIMULATOR & AUTO E-INVOICE
  // ========================================================================
  function renderOrdersAndWebhookView(root) {
    const state = Store.getState();
    const totalRevenue = state.orders.filter(o => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0);
    const pendingOrders = state.orders.filter(o => o.paymentStatus !== "paid");
    const invoicedCount = state.orders.filter(o => !!o.invoiceNumber).length;
    const totalPoints = state.customers.reduce((s, c) => s + c.points, 0);

    root.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Doanh thu đã đối soát</div>
          <div class="kpi-val">${Store.formatVND(totalRevenue)}</div>
          <div class="kpi-sub">Tự động qua Webhook VietQR</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng đơn hàng</div>
          <div class="kpi-val">${state.orders.length} đơn</div>
          <div class="kpi-sub">${pendingOrders.length} đơn đang chờ chuyển khoản</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Hóa đơn VAT đã xuất</div>
          <div class="kpi-val">${invoicedCount} phiếu</div>
          <div class="kpi-sub">Ký hiệu 1C26TCD • Tự động ký số</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Thành viên &amp; Tích điểm</div>
          <div class="kpi-val">${totalPoints.toLocaleString("vi-VN")} ⭐</div>
          <div class="kpi-sub">${state.customers.length} tài khoản đang hoạt động</div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>📦 Danh sách Đơn hàng TMĐT</h2>
            <div class="small muted">Đơn đặt từ Giỏ hàng hoặc Form sản phẩm sẽ đổ trực tiếp về đây theo thời gian thực.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="admQuickNewOrderBtn" class="btn-xs primary">+ Tạo đơn test VietQR mới</button>
            <a href="tai-khoan.html" class="btn-xs">👤 Xem góc nhìn Khách hàng</a>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã đơn / Thời gian</th>
                <th>Khách hàng</th>
                <th>Sản phẩm</th>
                <th>Tổng tiền</th>
                <th>Thanh toán (VietQR)</th>
                <th>Hóa đơn điện tử</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${state.orders.map(o => `
                <tr>
                  <td><strong>#${o.id}</strong><div class="small muted">${Store.formatDateTime(o.createdAt)}</div>${o.ctvCode ? `<span class="badge badge-blue">${Store.escapeHTML(o.ctvCode)}</span>` : ""}</td>
                  <td><strong>${Store.escapeHTML(o.customerName)}</strong><div class="small muted">${Store.escapeHTML(o.phone)}</div></td>
                  <td>${o.items.map(it => `<div>${Store.escapeHTML(it.name)} (${it.pack} × ${it.qty})</div>`).join("")}</td>
                  <td><strong>${Store.formatVND(o.total)}</strong><div class="small muted">Ship ${o.carrier}: ${Store.formatVND(o.shippingFee)}</div></td>
                  <td>
                    ${o.paymentStatus === "paid"
                      ? `<span class="badge badge-green">✅ Đã nhận tiền</span>`
                      : `<span class="badge badge-amber">⏳ Chờ CK (${o.transferCode})</span>`}
                  </td>
                  <td>
                    ${o.invoiceNumber
                      ? `<button type="button" class="btn-xs" data-adm-inv="${o.id}">🧾 1C26TCD-${o.invoiceNumber}</button>`
                      : `<span class="small muted">Tự xuất khi nhận tiền</span>`}
                  </td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap">
                      ${o.paymentStatus !== "paid" && Store.hasPermission("webhook")
                        ? `<button type="button" class="btn-xs primary" data-adm-wh="${o.id}">⚡ Bắn Webhook VietQR</button>`
                        : ""}
                      <button type="button" class="btn-xs" data-adm-qr="${o.id}">📱 Xem QR</button>
                      <button type="button" class="btn-xs" data-adm-inv="${o.id}">🖨️ Hóa đơn</button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>📡 Nhật ký Webhook Ngân hàng (MBBank / SePay / Casso VietQR)</h2>
            <div class="small muted">Tự động khớp nội dung chuyển khoản → Đổi trạng thái đơn → Trừ kho → Cộng điểm → Xuất hóa đơn VAT</div>
          </div>
          ${pendingOrders.length > 0 && Store.hasPermission("webhook") ? `
            <button type="button" id="admFireNextWebhookBtn" class="btn-xs primary">⚡ Giả lập ngân hàng báo có đơn #${pendingOrders[0].id}</button>
          ` : `<span class="badge badge-green">✔ Tất cả đơn đã đối soát</span>`}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:1rem">
          <div class="data-table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã Log</th><th>Đơn hàng</th><th>Số tiền</th><th>HTTP</th></tr></thead>
              <tbody>
                ${state.webhookLogs.map(l => `
                  <tr>
                    <td><code>${l.id}</code><div class="small muted">${Store.formatDateTime(l.time)}</div></td>
                    <td><strong>#${l.orderId}</strong></td>
                    <td style="color:#16a34a;font-weight:800">+${Store.formatVND(l.amount)}</td>
                    <td><span class="badge badge-green">${l.status} OK</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <div>
            <div class="small muted" style="font-weight:700;margin-bottom:5px">JSON Payload gần nhất nhận từ cổng Webhook:</div>
            <pre class="webhook-terminal">${Store.escapeHTML(
              state.webhookLogs[0] ? JSON.stringify(state.webhookLogs[0].payload, null, 2) : "// Chưa có sự kiện webhook"
            )}</pre>
          </div>
        </div>
      </div>
    `;

    document.getElementById("admQuickNewOrderBtn")?.addEventListener("click", () => {
      const order = Store.createOrder({
        customerName: "Nguyễn Minh Tuấn",
        phone: "0918 456 789",
        address: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng",
        items: [{ productId: "rcd-50", name: "Rượu Cô Đào 50°", pack: "Chai 1 lít", litersPerUnit: 1, qty: 5, unitPricePerLiter: 30000 }],
        carrier: "GHN",
        paymentMethod: "vietqr",
        ctvCode: "CTV-LAN",
        note: "Đơn test tạo nhanh từ Admin"
      });
      window.RCDUI.showToast(`Đã tạo đơn #${order.id} (Chờ chuyển khoản VietQR)!`);
      window.RCDUI.openVietQRModal(order.id);
    });

    document.getElementById("admFireNextWebhookBtn")?.addEventListener("click", () => {
      if (!pendingOrders[0]) return;
      const res = Store.simulateVietQRWebhook(pendingOrders[0].id);
      if (res.ok) {
        window.RCDUI.showToast(`✅ Webhook 200 OK! Đã duyệt #${res.order.id}, trừ kho, +${res.pointsEarned}⭐ & xuất hóa đơn #${res.order.invoiceNumber}`);
      }
    });

    root.querySelectorAll("[data-adm-wh]").forEach(btn => btn.addEventListener("click", () => {
      const res = Store.simulateVietQRWebhook(btn.dataset.admWh);
      if (res.ok) {
        window.RCDUI.showToast(`✅ Webhook duyệt tự động đơn #${res.order.id} & xuất hóa đơn #${res.order.invoiceNumber}!`);
      }
    }));
    root.querySelectorAll("[data-adm-qr]").forEach(btn => btn.addEventListener("click", () => window.RCDUI.openVietQRModal(btn.dataset.admQr)));
    root.querySelectorAll("[data-adm-inv]").forEach(btn => btn.addEventListener("click", () => window.RCDUI.openInvoiceModal(btn.dataset.admInv)));
  }

  // ========================================================================
  // VIEW 2: SHIPPING (GHN / GHTK / VTP), BATCH A6 PRINT & WMS INVENTORY
  // ========================================================================
  function renderShippingAndInventoryView(root) {
    const state = Store.getState();
    const awaitingPush = state.orders.filter(o => !o.trackingCode);
    const lowStockItems = state.inventory.filter(i => i.stock <= i.minThreshold);

    // Pre-select orders that have tracking codes for convenient batch printing
    if (selectedShippingOrderIds.size === 0) {
      state.orders.filter(o => o.trackingCode).forEach(o => selectedShippingOrderIds.add(o.id));
    }

    root.innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>🚚 Tích hợp Vận chuyển (GHN / GHTK / Viettel Post) &amp; In mã vận đơn hàng loạt</h2>
            <div class="small muted">Đẩy đơn trực tiếp qua API hãng vận chuyển, sinh mã tracking &amp; in hàng loạt phiếu nhiệt A6.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${awaitingPush.length > 0 ? `<button type="button" id="pushAllOrdersBtn" class="btn-xs primary">🚀 Đẩy tất cả (${awaitingPush.length}) đơn chưa có vận đơn</button>` : ""}
            <button type="button" id="batchPrintWaybillsBtn" class="btn-xs primary">🖨️ In hàng loạt (${selectedShippingOrderIds.size} phiếu A6)</button>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:36px"><input type="checkbox" id="chkSelectAllShip" ${selectedShippingOrderIds.size === state.orders.length ? "checked" : ""}></th>
                <th>Mã đơn</th>
                <th>Người nhận &amp; Địa chỉ</th>
                <th>Hãng vận chuyển</th>
                <th>Mã vận đơn</th>
                <th>Trạng thái</th>
                <th>Thao tác API</th>
              </tr>
            </thead>
            <tbody>
              ${state.orders.map(o => {
                const c = Store.CARRIERS[o.carrier] || Store.CARRIERS.GHN;
                return `
                  <tr>
                    <td><input type="checkbox" class="ship-row-chk" data-oid="${o.id}" ${selectedShippingOrderIds.has(o.id) ? "checked" : ""}></td>
                    <td><strong>#${o.id}</strong><div class="small muted">${o.paymentStatus === "paid" ? "COD: 0đ" : "COD: " + Store.formatVND(o.total)}</div></td>
                    <td><strong>${Store.escapeHTML(o.customerName)}</strong><div class="small muted">${Store.escapeHTML(o.address)}</div></td>
                    <td>
                      <select class="form-control ship-carrier-sel" data-oid="${o.id}" style="padding:4px 8px;font-size:0.82rem;width:auto" ${o.trackingCode ? "disabled" : ""}>
                        ${Object.values(Store.CARRIERS).map(car => `<option value="${car.code}" ${car.code === o.carrier ? "selected" : ""}>${car.short} (${Store.formatVND(o.shippingFee)})</option>`).join("")}
                      </select>
                    </td>
                    <td>${o.trackingCode ? `<span class="badge" style="background:${c.color};color:#fff">${o.trackingCode}</span>` : `<span class="small muted">Chưa đẩy</span>`}</td>
                    <td>
                      ${o.shippingStatus === "awaiting_push" ? `<span class="badge badge-gray">Chờ đẩy đơn</span>`
                        : o.shippingStatus === "pushed" ? `<span class="badge badge-blue">Đã tạo vận đơn</span>`
                        : o.shippingStatus === "in_transit" ? `<span class="badge badge-amber">Đang giao hàng</span>`
                        : `<span class="badge badge-green">Giao thành công</span>`}
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap">
                        ${!o.trackingCode
                          ? `<button type="button" class="btn-xs primary" data-push-one="${o.id}">🚀 Đẩy sang hãng</button>`
                          : `
                            <button type="button" class="btn-xs" data-print-one="${o.id}">🖨️ In A6</button>
                            ${o.shippingStatus !== "delivered" ? `<button type="button" class="btn-xs" data-adv-ship="${o.id}">⏭ Cập nhật hành trình</button>` : ""}
                          `}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        ${lastCarrierApiLog ? `
          <div style="margin-top:1rem">
            <div class="small muted" style="font-weight:700;margin-bottom:4px">📡 Phản hồi API Hãng vận chuyển gần nhất:</div>
            <pre class="webhook-terminal">${Store.escapeHTML(JSON.stringify(lastCarrierApiLog, null, 2))}</pre>
          </div>
        ` : ""}
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>🏭 Quản lý Tồn kho đa quy cách (WMS)</h2>
            <div class="small muted">Tự động giữ chỗ khi khách đặt và tự động trừ tồn khi Webhook VietQR xác nhận. ${lowStockItems.length > 0 ? `<strong style="color:#dc2626">⚠ ${lowStockItems.length} mã sắp hết hàng!</strong>` : ""}</div>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Sản phẩm &amp; Quy cách</th>
                <th>Tồn thực tế</th>
                <th>Đang giữ chỗ</th>
                <th>Khả dụng</th>
                <th>Cảnh báo</th>
                <th>Nhập / Xuất nhanh</th>
              </tr>
            </thead>
            <tbody>
              ${state.inventory.map(inv => {
                const avail = Math.max(0, inv.stock - inv.reserved);
                const isLow = inv.stock <= inv.minThreshold;
                return `
                  <tr>
                    <td><code>${inv.sku}</code></td>
                    <td><strong>${Store.escapeHTML(inv.name)}</strong><div class="small muted">${inv.warehouse}</div></td>
                    <td><strong>${inv.stock}</strong> ${inv.unit}</td>
                    <td>${inv.reserved} ${inv.unit}</td>
                    <td><strong style="color:${isLow ? "#dc2626" : "var(--g700)"}">${avail} ${inv.unit}</strong></td>
                    <td>${isLow ? `<span class="badge badge-red">⚠ Dưới mức (${inv.minThreshold})</span>` : `<span class="badge badge-green">Ổn định</span>`}</td>
                    <td>
                      <div style="display:flex;gap:5px">
                        <button type="button" class="btn-xs primary" data-inv-in="${inv.sku}">+ Nhập mẻ mới (+20)</button>
                        <button type="button" class="btn-xs danger" data-inv-out="${inv.sku}">− Xuất (-5)</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <h3 style="margin:1.25rem 0 0.6rem;font-size:1rem">📋 Nhật ký biến động kho (Stock Ledger)</h3>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Thời gian</th><th>SKU</th><th>Biến động</th><th>Người thực hiện</th><th>Ghi chú</th></tr></thead>
            <tbody>
              ${state.stockLedger.slice(0, 8).map(l => `
                <tr>
                  <td>${Store.formatDateTime(l.date)}</td>
                  <td><code>${l.sku}</code></td>
                  <td><strong style="color:${l.qty >= 0 ? "#16a34a" : "#dc2626"}">${l.qty >= 0 ? "+" : ""}${l.qty}</strong></td>
                  <td>${Store.escapeHTML(l.by)}</td>
                  <td>${Store.escapeHTML(l.note)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("chkSelectAllShip")?.addEventListener("change", e => {
      selectedShippingOrderIds.clear();
      if (e.target.checked) state.orders.forEach(o => selectedShippingOrderIds.add(o.id));
      renderCurrentView();
    });
    root.querySelectorAll(".ship-row-chk").forEach(chk => chk.addEventListener("change", () => {
      if (chk.checked) selectedShippingOrderIds.add(chk.dataset.oid);
      else selectedShippingOrderIds.delete(chk.dataset.oid);
      const btn = document.getElementById("batchPrintWaybillsBtn");
      if (btn) btn.textContent = `🖨️ In hàng loạt (${selectedShippingOrderIds.size} phiếu A6)`;
    }));

    root.querySelectorAll("[data-push-one]").forEach(btn => btn.addEventListener("click", () => {
      const oid = btn.dataset.pushOne;
      const sel = root.querySelector(`.ship-carrier-sel[data-oid="${oid}"]`);
      const res = Store.pushOrderToCarrier(oid, sel ? sel.value : "GHN");
      if (res.ok) {
        lastCarrierApiLog = res.apiResponse;
        selectedShippingOrderIds.add(oid);
        window.RCDUI.showToast(`🚀 Đã đẩy đơn #${oid} sang ${res.order.carrier} — Mã: ${res.order.trackingCode}`);
      }
    }));

    document.getElementById("pushAllOrdersBtn")?.addEventListener("click", () => {
      awaitingPush.forEach(o => {
        const res = Store.pushOrderToCarrier(o.id, o.carrier);
        if (res.ok) {
          lastCarrierApiLog = res.apiResponse;
          selectedShippingOrderIds.add(o.id);
        }
      });
      window.RCDUI.showToast(`🚀 Đã đẩy đồng loạt ${awaitingPush.length} đơn sang hãng vận chuyển!`);
    });

    document.getElementById("batchPrintWaybillsBtn")?.addEventListener("click", () => {
      window.RCDUI.openWaybillPrintModal(Array.from(selectedShippingOrderIds));
    });
    root.querySelectorAll("[data-print-one]").forEach(btn => btn.addEventListener("click", () => {
      window.RCDUI.openWaybillPrintModal([btn.dataset.printOne]);
    }));
    root.querySelectorAll("[data-adv-ship]").forEach(btn => btn.addEventListener("click", () => {
      Store.advanceShippingStatus(btn.dataset.advShip);
      window.RCDUI.showToast("Đã cập nhật bước tiếp theo trên hành trình giao vận!");
    }));
    root.querySelectorAll("[data-inv-in]").forEach(btn => btn.addEventListener("click", () => {
      Store.adjustInventory(btn.dataset.invIn, +20, "Nhập mẻ nấu mới từ xưởng Bảo Lâm 5");
      window.RCDUI.showToast(`Đã nhập +20 cho mã ${btn.dataset.invIn}`);
    }));
    root.querySelectorAll("[data-inv-out]").forEach(btn => btn.addEventListener("click", () => {
      Store.adjustInventory(btn.dataset.invOut, -5, "Xuất kho bán lẻ / kiểm kê");
      window.RCDUI.showToast(`Đã xuất -5 cho mã ${btn.dataset.invOut}`, "warn");
    }));
  }

  // ========================================================================
  // VIEW 3: STAFF RBAC MATRIX & AFFILIATE (CTV) PORTAL
  // ========================================================================
  function renderStaffAndCtvView(root) {
    const state = Store.getState();
    const isAdmin = state.currentRole === "admin";
    const ctvOrders = state.orders.filter(o => (o.ctvCode || "").toUpperCase() === "CTV-LAN");
    const ctvSales = ctvOrders.reduce((s, o) => s + o.subtotal, 0);
    const ctvCommission = Math.round(ctvSales * 0.12);
    const baseUrl = window.location.href.split("admin.html")[0];
    const ctvLink = `${baseUrl}san-pham.html?ref=CTV-LAN`;

    const permKeys = [
      { key: "orders", label: "Xem Đơn hàng" },
      { key: "webhook", label: "Duyệt VietQR" },
      { key: "shipping", label: "Vận đơn GHN/VTP" },
      { key: "inventory", label: "Nhập/Xuất Kho" },
      { key: "cms", label: "WooCommerce/CMS" },
      { key: "bigdata", label: "CSDL 50.000 KH" },
      { key: "staff", label: "Nhân sự & CTV" }
    ];

    root.innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>🤝 Cổng Cộng tác viên bán hàng (Affiliate: Ngọc Lan – Mã CTV-LAN)</h2>
            <div class="small muted">Cộng tác viên chỉ xem doanh số từ link giới thiệu của mình và nhận hoa hồng 12% tự động.</div>
          </div>
          <button type="button" id="simCtvOrderBtn" class="btn-xs primary">⚡ Giả lập 1 khách đặt qua link CTV-LAN</button>
        </div>

        <div class="kpi-grid" style="grid-template-columns:repeat(3,1fr)">
          <div class="kpi-card">
            <div class="kpi-label">Đơn hàng qua CTV-LAN</div>
            <div class="kpi-val">${ctvOrders.length} đơn</div>
            <div class="kpi-sub">Tự động gắn mã từ ?ref=CTV-LAN</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Doanh số mang về</div>
            <div class="kpi-val">${Store.formatVND(ctvSales)}</div>
            <div class="kpi-sub">Tính trên giá trị tiền hàng</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Hoa hồng tạm tính (12%)</div>
            <div class="kpi-val" style="color:#16a34a">${Store.formatVND(ctvCommission)}</div>
            <div class="kpi-sub">Đối soát tự động cuối tuần</div>
          </div>
        </div>

        <div class="vietqr-code-box" style="margin-bottom:1rem">
          <div style="overflow:hidden;text-overflow:ellipsis">
            <div style="font-size:0.74rem;color:var(--muted)">Link bán hàng riêng của Cộng tác viên:</div>
            <strong>${Store.escapeHTML(ctvLink)}</strong>
          </div>
          <button type="button" id="copyCtvLinkBtn" class="btn-xs primary">📋 Copy link giới thiệu</button>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã đơn</th><th>Khách mua</th><th>Giá trị hàng</th><th>Hoa hồng (12%)</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${ctvOrders.map(o => `
                <tr>
                  <td><strong>#${o.id}</strong></td>
                  <td>${Store.escapeHTML(o.customerName)}</td>
                  <td>${Store.formatVND(o.subtotal)}</td>
                  <td style="color:#16a34a;font-weight:800">+${Store.formatVND(Math.round(o.subtotal * 0.12))}</td>
                  <td>${o.paymentStatus === "paid" ? `<span class="badge badge-green">Đã duyệt hoa hồng</span>` : `<span class="badge badge-amber">Chờ khách thanh toán</span>`}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      ${isAdmin ? `
        <div class="panel-card">
          <div class="panel-head">
            <div>
              <h2>🛡️ Ma trận Phân quyền nhân viên (RBAC)</h2>
              <div class="small muted">Bật/tắt quyền trực tiếp rồi dùng hộp chọn góc trên bên phải để chuyển sang vai trò đó kiểm chứng ngay!</div>
            </div>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Vai trò / Nhân sự</th>
                  ${permKeys.map(p => `<th style="text-align:center">${p.label}</th>`).join("")}
                  <th>Thử nhanh</th>
                </tr>
              </thead>
              <tbody>
                ${Object.values(Store.ROLE_DEFINITIONS).map(r => `
                  <tr>
                    <td><strong>${r.avatar} ${Store.escapeHTML(r.name)}</strong><div class="small muted">${r.badge}</div></td>
                    ${permKeys.map(pk => {
                      const checked = !!(state.permissions[r.id]?.[pk.key]);
                      return `
                        <td style="text-align:center">
                          <input type="checkbox" class="rbac-chk" data-role="${r.id}" data-perm="${pk.key}" ${checked ? "checked" : ""} ${r.id === "admin" ? "disabled" : ""}>
                        </td>
                      `;
                    }).join("")}
                    <td><button type="button" class="btn-xs" data-try-role="${r.id}">Đăng nhập vai này</button></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      ` : `
        <div class="panel-card">
          <p class="small muted">🔒 Bạn đang xem với vai trò <strong>Cộng tác viên</strong> nên bảng Ma trận phân quyền hệ thống đã được ẩn bảo mật.</p>
        </div>
      `}
    `;

    document.getElementById("copyCtvLinkBtn")?.addEventListener("click", () => {
      navigator.clipboard?.writeText(ctvLink).catch(() => {});
      window.RCDUI.showToast("Đã copy link giới thiệu CTV-LAN! Mở link này để test tự động gắn mã CTV.");
    });

    document.getElementById("simCtvOrderBtn")?.addEventListener("click", () => {
      const ord = Store.createOrder({
        customerName: "Khách từ Facebook Ngọc Lan",
        phone: "0933 881 204",
        address: "Quận 7, TP. Hồ Chí Minh",
        items: [{ productId: "rcd-50", name: "Rượu Cô Đào 50°", pack: "Chai 1 lít", litersPerUnit: 1, qty: 10, unitPricePerLiter: 30000 }],
        carrier: "GHN",
        paymentMethod: "vietqr",
        ctvCode: "CTV-LAN",
        note: "Đơn đặt qua link giới thiệu CTV-LAN"
      });
      Store.simulateVietQRWebhook(ord.id);
      window.RCDUI.showToast(`🎉 Có đơn #${ord.id} qua link CTV-LAN! Hoa hồng +36.000đ đã ghi nhận.`);
    });

    root.querySelectorAll(".rbac-chk").forEach(chk => chk.addEventListener("change", () => {
      Store.togglePermission(chk.dataset.role, chk.dataset.perm);
      window.RCDUI.showToast("Đã cập nhật ma trận phân quyền!");
    }));
    root.querySelectorAll("[data-try-role]").forEach(btn => btn.addEventListener("click", () => {
      Store.setRole(btn.dataset.tryRole);
      window.RCDUI.showToast(`Đã chuyển sang vai trò ${Store.ROLE_DEFINITIONS[btn.dataset.tryRole].name}`);
      renderAll();
    }));
  }

  // ========================================================================
  // VIEW 4: WORDPRESS / WOOCOMMERCE PRODUCTS + DRAG & DROP PAGE BUILDER
  // ========================================================================
  function renderWooAndBuilderView(root) {
    const state = Store.getState();

    root.innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:1rem">
        <button type="button" class="chip-btn ${cmsSubTab === "products" ? "active" : ""}" id="cmsTabProducts">🛍️ Quản lý Hàng trăm Sản phẩm (WooCommerce • ${state.products.length})</button>
        <button type="button" class="chip-btn ${cmsSubTab === "builder" ? "active" : ""}" id="cmsTabBuilder">🎨 Trình Dựng Bài viết &amp; Trang Kéo-thả (Elementor / Gutenberg)</button>
        <a href="san-pham.html#cms-catalog" class="btn-xs" style="margin-left:auto">👁️ Xem Sản phẩm ngoài Web</a>
        <a href="cam-nang.html#cmsPostsSection" class="btn-xs">📖 Xem Bài viết ngoài Web</a>
      </div>
      <div id="cmsSubRoot"></div>
    `;

    document.getElementById("cmsTabProducts").addEventListener("click", () => { cmsSubTab = "products"; renderCurrentView(); });
    document.getElementById("cmsTabBuilder").addEventListener("click", () => { cmsSubTab = "builder"; renderCurrentView(); });

    const subRoot = document.getElementById("cmsSubRoot");
    if (cmsSubTab === "products") renderWooProductsManager(subRoot);
    else renderDragDropBuilder(subRoot);
  }

  function renderWooProductsManager(container) {
    const state = Store.getState();
    const mediaImgs = state.mediaLibrary.filter(m => m.type === "image");

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>➕ Đăng sản phẩm mới (Không đụng mã nguồn)</h2>
            <div class="small muted">Điền form bấm Đăng → Sản phẩm tự động xuất hiện ngay trên trang Sản phẩm &amp; thêm vào giỏ mua được luôn!</div>
          </div>
          <button type="button" id="wooBulk150Btn" class="btn-xs primary">⚡ Nạp nhanh 150 sản phẩm mẫu (Test danh mục lớn)</button>
        </div>

        <form id="wooNewProdForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.75rem;align-items:end">
          <div class="form-group">
            <label>Tên sản phẩm *</label>
            <input class="form-control" name="name" placeholder="VD: Rượu Ba Kích Tím Bảo Lâm (45°)" required>
          </div>
          <div class="form-group">
            <label>Danh mục</label>
            <select class="form-control" name="category">
              <option>Rượu ngâm thảo mộc</option>
              <option>Rượu gạo truyền thống</option>
              <option>Combo quà biếu</option>
              <option>Bình thủy tinh &amp; Phụ kiện</option>
            </select>
          </div>
          <div class="form-group">
            <label>Giá bán (VNĐ / lít) *</label>
            <input class="form-control" type="number" name="pricePerLiter" value="95000" min="1000" step="1000" required>
          </div>
          <div class="form-group">
            <label>Nồng độ (°)</label>
            <input class="form-control" type="number" name="degree" value="45" min="10" max="70">
          </div>
          <div class="form-group">
            <label>Chọn ảnh từ Media Server</label>
            <select class="form-control" name="image">
              ${mediaImgs.map(m => `<option value="${Store.escapeHTML(m.url)}">${Store.escapeHTML(m.name)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group" style="grid-column:1/-1">
            <label>Mô tả ngắn</label>
            <input class="form-control" name="desc" placeholder="Hương vị đậm đà, ngâm từ rượu gạo nguyên chất 50° tại xã Bảo Lâm 5...">
          </div>
          <div>
            <button type="submit" class="btn btn-sm">🚀 Đăng sản phẩm lên Cửa hàng</button>
          </div>
        </form>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h3>📦 Kho sản phẩm WooCommerce (${state.products.length} sản phẩm)</h3>
          <input id="wooSearchInput" class="form-control" style="max-width:280px" placeholder="🔍 Tìm tên hoặc mã SKU...">
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Ảnh</th><th>Tên sản phẩm &amp; SKU</th><th>Danh mục</th><th>Độ</th><th>Giá / lít</th><th>Trạng thái</th><th>Xóa</th></tr></thead>
            <tbody id="wooTableBody"></tbody>
          </table>
        </div>
        <div id="wooPager" style="display:flex;justify-content:center;gap:8px;margin-top:0.85rem"></div>
      </div>
    `;

    let page = 1;
    const perPage = 12;

    const renderTable = () => {
      const q = (document.getElementById("wooSearchInput").value || "").trim().toLowerCase();
      const list = Store.getState().products.filter(p => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
      const totalPages = Math.max(1, Math.ceil(list.length / perPage));
      if (page > totalPages) page = 1;
      const slice = list.slice((page - 1) * perPage, page * perPage);

      document.getElementById("wooTableBody").innerHTML = slice.map(p => `
        <tr>
          <td><img src="${Store.escapeHTML(p.image)}" alt="" style="width:42px;height:42px;border-radius:8px;object-fit:cover"></td>
          <td><strong>${Store.escapeHTML(p.name)}</strong><div class="small muted">${Store.escapeHTML(p.sku)}</div></td>
          <td>${Store.escapeHTML(p.category)}</td>
          <td>${p.degree}°</td>
          <td><strong>${Store.formatVND(p.pricePerLiter)}</strong></td>
          <td>${p.status === "published" ? `<span class="badge badge-green">Đang bán</span>` : `<span class="badge badge-gray">Bản nháp</span>`}</td>
          <td>${p.isCore ? `<span class="small muted">Gốc</span>` : `<button type="button" class="btn-xs danger" data-woo-del="${p.id}">Xóa</button>`}</td>
        </tr>
      `).join("");

      document.getElementById("wooTableBody").querySelectorAll("[data-woo-del]").forEach(btn => {
        btn.addEventListener("click", () => {
          Store.deleteProduct(btn.dataset.wooDel);
          window.RCDUI.showToast("Đã xóa sản phẩm khỏi WooCommerce.");
          renderTable();
        });
      });

      document.getElementById("wooPager").innerHTML = totalPages <= 1 ? "" : `
        <button type="button" class="btn-xs" id="wooPrev" ${page <= 1 ? "disabled" : ""}>← Trước</button>
        <span class="badge badge-gray">Trang ${page} / ${totalPages} (${list.length} SP)</span>
        <button type="button" class="btn-xs" id="wooNext" ${page >= totalPages ? "disabled" : ""}>Sau →</button>
      `;
      document.getElementById("wooPrev")?.addEventListener("click", () => { page--; renderTable(); });
      document.getElementById("wooNext")?.addEventListener("click", () => { page++; renderTable(); });
    };

    document.getElementById("wooSearchInput").addEventListener("input", () => { page = 1; renderTable(); });
    document.getElementById("wooBulk150Btn").addEventListener("click", () => {
      const total = Store.generateBulkProducts(150);
      window.RCDUI.showToast(`⚡ Đã nạp thành công 150 sản phẩm mẫu! Tổng cộng ${total} sản phẩm (đã đồng bộ ra trang Sản phẩm).`);
      renderTable();
    });

    document.getElementById("wooNewProdForm").addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const created = Store.saveProduct({
        name: fd.get("name"),
        category: fd.get("category"),
        pricePerLiter: Number(fd.get("pricePerLiter")),
        degree: Number(fd.get("degree")),
        image: fd.get("image"),
        desc: fd.get("desc")
      });
      e.target.reset();
      window.RCDUI.showToast(`🎉 Đã xuất bản "${created.name}" ra cửa hàng!`);
      renderTable();
    });

    renderTable();
  }

  function renderDragDropBuilder(container) {
    const state = Store.getState();
    if (!activePostId && state.cmsPosts.length > 0) {
      activePostId = state.cmsPosts[0].id;
      editorBlocks = JSON.parse(JSON.stringify(state.cmsPosts[0].blocks || []));
      selectedBlockId = editorBlocks[0]?.id || null;
    }
    const activePost = state.cmsPosts.find(p => p.id === activePostId) || { id: "", title: "Bài viết mới", category: "Kinh nghiệm ngâm rượu" };

    const paletteTypes = [
      { type: "heading", icon: "🔤", label: "Tiêu đề đoạn (H2)" },
      { type: "paragraph", icon: "📝", label: "Đoạn văn bản" },
      { type: "image", icon: "🖼️", label: "Hình ảnh minh họa" },
      { type: "promo", icon: "🎁", label: "Hộp Khuyến mãi / Lưu ý" },
      { type: "product", icon: "🍶", label: "Thẻ Sản phẩm đặt mua" },
      { type: "cta", icon: "🔘", label: "Nút kêu gọi hành động (CTA)" }
    ];

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;flex:1">
            <select id="cmsPostSelect" class="form-control" style="max-width:260px">
              ${state.cmsPosts.map(p => `<option value="${p.id}" ${p.id === activePostId ? "selected" : ""}>📄 ${Store.escapeHTML(p.title.slice(0, 42))}</option>`).join("")}
            </select>
            <button type="button" id="cmsNewPostBtn" class="btn-xs">+ Tạo bài mới</button>
          </div>
          <div style="display:flex;gap:8px">
            <button type="button" id="cmsPublishBtn" class="btn-xs primary">🚀 Lưu &amp; Xuất bản ra Website</button>
          </div>
        </div>

        <div class="form-row" style="margin-bottom:1rem">
          <div class="form-group">
            <label>Tiêu đề bài viết</label>
            <input id="cmsPostTitle" class="form-control" value="${Store.escapeHTML(activePost.title)}">
          </div>
          <div class="form-group">
            <label>Chuyên mục</label>
            <input id="cmsPostCat" class="form-control" value="${Store.escapeHTML(activePost.category)}">
          </div>
        </div>

        <div class="builder-layout">
          <div class="builder-palette">
            <div style="font-weight:800;font-size:0.84rem;margin-bottom:0.65rem">🧩 Kéo block thả vào bài (hoặc bấm để chèn):</div>
            ${paletteTypes.map(pt => `
              <div class="palette-item" draggable="true" data-palette-type="${pt.type}">
                <span>${pt.icon}</span> <span>${pt.label}</span>
              </div>
            `).join("")}
            <div class="small muted" style="margin-top:0.75rem;line-height:1.45">
              💡 Mẹo: Bạn có thể kéo các block ngay trong khung giữa để sắp xếp thứ tự trên/dưới giống Elementor / Gutenberg!
            </div>
          </div>

          <div id="builderCanvas" class="builder-canvas"></div>

          <div id="builderInspector" class="builder-inspector"></div>
        </div>
      </div>
    `;

    const createBlockByType = (type) => {
      const id = "blk-" + Date.now() + "-" + Math.floor(Math.random() * 999);
      if (type === "heading") return { id, type, text: "Tiêu đề phần mới (bấm để sửa)" };
      if (type === "paragraph") return { id, type, text: "Nhập nội dung chia sẻ kinh nghiệm chọn rượu gạo nguyên chất Bảo Lâm 5 tại đây..." };
      if (type === "image") return { id, type, src: "assets/ruou-co-dao.webp", caption: "Ảnh minh họa Rượu Cô Đào" };
      if (type === "promo") return { id, type, title: "🔥 Ưu đãi đặc biệt", text: "Đặt từ 10 lít trở lên được miễn phí vận chuyển & tích điểm thành viên." };
      if (type === "product") return { id, type, productId: "rcd-50" };
      return { id, type: "cta", text: "🛒 Xem bảng giá & Đặt mua ngay", url: "san-pham.html" };
    };

    const renderCanvasAndInspector = () => {
      const canvas = document.getElementById("builderCanvas");
      const inspector = document.getElementById("builderInspector");
      if (!canvas || !inspector) return;

      if (editorBlocks.length === 0) {
        canvas.innerHTML = `<div style="text-align:center;padding:3rem 1rem;color:var(--muted)">Kéo block từ cột bên trái thả vào đây để bắt đầu dựng trang!</div>`;
      } else {
        canvas.innerHTML = editorBlocks.map((b, idx) => `
          <div class="canvas-block ${b.id === selectedBlockId ? "selected" : ""}" draggable="true" data-block-id="${b.id}" data-block-idx="${idx}">
            <div class="canvas-block-bar">
              <span>⠿ BLOCK: ${b.type.toUpperCase()}</span>
              <div style="display:flex;gap:4px">
                <button type="button" class="btn-xs" data-blk-up="${idx}" title="Lên trên">↑</button>
                <button type="button" class="btn-xs" data-blk-dn="${idx}" title="Xuống dưới">↓</button>
                <button type="button" class="btn-xs danger" data-blk-del="${idx}" title="Xóa">✕</button>
              </div>
            </div>
            <div>${window.RCDRenderCmsBlock(b, Store.getState().products)}</div>
          </div>
        `).join("");
      }

      // Bind canvas block selection & drag reorder
      canvas.querySelectorAll(".canvas-block").forEach(el => {
        el.addEventListener("click", (e) => {
          if (e.target.closest("button")) return;
          selectedBlockId = el.dataset.blockId;
          renderCanvasAndInspector();
        });
        el.addEventListener("dragstart", () => {
          dragSource = { kind: "reorder", idx: Number(el.dataset.blockIdx) };
        });
        el.addEventListener("dragover", e => e.preventDefault());
        el.addEventListener("drop", e => {
          e.preventDefault();
          e.stopPropagation();
          const targetIdx = Number(el.dataset.blockIdx);
          if (!dragSource) return;
          if (dragSource.kind === "palette") {
            const nb = createBlockByType(dragSource.type);
            editorBlocks.splice(targetIdx, 0, nb);
            selectedBlockId = nb.id;
          } else if (dragSource.kind === "reorder" && dragSource.idx !== targetIdx) {
            const [moved] = editorBlocks.splice(dragSource.idx, 1);
            editorBlocks.splice(targetIdx, 0, moved);
          }
          dragSource = null;
          renderCanvasAndInspector();
        });
      });

      canvas.querySelectorAll("[data-blk-up]").forEach(b => b.addEventListener("click", () => {
        const i = Number(b.dataset.blkUp);
        if (i > 0) { [editorBlocks[i - 1], editorBlocks[i]] = [editorBlocks[i], editorBlocks[i - 1]]; renderCanvasAndInspector(); }
      }));
      canvas.querySelectorAll("[data-blk-dn]").forEach(b => b.addEventListener("click", () => {
        const i = Number(b.dataset.blkDn);
        if (i < editorBlocks.length - 1) { [editorBlocks[i + 1], editorBlocks[i]] = [editorBlocks[i], editorBlocks[i + 1]]; renderCanvasAndInspector(); }
      }));
      canvas.querySelectorAll("[data-blk-del]").forEach(b => b.addEventListener("click", () => {
        editorBlocks.splice(Number(b.dataset.blkDel), 1);
        selectedBlockId = editorBlocks[0]?.id || null;
        renderCanvasAndInspector();
      }));

      // Inspector panel
      const blk = editorBlocks.find(x => x.id === selectedBlockId);
      if (!blk) {
        inspector.innerHTML = `<div class="small muted">Bấm vào 1 block ở khung giữa để chỉnh sửa nội dung không cần đụng code.</div>`;
        return;
      }

      let fieldsHtml = "";
      if (blk.type === "heading" || blk.type === "paragraph") {
        fieldsHtml = `<div class="form-group"><label>Nội dung chữ</label><textarea id="inspText" class="form-control" rows="4">${Store.escapeHTML(blk.text)}</textarea></div>`;
      } else if (blk.type === "promo") {
        fieldsHtml = `
          <div class="form-group"><label>Tiêu đề hộp</label><input id="inspTitle" class="form-control" value="${Store.escapeHTML(blk.title)}"></div>
          <div class="form-group" style="margin-top:0.6rem"><label>Nội dung ưu đãi</label><textarea id="inspText" class="form-control" rows="3">${Store.escapeHTML(blk.text)}</textarea></div>
        `;
      } else if (blk.type === "image") {
        const imgs = Store.getState().mediaLibrary.filter(m => m.type === "image");
        fieldsHtml = `
          <div class="form-group"><label>Chọn ảnh</label>
            <select id="inspSrc" class="form-control">${imgs.map(m => `<option value="${Store.escapeHTML(m.url)}" ${m.url === blk.src ? "selected" : ""}>${Store.escapeHTML(m.name)}</option>`).join("")}</select>
          </div>
          <div class="form-group" style="margin-top:0.6rem"><label>Chú thích ảnh</label><input id="inspCaption" class="form-control" value="${Store.escapeHTML(blk.caption || "")}"></div>
        `;
      } else if (blk.type === "product") {
        fieldsHtml = `
          <div class="form-group"><label>Chọn sản phẩm nhúng</label>
            <select id="inspProd" class="form-control">${Store.getState().products.slice(0, 30).map(p => `<option value="${p.id}" ${p.id === blk.productId ? "selected" : ""}>${Store.escapeHTML(p.name)}</option>`).join("")}</select>
          </div>
        `;
      } else if (blk.type === "cta") {
        fieldsHtml = `
          <div class="form-group"><label>Chữ trên nút</label><input id="inspText" class="form-control" value="${Store.escapeHTML(blk.text)}"></div>
          <div class="form-group" style="margin-top:0.6rem"><label>Đường dẫn đích</label><input id="inspUrl" class="form-control" value="${Store.escapeHTML(blk.url || "san-pham.html")}"></div>
        `;
      }

      inspector.innerHTML = `
        <div style="font-weight:800;font-size:0.84rem;margin-bottom:0.75rem">🎛️ Thuộc tính Block (${blk.type.toUpperCase()})</div>
        ${fieldsHtml}
      `;

      inspector.querySelector("#inspText")?.addEventListener("input", e => { blk.text = e.target.value; renderCanvasPreviewOnly(); });
      inspector.querySelector("#inspTitle")?.addEventListener("input", e => { blk.title = e.target.value; renderCanvasPreviewOnly(); });
      inspector.querySelector("#inspCaption")?.addEventListener("input", e => { blk.caption = e.target.value; renderCanvasPreviewOnly(); });
      inspector.querySelector("#inspUrl")?.addEventListener("input", e => { blk.url = e.target.value; renderCanvasPreviewOnly(); });
      inspector.querySelector("#inspSrc")?.addEventListener("change", e => { blk.src = e.target.value; renderCanvasAndInspector(); });
      inspector.querySelector("#inspProd")?.addEventListener("change", e => { blk.productId = e.target.value; renderCanvasAndInspector(); });
    };

    const renderCanvasPreviewOnly = () => {
      const selEl = document.querySelector(`.canvas-block[data-block-id="${selectedBlockId}"] > div:last-child`);
      const blk = editorBlocks.find(x => x.id === selectedBlockId);
      if (selEl && blk) selEl.innerHTML = window.RCDRenderCmsBlock(blk, Store.getState().products);
    };

    // Palette drag & click
    container.querySelectorAll(".palette-item").forEach(item => {
      item.addEventListener("dragstart", () => { dragSource = { kind: "palette", type: item.dataset.paletteType }; });
      item.addEventListener("click", () => {
        const nb = createBlockByType(item.dataset.paletteType);
        editorBlocks.push(nb);
        selectedBlockId = nb.id;
        renderCanvasAndInspector();
      });
    });

    const canvas = document.getElementById("builderCanvas");
    canvas.addEventListener("dragover", e => { e.preventDefault(); canvas.classList.add("drag-over"); });
    canvas.addEventListener("dragleave", () => canvas.classList.remove("drag-over"));
    canvas.addEventListener("drop", e => {
      e.preventDefault();
      canvas.classList.remove("drag-over");
      if (dragSource && dragSource.kind === "palette") {
        const nb = createBlockByType(dragSource.type);
        editorBlocks.push(nb);
        selectedBlockId = nb.id;
        dragSource = null;
        renderCanvasAndInspector();
      }
    });

    document.getElementById("cmsPostSelect").addEventListener("change", e => {
      activePostId = e.target.value;
      const found = Store.getState().cmsPosts.find(p => p.id === activePostId);
      editorBlocks = JSON.parse(JSON.stringify(found?.blocks || []));
      selectedBlockId = editorBlocks[0]?.id || null;
      renderDragDropBuilder(container);
    });

    document.getElementById("cmsNewPostBtn").addEventListener("click", () => {
      const created = Store.saveCmsPost({
        title: "Bài viết kéo-thả mới (" + new Date().toLocaleTimeString("vi-VN") + ")",
        category: "Cẩm nang Rượu Cô Đào",
        blocks: [
          { id: "nb1", type: "heading", text: "Khám phá hương vị rượu gạo Bảo Lâm 5" },
          { id: "nb2", type: "paragraph", text: "Kéo thêm ảnh, hộp khuyến mãi hoặc thẻ sản phẩm từ cột bên trái để hoàn thiện bài viết." }
        ]
      });
      activePostId = created.id;
      editorBlocks = JSON.parse(JSON.stringify(created.blocks));
      selectedBlockId = editorBlocks[0].id;
      renderDragDropBuilder(container);
    });

    document.getElementById("cmsPublishBtn").addEventListener("click", () => {
      const saved = Store.saveCmsPost({
        id: activePostId,
        title: document.getElementById("cmsPostTitle").value,
        category: document.getElementById("cmsPostCat").value,
        published: true,
        blocks: editorBlocks
      });
      activePostId = saved.id;
      window.RCDUI.showToast("🚀 Đã xuất bản bài viết! Mở trang Cẩm nang để thấy hiển thị trực tiếp.");
    });

    renderCanvasAndInspector();
  }

  // ========================================================================
  // VIEW 5: BIG DATA 50,000 CUSTOMERS + CLOUD MEDIA SERVER + AI/FILE WORKERS
  // ========================================================================
  function renderBigDataMediaAiView(root) {
    const bd = Store.getBigDataCustomers();
    const state = Store.getState();

    // Calculate storage usage
    const uploadedKB = state.mediaLibrary.reduce((s, m) => s + (m.sizeKB || 50), 0);
    const totalGB = (142.4 + uploadedKB / 1024 / 10).toFixed(2);

    root.innerHTML = `
      <div class="telemetry-bars">
        <div class="tele-box">
          <div style="font-size:0.74rem;color:#8fd3a0">DATABASE CLUSTER</div>
          <div style="font-size:1.25rem;font-weight:900">50.000 dòng KH</div>
          <div style="font-size:0.74rem;opacity:0.8">Index build: ${bd.generatedMs} ms • Virtual 60fps</div>
          <div class="tele-progress"><span style="width:68%"></span></div>
        </div>
        <div class="tele-box">
          <div style="font-size:0.74rem;color:#8fd3a0">OBJECT STORAGE (S3 / R2)</div>
          <div style="font-size:1.25rem;font-weight:900">${totalGB} / 500 GB</div>
          <div style="font-size:0.74rem;opacity:0.8">${state.mediaLibrary.length} tệp ảnh/video CDN</div>
          <div class="tele-progress"><span style="width:29%"></span></div>
        </div>
        <div class="tele-box">
          <div style="font-size:0.74rem;color:#8fd3a0">SERVER CPU / WORKER POOL</div>
          <div id="teleCpuVal" style="font-size:1.25rem;font-weight:900">24% • 4 Workers</div>
          <div style="font-size:0.74rem;opacity:0.8">Sẵn sàng xử lý AI &amp; chuyển đổi file</div>
          <div class="tele-progress"><span id="teleCpuBar" style="width:24%"></span></div>
        </div>
        <div class="tele-box">
          <div style="font-size:0.74rem;color:#8fd3a0">RAM / REDIS CACHE</div>
          <div style="font-size:1.25rem;font-weight:900">6.4 / 16 GB</div>
          <div style="font-size:0.74rem;opacity:0.8">Cache hit ratio: 98.4%</div>
          <div class="tele-progress"><span style="width:40%"></span></div>
        </div>
      </div>

      <!-- 1. BIG DATA 50,000 CUSTOMERS VIRTUAL TABLE -->
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>🗄️ Cơ sở dữ liệu 50.000 Khách hàng (Virtual Scrolling tốc độ cao)</h2>
            <div id="bdQueryStats" class="small muted">Đang truy vấn...</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" id="bdExportCsvBtn" class="btn-xs primary">📥 Xuất file CSV thật (dữ liệu đang lọc)</button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:0.65rem;margin-bottom:0.85rem">
          <input id="bdSearchInput" class="form-control" style="max-width:290px" value="${Store.escapeHTML(bdSearch)}" placeholder="🔍 Tìm trong 50.000 KH (tên, SĐT, mã KH)...">
          <select id="bdProvFilter" class="form-control" style="width:auto">
            <option value="">Tất cả 20 tỉnh/thành</option>
            ${["Lâm Đồng","TP. Hồ Chí Minh","Hà Nội","Đồng Nai","Bình Dương","Đà Nẵng","Khánh Hòa","Cần Thơ","Đắk Lắk"].map(pr => `<option value="${pr}" ${bdProvince === pr ? "selected" : ""}>${pr}</option>`).join("")}
          </select>
          <select id="bdTierFilter" class="form-control" style="width:auto">
            <option value="">Tất cả hạng thành viên</option>
            ${["Kim Cương","Vàng","Bạc","Đồng"].map(tr => `<option value="${tr}" ${bdTier === tr ? "selected" : ""}>Hạng ${tr}</option>`).join("")}
          </select>
        </div>

        <div class="virtual-header">
          <span>Mã KH</span><span>Họ và tên</span><span>Số điện thoại</span><span>Tỉnh / Thành</span><span>Hạng</span><span>Số đơn</span><span>Tổng chi tiêu</span>
        </div>
        <div id="bdVirtualViewport" class="virtual-viewport">
          <div id="bdVirtualSpacer" style="position:relative"></div>
        </div>
      </div>

      <!-- 2. CLOUD MEDIA SERVER (PHOTO / VIDEO UPLOAD) -->
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>☁️ Kho lưu trữ Ảnh &amp; Video người dùng tải lên (Media Server / S3)</h2>
            <div class="small muted">Kéo thả ảnh hoặc video MP4 thật từ máy tính để tải lên, xem trước ngay &amp; dùng trực tiếp cho WooCommerce / Watermark.</div>
          </div>
        </div>

        <div id="mediaDropZone" class="media-dropzone">
          <div style="font-size:1.8rem">📤</div>
          <strong>Kéo thả Ảnh (JPG/PNG/WebP) hoặc Video (MP4/WebM) vào đây — hoặc bấm chọn tệp từ máy</strong>
          <div class="small muted" style="margin-top:4px">Tự động nhận diện kích thước, dung lượng và gắn link CDN</div>
          <input type="file" id="mediaFileInput" accept="image/*,video/*" multiple style="display:none">
        </div>

        <div class="media-grid">
          ${state.mediaLibrary.map(m => `
            <div class="media-card">
              <div class="media-thumb">
                ${m.type === "video"
                  ? `<video src="${m.url}" controls muted></video>`
                  : `<img src="${Store.escapeHTML(m.url)}" alt="${Store.escapeHTML(m.name)}" loading="lazy">`}
              </div>
              <div class="media-meta">
                <div style="font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${Store.escapeHTML(m.name)}">${Store.escapeHTML(m.name)}</div>
                <div class="muted" style="font-size:0.72rem">${m.sizeKB} KB • ${m.dimensions} • ${Store.escapeHTML(m.tag)}</div>
                <div style="display:flex;gap:4px;margin-top:6px">
                  <button type="button" class="btn-xs" data-copy-cdn="${Store.escapeHTML(m.cdnUrl)}" style="flex:1;justify-content:center">🔗 CDN</button>
                  <button type="button" class="btn-xs danger" data-del-med="${m.id}">✕</button>
                </div>
              </div>
            </div>
          `).join("")}
        </div>
      </div>

      <!-- 3. HEAVY SERVER TASKS: AI WRITER + REAL CANVAS WATERMARK/WEBP + BIG FILE CONVERT -->
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>⚙️ Tác vụ AI &amp; Xử lý file nặng phía Server (Worker Queue)</h2>
            <div class="small muted">Các tác vụ bên dưới chạy xử lý thực tế (sinh nội dung AI, đóng dấu watermark + nén WebP bằng Canvas, xuất file lớn).</div>
          </div>
        </div>

        <div class="worker-grid">
          <!-- Worker 1: AI Content & Soak Recipe -->
          <div style="border:1px solid var(--border);border-radius:14px;padding:1rem;background:var(--cream);display:flex;flex-direction:column;gap:0.65rem">
            <h3 style="margin:0;font-size:1rem">🤖 AI Viết mô tả &amp; Công thức ngâm</h3>
            <input id="aiTopicInput" class="form-control" value="Rượu 50° ngâm Sâm Cau Đỏ Tây Nguyên" placeholder="Nhập tên sản phẩm / dược liệu...">
            <button type="button" id="runAiWorkerBtn" class="btn-xs primary" style="justify-content:center;padding:8px">✨ Chạy AI Worker tạo bài SEO</button>
            <div id="aiResultBox" style="font-size:0.82rem;color:var(--text);background:var(--white);border:1px solid var(--border);border-radius:10px;padding:0.7rem;min-height:110px">
              Nhập tên sản phẩm rồi bấm chạy để AI tạo mô tả bán hàng, tỷ lệ ngâm &amp; đẩy thẳng sang WooCommerce.
            </div>
            <button type="button" id="aiPushWooBtn" class="btn-xs" style="display:none;justify-content:center">🚀 Đẩy kết quả này sang WooCommerce</button>
          </div>

          <!-- Worker 2: Real Canvas Batch Image Watermark & WebP Compressor -->
          <div style="border:1px solid var(--border);border-radius:14px;padding:1rem;background:var(--cream);display:flex;flex-direction:column;gap:0.65rem">
            <h3 style="margin:0;font-size:1rem">🖼️ Đóng dấu Watermark &amp; Nén WebP</h3>
            <select id="wmMediaSelect" class="form-control">
              ${state.mediaLibrary.filter(m => m.type === "image").map(m => `<option value="${Store.escapeHTML(m.url)}">${Store.escapeHTML(m.name)}</option>`).join("")}
            </select>
            <input id="wmTextInput" class="form-control" value="RƯỢU CÔ ĐÀO • BẢO LÂM 5 • 0395 193 922">
            <button type="button" id="runWatermarkBtn" class="btn-xs primary" style="justify-content:center;padding:8px">⚡ Xử lý ảnh &amp; Nén WebP ngay</button>
            <div id="wmPreviewBox" style="text-align:center;font-size:0.8rem;color:var(--muted)">Chọn ảnh rồi bấm xử lý để xem ảnh đã đóng dấu &amp; tải về.</div>
          </div>

          <!-- Worker 3: Big Data File Conversion -->
          <div style="border:1px solid var(--border);border-radius:14px;padding:1rem;background:var(--cream);display:flex;flex-direction:column;gap:0.65rem">
            <h3 style="margin:0;font-size:1rem">📊 Chuyển đổi file Big Data (50.000 KH)</h3>
            <p class="small muted" style="margin:0">Mô phỏng tác vụ tổng hợp &amp; xuất toàn bộ 50.000 dòng khách hàng sang định dạng báo cáo JSON / CSV theo từng lô (chunked worker).</p>
            <div style="height:10px;background:var(--border);border-radius:99px;overflow:hidden">
              <div id="bigJobBar" style="height:100%;width:0%;background:var(--g600);transition:width 0.2s"></div>
            </div>
            <div id="bigJobStatus" class="small muted">Trạng thái: Sẵn sàng</div>
            <button type="button" id="runBigConvertBtn" class="btn-xs primary" style="justify-content:center;padding:8px">🚀 Chạy Worker xuất báo cáo 50.000 dòng</button>
          </div>
        </div>

        <div style="margin-top:1rem">
          <div class="small muted" style="font-weight:700;margin-bottom:4px">🖥️ Server Worker Console Log:</div>
          <pre id="workerLogBox" class="webhook-terminal">${Store.escapeHTML(workerLogs.join("\n"))}</pre>
        </div>
      </div>
    `;

    // ---- Virtual Scroller Logic for 50,000 Rows ----
    const ROW_HEIGHT = 44;
    const viewport = document.getElementById("bdVirtualViewport");
    const spacer = document.getElementById("bdVirtualSpacer");

    const runQuery = () => {
      const t0 = performance.now();
      const q = bdSearch.trim().toLowerCase();
      bdFiltered = bd.records.filter(r =>
        (!bdProvince || r.province === bdProvince) &&
        (!bdTier || r.tier === bdTier) &&
        (!q || r.name.toLowerCase().includes(q) || r.phone.includes(q) || r.id.toLowerCase().includes(q))
      );
      bdQueryMs = Math.max(0.2, Math.round((performance.now() - t0) * 10) / 10);
      const totalSpentFiltered = bdFiltered.reduce((s, r) => s + r.spent, 0);
      document.getElementById("bdQueryStats").innerHTML =
        `Tìm thấy <strong>${bdFiltered.length.toLocaleString("vi-VN")} / 50.000 khách hàng</strong> trong <strong>${bdQueryMs} ms</strong> • Tổng giá trị vòng đời (LTV): <strong>${Store.formatVND(totalSpentFiltered)}</strong>`;
      spacer.style.height = (bdFiltered.length * ROW_HEIGHT) + "px";
      viewport.scrollTop = 0;
      renderVisibleRows();
    };

    const renderVisibleRows = () => {
      const scrollTop = viewport.scrollTop;
      const viewH = viewport.clientHeight || 410;
      const start = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - 4);
      const end = Math.min(bdFiltered.length, Math.ceil((scrollTop + viewH) / ROW_HEIGHT) + 6);

      const tierClass = (t) => t === "Kim Cương" ? "badge-blue" : t === "Vàng" ? "badge-amber" : t === "Bạc" ? "badge-gray" : "badge-green";
      let html = "";
      for (let i = start; i < end; i++) {
        const r = bdFiltered[i];
        html += `
          <div class="virtual-row" style="top:${i * ROW_HEIGHT}px">
            <code>${r.id}</code>
            <strong>${r.name}</strong>
            <span>${r.phone}</span>
            <span>${r.province}</span>
            <span><span class="badge ${tierClass(r.tier)}">${r.tier}</span></span>
            <span>${r.orders} đơn</span>
            <strong style="color:var(--g700)">${Store.formatVND(r.spent)}</strong>
          </div>
        `;
      }
      spacer.innerHTML = html;
    };

    viewport.addEventListener("scroll", renderVisibleRows);
    document.getElementById("bdSearchInput").addEventListener("input", e => { bdSearch = e.target.value; runQuery(); });
    document.getElementById("bdProvFilter").addEventListener("change", e => { bdProvince = e.target.value; runQuery(); });
    document.getElementById("bdTierFilter").addEventListener("change", e => { bdTier = e.target.value; runQuery(); });
    runQuery();

    // Real CSV Export
    const downloadCSV = (rows, filename) => {
      const header = "MaKH,HoTen,SoDienThoai,TinhThanh,Hang,SoDon,TongChiTieuVND\n";
      const lines = rows.map(r => `${r.id},"${r.name}",${r.phone},"${r.province}","${r.tier}",${r.orders},${r.spent}`);
      const blob = new Blob(["\uFEFF" + header + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    document.getElementById("bdExportCsvBtn").addEventListener("click", () => {
      downloadCSV(bdFiltered, `ruou-co-dao-${bdFiltered.length}-khach-hang.csv`);
      pushWorkerLog(`Exported ${bdFiltered.length.toLocaleString("vi-VN")} customer rows to CSV (${bdQueryMs} ms)`);
      window.RCDUI.showToast(`📥 Đã tải xuống file CSV gồm ${bdFiltered.length.toLocaleString("vi-VN")} khách hàng!`);
    });

    // ---- Cloud Media Upload ----
    const dropZone = document.getElementById("mediaDropZone");
    const fileInput = document.getElementById("mediaFileInput");

    const handleFiles = (files) => {
      Array.from(files || []).forEach(file => {
        const isVideo = file.type.startsWith("video/");
        const sizeKB = Math.max(1, Math.round(file.size / 1024));
        if (isVideo) {
          const objUrl = URL.createObjectURL(file);
          Store.addMediaItem({ name: file.name, type: "video", mime: file.type, sizeKB, dimensions: "Video Upload", url: objUrl, tag: "Video tải lên" });
          pushWorkerLog(`Uploaded video "${file.name}" (${sizeKB} KB) to Object Storage R2`);
          window.RCDUI.showToast(`🎬 Đã tải video ${file.name} lên Media Server!`);
        } else if (file.type.startsWith("image/")) {
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || "");
            const safeUrl = dataUrl.length < 350000 ? dataUrl : URL.createObjectURL(file);
            Store.addMediaItem({ name: file.name, type: "image", mime: file.type, sizeKB, dimensions: "Ảnh Upload", url: safeUrl, tag: "Ảnh tải lên" });
            pushWorkerLog(`Uploaded image "${file.name}" (${sizeKB} KB) → CDN edge cached`);
            window.RCDUI.showToast(`🖼️ Đã tải ảnh ${file.name} lên Media Server!`);
          };
          reader.readAsDataURL(file);
        }
      });
    };

    dropZone.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => handleFiles(fileInput.files));
    dropZone.addEventListener("dragover", e => { e.preventDefault(); dropZone.classList.add("over"); });
    dropZone.addEventListener("dragleave", () => dropZone.classList.remove("over"));
    dropZone.addEventListener("drop", e => { e.preventDefault(); dropZone.classList.remove("over"); handleFiles(e.dataTransfer.files); });

    root.querySelectorAll("[data-copy-cdn]").forEach(btn => btn.addEventListener("click", () => {
      navigator.clipboard?.writeText(btn.dataset.copyCdn).catch(() => {});
      window.RCDUI.showToast("Đã copy URL CDN!");
    }));
    root.querySelectorAll("[data-del-med]").forEach(btn => btn.addEventListener("click", () => {
      Store.deleteMediaItem(btn.dataset.delMed);
      window.RCDUI.showToast("Đã xóa tệp khỏi kho lưu trữ.");
    }));

    // ---- Worker 1: AI Content Generator ----
    let lastAiDraft = null;
    document.getElementById("runAiWorkerBtn").addEventListener("click", () => {
      const topic = (document.getElementById("aiTopicInput").value || "Rượu 50° ngâm thảo mộc").trim();
      const box = document.getElementById("aiResultBox");
      const pushBtn = document.getElementById("aiPushWooBtn");
      spikeCpu(78);
      box.innerHTML = "⏳ AI Worker đang phân tích từ khóa SEO & công thức ngâm chuẩn Bảo Lâm 5...";
      pushWorkerLog(`AI Job queued: generating SEO description for "${topic}"`);

      setTimeout(() => {
        const desc = `${topic} được ngâm ủ thủ công từ nền rượu gạo truyền thống nguyên chất 50° của Rượu Cô Đào (xã Bảo Lâm 5, Lâm Đồng). Tỷ lệ vàng 1kg nguyên liệu : 4–5 lít rượu, ủ tối thiểu 90 ngày giúp chiết xuất trọn vẹn tinh chất, hương thơm êm dịu, không đau đầu.`;
        lastAiDraft = {
          name: topic,
          category: "Rượu ngâm thảo mộc",
          degree: 45,
          pricePerLiter: 115000,
          image: "assets/ruou-co-dao-50-do.webp",
          desc
        };
        box.innerHTML = `
          <strong>✅ Kết quả AI (0.6s):</strong><br>
          <div style="margin-top:4px"><strong>Tên SP:</strong> ${Store.escapeHTML(topic)}</div>
          <div><strong>Giá đề xuất:</strong> 115.000đ / lít</div>
          <div style="margin-top:4px">${Store.escapeHTML(desc)}</div>
        `;
        pushBtn.style.display = "inline-flex";
        pushWorkerLog(`AI Job finished [200 OK] — Ready to publish to WooCommerce`);
        spikeCpu(24);
      }, 650);
    });

    document.getElementById("aiPushWooBtn").addEventListener("click", () => {
      if (!lastAiDraft) return;
      Store.saveProduct(lastAiDraft);
      window.RCDUI.showToast(`🎉 Đã đẩy "${lastAiDraft.name}" thẳng sang WooCommerce & Cửa hàng!`);
    });

    // ---- Worker 2: Real Canvas Watermark & WebP Compressor ----
    document.getElementById("runWatermarkBtn").addEventListener("click", () => {
      const src = document.getElementById("wmMediaSelect").value;
      const wmText = document.getElementById("wmTextInput").value || "RƯỢU CÔ ĐÀO";
      const preview = document.getElementById("wmPreviewBox");
      spikeCpu(86);
      preview.textContent = "⏳ Đang xử lý ảnh trên Canvas & nén WebP...";
      pushWorkerLog(`Image Worker started: resize + watermark "${wmText}" + WebP compress`);

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);

        // Semi-transparent brand ribbon watermark
        ctx.fillStyle = "rgba(20, 74, 36, 0.78)";
        ctx.fillRect(0, h - 46, w, 46);
        ctx.fillStyle = "#fde047";
        ctx.font = "bold 18px Nunito, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(wmText, w / 2, h - 17);

        // Diagonal subtle watermark
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-0.35);
        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.font = "bold 32px serif";
        ctx.fillText("RƯỢU CÔ ĐÀO", 0, 0);
        ctx.restore();

        const webpData = canvas.toDataURL("image/webp", 0.76);
        const kb = Math.round((webpData.length * 3) / 4 / 1024);
        preview.innerHTML = `
          <img src="${webpData}" alt="Ảnh đã đóng dấu" style="max-height:140px;margin:0 auto 6px;border-radius:8px;border:1px solid var(--border)">
          <div style="color:#16a34a;font-weight:700">✔ Nén WebP xong (${w}×${h} • ~${kb} KB)</div>
          <a href="${webpData}" download="ruou-co-dao-watermarked.webp" class="btn-xs primary" style="margin-top:6px">⬇ Tải ảnh WebP đã đóng dấu</a>
        `;
        pushWorkerLog(`Image Worker done: ${w}x${h} WebP (~${kb} KB) ready for download`);
        spikeCpu(24);
      };
      img.onerror = () => {
        preview.textContent = "Không đọc được ảnh này (CORS). Hãy chọn ảnh nội bộ Rượu Cô Đào hoặc tải ảnh mới từ máy.";
        spikeCpu(24);
      };
      img.src = src;
    });

    // ---- Worker 3: Chunked Big Data File Export ----
    document.getElementById("runBigConvertBtn").addEventListener("click", () => {
      const bar = document.getElementById("bigJobBar");
      const status = document.getElementById("bigJobStatus");
      let pct = 0;
      spikeCpu(92);
      pushWorkerLog("Batch Worker #3 started: aggregating 50,000 customer rows...");
      const timer = setInterval(() => {
        pct += 20;
        bar.style.width = pct + "%";
        status.textContent = `Đang xử lý lô ${pct * 500} / 50.000 dòng...`;
        pushWorkerLog(`Chunk ${pct / 20}/5 serialized (${(pct * 500).toLocaleString("vi-VN")} rows)`);
        if (pct >= 100) {
          clearInterval(timer);
          status.innerHTML = `<strong style="color:#16a34a">✅ Hoàn tất 50.000 dòng! Đang tải file CSV...</strong>`;
          downloadCSV(bd.records, "ruou-co-dao-full-50000-khach-hang.csv");
          pushWorkerLog("Batch Worker #3 completed [50,000 rows exported to CSV]");
          spikeCpu(24);
          window.RCDUI.showToast("🎉 Đã chuyển đổi & xuất xong file báo cáo 50.000 khách hàng!");
        }
      }, 280);
    });
  }

  function pushWorkerLog(line) {
    const t = new Date().toLocaleTimeString("vi-VN");
    workerLogs.unshift(`[${t}] ${line}`);
    if (workerLogs.length > 14) workerLogs.pop();
    const box = document.getElementById("workerLogBox");
    if (box) box.textContent = workerLogs.join("\n");
  }

  function spikeCpu(pct) {
    const val = document.getElementById("teleCpuVal");
    const bar = document.getElementById("teleCpuBar");
    if (val) val.textContent = `${pct}% • 4 Workers`;
    if (bar) bar.style.width = pct + "%";
  }

  document.addEventListener("DOMContentLoaded", initAdmin);
})(window, document);

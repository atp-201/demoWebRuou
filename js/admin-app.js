/* ==========================================================================
   RƯỢU CÔ ĐÀO – TRANG QUẢN LÝ GỌN NHẸ & BẢO MẬT CHO 2 VỢ CHỒNG (js/admin-app.js)
   4 Mục duy nhất:
     1. Đơn hàng & Thanh toán (VietQR / COD)
     2. Khách hàng & Bảo mật (Che SĐT/Địa chỉ + Nhật ký truy cập 2 vợ chồng)
     3. Thống kê theo Tháng / Quý / Năm (Biểu đồ + Xuất Excel CSV)
     4. Đẩy đơn tự động sang GHN / GHTK / Viettel Post & In phiếu dán thùng A6
   ========================================================================== */
(function (window, document) {
  "use strict";

  const Store = window.RCDStore;
  let currentTab = "orders"; // orders | customers | stats | shipping
  let orderFilter = "all";   // all | pending_pay | paid | need_ship | delivered
  let orderSearch = "";
  let showQuickAddOrder = false;
  let unmaskedKeys = new Set(); // Per-row peek when global privacy mask is ON
  let selectedShipIds = new Set();

  // Stats view state
  let statsMode = "month"; // month | quarter | year
  let statsYear = 2026;
  let statsMonth = 12;
  let statsQuarter = 4;

  // Login picker state
  let selectedLoginOwner = "admin1";

  const TAB_TITLES = {
    orders: "📋 Đơn hàng & Trạng thái Thanh toán",
    customers: "🔐 Thông tin Khách hàng (Bảo mật)",
    stats: "📊 Thống kê Doanh thu theo Tháng / Quý / Năm",
    shipping: "🚚 Chuyển giao hàng tự động (GHN / GHTK / Viettel Post)"
  };

  function init() {
    if (!Store) return;
    const applyHash = () => {
      const h = (window.location.hash || "").replace("#", "");
      if (TAB_TITLES[h]) currentTab = h;
    };
    applyHash();
    window.addEventListener("hashchange", () => { applyHash(); render(); });
    Store.subscribe(render);
    render();
  }

  function render() {
    const root = document.getElementById("adminAppRoot");
    if (!root) return;
    const owner = Store.getLoggedInOwner();
    if (!owner) {
      renderLoginGate(root);
      return;
    }
    renderDashboardShell(root, owner);
  }

  // ========================================================================
  // 0. MÀN HÌNH KHÓA BẢO MẬT (CHỈ 2 VỢ CHỒNG ĐĂNG NHẬP)
  // ========================================================================
  function renderLoginGate(root) {
    root.innerHTML = `
      <div class="login-gate-screen">
        <div class="login-gate-card">
          <div style="text-align:center;margin-bottom:1.1rem">
            <div style="font-size:2.4rem">🔐</div>
            <h1 style="font-size:1.55rem;margin:0.25rem 0 0.3rem">Khu Vực Quản Lý Riêng Tư</h1>
            <p class="small muted" style="margin:0">Chỉ dành riêng cho <strong>Admin 1 &amp; Admin 2</strong>. Toàn bộ đơn hàng và thông tin khách hàng đều được khóa bảo mật.</p>
          </div>

          <div style="font-size:0.82rem;font-weight:700;color:var(--muted)">1. Chọn tài khoản quản lý:</div>
          <div class="login-owner-picks">
            ${Object.values(Store.OWNERS).map(o => `
              <button type="button" class="owner-pick-btn ${selectedLoginOwner === o.id ? "active" : ""}" data-pick-owner="${o.id}">
                <span class="owner-pick-avatar">${o.avatar}</span>
                <span class="owner-pick-name">${Store.escapeHTML(o.name)}</span>
                <div style="font-size:0.72rem;color:var(--muted);margin-top:2px">TK: ${o.username}</div>
              </button>
            `).join("")}
          </div>

          <form id="ownerLoginForm" style="display:flex;flex-direction:column;gap:0.75rem">
            <div class="form-group">
              <label for="ownerPinInput">2. Nhập mã PIN bảo mật (PIN dùng thử: <strong>1234</strong>)</label>
              <input id="ownerPinInput" class="form-control" type="password" inputmode="numeric" value="1234" placeholder="Nhập mã PIN 4 số..." required style="font-size:1.1rem;letter-spacing:4px;text-align:center">
            </div>
            <div id="ownerLoginErr" style="font-size:0.84rem;color:#dc2626;text-align:center"></div>
            <button type="submit" class="btn" style="width:100%;font-size:1rem">🔓 Mở khóa &amp; Vào quản lý</button>
          </form>

          <div style="margin-top:1.1rem;padding-top:0.9rem;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;font-size:0.82rem">
            <a href="index.html" style="color:var(--g700);font-weight:700">← Chọn màn hình (Khách / Admin)</a>
            <span class="muted">🛡️ Bảo vệ dữ liệu khách</span>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-pick-owner]").forEach(b => {
      b.addEventListener("click", () => {
        selectedLoginOwner = b.dataset.pickOwner;
        renderLoginGate(root);
      });
    });

    document.getElementById("ownerLoginForm").addEventListener("submit", e => {
      e.preventDefault();
      const pin = document.getElementById("ownerPinInput").value;
      const res = Store.loginOwner(selectedLoginOwner, pin);
      if (!res.ok) {
        document.getElementById("ownerLoginErr").textContent = res.message;
        return;
      }
      window.RCDUI.showToast(`Chào ${res.owner.name}! Đã mở khóa trang quản lý.`);
    });
  }

  // ========================================================================
  // DASHBOARD SHELL
  // ========================================================================
  function renderDashboardShell(root, owner) {
    const state = Store.getState();
    const pendingPayCount = state.orders.filter(o => o.paymentStatus !== "paid").length;
    const needShipCount = state.orders.filter(o => !o.trackingCode).length;
    const custCount = Store.getAggregatedCustomers().length;
    const isDark = document.documentElement.classList.contains("dark-mode");

    root.innerHTML = `
      <div class="admin-shell">
        <aside class="admin-sidebar">
          <div class="admin-brand">
            <span class="admin-brand-logo">🍶</span>
            <div>
              <div class="admin-brand-name">Rượu Cô Đào</div>
              <div class="admin-brand-sub">QUẢN LÝ • ADMIN 1 &amp; 2</div>
            </div>
          </div>

          <div class="admin-owner-chip">
            <div style="font-weight:800;color:#fff">${owner.avatar} ${Store.escapeHTML(owner.name)}</div>
            <div style="font-size:0.72rem;color:#9de0ae">${Store.escapeHTML(owner.roleLabel)}</div>
          </div>

          <button type="button" class="admin-nav-btn ${currentTab === "orders" ? "active" : ""}" data-tab="orders">
            <span>📋 Đơn hàng &amp; Thanh toán</span>
            ${pendingPayCount > 0 ? `<span class="nav-mini-badge">${pendingPayCount} chờ</span>` : ""}
          </button>
          <button type="button" class="admin-nav-btn ${currentTab === "customers" ? "active" : ""}" data-tab="customers">
            <span>🔐 Khách hàng (Bảo mật)</span>
            <span class="nav-mini-badge">${custCount}</span>
          </button>
          <button type="button" class="admin-nav-btn ${currentTab === "stats" ? "active" : ""}" data-tab="stats">
            <span>📊 Thống kê Tháng/Quý/Năm</span>
          </button>
          <button type="button" class="admin-nav-btn ${currentTab === "shipping" ? "active" : ""}" data-tab="shipping">
            <span>🚚 Giao hàng GHN/GHTK/VTP</span>
            ${needShipCount > 0 ? `<span class="nav-mini-badge">${needShipCount} mới</span>` : ""}
          </button>

          <div style="margin-top:auto;padding-top:1rem;border-top:1px solid rgba(212,241,219,0.14);display:flex;flex-direction:column;gap:4px">
            <a href="index.html" class="admin-nav-btn" style="text-decoration:none">⇄ Chọn màn hình (Khách / Admin)</a>
            <a href="shop.html" target="_blank" rel="noopener" class="admin-nav-btn" style="text-decoration:none">🛒 Mở màn hình Khách (tab mới)</a>
            <button type="button" id="admLockBtn" class="admin-nav-btn" style="color:#fde047">🔒 Khóa màn hình / Đổi người</button>
            <button type="button" id="admResetBtn" class="admin-nav-btn" style="color:#fca5a5;font-size:0.82rem">↺ Đặt lại dữ liệu mẫu</button>
          </div>
        </aside>

        <div class="admin-main">
          <header class="admin-topbar">
            <div>
              <strong style="font-size:1.08rem;color:var(--heading)">${TAB_TITLES[currentTab]}</strong>
              <div class="small muted">Chỉ Admin 1 &amp; Admin 2 truy cập • Dữ liệu khách hàng được bảo vệ</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <button type="button" id="privacyToggleBtn" class="privacy-pill ${state.privacyMasked ? "" : "revealed"}" title="Che hoặc hiện số điện thoại & địa chỉ khách hàng">
                ${state.privacyMasked ? "🛡️ Đang che SĐT/Địa chỉ" : "👁️ Đang hiện thông tin khách"}
              </button>
              <button type="button" id="admThemeBtn" class="btn-xs" title="Bật/Tắt chế độ tối">${isDark ? "☀️" : "🌙"}</button>
            </div>
          </header>

          <main id="adminTabRoot" class="admin-content"></main>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => {
        currentTab = btn.dataset.tab;
        window.location.hash = currentTab;
        render();
      });
    });

    document.getElementById("privacyToggleBtn").addEventListener("click", () => {
      unmaskedKeys.clear();
      Store.togglePrivacyMask();
      window.RCDUI.showToast(
        Store.getState().privacyMasked
          ? "🛡️ Đã bật chế độ che SĐT & địa chỉ khách hàng."
          : "👁️ Đã mở hiển thị đầy đủ SĐT & địa chỉ khách hàng.",
        Store.getState().privacyMasked ? "ok" : "warn"
      );
    });

    document.getElementById("admThemeBtn").addEventListener("click", () => {
      const next = !document.documentElement.classList.contains("dark-mode");
      document.documentElement.classList.toggle("dark-mode", next);
      document.body.classList.toggle("dark-mode", next);
      localStorage.setItem("dark-theme", next ? "enabled" : "disabled");
      render();
    });

    document.getElementById("admLockBtn").addEventListener("click", () => {
      Store.logoutOwner();
      window.RCDUI.showToast("🔒 Đã khóa màn hình bảo mật.");
    });

    document.getElementById("admResetBtn").addEventListener("click", () => {
      if (confirm("Khôi phục lại toàn bộ dữ liệu mẫu ban đầu?")) {
        const curId = owner.id;
        Store.resetAll();
        Store.loginOwner(curId, "1234");
        window.RCDUI.showToast("Đã khôi phục dữ liệu mẫu.");
      }
    });

    const tabRoot = document.getElementById("adminTabRoot");
    if (currentTab === "orders") renderOrdersTab(tabRoot);
    else if (currentTab === "customers") renderCustomersTab(tabRoot);
    else if (currentTab === "stats") renderStatsTab(tabRoot);
    else if (currentTab === "shipping") renderShippingTab(tabRoot);
  }

  function displayPhone(phone, rowKey) {
    const masked = Store.getState().privacyMasked && !unmaskedKeys.has(rowKey);
    return masked ? Store.maskPhone(phone) : phone;
  }

  function displayAddr(addr, rowKey) {
    const masked = Store.getState().privacyMasked && !unmaskedKeys.has(rowKey);
    return masked ? Store.maskAddress(addr) : addr;
  }

  // ========================================================================
  // TAB 1: ĐƠN HÀNG & TRẠNG THÁI THANH TOÁN
  // ========================================================================
  function renderOrdersTab(container) {
    const state = Store.getState();
    const orders = state.orders;
    const pendingPay = orders.filter(o => o.paymentStatus !== "paid");
    const needShip = orders.filter(o => !o.trackingCode);

    // Current month (Dec 2026) quick KPI
    const dec2026 = orders.filter(o => {
      const d = new Date(o.createdAt);
      return d.getFullYear() === 2026 && d.getMonth() === 11;
    });
    const decRevenue = dec2026.reduce((s, o) => s + o.subtotal, 0);
    const decPaid = dec2026.filter(o => o.paymentStatus === "paid").reduce((s, o) => s + o.subtotal, 0);

    const filtered = orders.filter(o => {
      if (orderFilter === "pending_pay" && o.paymentStatus === "paid") return false;
      if (orderFilter === "paid" && o.paymentStatus !== "paid") return false;
      if (orderFilter === "need_ship" && o.trackingCode) return false;
      if (orderFilter === "delivered" && o.shippingStatus !== "delivered") return false;
      if (orderSearch.trim()) {
        const q = orderSearch.trim().toLowerCase();
        return o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.phone.includes(q);
      }
      return true;
    });

    container.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Chưa thanh toán / COD</div>
          <div class="kpi-val" style="color:${pendingPay.length ? "#d97706" : "var(--g700)"}">${pendingPay.length} đơn</div>
          <div class="kpi-sub">Tổng chờ thu: ${Store.formatVND(pendingPay.reduce((s, o) => s + o.total, 0))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Chờ đẩy giao hàng</div>
          <div class="kpi-val">${needShip.length} đơn</div>
          <div class="kpi-sub">Chưa tạo mã GHN / GHTK / VTP</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Doanh thu Tháng 12/2026</div>
          <div class="kpi-val">${Store.formatVND(decRevenue)}</div>
          <div class="kpi-sub">Đã về tài khoản: ${Store.formatVND(decPaid)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng số đơn (2025–2026)</div>
          <div class="kpi-val">${orders.length} đơn</div>
          <div class="kpi-sub">${orders.reduce((s, o) => s + o.totalLiters, 0).toLocaleString("vi-VN")} lít đã bán</div>
        </div>
      </div>

      ${showQuickAddOrder ? `
        <div class="panel-card" style="border-color:var(--g400)">
          <div class="panel-head">
            <h3>➕ Ghi nhanh đơn mới (Khách gọi điện hoặc nhắn Zalo)</h3>
            <button type="button" id="closeQuickAddBtn" class="btn-xs">Đóng</button>
          </div>
          <form id="quickOrderForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:0.7rem;align-items:end">
            <div class="form-group"><label>Tên khách *</label><input class="form-control" name="name" placeholder="Cô Tư / Anh Hải..." required></div>
            <div class="form-group"><label>Số điện thoại *</label><input class="form-control" name="phone" placeholder="09xx xxx xxx" required></div>
            <div class="form-group"><label>Địa chỉ giao *</label><input class="form-control" name="address" placeholder="Số nhà, xã/huyện, tỉnh..." required></div>
            <div class="form-group"><label>Loại rượu</label>
              <select class="form-control" name="pid">
                <option value="rcd-30">Rượu 30° (20k/lít)</option>
                <option value="rcd-40">Rượu 40° (25k/lít)</option>
                <option value="rcd-50" selected>Rượu 50° (30k/lít)</option>
              </select>
            </div>
            <div class="form-group"><label>Quy cách</label>
              <select class="form-control" name="pack">
                <option value="Chai 1 lít">Chai 1 lít</option>
                <option value="Can 30 lít">Can 30 lít</option>
              </select>
            </div>
            <div class="form-group"><label>Số lượng</label><input class="form-control" type="number" name="qty" value="5" min="1" max="100" required></div>
            <div class="form-group"><label>Thanh toán</label>
              <select class="form-control" name="pay">
                <option value="vietqr">Chuyển khoản VietQR</option>
                <option value="cod">Thu hộ (COD)</option>
              </select>
            </div>
            <div class="form-group"><label>Ghi chú</label><input class="form-control" name="note" placeholder="Ghi chú giao hàng..."></div>
            <div><button type="submit" class="btn btn-sm">💾 Lưu đơn hàng</button></div>
          </form>
        </div>
      ` : ""}

      <div class="panel-card">
        <div class="panel-head">
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <button type="button" class="chip-btn ${orderFilter === "all" ? "active" : ""}" data-ofilter="all">Tất cả (${orders.length})</button>
            <button type="button" class="chip-btn ${orderFilter === "pending_pay" ? "active" : ""}" data-ofilter="pending_pay">⏳ Chưa thanh toán (${pendingPay.length})</button>
            <button type="button" class="chip-btn ${orderFilter === "paid" ? "active" : ""}" data-ofilter="paid">✅ Đã thanh toán</button>
            <button type="button" class="chip-btn ${orderFilter === "need_ship" ? "active" : ""}" data-ofilter="need_ship">🚚 Chưa đẩy ship (${needShip.length})</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <input id="orderSearchInput" class="form-control" style="max-width:220px;padding:6px 10px" value="${Store.escapeHTML(orderSearch)}" placeholder="🔍 Tìm tên, SĐT, mã đơn...">
            <button type="button" id="toggleQuickAddBtn" class="btn-xs primary">+ Ghi đơn (Zalo/ĐT)</button>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Mã đơn &amp; Ngày</th>
                <th>Khách hàng (Bảo mật)</th>
                <th>Đặt mua</th>
                <th>Tổng tiền</th>
                <th>Thanh toán</th>
                <th>Giao hàng</th>
                <th>Thao tác nhanh</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.slice(0, 25).map(o => {
                const isRevealed = !state.privacyMasked || unmaskedKeys.has(o.id);
                return `
                  <tr>
                    <td>
                      <strong>#${o.id}</strong>
                      <div class="small muted">${Store.formatDateTime(o.createdAt)}</div>
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px">
                        <strong>${Store.escapeHTML(o.customerName)}</strong>
                        ${state.privacyMasked ? `<button type="button" class="btn-xs" style="padding:1px 6px;font-size:0.72rem" data-peek="${o.id}" title="Xem/ẩn SĐT khách này">${isRevealed ? "🙈" : "👁️"}</button>` : ""}
                      </div>
                      <div class="small muted">${Store.escapeHTML(displayPhone(o.phone, o.id))} ${isRevealed ? `<a href="tel:${o.phone}" style="color:var(--g700);font-weight:700;margin-left:4px">📞 Gọi</a>` : ""}</div>
                      <div class="small muted" style="max-width:220px">${Store.escapeHTML(displayAddr(o.address, o.id))}</div>
                    </td>
                    <td>
                      ${o.items.map(it => `<div><strong>${Store.escapeHTML(it.name)}</strong> (${it.pack} × ${it.qty})</div>`).join("")}
                      <div class="small muted">Tổng: ${o.totalLiters} lít</div>
                    </td>
                    <td>
                      <strong>${Store.formatVND(o.total)}</strong>
                      <div class="small muted">${o.paymentMethod === "vietqr" ? "Chuyển khoản" : "Thu hộ COD"}</div>
                    </td>
                    <td>
                      ${o.paymentStatus === "paid"
                        ? `<span class="badge badge-green">✅ Đã thanh toán</span>`
                        : `<span class="badge badge-amber">⏳ Chưa trả tiền</span>`}
                    </td>
                    <td>
                      ${o.trackingCode
                        ? `<span class="badge badge-blue">${o.carrier}: ${o.trackingCode}</span>
                           <div class="small muted">${o.shippingStatus === "delivered" ? "Đã giao xong" : o.shippingStatus === "in_transit" ? "Đang giao" : "Chờ shipper lấy"}</div>`
                        : `<span class="badge badge-gray">Chưa gửi hãng</span>`}
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap">
                        ${o.paymentStatus !== "paid"
                          ? `<button type="button" class="btn-xs primary" data-mark-paid="${o.id}">✅ Xác nhận đã trả</button>`
                          : `<button type="button" class="btn-xs" data-mark-paid="${o.id}" title="Đổi lại trạng thái chưa thanh toán">↩ Hoàn</button>`}
                        ${!o.trackingCode
                          ? `<button type="button" class="btn-xs primary" data-fast-push="${o.id}">🚚 Đẩy ${o.carrier}</button>`
                          : ""}
                        <button type="button" class="btn-xs" data-show-qr="${o.id}">📱 QR</button>
                        <button type="button" class="btn-xs" data-show-receipt="${o.id}">🧾 Phiếu</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-ofilter]").forEach(b => b.addEventListener("click", () => { orderFilter = b.dataset.ofilter; render(); }));
    document.getElementById("orderSearchInput")?.addEventListener("input", e => { orderSearch = e.target.value; render(); });
    document.getElementById("toggleQuickAddBtn")?.addEventListener("click", () => { showQuickAddOrder = !showQuickAddOrder; render(); });
    document.getElementById("closeQuickAddBtn")?.addEventListener("click", () => { showQuickAddOrder = false; render(); });

    document.getElementById("quickOrderForm")?.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const ord = Store.createOrder({
        customerName: fd.get("name"),
        phone: fd.get("phone"),
        address: fd.get("address"),
        items: [{ productId: fd.get("pid"), pack: fd.get("pack"), qty: Number(fd.get("qty")) || 1 }],
        paymentMethod: fd.get("pay"),
        note: fd.get("note")
      });
      showQuickAddOrder = false;
      window.RCDUI.showToast(`💾 Đã lưu đơn mới #${ord.id}!`);
    });

    container.querySelectorAll("[data-peek]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.peek;
      if (unmaskedKeys.has(k)) unmaskedKeys.delete(k); else unmaskedKeys.add(k);
      render();
    }));
    container.querySelectorAll("[data-mark-paid]").forEach(b => b.addEventListener("click", () => {
      const updated = Store.toggleOrderPaid(b.dataset.markPaid);
      if (updated) {
        window.RCDUI.showToast(updated.paymentStatus === "paid"
          ? `✅ Đã đánh dấu ĐÃ THANH TOÁN đơn #${updated.id}!`
          : `Đã chuyển đơn #${updated.id} về Chưa thanh toán.`);
      }
    }));
    container.querySelectorAll("[data-fast-push]").forEach(b => b.addEventListener("click", () => {
      const res = Store.pushOrderToCarrier(b.dataset.fastPush);
      if (res.ok) window.RCDUI.showToast(`🚚 Đã đẩy đơn #${res.order.id} sang ${res.carrier.short} (Mã: ${res.order.trackingCode})!`);
    }));
    container.querySelectorAll("[data-show-qr]").forEach(b => b.addEventListener("click", () => window.RCDUI.openVietQRModal(b.dataset.showQr)));
    container.querySelectorAll("[data-show-receipt]").forEach(b => b.addEventListener("click", () => window.RCDUI.openReceiptModal(b.dataset.showReceipt)));
  }

  // ========================================================================
  // TAB 2: KHÁCH HÀNG & BẢO MẬT THÔNG TIN
  // ========================================================================
  function renderCustomersTab(container) {
    const state = Store.getState();
    const customers = Store.getAggregatedCustomers();

    container.innerHTML = `
      <div class="panel-card" style="background:var(--g50);border-color:var(--g200)">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.75rem">
          <div>
            <strong>🛡️ Bảo mật thông tin khách hàng đang ${state.privacyMasked ? "BẬT (an toàn chống nhìn trộm)" : "TẮT (đang hiện đầy đủ)"}</strong>
            <div class="small muted">Chỉ 2 tài khoản (Admin 1 &amp; Admin 2) mới mở khóa được danh sách này. Khi triển khai thật, dữ liệu lưu trong CSDL mã hóa phía server, không lộ ra ngoài web.</div>
          </div>
          <button type="button" id="custPrivacyBtn" class="btn-xs primary">${state.privacyMasked ? "👁️ Hiện toàn bộ SĐT" : "🛡️ Che lại SĐT & Địa chỉ"}</button>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h2>👥 Sổ Khách Hàng (${customers.length} khách)</h2>
          <span class="small muted">Tự động gom nhóm từ các đơn hàng — lưu ghi chú nội bộ</span>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Khách hàng</th>
                <th>Số điện thoại</th>
                <th>Địa chỉ giao hàng</th>
                <th>Đã mua</th>
                <th>Tổng tiền hàng</th>
                <th>Ghi chú nội bộ</th>
              </tr>
            </thead>
            <tbody>
              ${customers.map(c => {
                const isRevealed = !state.privacyMasked || unmaskedKeys.has(c.key);
                return `
                  <tr>
                    <td>
                      <strong>${Store.escapeHTML(c.name)}</strong>
                      <div class="small muted">Mua gần nhất: ${Store.formatDateShort(c.lastOrderAt)}</div>
                      ${c.unpaidCount > 0 ? `<span class="badge badge-amber">${c.unpaidCount} đơn chưa trả</span>` : ""}
                    </td>
                    <td>
                      <div style="display:flex;align-items:center;gap:6px">
                        <code>${Store.escapeHTML(displayPhone(c.phone, c.key))}</code>
                        ${state.privacyMasked ? `<button type="button" class="btn-xs" style="padding:1px 6px" data-cpeek="${c.key}">${isRevealed ? "🙈" : "👁️"}</button>` : ""}
                      </div>
                      ${isRevealed ? `<div style="margin-top:3px"><a href="tel:${c.phone}" class="small" style="color:var(--g700);font-weight:700">📞 Gọi điện</a> • <a href="https://zalo.me/${c.phone}" target="_blank" rel="noopener" class="small" style="color:#0284c7;font-weight:700">💬 Zalo</a></div>` : ""}
                    </td>
                    <td style="max-width:230px">${Store.escapeHTML(displayAddr(c.address, c.key))}</td>
                    <td><strong>${c.orderCount} đơn</strong><div class="small muted">${c.totalLiters} lít</div></td>
                    <td><strong style="color:var(--g700)">${Store.formatVND(c.totalSpent)}</strong></td>
                    <td>
                      <div style="display:flex;gap:4px">
                        <input class="form-control cust-note-input" data-ckey="${c.key}" value="${Store.escapeHTML(c.note)}" placeholder="Thêm ghi chú..." style="padding:4px 8px;font-size:0.8rem;min-width:160px">
                        <button type="button" class="btn-xs" data-save-note="${c.key}">💾</button>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h3>🔒 Nhật ký truy cập &amp; thao tác (Admin 1 &amp; Admin 2)</h3>
          <span class="badge badge-green">Chỉ 2 tài khoản: Admin 1 &amp; Admin 2</span>
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Thời gian</th><th>Người thao tác</th><th>Hoạt động</th></tr></thead>
            <tbody>
              ${(state.accessLogs || []).slice(0, 10).map(l => `
                <tr>
                  <td style="white-space:nowrap">${Store.formatDateTime(l.time)}</td>
                  <td><strong>${Store.escapeHTML(l.actor)}</strong></td>
                  <td>${Store.escapeHTML(l.action)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("custPrivacyBtn").addEventListener("click", () => { unmaskedKeys.clear(); Store.togglePrivacyMask(); });
    container.querySelectorAll("[data-cpeek]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.cpeek;
      if (unmaskedKeys.has(k)) unmaskedKeys.delete(k); else unmaskedKeys.add(k);
      render();
    }));
    container.querySelectorAll("[data-save-note]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.saveNote;
      const inp = container.querySelector(`.cust-note-input[data-ckey="${k}"]`);
      if (inp) {
        Store.saveCustomerNote(k, inp.value);
        window.RCDUI.showToast("💾 Đã lưu ghi chú khách hàng!");
      }
    }));
  }

  // ========================================================================
  // TAB 3: THỐNG KÊ THEO THÁNG / QUÝ / NĂM + XUẤT EXCEL (CSV)
  // ========================================================================
  function renderStatsTab(container) {
    const orders = Store.getState().orders;

    const getOrderDateParts = (o) => {
      const d = new Date(o.createdAt);
      const y = d.getFullYear();
      const m = d.getMonth() + 1;
      const q = Math.ceil(m / 3);
      return { y, m, q };
    };

    // Determine orders in selected period & previous period for growth comparison
    let periodOrders = [];
    let prevPeriodOrders = [];
    let periodLabel = "";
    let chartBars = [];

    if (statsMode === "month") {
      periodLabel = `Tháng ${statsMonth}/${statsYear}`;
      periodOrders = orders.filter(o => { const p = getOrderDateParts(o); return p.y === statsYear && p.m === statsMonth; });
      const prevM = statsMonth === 1 ? 12 : statsMonth - 1;
      const prevY = statsMonth === 1 ? statsYear - 1 : statsYear;
      prevPeriodOrders = orders.filter(o => { const p = getOrderDateParts(o); return p.y === prevY && p.m === prevM; });

      for (let m = 1; m <= 12; m++) {
        const list = orders.filter(o => { const p = getOrderDateParts(o); return p.y === statsYear && p.m === m; });
        chartBars.push({
          key: m,
          label: `T${m}`,
          revenue: list.reduce((s, o) => s + o.subtotal, 0),
          liters: list.reduce((s, o) => s + o.totalLiters, 0),
          count: list.length,
          active: m === statsMonth
        });
      }
    } else if (statsMode === "quarter") {
      periodLabel = `Quý ${statsQuarter}/${statsYear}`;
      periodOrders = orders.filter(o => { const p = getOrderDateParts(o); return p.y === statsYear && p.q === statsQuarter; });
      const prevQ = statsQuarter === 1 ? 4 : statsQuarter - 1;
      const prevY = statsQuarter === 1 ? statsYear - 1 : statsYear;
      prevPeriodOrders = orders.filter(o => { const p = getOrderDateParts(o); return p.y === prevY && p.q === prevQ; });

      for (let q = 1; q <= 4; q++) {
        const list = orders.filter(o => { const p = getOrderDateParts(o); return p.y === statsYear && p.q === q; });
        chartBars.push({
          key: q,
          label: `Quý ${q}/${statsYear}`,
          revenue: list.reduce((s, o) => s + o.subtotal, 0),
          liters: list.reduce((s, o) => s + o.totalLiters, 0),
          count: list.length,
          active: q === statsQuarter
        });
      }
    } else {
      periodLabel = `Cả Năm ${statsYear}`;
      periodOrders = orders.filter(o => getOrderDateParts(o).y === statsYear);
      prevPeriodOrders = orders.filter(o => getOrderDateParts(o).y === statsYear - 1);

      [2025, 2026].forEach(y => {
        const list = orders.filter(o => getOrderDateParts(o).y === y);
        chartBars.push({
          key: y,
          label: `Năm ${y}`,
          revenue: list.reduce((s, o) => s + o.subtotal, 0),
          liters: list.reduce((s, o) => s + o.totalLiters, 0),
          count: list.length,
          active: y === statsYear
        });
      });
    }

    const totalRev = periodOrders.reduce((s, o) => s + o.subtotal, 0);
    const paidRev = periodOrders.filter(o => o.paymentStatus === "paid").reduce((s, o) => s + o.subtotal, 0);
    const unpaidRev = totalRev - paidRev;
    const totalLiters = periodOrders.reduce((s, o) => s + o.totalLiters, 0);
    const prevRev = prevPeriodOrders.reduce((s, o) => s + o.subtotal, 0);
    const growthPct = prevRev > 0 ? Math.round(((totalRev - prevRev) / prevRev) * 100) : null;

    // Breakdown by 30° / 40° / 50°
    const byDegree = [30, 40, 50].map(deg => {
      let liters = 0, rev = 0, orderCount = 0;
      periodOrders.forEach(o => {
        let hit = false;
        o.items.forEach(it => {
          if (it.degree === deg) {
            liters += it.qty * it.litersPerUnit;
            rev += it.total;
            hit = true;
          }
        });
        if (hit) orderCount++;
      });
      return { deg, liters, rev, orderCount, share: totalRev > 0 ? Math.round((rev / totalRev) * 100) : 0 };
    });

    const maxBar = Math.max(1, ...chartBars.map(b => b.revenue));
    const formatShortTrieu = (v) => v === 0 ? "0" : v >= 1000000 ? (v / 1000000).toFixed(1).replace(".0", "") + "tr" : Math.round(v / 1000) + "k";

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head" style="margin-bottom:0">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <button type="button" class="chip-btn ${statsMode === "month" ? "active" : ""}" data-smode="month">📅 Theo Tháng</button>
            <button type="button" class="chip-btn ${statsMode === "quarter" ? "active" : ""}" data-smode="quarter">🗓️ Theo Quý</button>
            <button type="button" class="chip-btn ${statsMode === "year" ? "active" : ""}" data-smode="year">📆 Theo Năm</button>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <select id="statsYearSel" class="form-control" style="width:auto;padding:5px 10px">
              <option value="2026" ${statsYear === 2026 ? "selected" : ""}>Năm 2026</option>
              <option value="2025" ${statsYear === 2025 ? "selected" : ""}>Năm 2025</option>
            </select>
            ${statsMode === "month" ? `
              <select id="statsMonthSel" class="form-control" style="width:auto;padding:5px 10px">
                ${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<option value="${m}" ${m === statsMonth ? "selected" : ""}>Tháng ${m}</option>`).join("")}
              </select>
            ` : statsMode === "quarter" ? `
              <select id="statsQuarterSel" class="form-control" style="width:auto;padding:5px 10px">
                ${[1, 2, 3, 4].map(q => `<option value="${q}" ${q === statsQuarter ? "selected" : ""}>Quý ${q} (T${(q - 1) * 3 + 1}–T${q * 3})</option>`).join("")}
              </select>
            ` : ""}
            <button type="button" id="exportStatsCsvBtn" class="btn-xs primary">📥 Xuất Excel (${periodLabel})</button>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Doanh thu ${periodLabel}</div>
          <div class="kpi-val">${Store.formatVND(totalRev)}</div>
          <div class="kpi-sub">${growthPct === null ? "Chưa có dữ liệu kỳ trước" : `${growthPct >= 0 ? "📈 +" : "📉 "}${growthPct}% so với kỳ trước`}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Thực thu / Chờ thu</div>
          <div class="kpi-val" style="color:#16a34a">${Store.formatVND(paidRev)}</div>
          <div class="kpi-sub" style="color:${unpaidRev > 0 ? "#d97706" : "var(--g600)"}">${unpaidRev > 0 ? `Chưa thu / COD: ${Store.formatVND(unpaidRev)}` : "✔ Đã thu đủ 100%"}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Số đơn hàng</div>
          <div class="kpi-val">${periodOrders.length} đơn</div>
          <div class="kpi-sub">TB: ${periodOrders.length ? Store.formatVND(totalRev / periodOrders.length) : "0đ"} / đơn</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Sản lượng rượu bán ra</div>
          <div class="kpi-val">${totalLiters.toLocaleString("vi-VN")} lít</div>
          <div class="kpi-sub">30° / 40° / 50° cộng gộp</div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>📈 Biểu đồ Doanh thu (${statsMode === "month" ? `12 tháng năm ${statsYear}` : statsMode === "quarter" ? `4 Quý năm ${statsYear}` : "So sánh theo Năm"})</h2>
            <div class="small muted">Bấm vào từng cột để xem chi tiết số liệu của tháng / quý / năm đó</div>
          </div>
        </div>
        <div class="stats-chart-wrap">
          ${chartBars.map(b => {
            const hPct = b.revenue > 0 ? Math.max(8, Math.round((b.revenue / maxBar) * 100)) : 2;
            return `
              <div class="chart-col" data-chart-pick="${b.key}" title="${b.label}: ${Store.formatVND(b.revenue)} (${b.count} đơn • ${b.liters} lít)">
                <div class="chart-val">${formatShortTrieu(b.revenue)}</div>
                <div class="chart-bar-track">
                  <div class="chart-bar ${b.active ? "highlight" : ""}" style="height:${hPct}%"></div>
                </div>
                <div class="chart-label" style="${b.active ? "color:var(--heading);font-weight:900" : ""}">${b.label}</div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <h3>🍶 Sản lượng &amp; Doanh thu theo từng loại rượu (${periodLabel})</h3>
        </div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Dòng sản phẩm</th><th>Số đơn</th><th>Số lít bán ra</th><th>Doanh thu tiền hàng</th><th>Tỉ trọng</th></tr></thead>
            <tbody>
              ${byDegree.map(r => `
                <tr>
                  <td><strong>Rượu Cô Đào ${r.deg}°</strong></td>
                  <td>${r.orderCount} đơn</td>
                  <td><strong>${r.liters.toLocaleString("vi-VN")} lít</strong></td>
                  <td style="color:var(--g700);font-weight:800">${Store.formatVND(r.rev)}</td>
                  <td>
                    <div style="display:flex;align-items:center;gap:8px">
                      <div style="flex:1;max-width:120px;height:8px;background:var(--border);border-radius:99px;overflow:hidden">
                        <div style="width:${r.share}%;height:100%;background:var(--g600)"></div>
                      </div>
                      <span class="small"><strong>${r.share}%</strong></span>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-smode]").forEach(b => b.addEventListener("click", () => { statsMode = b.dataset.smode; render(); }));
    document.getElementById("statsYearSel")?.addEventListener("change", e => { statsYear = Number(e.target.value); render(); });
    document.getElementById("statsMonthSel")?.addEventListener("change", e => { statsMonth = Number(e.target.value); render(); });
    document.getElementById("statsQuarterSel")?.addEventListener("change", e => { statsQuarter = Number(e.target.value); render(); });

    container.querySelectorAll("[data-chart-pick]").forEach(col => col.addEventListener("click", () => {
      const val = Number(col.dataset.chartPick);
      if (statsMode === "month") statsMonth = val;
      else if (statsMode === "quarter") statsQuarter = val;
      else statsYear = val;
      render();
    }));

    document.getElementById("exportStatsCsvBtn").addEventListener("click", () => {
      const header = "MaDon,NgayDat,KhachHang,SoLit,TienHangVND,PhiShipVND,TongCongVND,ThanhToan,VanChuyen\n";
      const rows = periodOrders.map(o =>
        `${o.id},"${Store.formatDateTime(o.createdAt)}","${o.customerName}",${o.totalLiters},${o.subtotal},${o.shippingFee},${o.total},"${o.paymentStatus === "paid" ? "Da thanh toan" : "Chua thanh toan"}","${o.carrier}"`
      );
      const blob = new Blob(["\uFEFF" + header + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `bao-cao-ruou-co-dao-${statsMode}-${statsYear}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      window.RCDUI.showToast(`📥 Đã tải file báo cáo Excel cho ${periodLabel}!`);
    });
  }

  // ========================================================================
  // TAB 4: ĐẨY ĐƠN GIAO HÀNG TỰ ĐỘNG (GHN / GHTK / VIETTEL POST)
  // ========================================================================
  function renderShippingTab(container) {
    const state = Store.getState();
    const orders = state.orders.slice(0, 12); // Show recent 12 orders clearly
    const awaiting = state.orders.filter(o => !o.trackingCode);

    if (selectedShipIds.size === 0) {
      state.orders.filter(o => o.trackingCode && o.shippingStatus !== "delivered").forEach(o => selectedShipIds.add(o.id));
    }

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>⚙️ Kết nối Đơn vị Vận chuyển (Cài 1 lần — Đỡ phải tự gọi liên hệ)</h2>
            <div class="small muted">Khi chạy thật, chỉ cần dán API Token của GHN / GHTK / Viettel Post vào đây. Bấm đẩy đơn là shipper tự tới lấy hàng tận nhà.</div>
          </div>
          <span class="badge badge-green">🟢 Đã kết nối Demo cả 3 hãng</span>
        </div>

        <form id="shipConfigForm" style="display:grid;grid-template-columns:220px 1fr auto;gap:0.75rem;align-items:end">
          <div class="form-group">
            <label>Hãng ưu tiên mặc định</label>
            <select class="form-control" name="defaultCarrier">
              ${Object.values(Store.CARRIERS).map(c => `<option value="${c.code}" ${c.code === state.defaultCarrier ? "selected" : ""}>${c.name}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Địa chỉ shipper tới lấy hàng</label>
            <input class="form-control" name="pickupAddress" value="${Store.escapeHTML(state.pickupAddress)}">
          </div>
          <button type="submit" class="btn btn-sm">💾 Lưu cài đặt</button>
        </form>
      </div>

      <div class="panel-card">
        <div class="panel-head">
          <div>
            <h2>🚚 Danh sách Đẩy đơn &amp; In phiếu dán thùng A6</h2>
            <div class="small muted">Có <strong>${awaiting.length} đơn mới</strong> chưa gửi sang đơn vị vận chuyển.</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${awaiting.length > 0 ? `<button type="button" id="pushAllPendingShipBtn" class="btn-xs primary">🚀 Đẩy hết ${awaiting.length} đơn sang hãng lấy hàng</button>` : ""}
            <button type="button" id="printBatchA6Btn" class="btn-xs primary">🖨️ In phiếu dán thùng (${selectedShipIds.size} đơn)</button>
          </div>
        </div>

        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:34px"><input type="checkbox" id="chkAllShip"></th>
                <th>Mã đơn</th>
                <th>Người nhận</th>
                <th>Khối lượng &amp; Cước</th>
                <th>Chọn hãng giao</th>
                <th>Mã vận đơn &amp; Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${orders.map(o => {
                const c = Store.CARRIERS[o.carrier] || Store.CARRIERS.GHN;
                return `
                  <tr>
                    <td><input type="checkbox" class="ship-chk" data-oid="${o.id}" ${selectedShipIds.has(o.id) ? "checked" : ""}></td>
                    <td><strong>#${o.id}</strong><div class="small muted">${o.paymentStatus === "paid" ? "COD: 0đ" : "COD: " + Store.formatVND(o.total)}</div></td>
                    <td><strong>${Store.escapeHTML(o.customerName)}</strong><div class="small muted">${Store.escapeHTML(displayAddr(o.address, o.id))}</div></td>
                    <td>${o.totalLiters}L (~${Math.ceil(o.totalLiters * 1.1)}kg)<div class="small muted">Ship: ${Store.formatVND(o.shippingFee)}</div></td>
                    <td>
                      <select class="form-control ship-car-sel" data-oid="${o.id}" style="padding:4px 8px;font-size:0.82rem;width:auto" ${o.trackingCode ? "disabled" : ""}>
                        ${Object.values(Store.CARRIERS).map(car => `<option value="${car.code}" ${car.code === o.carrier ? "selected" : ""}>${car.short} (${Store.formatVND(Store.calcShippingFee(car.code, o.totalLiters))})</option>`).join("")}
                      </select>
                    </td>
                    <td>
                      ${o.trackingCode
                        ? `<span class="badge" style="background:${c.color};color:#fff">${o.trackingCode}</span>
                           <div class="small muted">${o.shippingStatus === "delivered" ? "✅ Đã giao thành công" : o.shippingStatus === "in_transit" ? "🚚 Đang giao cho khách" : "📦 Đã báo shipper tới lấy"}</div>`
                        : `<span class="badge badge-gray">⏳ Chưa gửi sang hãng</span>`}
                    </td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap">
                        ${!o.trackingCode
                          ? `<button type="button" class="btn-xs primary" data-push-ship="${o.id}">🚀 Gửi hãng lấy hàng</button>`
                          : `<button type="button" class="btn-xs" data-print-one-a6="${o.id}">🖨️ In A6</button>
                             ${o.shippingStatus !== "delivered" ? `<button type="button" class="btn-xs" data-next-ship="${o.id}">⏭ Cập nhật giao</button>` : ""}`}
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("shipConfigForm").addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      Store.setShippingSettings({ defaultCarrier: fd.get("defaultCarrier"), pickupAddress: fd.get("pickupAddress") });
      window.RCDUI.showToast("💾 Đã lưu cài đặt vận chuyển mặc định!");
    });

    document.getElementById("chkAllShip")?.addEventListener("change", e => {
      selectedShipIds.clear();
      if (e.target.checked) orders.forEach(o => selectedShipIds.add(o.id));
      render();
    });
    container.querySelectorAll(".ship-chk").forEach(chk => chk.addEventListener("change", () => {
      if (chk.checked) selectedShipIds.add(chk.dataset.oid); else selectedShipIds.delete(chk.dataset.oid);
      const btn = document.getElementById("printBatchA6Btn");
      if (btn) btn.textContent = `🖨️ In phiếu dán thùng (${selectedShipIds.size} đơn)`;
    }));

    container.querySelectorAll("[data-push-ship]").forEach(btn => btn.addEventListener("click", () => {
      const oid = btn.dataset.pushShip;
      const sel = container.querySelector(`.ship-car-sel[data-oid="${oid}"]`);
      const res = Store.pushOrderToCarrier(oid, sel ? sel.value : state.defaultCarrier);
      if (res.ok) {
        selectedShipIds.add(oid);
        window.RCDUI.showToast(`🚀 Đã báo ${res.carrier.short} tới nhà lấy hàng! Mã vận đơn: ${res.order.trackingCode}`);
      }
    }));

    document.getElementById("pushAllPendingShipBtn")?.addEventListener("click", () => {
      awaiting.forEach(o => {
        const res = Store.pushOrderToCarrier(o.id, o.carrier || state.defaultCarrier);
        if (res.ok) selectedShipIds.add(o.id);
      });
      window.RCDUI.showToast(`🚀 Đã đẩy đồng loạt ${awaiting.length} đơn sang đơn vị vận chuyển!`);
    });

    document.getElementById("printBatchA6Btn").addEventListener("click", () => {
      window.RCDUI.openWaybillPrintModal(Array.from(selectedShipIds));
    });
    container.querySelectorAll("[data-print-one-a6]").forEach(b => b.addEventListener("click", () => window.RCDUI.openWaybillPrintModal([b.dataset.printOneA6])));
    container.querySelectorAll("[data-next-ship]").forEach(b => b.addEventListener("click", () => {
      Store.advanceShippingStatus(b.dataset.nextShip);
      window.RCDUI.showToast("Đã cập nhật tiến trình giao hàng!");
    }));
  }

  document.addEventListener("DOMContentLoaded", init);
})(window, document);

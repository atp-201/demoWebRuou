/* ==========================================================================
   RƯỢU CÔ ĐÀO – STOREFRONT ĐẶT HÀNG, VIETQR & IN PHIẾU (js/storefront-ecommerce.js)
   Gọn nhẹ theo đúng nhu cầu quản lý của 2 vợ chồng
   ========================================================================== */
(function (window, document) {
  "use strict";

  const Store = window.RCDStore;
  if (!Store) return;

  function showToast(msg, type = "ok") {
    let wrap = document.getElementById("rcdToastWrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "rcdToastWrap";
      wrap.className = "rcd-toast-wrap";
      document.body.appendChild(wrap);
    }
    const toast = document.createElement("div");
    toast.className = "rcd-toast" + (type === "warn" ? " warn" : type === "err" ? " err" : "");
    toast.textContent = msg;
    wrap.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s";
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  window.RCDUI = {
    showToast,
    openCartDrawer,
    openCheckoutModal,
    openVietQRModal,
    openReceiptModal,
    openWaybillPrintModal
  };

  function mountChrome() {
    if (document.body.classList.contains("admin-body")) {
      mountSharedModals();
      return;
    }

    const nav = document.querySelector(".site-header .nav");
    if (nav && !document.getElementById("hdrEcomActions")) {
      const themeBtn = document.getElementById("themeToggle");
      const wrap = document.createElement("div");
      wrap.id = "hdrEcomActions";
      wrap.className = "header-ecom-actions";
      wrap.innerHTML = `
        <button type="button" id="hdrCartBtn" class="hdr-pill-btn" title="Mở giỏ hàng">
          🛒 <span>Giỏ</span> <span id="hdrCartBadge" class="cart-badge">0</span>
        </button>
        <a href="admin.html" class="hdr-pill-btn admin-cta" title="Đăng nhập quản lý dành riêng cho 2 vợ chồng">
          🔐 Quản lý (2 VC)
        </a>
      `;
      if (themeBtn) nav.insertBefore(wrap, themeBtn);
      else nav.appendChild(wrap);
      document.getElementById("hdrCartBtn").addEventListener("click", openCartDrawer);
    }

    mountSharedModals();
    syncCartBadge();
  }

  function mountSharedModals() {
    if (document.getElementById("rcdCartOverlay")) return;
    document.body.insertAdjacentHTML("beforeend", `
      <div id="rcdCartOverlay" class="rcd-overlay rcd-drawer-overlay" aria-hidden="true">
        <div class="rcd-drawer" role="dialog" aria-modal="true" aria-label="Giỏ hàng Rượu Cô Đào">
          <div class="rcd-drawer-head">
            <h3>🛒 Giỏ hàng đặt mua</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdCartOverlay">&times;</button>
          </div>
          <div id="rcdCartBody" class="rcd-drawer-body"></div>
          <div id="rcdCartFoot" class="rcd-drawer-foot"></div>
        </div>
      </div>

      <div id="rcdCheckoutOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal wide" role="dialog" aria-modal="true" aria-label="Đặt hàng & Thanh toán VietQR">
          <div class="rcd-modal-head">
            <h3 id="rcdCheckoutTitle">📦 Thông tin đặt hàng</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdCheckoutOverlay">&times;</button>
          </div>
          <div id="rcdCheckoutBody" class="rcd-modal-body"></div>
        </div>
      </div>

      <div id="rcdDocOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal wide" role="dialog" aria-modal="true" aria-label="Xem và in phiếu">
          <div class="rcd-modal-head no-print">
            <h3 id="rcdDocTitle">🖨️ Xem trước bản in</h3>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" id="rcdDocPrintBtn" class="btn-xs primary">🖨️ In / Lưu PDF</button>
              <button type="button" class="rcd-close-btn" data-close-overlay="rcdDocOverlay">&times;</button>
            </div>
          </div>
          <div id="rcdPrintArea" class="rcd-modal-body"></div>
        </div>
      </div>
    `);

    document.querySelectorAll("[data-close-overlay]").forEach(btn => {
      btn.addEventListener("click", () => closeOverlay(btn.dataset.closeOverlay));
    });
    document.querySelectorAll(".rcd-overlay").forEach(ov => {
      ov.addEventListener("click", e => { if (e.target === ov) closeOverlay(ov.id); });
    });
    document.getElementById("rcdDocPrintBtn").addEventListener("click", () => window.print());
  }

  function openOverlay(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("open");
    el.setAttribute("aria-hidden", "false");
  }
  function closeOverlay(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("open");
    el.setAttribute("aria-hidden", "true");
  }

  function syncCartBadge() {
    const badge = document.getElementById("hdrCartBadge");
    if (!badge) return;
    const { count } = Store.getCartSummary();
    badge.textContent = String(count);
    badge.style.display = count > 0 ? "inline-flex" : "none";
  }

  // ---- CART DRAWER ----
  function openCartDrawer() {
    renderCartDrawer();
    openOverlay("rcdCartOverlay");
  }

  function renderCartDrawer() {
    const body = document.getElementById("rcdCartBody");
    const foot = document.getElementById("rcdCartFoot");
    if (!body || !foot) return;

    const cart = Store.getState().cart;
    const summary = Store.getCartSummary();

    if (cart.length === 0) {
      body.innerHTML = `
        <div style="text-align:center;padding:2.5rem 1rem;color:var(--muted)">
          <div style="font-size:2.4rem;margin-bottom:0.4rem">🛒</div>
          <p><strong>Giỏ hàng đang trống</strong></p>
          <p class="small" style="margin:0.4rem 0 1rem">Chọn rượu 30°, 40° hoặc 50° để đặt thử đơn hàng và xem đơn đổ về trang Quản lý của 2 vợ chồng.</p>
          <a href="san-pham.html" class="btn btn-sm">Xem bảng giá</a>
        </div>
      `;
      foot.innerHTML = "";
      return;
    }

    body.innerHTML = cart.map((item, idx) => {
      const lineTotal = item.qty * item.litersPerUnit * item.unitPricePerLiter;
      return `
        <div class="cart-item">
          <img src="${Store.escapeHTML(item.image)}" alt="${Store.escapeHTML(item.name)}">
          <div>
            <div class="cart-item-title">${Store.escapeHTML(item.name)}</div>
            <div class="cart-item-meta">${Store.escapeHTML(item.pack)} • ${Store.formatVND(item.unitPricePerLiter)}/lít</div>
            <div class="cart-item-price">${Store.formatVND(lineTotal)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div class="cart-qty-ctrl">
              <button type="button" data-cart-dec="${idx}">−</button>
              <span>${item.qty}</span>
              <button type="button" data-cart-inc="${idx}">+</button>
            </div>
            <button type="button" class="btn-xs danger" data-cart-rm="${idx}" style="font-size:0.7rem;padding:2px 7px">Xóa</button>
          </div>
        </div>
      `;
    }).join("");

    foot.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:0.3rem;font-size:0.88rem">
        <span>Tổng dung tích:</span><strong>${summary.totalLiters} lít</strong>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:0.85rem;font-size:1.05rem">
        <span>Tiền hàng tạm tính:</span><strong style="color:var(--g700)">${Store.formatVND(summary.subtotal)}</strong>
      </div>
      <button type="button" id="rcdGoCheckoutBtn" class="btn" style="width:100%;text-align:center">
        Tiếp tục đặt hàng →
      </button>
    `;

    body.querySelectorAll("[data-cart-dec]").forEach(b => b.addEventListener("click", () => { Store.updateCartQty(Number(b.dataset.cartDec), -1); renderCartDrawer(); }));
    body.querySelectorAll("[data-cart-inc]").forEach(b => b.addEventListener("click", () => { Store.updateCartQty(Number(b.dataset.cartInc), +1); renderCartDrawer(); }));
    body.querySelectorAll("[data-cart-rm]").forEach(b => b.addEventListener("click", () => { Store.removeCartItem(Number(b.dataset.cartRm)); renderCartDrawer(); }));
    document.getElementById("rcdGoCheckoutBtn").addEventListener("click", () => {
      closeOverlay("rcdCartOverlay");
      openCheckoutModal();
    });
  }

  // ---- CHECKOUT MODAL ----
  function openCheckoutModal(customItems) {
    const body = document.getElementById("rcdCheckoutBody");
    const title = document.getElementById("rcdCheckoutTitle");
    if (!body) return;

    const items = customItems || Store.getState().cart;
    if (!items || items.length === 0) {
      showToast("Giỏ hàng đang trống!", "warn");
      return;
    }

    const totalLiters = items.reduce((s, it) => s + it.qty * (it.litersPerUnit || 1), 0);
    const subtotal = items.reduce((s, it) => s + it.qty * (it.litersPerUnit || 1) * it.unitPricePerLiter, 0);
    const defCarrier = Store.getState().defaultCarrier || "GHN";

    title.textContent = "📦 Đặt hàng Rượu Cô Đào";
    body.innerHTML = `
      <form id="rcdCheckoutForm" style="display:flex;flex-direction:column;gap:0.85rem">
        <div class="form-row">
          <div class="form-group">
            <label>Họ và tên người nhận *</label>
            <input class="form-control" name="name" placeholder="Ví dụ: Nguyễn Văn An" required>
          </div>
          <div class="form-group">
            <label>Số điện thoại *</label>
            <input class="form-control" name="phone" placeholder="09xx xxx xxx" required>
          </div>
        </div>
        <div class="form-group">
          <label>Địa chỉ giao hàng *</label>
          <input class="form-control" name="address" placeholder="Số nhà, thôn/xã, huyện/tỉnh..." required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Đơn vị vận chuyển dự kiến (~${Math.ceil(totalLiters * 1.1)}kg)</label>
            <select class="form-control" name="carrier" id="chkCarrier">
              ${Object.values(Store.CARRIERS).map(c => {
                const fee = Store.calcShippingFee(c.code, totalLiters);
                return `<option value="${c.code}" ${c.code === defCarrier ? "selected" : ""}>${c.name} — ${Store.formatVND(fee)} (${c.eta})</option>`;
              }).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Hình thức thanh toán</label>
            <select class="form-control" name="paymentMethod">
              <option value="vietqr">🏦 Chuyển khoản ngân hàng (VietQR)</option>
              <option value="cod">💵 Trả tiền mặt khi nhận hàng (COD)</option>
            </select>
          </div>
        </div>
        <div class="form-group">
          <label>Ghi chú thêm</label>
          <input class="form-control" name="note" placeholder="Ví dụ: Đóng thùng xốp kỹ, giao buổi chiều...">
        </div>
        <div id="chkSummaryBox" style="padding:0.9rem 1.05rem;background:var(--g50);border:1px solid var(--border);border-radius:12px"></div>
        <button type="submit" class="btn" style="width:100%;font-size:1rem">✅ Xác nhận đặt hàng</button>
      </form>
    `;

    const updateTotals = () => {
      const carrier = document.getElementById("chkCarrier").value;
      const ship = Store.calcShippingFee(carrier, totalLiters);
      document.getElementById("chkSummaryBox").innerHTML = `
        <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px">
          <span>Tiền hàng (${totalLiters} lít):</span><strong>${Store.formatVND(subtotal)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px">
          <span>Phí giao hàng dự kiến (${carrier}):</span><strong>${Store.formatVND(ship)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:1.1rem;margin-top:6px;padding-top:6px;border-top:1px dashed var(--border)">
          <strong>Tổng cộng:</strong><strong style="color:var(--g700)">${Store.formatVND(subtotal + ship)}</strong>
        </div>
      `;
    };
    document.getElementById("chkCarrier").addEventListener("change", updateTotals);
    updateTotals();

    document.getElementById("rcdCheckoutForm").addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const order = Store.createOrder({
        customerName: fd.get("name"),
        phone: fd.get("phone"),
        address: fd.get("address"),
        items,
        carrier: fd.get("carrier"),
        paymentMethod: fd.get("paymentMethod"),
        note: fd.get("note")
      });
      if (!customItems) Store.clearCart();
      showToast(`Đã ghi nhận đơn #${order.id}! Đơn đã đổ ngay vào trang Quản lý của 2 vợ chồng.`);
      openVietQRModal(order.id);
    });

    openOverlay("rcdCheckoutOverlay");
  }

  // ---- VIETQR PAYMENT MODAL ----
  function openVietQRModal(orderId) {
    const body = document.getElementById("rcdCheckoutBody");
    const title = document.getElementById("rcdCheckoutTitle");
    if (!body) return;

    const renderView = () => {
      const order = Store.getState().orders.find(o => o.id === orderId);
      if (!order) return;
      const isPaid = order.paymentStatus === "paid";
      const qrUrl = Store.getVietQRUrl(order.total, order.transferCode);
      const fallbackSvg = Store.generateQRSVG(`VIETQR|MB|0395193922|${order.total}|${order.transferCode}`, 200);

      title.textContent = isPaid
        ? `✅ Đã thanh toán • Đơn #${order.id}`
        : order.paymentMethod === "cod"
          ? `📦 Đặt hàng COD thành công • Đơn #${order.id}`
          : `🏦 Quét mã chuyển khoản VietQR • Đơn #${order.id}`;

      body.innerHTML = `
        <div class="vietqr-grid">
          <div class="vietqr-card">
            <div style="font-weight:800;color:#144a24;margin-bottom:5px;font-size:0.88rem">MB BANK • VIETQR</div>
            <img src="${qrUrl}" alt="Mã VietQR đơn ${order.id}" onerror="this.outerHTML=decodeURIComponent('${encodeURIComponent(fallbackSvg)}')">
            <div style="font-size:0.8rem;color:#4a6651">Chủ TK: <strong>RƯỢU CÔ ĐÀO</strong></div>
            <div style="font-size:0.84rem;font-weight:800;color:#144a24">STK: 0395 193 922</div>
            <div style="font-size:1.08rem;font-weight:900;color:#dc2626;margin-top:4px">${Store.formatVND(order.total)}</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.8rem">
            <span class="status-pulse ${isPaid ? "paid" : "pending"}">
              <span class="pulse-dot"></span>
              ${isPaid ? "Đã nhận tiền thanh toán" : (order.paymentMethod === "cod" ? "Thanh toán khi nhận hàng (COD)" : "Đang chờ khách chuyển khoản...")}
            </span>

            <div class="vietqr-code-box">
              <div>
                <div style="font-size:0.72rem;color:var(--muted)">Nội dung chuyển khoản:</div>
                <strong style="font-size:1rem">${order.transferCode}</strong>
              </div>
              <button type="button" class="btn-xs" id="copyTransferCodeBtn">📋 Copy</button>
            </div>

            ${!isPaid ? `
              <div style="padding:0.85rem;background:#fefce8;border:1px solid #fde047;border-radius:12px;color:#713f12;font-size:0.85rem">
                <strong>🧪 Thử nghiệm tự động báo tiền về:</strong><br>
                Bấm nút dưới để giả lập khách vừa chuyển khoản xong → trạng thái đơn trong trang Quản lý của 2 vợ chồng sẽ tự nhảy sang <strong>✅ Đã thanh toán</strong>.
                <div style="margin-top:0.65rem">
                  <button type="button" id="simPaidNowBtn" class="btn" style="width:100%;padding:0.7rem 1rem">
                    ⚡ Giả lập đã nhận chuyển khoản (${Store.formatVND(order.total)})
                  </button>
                </div>
              </div>
            ` : `
              <div style="padding:0.85rem;background:var(--success-bg);border:1px solid var(--success-border);border-radius:12px;color:var(--success-text);font-size:0.88rem">
                <strong>🎉 Đã xác nhận thanh toán lúc ${Store.formatDateTime(order.paidAt)}!</strong><br>
                Đơn hàng đã sẵn sàng trong mục Quản lý để 2 vợ chồng bấm đẩy sang GHN / GHTK / Viettel Post.
              </div>
            `}

            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" id="openReceiptNowBtn" class="btn-xs">🧾 Xem phiếu đơn hàng</button>
              <a href="admin.html#orders" class="btn-xs primary">🔐 Mở trang Quản lý (2 VC) →</a>
            </div>
          </div>
        </div>
      `;

      document.getElementById("copyTransferCodeBtn")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(order.transferCode).catch(() => {});
        showToast(`Đã copy mã chuyển khoản: ${order.transferCode}`);
      });

      document.getElementById("simPaidNowBtn")?.addEventListener("click", () => {
        Store.markOrderPaid(order.id, "webhook");
        showToast(`✅ Đã tự động xác nhận thanh toán đơn #${order.id}!`);
        renderView();
      });

      document.getElementById("openReceiptNowBtn")?.addEventListener("click", () => openReceiptModal(order.id));
    };

    renderView();
    openOverlay("rcdCheckoutOverlay");
  }

  // ---- PRINTABLE ORDER RECEIPT ----
  function openReceiptModal(orderId) {
    const order = Store.getState().orders.find(o => o.id === orderId);
    if (!order) return;
    const area = document.getElementById("rcdPrintArea");
    const title = document.getElementById("rcdDocTitle");
    if (!area) return;

    title.textContent = `🧾 Phiếu bán hàng #${order.id}`;
    area.innerHTML = `
      <div class="invoice-sheet">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:1rem;border-bottom:2px solid #1e6b35;padding-bottom:0.85rem;margin-bottom:0.85rem">
          <div>
            <h2 style="margin:0;color:#144a24;font-size:1.3rem">RƯỢU GẠO TRUYỀN THỐNG CÔ ĐÀO</h2>
            <div style="font-size:0.84rem;color:#374151">Xã Bảo Lâm 5, tỉnh Lâm Đồng • ĐT / Zalo: 0395 193 922</div>
          </div>
          <div style="text-align:right;font-size:0.84rem">
            <div><strong>PHIẾU ĐƠN HÀNG #${order.id}</strong></div>
            <div>Ngày: ${Store.formatDateTime(order.createdAt)}</div>
            <div>Trạng thái: <strong style="color:${order.paymentStatus === "paid" ? "#16a34a" : "#d97706"}">${order.paymentStatus === "paid" ? "ĐÃ THANH TOÁN" : "CHƯA THANH TOÁN / COD"}</strong></div>
          </div>
        </div>
        <div style="font-size:0.88rem;margin-bottom:0.85rem">
          <div><strong>Khách hàng:</strong> ${Store.escapeHTML(order.customerName)} — <strong>${Store.escapeHTML(order.phone)}</strong></div>
          <div><strong>Địa chỉ:</strong> ${Store.escapeHTML(order.address)}</div>
          ${order.trackingCode ? `<div><strong>Vận chuyển:</strong> ${order.carrier} — Mã vận đơn: <strong>${order.trackingCode}</strong></div>` : ""}
          ${order.note ? `<div><strong>Ghi chú:</strong> ${Store.escapeHTML(order.note)}</div>` : ""}
        </div>
        <table class="invoice-table">
          <thead><tr><th>Sản phẩm</th><th>Quy cách</th><th style="text-align:right">SL</th><th style="text-align:right">Đơn giá/lít</th><th style="text-align:right">Thành tiền</th></tr></thead>
          <tbody>
            ${order.items.map(it => `
              <tr>
                <td><strong>${Store.escapeHTML(it.name)}</strong></td>
                <td>${Store.escapeHTML(it.pack)}</td>
                <td style="text-align:right">${it.qty}</td>
                <td style="text-align:right">${Store.formatVND(it.unitPricePerLiter)}</td>
                <td style="text-align:right"><strong>${Store.formatVND(it.total)}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>
        <div style="text-align:right;font-size:0.92rem;line-height:1.7">
          <div>Tiền hàng (${order.totalLiters} lít): <strong>${Store.formatVND(order.subtotal)}</strong></div>
          <div>Phí giao hàng (${order.carrier}): <strong>${Store.formatVND(order.shippingFee)}</strong></div>
          <div style="font-size:1.12rem;color:#144a24"><strong>TỔNG CỘNG: ${Store.formatVND(order.total)}</strong></div>
        </div>
      </div>
    `;
    openOverlay("rcdDocOverlay");
  }

  // ---- PRINTABLE A6 SHIPPING LABELS ----
  function openWaybillPrintModal(orderIds) {
    const orders = Store.getState().orders.filter(o => orderIds.includes(o.id));
    if (orders.length === 0) {
      showToast("Hãy chọn ít nhất 1 đơn hàng để in phiếu dán thùng.", "warn");
      return;
    }
    const area = document.getElementById("rcdPrintArea");
    const title = document.getElementById("rcdDocTitle");
    if (!area) return;

    title.textContent = `🖨️ Phiếu gửi hàng dán thùng A6 (${orders.length} đơn)`;
    area.innerHTML = `
      <div class="no-print" style="margin-bottom:0.9rem;padding:0.7rem 0.95rem;background:var(--g50);border:1px solid var(--border);border-radius:10px;font-size:0.85rem">
        Bấm <strong>"In / Lưu PDF"</strong> để in ${orders.length} phiếu dán lên thùng gửi cho shipper GHN / GHTK / Viettel Post.
      </div>
      <div class="waybill-grid">
        ${orders.map(o => {
          const c = Store.CARRIERS[o.carrier] || Store.CARRIERS.GHN;
          const track = o.trackingCode || `${c.prefix}-CHUADAY`;
          const cod = o.paymentStatus === "paid" ? 0 : o.total;
          return `
            <div class="waybill-a6">
              <div class="waybill-a6-top">
                <span class="waybill-carrier-tag" style="background:${c.color}">${c.short}</span>
                <div style="text-align:right">
                  <div style="font-size:0.7rem;color:#555">Đơn #${o.id}</div>
                  <div style="font-weight:900;font-size:0.88rem">${track}</div>
                </div>
              </div>
              <div style="text-align:center;margin:0.35rem 0">${Store.generateBarcodeSVG(track)}</div>
              <div style="display:grid;grid-template-columns:1fr auto;gap:8px;border-top:1px solid #ccc;border-bottom:1px solid #ccc;padding:0.45rem 0;margin:0.4rem 0">
                <div>
                  <div><strong>NGƯỜI GỬI:</strong> Rượu Cô Đào • Bảo Lâm 5, Lâm Đồng (0395 193 922)</div>
                  <div style="margin-top:4px"><strong>NGƯỜI NHẬN:</strong> <strong>${Store.escapeHTML(o.customerName)}</strong> — ${Store.escapeHTML(o.phone)}</div>
                  <div style="color:#333">${Store.escapeHTML(o.address)}</div>
                </div>
                <div>${Store.generateQRSVG(track, 66)}</div>
              </div>
              <div style="margin-bottom:0.45rem">
                <strong>Hàng hóa (${o.totalLiters} lít • ~${Math.ceil(o.totalLiters * 1.1)}kg):</strong>
                ${o.items.map(it => `<div>• ${Store.escapeHTML(it.name)} (${it.pack}) × ${it.qty}</div>`).join("")}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;border-top:2px dashed #111;padding-top:0.45rem">
                <div>
                  <div style="font-size:0.7rem">THU HỘ COD:</div>
                  <div style="font-size:1.1rem;font-weight:900">${cod === 0 ? "0đ (ĐÃ CHUYỂN KHOẢN)" : Store.formatVND(cod)}</div>
                </div>
                <span style="border:1.5px solid #dc2626;color:#dc2626;font-weight:900;font-size:0.7rem;padding:2px 6px;border-radius:4px">⚠ HÀNG DỄ VỠ</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    openOverlay("rcdDocOverlay");
  }

  // ---- ENHANCE STOREFRONT PAGES ----
  function enhanceHomePage() {
    const hero = document.querySelector("main > .hero");
    if (!hero || document.getElementById("demoPillarsSection")) return;

    const sec = document.createElement("section");
    sec.id = "demoPillarsSection";
    sec.className = "section";
    sec.style.paddingTop = "1.75rem";
    sec.style.paddingBottom = "1.25rem";
    sec.innerHTML = `
      <div class="container">
        <div class="section-header" style="margin-bottom:0.9rem">
          <span class="sec-label">Bản Demo Gọn Nhẹ Cho 2 Vợ Chồng</span>
          <h2 class="sec-title" style="margin-bottom:0.35rem">Hệ Thống Quản Lý Riêng Tư Cho Rượu Cô Đào</h2>
          <p class="lead" style="max-width:740px;margin-bottom:0">Bỏ hết mục rườm rà — tập trung đúng 4 việc quan trọng nhất để hai vợ chồng quản lý đơn hàng, bảo mật khách, xem doanh thu và gửi hàng nhanh gọn.</p>
        </div>
        <div class="demo-pillars-grid">
          <article class="pillar-card">
            <span class="pillar-num">01 • Bảo mật 2 vợ chồng</span>
            <h3>🔐 Khóa riêng &amp; Che SĐT khách</h3>
            <p>Chỉ 2 tài khoản (Anh &amp; Chị Đào) mới đăng nhập được. Mặc định che SĐT/địa chỉ khách chống nhìn trộm, lưu nhật ký truy cập.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#customers">Xem Bảo mật KH</a>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">02 • Đơn hàng &amp; Thanh toán</span>
            <h3>📋 Biết ngay đơn nào đã trả tiền</h3>
            <p>Khách đặt xong hiện mã VietQR, theo dõi rõ đơn Đã thanh toán hay Chưa trả / COD, xác nhận 1 chạm trên điện thoại.</p>
            <div class="pillar-actions">
              <button type="button" class="btn-xs primary" id="homeQuickOrderBtn">Đặt thử 1 đơn</button>
              <a class="btn-xs" href="admin.html#orders">Xem danh sách đơn</a>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">03 • Báo cáo tự động</span>
            <h3>📊 Thống kê Tháng, Quý, Năm</h3>
            <p>Biểu đồ doanh thu, số đơn, số lít từng loại (30°/40°/50°), tiền đã thu vs COD và xuất file Excel đối chiếu nhanh.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#stats">Xem Biểu đồ</a>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">04 • Tự động giao hàng</span>
            <h3>🚚 Đẩy GHN / GHTK / Viettel Post</h3>
            <p>Bấm 1 nút tạo mã vận đơn để shipper tự tới nhà lấy hàng, in phiếu dán thùng A6 — khỏi phải tự gọi liên hệ từng đơn.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#shipping">Thử đẩy vận đơn</a>
            </div>
          </article>
        </div>
      </div>
    `;
    hero.insertAdjacentElement("afterend", sec);
    document.getElementById("homeQuickOrderBtn").addEventListener("click", () => {
      if (Store.getCartSummary().count === 0) Store.addToCart("rcd-50", "Chai 1 lít", 2);
      openCheckoutModal();
    });

    const mapIds = ["rcd-30", "rcd-40", "rcd-50"];
    document.querySelectorAll(".product-card").forEach((card, idx) => {
      const footer = card.querySelector(".product-card-footer");
      if (!footer || footer.querySelector(".quick-add-cart")) return;
      const pid = mapIds[idx] || "rcd-30";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-xs primary quick-add-cart";
      btn.textContent = "+ Giỏ";
      btn.addEventListener("click", () => {
        Store.addToCart(pid, "Chai 1 lít", 1);
        showToast("Đã thêm 1 chai vào giỏ hàng!");
        openCartDrawer();
      });
      footer.appendChild(btn);
    });
  }

  function enhanceProductsPage() {
    const productList = document.querySelector(".product-list");
    if (!productList) return;
    const mapIds = ["rcd-30", "rcd-40", "rcd-50"];
    productList.querySelectorAll(".product-row").forEach((row, idx) => {
      const info = row.querySelector(".product-info");
      if (!info || info.querySelector(".ecom-row-actions")) return;
      const pid = mapIds[idx] || "rcd-30";
      const wrap = document.createElement("div");
      wrap.className = "ecom-row-actions";
      wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;margin-top:0.65rem";
      wrap.innerHTML = `
        <button type="button" class="btn-xs primary" data-add-pid="${pid}" data-pack="Chai 1 lít">🛒 + Giỏ (Chai 1L)</button>
        <button type="button" class="btn-xs" data-add-pid="${pid}" data-pack="Can 30 lít">🛢️ + Giỏ (Can 30L)</button>
      `;
      info.appendChild(wrap);
      wrap.querySelectorAll("[data-add-pid]").forEach(b => {
        b.addEventListener("click", () => {
          Store.addToCart(b.dataset.addPid, b.dataset.pack, 1);
          showToast(`Đã thêm ${b.dataset.pack} vào giỏ hàng!`);
          openCartDrawer();
        });
      });
    });
  }

  function interceptOrderForm() {
    const form = document.getElementById("orderForm");
    if (!form) return;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const fd = new FormData(form);
      const productName = String(fd.get("product") || "Rượu 30 độ");
      const pack = String(fd.get("packaging") || "Chai 1 lít");
      const qty = Math.max(1, Number(fd.get("quantity")) || 1);
      const pidMap = { "Rượu 30 độ": "rcd-30", "Rượu 40 độ": "rcd-40", "Rượu 50 độ": "rcd-50" };
      const pid = pidMap[productName] || "rcd-30";

      const order = Store.createOrder({
        customerName: fd.get("name"),
        phone: fd.get("phone"),
        address: fd.get("address"),
        items: [{ productId: pid, pack, qty }],
        carrier: Store.getState().defaultCarrier || "GHN",
        paymentMethod: "vietqr",
        note: fd.get("note")
      });
      showToast(`🎉 Đã tạo đơn #${order.id}! Đơn đã xuất hiện trong trang Quản lý của 2 vợ chồng.`);
      openVietQRModal(order.id);
    }, true);
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      mountChrome();
      enhanceHomePage();
      enhanceProductsPage();
      interceptOrderForm();
      Store.subscribe(syncCartBadge);
    }, 0);
  });
})(window, document);

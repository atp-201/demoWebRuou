/* ==========================================================================
   RƯỢU CÔ ĐÀO – STOREFRONT ĐẶT HÀNG, VIETQR, TRA CỨU ĐƠN & IN PHIẾU
   (js/storefront-ecommerce.js)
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
    openLookupModal,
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
        <button type="button" id="hdrLookupBtn" class="hdr-pill-btn" title="Tra cứu tình trạng đơn hàng bằng mã đơn">
          🔍 <span>Tra cứu đơn</span>
        </button>
        <button type="button" id="hdrCartBtn" class="hdr-pill-btn" title="Mở giỏ hàng">
          🛒 <span>Giỏ</span> <span id="hdrCartBadge" class="cart-badge">0</span>
        </button>
        <a href="admin.html" class="hdr-pill-btn admin-cta" title="Đăng nhập khu vực quản trị (Admin 1 & Admin 2)">
          🔐 Quản trị
        </a>
      `;
      if (themeBtn) nav.insertBefore(wrap, themeBtn);
      else nav.appendChild(wrap);
      document.getElementById("hdrLookupBtn").addEventListener("click", () => openLookupModal(""));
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

      <div id="rcdLookupOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal" role="dialog" aria-modal="true" aria-label="Tra cứu đơn hàng Rượu Cô Đào">
          <div class="rcd-modal-head">
            <h3>🔍 Tra cứu tình trạng đơn hàng</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdLookupOverlay">&times;</button>
          </div>
          <div id="rcdLookupModalBody" class="rcd-modal-body"></div>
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

  // ---- 2-FACTOR PRIVATE ORDER LOOKUP (MÃ ĐƠN + SĐT + CHẶN DÒ TỰ ĐỘNG) ----
  function renderLookupResultHTML(code, phone) {
    const cleanCode = String(code || "").trim();
    const cleanPhone = String(phone || "").trim();
    if (!cleanCode || !cleanPhone) return "";

    const res = Store.lookupOrderByCodeAndPhone(cleanCode, cleanPhone);
    if (!res.ok) {
      if (res.locked) {
        return `
          <div class="lookup-result-box" style="border-color:#dc2626;background:#fef2f2;color:#991b1b;text-align:center">
            <div style="font-size:1.5rem;margin-bottom:4px">🔒</div>
            <strong>Tạm khóa tra cứu do nhập sai quá 5 lần!</strong>
            <div class="small" style="margin-top:4px">Chống dò mò đơn hàng tự động — vui lòng thử lại sau <strong>${res.remainSec} giây</strong> (khi chạy server thật sẽ khóa 10 phút).</div>
          </div>
        `;
      }
      return `
        <div class="lookup-result-box" style="border-color:#fca5a5;text-align:center">
          <div style="font-size:1.45rem;margin-bottom:4px">🛡️</div>
          <strong>Không khớp Mã đơn hàng và Số điện thoại đặt hàng</strong>
          <div class="small muted" style="margin-top:4px">Để bảo mật, bạn phải nhập chính xác <strong>cả Mã đơn</strong> và <strong>đúng Số điện thoại</strong> của người đặt (còn <strong>${res.attemptsLeft} lần thử</strong> trước khi tạm khóa).</div>
        </div>
      `;
    }

    const info = res.order;
    const isPaid = info.paymentStatus === "paid";
    const shipStep = info.shippingStatus; // awaiting_push | pushed | in_transit | delivered

    const step1Class = "done";
    const step2Class = isPaid ? "done" : (info.paymentMethod === "cod" ? "done" : "current");
    const step3Class = shipStep === "delivered" ? "done" : (shipStep === "in_transit" || shipStep === "pushed") ? "current" : "";
    const step4Class = shipStep === "delivered" ? "done" : "";

    const shipText =
      shipStep === "delivered" ? "Đã giao thành công"
      : shipStep === "in_transit" ? `Shipper ${info.carrierCode} đang giao`
      : shipStep === "pushed" ? `Đã báo ${info.carrierCode} tới lấy`
      : "Đang đóng gói tại cơ sở";

    return `
      <div class="lookup-result-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:0.7rem;border-bottom:1px solid var(--border)">
          <div>
            <span class="badge badge-blue">Đơn hàng #${info.id}</span>
            <span class="small muted" style="margin-left:6px">Đặt lúc ${Store.formatDateTime(info.createdAt)}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${isPaid
              ? `<span class="badge badge-green">✅ Đã thanh toán</span>`
              : info.paymentMethod === "cod"
                ? `<span class="badge badge-amber">💵 Thanh toán khi nhận hàng (COD)</span>`
                : `<span class="badge badge-amber">⏳ Chưa chuyển khoản</span>`}
            <span class="badge" style="background:${info.carrierColor};color:#fff">🚚 ${info.carrierName}</span>
          </div>
        </div>

        <div class="track-timeline">
          <div class="track-step ${step1Class}">
            <span class="track-step-icon">📝</span>
            <span class="track-step-title">Đã nhận đơn</span>
            <span>${Store.formatDateShort(info.createdAt)}</span>
          </div>
          <div class="track-step ${step2Class}">
            <span class="track-step-icon">${isPaid ? "✅" : info.paymentMethod === "cod" ? "💵" : "⏳"}</span>
            <span class="track-step-title">${isPaid ? "Đã thanh toán" : info.paymentMethod === "cod" ? "Thu hộ COD" : "Chờ chuyển khoản"}</span>
            <span>${isPaid ? Store.formatDateShort(info.paidAt) : (info.paymentMethod === "cod" ? "Trả cho shipper" : "Quét VietQR")}</span>
          </div>
          <div class="track-step ${step3Class}">
            <span class="track-step-icon">🚚</span>
            <span class="track-step-title">${info.carrierCode} vận chuyển</span>
            <span>${shipText}</span>
          </div>
          <div class="track-step ${step4Class}">
            <span class="track-step-icon">🎉</span>
            <span class="track-step-title">Giao thành công</span>
            <span>${shipStep === "delivered" ? "Hoàn tất" : `Dự kiến ${info.carrierEta}`}</span>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:0.8rem;font-size:0.86rem">
          <div style="background:var(--white);border:1px solid var(--border);border-radius:10px;padding:0.75rem">
            <div style="font-weight:800;margin-bottom:4px;color:var(--heading)">🛡️ Người nhận (đã ẩn bảo mật)</div>
            <div>Khách hàng: <strong>${Store.escapeHTML(info.maskedCustomerName)}</strong></div>
            <div>Điện thoại: <code>${Store.escapeHTML(info.maskedPhone)}</code></div>
            <div>Khu vực: ${Store.escapeHTML(info.maskedAddress)}</div>
          </div>
          <div style="background:var(--white);border:1px solid var(--border);border-radius:10px;padding:0.75rem">
            <div style="font-weight:800;margin-bottom:4px;color:var(--heading)">📦 Chi tiết &amp; Vận đơn</div>
            ${info.items.map(it => `<div>• ${Store.escapeHTML(it.name)} (${it.pack} × ${it.qty})</div>`).join("")}
            <div style="margin-top:4px">Mã vận đơn: ${info.trackingCode ? `<strong><code>${info.trackingCode}</code></strong>` : `<span class="muted">Sẽ có khi gửi ${info.carrierCode}</span>`}</div>
            <div>Tổng thanh toán: <strong style="color:var(--g700)">${Store.formatVND(info.total)}</strong></div>
          </div>
        </div>

        ${!isPaid && info.paymentMethod === "vietqr" ? `
          <div style="margin-top:0.8rem;display:flex;justify-content:flex-end">
            <button type="button" class="btn-xs primary" data-lookup-open-qr="${info.id}">📱 Mở mã VietQR để thanh toán đơn này</button>
          </div>
        ` : ""}
      </div>
    `;
  }

  function bindLookupWidget(rootEl, initialCode = "", initialPhone = "") {
    if (!rootEl) return;
    const form = rootEl.querySelector("[data-lookup-form]");
    const codeInput = rootEl.querySelector("[data-lookup-code]");
    const phoneInput = rootEl.querySelector("[data-lookup-phone]");
    const resultEl = rootEl.querySelector("[data-lookup-result]");
    if (!form || !codeInput || !phoneInput || !resultEl) return;

    const doSearch = (cVal, pVal) => {
      const code = (cVal !== undefined ? cVal : codeInput.value).trim().toUpperCase();
      const phone = (pVal !== undefined ? pVal : phoneInput.value).trim();
      codeInput.value = code;
      phoneInput.value = phone;
      resultEl.innerHTML = renderLookupResultHTML(code, phone);
      resultEl.querySelectorAll("[data-lookup-open-qr]").forEach(b => {
        b.addEventListener("click", () => {
          closeOverlay("rcdLookupOverlay");
          openVietQRModal(b.dataset.lookupOpenQr);
        });
      });
    };

    form.addEventListener("submit", e => {
      e.preventDefault();
      doSearch();
    });
    rootEl.querySelectorAll("[data-sample-code]").forEach(chip => {
      chip.addEventListener("click", () => doSearch(chip.dataset.sampleCode, chip.dataset.samplePhone));
    });

    if (initialCode && initialPhone) doSearch(initialCode, initialPhone);
  }

  function openLookupModal(initialCode = "", initialPhone = "") {
    const body = document.getElementById("rcdLookupModalBody");
    if (!body) return;
    body.innerHTML = `
      <p class="small muted" style="margin:0">Bảo mật 2 lớp: nhập đúng <strong>Mã đơn hàng ngẫu nhiên</strong> + <strong>Số điện thoại đặt hàng</strong> để xem trạng thái thanh toán &amp; hành trình shipper. Nhập sai quá 5 lần sẽ tự động tạm khóa chống dò mò.</p>
      <form data-lookup-form class="lookup-form-row">
        <input data-lookup-code class="form-control" placeholder="Mã đơn (VD: RCD-7K9M-2P4X)" required>
        <input data-lookup-phone class="form-control" type="tel" placeholder="SĐT đặt hàng (VD: 0918456789)" style="font-family:inherit;letter-spacing:0;text-transform:none" required>
        <button type="submit" class="btn btn-sm">🔍 Tra cứu</button>
      </form>
      <div class="lookup-hints">
        <span>Thử nhanh (tự điền Mã + SĐT):</span>
        <button type="button" class="btn-xs" data-sample-code="RCD-7K9M-2P4X" data-sample-phone="0918456789">RCD-7K9M-2P4X (Chờ CK)</button>
        <button type="button" class="btn-xs" data-sample-code="RCD-6C2V-5R8Q" data-sample-phone="0909341228">RCD-6C2V-5R8Q (GHTK đang giao)</button>
        <button type="button" class="btn-xs" data-sample-code="RCD-9M3P-4B7K" data-sample-phone="0903777119">RCD-9M3P-4B7K (Đã giao)</button>
      </div>
      <div data-lookup-result></div>
    `;
    bindLookupWidget(body, initialCode, initialPhone);
    openOverlay("rcdLookupOverlay");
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
          <p class="small" style="margin:0.4rem 0 1rem">Chọn rượu 30°, 40° hoặc 50° để đặt thử đơn hàng và kiểm tra trong trang Quản trị.</p>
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
      showToast(`Đã tạo đơn #${order.id}! Bạn có thể dùng mã này để Tra cứu đơn hàng.`);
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
                <div style="font-size:0.72rem;color:var(--muted)">Mã đơn hàng &amp; Nội dung chuyển khoản:</div>
                <strong style="font-size:1rem">${order.transferCode}</strong>
              </div>
              <button type="button" class="btn-xs" id="copyTransferCodeBtn">📋 Copy</button>
            </div>

            ${!isPaid ? `
              <div style="padding:0.85rem;background:#fefce8;border:1px solid #fde047;border-radius:12px;color:#713f12;font-size:0.85rem">
                <strong>🧪 Thử nghiệm tự động báo tiền về:</strong><br>
                Bấm nút dưới để giả lập khách vừa chuyển khoản xong → trạng thái đơn tự nhảy sang <strong>✅ Đã thanh toán</strong> cả ở trang Quản trị lẫn mục Tra cứu đơn.
                <div style="margin-top:0.65rem">
                  <button type="button" id="simPaidNowBtn" class="btn" style="width:100%;padding:0.7rem 1rem">
                    ⚡ Giả lập đã nhận chuyển khoản (${Store.formatVND(order.total)})
                  </button>
                </div>
              </div>
            ` : `
              <div style="padding:0.85rem;background:var(--success-bg);border:1px solid var(--success-border);border-radius:12px;color:var(--success-text);font-size:0.88rem">
                <strong>🎉 Đã xác nhận thanh toán lúc ${Store.formatDateTime(order.paidAt)}!</strong><br>
                Khách có thể dùng mã <strong>${order.id}</strong> tại mục <strong>Tra cứu đơn</strong> để xem hành trình giao hàng.
              </div>
            `}

            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" id="trackThisOrderBtn" class="btn-xs">🔍 Tra cứu đơn này</button>
              <button type="button" id="openReceiptNowBtn" class="btn-xs">🧾 Xem phiếu</button>
              <a href="admin.html#orders" class="btn-xs primary">🔐 Mở Quản trị (Admin 1 &amp; 2) →</a>
            </div>
          </div>
        </div>
      `;

      document.getElementById("copyTransferCodeBtn")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(order.transferCode).catch(() => {});
        showToast(`Đã copy mã đơn: ${order.transferCode}`);
      });
      document.getElementById("simPaidNowBtn")?.addEventListener("click", () => {
        Store.markOrderPaid(order.id, "webhook");
        showToast(`✅ Đã tự động xác nhận thanh toán đơn #${order.id}!`);
        renderView();
      });
      document.getElementById("trackThisOrderBtn")?.addEventListener("click", () => {
        closeOverlay("rcdCheckoutOverlay");
        openLookupModal(order.id, order.phone);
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
    if (!hero || document.getElementById("orderLookupSection")) return;

    // Clean, natural customer-facing Order Lookup bar right below Hero
    const sec = document.createElement("section");
    sec.id = "orderLookupSection";
    sec.className = "section";
    sec.style.paddingTop = "1.75rem";
    sec.style.paddingBottom = "0.75rem";
    sec.innerHTML = `
      <div class="container">
        <div class="lookup-card">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:0.75rem">
            <div>
              <span class="sec-label" style="margin-bottom:0.2rem">Bảo mật 2 lớp • Chống đoán mò đơn</span>
              <h2 style="margin:0;font-size:1.35rem">🔍 Tra cứu đơn hàng của bạn</h2>
              <p class="small muted" style="margin:0.25rem 0 0">Nhập khớp cả <strong>Mã đơn ngẫu nhiên</strong> và <strong>Số điện thoại đặt hàng</strong> để xem đã thanh toán chưa &amp; shipper GHN / GHTK / Viettel Post đang giao tới đâu (nhập sai quá 5 lần sẽ tự động tạm khóa).</p>
            </div>
            <button type="button" id="homeQuickOrderBtn" class="btn-xs primary">🛒 Đặt mua nhanh</button>
          </div>

          <form data-lookup-form class="lookup-form-row">
            <input data-lookup-code class="form-control" placeholder="Mã đơn (VD: RCD-7K9M-2P4X)" required>
            <input data-lookup-phone class="form-control" type="tel" placeholder="Số điện thoại đặt hàng (VD: 0918456789)" style="font-family:inherit;letter-spacing:0;text-transform:none" required>
            <button type="submit" class="btn btn-sm">🔍 Kiểm tra đơn</button>
          </form>

          <div class="lookup-hints">
            <span>Thử nhanh (Mã + SĐT mẫu):</span>
            <button type="button" class="btn-xs" data-sample-code="RCD-7K9M-2P4X" data-sample-phone="0918456789">RCD-7K9M-2P4X (Chờ CK)</button>
            <button type="button" class="btn-xs" data-sample-code="RCD-6C2V-5R8Q" data-sample-phone="0909341228">RCD-6C2V-5R8Q (GHTK đang giao)</button>
            <button type="button" class="btn-xs" data-sample-code="RCD-9M3P-4B7K" data-sample-phone="0903777119">RCD-9M3P-4B7K (GHN đã giao)</button>
          </div>

          <div data-lookup-result></div>
        </div>
      </div>
    `;
    hero.insertAdjacentElement("afterend", sec);
    bindLookupWidget(sec);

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
      showToast(`🎉 Đã tạo đơn #${order.id}! Bạn có thể dùng mã này để Tra cứu đơn hàng.`);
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

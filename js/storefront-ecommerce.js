/* ==========================================================================
   RƯỢU CÔ ĐÀO – STOREFRONT E-COMMERCE, VIETQR WEBHOOK, INVOICE & CMS SYNC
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
    }, 3400);
  }

  // Expose helper globally for account-page & admin-app
  window.RCDUI = {
    showToast,
    openCartDrawer,
    openAuthModal,
    openCheckoutModal,
    openVietQRModal,
    openInvoiceModal,
    openWaybillPrintModal
  };

  // ========================================================================
  // 1. INJECT DEMO TOUR BAR + HEADER E-COMMERCE ACTIONS + OVERLAYS
  // ========================================================================
  function mountStorefrontChrome() {
    // Only on storefront pages (not admin.html)
    if (document.body.classList.contains("admin-body")) {
      mountSharedModalsOnly();
      return;
    }

    // Top Demo Tour Bar
    if (!document.getElementById("demoTourBar")) {
      const bar = document.createElement("div");
      bar.id = "demoTourBar";
      bar.className = "demo-tour-bar";
      bar.innerHTML = `
        <div class="container">
          <div class="demo-tour-label">
            <span class="demo-tour-badge">DEMO FULL-STACK</span>
            <span>Bản trải nghiệm TMĐT, Kho vận, WooCommerce &amp; Big Data 50.000 KH</span>
          </div>
          <div class="demo-tour-links">
            <a class="demo-tour-pill" href="tai-khoan.html">👤 Tài khoản &amp; Điểm</a>
            <a class="demo-tour-pill" href="admin.html#orders">💳 Webhook VietQR &amp; Hóa đơn</a>
            <a class="demo-tour-pill" href="admin.html#shipping">🚚 GHN/GHTK &amp; Kho</a>
            <a class="demo-tour-pill" href="admin.html#cms">🧩 WooCommerce Kéo-thả</a>
            <a class="demo-tour-pill" href="admin.html#bigdata">🚀 50K KH &amp; AI Server</a>
          </div>
        </div>
      `;
      document.body.insertAdjacentElement("afterbegin", bar);
    }

    // Enhance Header Nav created by js/main.js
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
        <button type="button" id="hdrAccountBtn" class="hdr-pill-btn" title="Tài khoản thành viên">
          👤 <span id="hdrAccountLabel">Đăng nhập</span>
        </button>
        <a href="admin.html" class="hdr-pill-btn admin-cta" title="Mở Trung tâm Quản trị 4 phân hệ">
          ⚙️ Quản trị Demo
        </a>
      `;
      if (themeBtn) {
        nav.insertBefore(wrap, themeBtn);
      } else {
        nav.appendChild(wrap);
      }

      document.getElementById("hdrCartBtn").addEventListener("click", openCartDrawer);
      document.getElementById("hdrAccountBtn").addEventListener("click", () => {
        if (Store.getCurrentCustomer()) {
          window.location.href = "tai-khoan.html";
        } else {
          openAuthModal();
        }
      });
    }

    mountSharedModalsOnly();
    syncHeaderBadges();
  }

  function mountSharedModalsOnly() {
    if (document.getElementById("rcdCartOverlay")) return;

    const html = `
      <!-- CART DRAWER -->
      <div id="rcdCartOverlay" class="rcd-overlay rcd-drawer-overlay" aria-hidden="true">
        <div class="rcd-drawer" role="dialog" aria-modal="true" aria-label="Giỏ hàng Rượu Cô Đào">
          <div class="rcd-drawer-head">
            <h3>🛒 Giỏ hàng của bạn</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdCartOverlay">&times;</button>
          </div>
          <div id="rcdCartBody" class="rcd-drawer-body"></div>
          <div id="rcdCartFoot" class="rcd-drawer-foot"></div>
        </div>
      </div>

      <!-- AUTH MODAL -->
      <div id="rcdAuthOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal" style="max-width:480px" role="dialog" aria-modal="true" aria-label="Tài khoản thành viên">
          <div class="rcd-modal-head">
            <h3>👤 Tài khoản thành viên Rượu Cô Đào</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdAuthOverlay">&times;</button>
          </div>
          <div id="rcdAuthBody" class="rcd-modal-body"></div>
        </div>
      </div>

      <!-- CHECKOUT / VIETQR MODAL -->
      <div id="rcdCheckoutOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal wide" role="dialog" aria-modal="true" aria-label="Thanh toán TMĐT & VietQR">
          <div class="rcd-modal-head">
            <h3 id="rcdCheckoutTitle">💳 Thanh toán &amp; Tích điểm thành viên</h3>
            <button type="button" class="rcd-close-btn" data-close-overlay="rcdCheckoutOverlay">&times;</button>
          </div>
          <div id="rcdCheckoutBody" class="rcd-modal-body"></div>
        </div>
      </div>

      <!-- INVOICE / WAYBILL PRINT MODAL -->
      <div id="rcdDocOverlay" class="rcd-overlay" aria-hidden="true">
        <div class="rcd-modal wide" role="dialog" aria-modal="true" aria-label="Xem và in chứng từ">
          <div class="rcd-modal-head no-print">
            <h3 id="rcdDocTitle">🧾 Hóa đơn điện tử</h3>
            <div style="display:flex;gap:8px;align-items:center">
              <button type="button" id="rcdDocPrintBtn" class="btn-xs primary">🖨️ In / Lưu PDF</button>
              <button type="button" class="rcd-close-btn" data-close-overlay="rcdDocOverlay">&times;</button>
            </div>
          </div>
          <div id="rcdPrintArea" class="rcd-modal-body"></div>
        </div>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", html);

    document.querySelectorAll("[data-close-overlay]").forEach(btn => {
      btn.addEventListener("click", () => closeOverlay(btn.dataset.closeOverlay));
    });
    document.querySelectorAll(".rcd-overlay").forEach(ov => {
      ov.addEventListener("click", e => {
        if (e.target === ov) closeOverlay(ov.id);
      });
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

  function syncHeaderBadges() {
    const badge = document.getElementById("hdrCartBadge");
    const accLabel = document.getElementById("hdrAccountLabel");
    if (badge) {
      const { count } = Store.getCartSummary();
      badge.textContent = String(count);
      badge.style.display = count > 0 ? "inline-flex" : "none";
    }
    if (accLabel) {
      const cust = Store.getCurrentCustomer();
      if (cust) {
        const shortName = cust.name.split(" ").slice(-2).join(" ");
        accLabel.innerHTML = `${Store.escapeHTML(shortName)} <span class="points-mini-chip">⭐ ${cust.points}</span>`;
      } else {
        accLabel.textContent = "Đăng nhập";
      }
    }
  }

  // ========================================================================
  // 2. CART DRAWER
  // ========================================================================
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
          <div style="font-size:2.6rem;margin-bottom:0.5rem">🛒</div>
          <p><strong>Giỏ hàng đang trống</strong></p>
          <p class="small" style="margin:0.5rem 0 1.2rem">Hãy chọn rượu 30°, 40°, 50° hoặc các sản phẩm từ WooCommerce để trải nghiệm thanh toán VietQR tự động.</p>
          <a href="san-pham.html" class="btn btn-sm">Xem bảng giá sản phẩm</a>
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

    const estPoints = Math.max(1, Math.floor(summary.subtotal / 10000));
    foot.innerHTML = `
      <div style="display:flex;justify-content:space-between;margin-bottom:0.35rem;font-size:0.9rem">
        <span>Tổng dung tích:</span><strong>${summary.totalLiters} lít</strong>
      </div>
      <div style="display:flex;justify-content:space-between;margin-bottom:0.45rem;font-size:1.05rem">
        <span>Tạm tính:</span><strong style="color:var(--g700)">${Store.formatVND(summary.subtotal)}</strong>
      </div>
      <div style="font-size:0.8rem;color:var(--muted);margin-bottom:0.9rem">
        ⭐ Hoàn thành đơn sẽ tích thêm <strong>+${estPoints} điểm thành viên</strong>
      </div>
      <button type="button" id="rcdGoCheckoutBtn" class="btn" style="width:100%;text-align:center">
        Thanh toán ngay (VietQR / COD) →
      </button>
    `;

    body.querySelectorAll("[data-cart-dec]").forEach(b => b.addEventListener("click", () => {
      Store.updateCartQty(Number(b.dataset.cartDec), -1);
      renderCartDrawer();
    }));
    body.querySelectorAll("[data-cart-inc]").forEach(b => b.addEventListener("click", () => {
      Store.updateCartQty(Number(b.dataset.cartInc), +1);
      renderCartDrawer();
    }));
    body.querySelectorAll("[data-cart-rm]").forEach(b => b.addEventListener("click", () => {
      Store.removeCartItem(Number(b.dataset.cartRm));
      renderCartDrawer();
    }));
    document.getElementById("rcdGoCheckoutBtn").addEventListener("click", () => {
      closeOverlay("rcdCartOverlay");
      openCheckoutModal();
    });
  }

  // ========================================================================
  // 3. AUTH MODAL (REGISTER / LOGIN / QUICK DEMO SWITCH)
  // ========================================================================
  function openAuthModal(defaultTab = "login") {
    const body = document.getElementById("rcdAuthBody");
    if (!body) return;
    const customers = Store.getState().customers;

    const renderTab = (tab) => {
      body.innerHTML = `
        <div style="display:flex;gap:8px;margin-bottom:1rem">
          <button type="button" id="authTabLogin" class="chip-btn ${tab === "login" ? "active" : ""}" style="flex:1;padding:8px">Đăng nhập</button>
          <button type="button" id="authTabReg" class="chip-btn ${tab === "register" ? "active" : ""}" style="flex:1;padding:8px">Tạo tài khoản mới (+100⭐)</button>
        </div>

        ${tab === "login" ? `
          <form id="rcdLoginForm" style="display:flex;flex-direction:column;gap:0.75rem">
            <div class="form-group">
              <label>Email hoặc Số điện thoại</label>
              <input class="form-control" name="identity" value="tuan.nguyen@gmail.com" required>
            </div>
            <div class="form-group">
              <label>Mật khẩu (mặc định tài khoản mẫu: 123)</label>
              <input class="form-control" type="password" name="password" value="123" required>
            </div>
            <div id="rcdAuthMsg" style="font-size:0.84rem;color:#dc2626"></div>
            <button type="submit" class="btn">Đăng nhập</button>
          </form>
        ` : `
          <form id="rcdRegisterForm" style="display:flex;flex-direction:column;gap:0.7rem">
            <div class="form-group">
              <label>Họ và tên *</label>
              <input class="form-control" name="name" placeholder="Nguyễn Văn An" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Số điện thoại *</label>
                <input class="form-control" name="phone" placeholder="09xx xxx xxx" required>
              </div>
              <div class="form-group">
                <label>Email</label>
                <input class="form-control" type="email" name="email" placeholder="email@domain.com">
              </div>
            </div>
            <div class="form-group">
              <label>Địa chỉ giao hàng mặc định</label>
              <input class="form-control" name="address" placeholder="Số nhà, xã/phường, tỉnh...">
            </div>
            <div class="form-group">
              <label>Mật khẩu *</label>
              <input class="form-control" type="password" name="password" value="123456" required>
            </div>
            <div id="rcdAuthMsg" style="font-size:0.84rem;color:#dc2626"></div>
            <button type="submit" class="btn">Đăng ký &amp; Nhận ngay 100 điểm ⭐</button>
          </form>
        `}

        <hr style="border:none;border-top:1px solid var(--border);margin:1.1rem 0 0.85rem">
        <div style="font-size:0.8rem;color:var(--muted);margin-bottom:0.45rem;font-weight:700">⚡ Đăng nhập nhanh tài khoản Demo:</div>
        <div class="demo-switch-row">
          ${customers.slice(0, 3).map(c => {
            const tier = Store.getTier(c.points).current;
            return `<button type="button" class="chip-btn" data-quick-cust="${c.id}">${tier.icon} ${Store.escapeHTML(c.name.split(" (")[0])} (${c.points}⭐)</button>`;
          }).join("")}
        </div>
      `;

      document.getElementById("authTabLogin").addEventListener("click", () => renderTab("login"));
      document.getElementById("authTabReg").addEventListener("click", () => renderTab("register"));

      const loginForm = document.getElementById("rcdLoginForm");
      if (loginForm) {
        loginForm.addEventListener("submit", e => {
          e.preventDefault();
          const fd = new FormData(loginForm);
          const res = Store.loginCustomer(fd.get("identity"), fd.get("password"));
          if (!res.ok) {
            document.getElementById("rcdAuthMsg").textContent = res.message;
            return;
          }
          closeOverlay("rcdAuthOverlay");
          showToast(`Chào mừng trở lại, ${res.customer.name}!`);
        });
      }

      const regForm = document.getElementById("rcdRegisterForm");
      if (regForm) {
        regForm.addEventListener("submit", e => {
          e.preventDefault();
          const fd = new FormData(regForm);
          const res = Store.registerCustomer({
            name: fd.get("name"),
            phone: fd.get("phone"),
            email: fd.get("email"),
            address: fd.get("address"),
            password: fd.get("password")
          });
          if (!res.ok) {
            document.getElementById("rcdAuthMsg").textContent = res.message;
            return;
          }
          closeOverlay("rcdAuthOverlay");
          showToast(`🎉 Tạo tài khoản thành công! Tặng bạn +100 điểm thành viên & voucher WELCOME20K.`);
        });
      }

      body.querySelectorAll("[data-quick-cust]").forEach(b => {
        b.addEventListener("click", () => {
          Store.switchDemoCustomer(b.dataset.quickCust);
          const c = Store.getCurrentCustomer();
          closeOverlay("rcdAuthOverlay");
          showToast(`Đã đăng nhập tài khoản: ${c.name} (${c.points} điểm)`);
        });
      });
    };

    renderTab(defaultTab);
    openOverlay("rcdAuthOverlay");
  }

  // ========================================================================
  // 4. CHECKOUT + VIETQR AUTO-WEBHOOK + AUTO E-INVOICE MODAL
  // ========================================================================
  function openCheckoutModal(customItems) {
    const body = document.getElementById("rcdCheckoutBody");
    const title = document.getElementById("rcdCheckoutTitle");
    if (!body) return;

    const items = customItems || Store.getState().cart;
    if (!items || items.length === 0) {
      showToast("Giỏ hàng đang trống!", "warn");
      return;
    }

    const cust = Store.getCurrentCustomer();
    const totalLiters = items.reduce((s, it) => s + it.qty * (it.litersPerUnit || 1), 0);
    const subtotal = items.reduce((s, it) => s + it.qty * (it.litersPerUnit || 1) * it.unitPricePerLiter, 0);
    const maxRedeemPoints = cust ? Math.min(cust.points, Math.floor((subtotal * 0.3) / 1000)) : 0;
    const availVouchers = cust ? (cust.vouchers || []).filter(v => !v.used) : [];
    const activeRef = Store.getState().activeRefCode || "";

    title.textContent = "💳 Thanh toán TMĐT • Tích điểm & Chọn đơn vị vận chuyển";
    body.innerHTML = `
      <form id="rcdCheckoutForm" style="display:flex;flex-direction:column;gap:0.9rem">
        ${cust ? `
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:0.7rem 0.9rem;background:var(--g50);border:1px solid var(--border);border-radius:10px;font-size:0.86rem">
            <span>👤 Đang đặt với tài khoản: <strong>${Store.escapeHTML(cust.name)}</strong> (${Store.getTier(cust.points).current.icon} ${cust.points} điểm)</span>
            <a href="tai-khoan.html" style="color:var(--g700);font-weight:700">Xem ví điểm →</a>
          </div>
        ` : `
          <div style="padding:0.7rem 0.9rem;background:#fef3c7;color:#92400e;border-radius:10px;font-size:0.85rem;display:flex;justify-content:space-between;align-items:center">
            <span>Bạn chưa đăng nhập nên đơn này chưa được tích điểm thành viên.</span>
            <button type="button" id="chkLoginNow" class="btn-xs primary">Đăng nhập ngay</button>
          </div>
        `}

        <div class="form-row">
          <div class="form-group">
            <label>Họ và tên người nhận *</label>
            <input class="form-control" name="name" value="${Store.escapeHTML(cust ? cust.name : "")}" placeholder="Nguyễn Văn A" required>
          </div>
          <div class="form-group">
            <label>Số điện thoại *</label>
            <input class="form-control" name="phone" value="${Store.escapeHTML(cust ? cust.phone : "")}" placeholder="09xx xxx xxx" required>
          </div>
        </div>

        <div class="form-group">
          <label>Địa chỉ giao hàng *</label>
          <input class="form-control" name="address" value="${Store.escapeHTML(cust ? cust.address : "")}" placeholder="Số nhà, thôn/xã, huyện/tỉnh..." required>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Đơn vị vận chuyển (tính phí tự động theo ~${Math.ceil(totalLiters * 1.1)}kg)</label>
            <select class="form-control" name="carrier" id="chkCarrier">
              ${Object.values(Store.CARRIERS).map(c => {
                const fee = Store.calcShippingFee(c.code, totalLiters);
                return `<option value="${c.code}">${c.name} — ${Store.formatVND(fee)} (${c.eta})</option>`;
              }).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Phương thức thanh toán</label>
            <select class="form-control" name="paymentMethod" id="chkPayMethod">
              <option value="vietqr">🏦 Chuyển khoản VietQR Tự động (Webhook 24/7 + Hóa đơn ngay)</option>
              <option value="cod">💵 Thanh toán khi nhận hàng (COD)</option>
            </select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label>Dùng điểm thành viên (1 điểm = 1.000đ, tối đa ${maxRedeemPoints} điểm)</label>
            <input class="form-control" type="number" id="chkUsePoints" name="usePoints" min="0" max="${maxRedeemPoints}" value="0" ${maxRedeemPoints === 0 ? "disabled" : ""}>
          </div>
          <div class="form-group">
            <label>Voucher / Mã cộng tác viên</label>
            <div style="display:flex;gap:6px">
              <select class="form-control" name="voucherCode" id="chkVoucher">
                <option value="">— Không dùng voucher —</option>
                ${availVouchers.map(v => `<option value="${v.code}" data-val="${v.value}">${v.code} (-${Store.formatVND(v.value)})</option>`).join("")}
              </select>
              <input class="form-control" style="max-width:130px" name="ctvCode" placeholder="Mã CTV" value="${Store.escapeHTML(activeRef)}">
            </div>
          </div>
        </div>

        <div class="form-group">
          <label>Ghi chú đơn hàng</label>
          <input class="form-control" name="note" placeholder="Ví dụ: Đóng thùng xốp, giao giờ hành chính, xuất hóa đơn công ty...">
        </div>

        <div id="chkSummaryBox" style="padding:0.95rem 1.1rem;background:var(--g50);border:1px solid var(--border);border-radius:12px"></div>

        <button type="submit" class="btn" style="width:100%;font-size:1rem">
          ✅ Xác nhận đặt hàng &amp; Tạo mã VietQR tự động
        </button>
      </form>
    `;

    const loginNow = document.getElementById("chkLoginNow");
    if (loginNow) {
      loginNow.addEventListener("click", () => {
        closeOverlay("rcdCheckoutOverlay");
        openAuthModal();
      });
    }

    const updateTotals = () => {
      const carrier = document.getElementById("chkCarrier").value;
      const ship = Store.calcShippingFee(carrier, totalLiters);
      const pts = Math.min(maxRedeemPoints, Math.max(0, Number(document.getElementById("chkUsePoints").value) || 0));
      const vSel = document.getElementById("chkVoucher");
      const vOpt = vSel.options[vSel.selectedIndex];
      const vVal = vOpt && vOpt.dataset.val ? Number(vOpt.dataset.val) : 0;
      const discount = pts * 1000 + vVal;
      const grand = Math.max(0, subtotal - discount + ship);
      const earn = Math.max(1, Math.floor(subtotal / 10000));

      document.getElementById("chkSummaryBox").innerHTML = `
        <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px">
          <span>Tiền hàng (${items.length} mục • ${totalLiters} lít):</span><strong>${Store.formatVND(subtotal)}</strong>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px">
          <span>Phí vận chuyển (${carrier}):</span><strong>${Store.formatVND(ship)}</strong>
        </div>
        ${discount > 0 ? `
          <div style="display:flex;justify-content:space-between;font-size:0.88rem;margin-bottom:4px;color:#16a34a">
            <span>Giảm giá (Điểm &amp; Voucher):</span><strong>-${Store.formatVND(discount)}</strong>
          </div>
        ` : ""}
        <div style="display:flex;justify-content:space-between;font-size:1.12rem;margin-top:6px;padding-top:6px;border-top:1px dashed var(--border)">
          <span><strong>Tổng thanh toán:</strong></span><strong style="color:var(--g700)">${Store.formatVND(grand)}</strong>
        </div>
        <div style="font-size:0.78rem;color:var(--muted);margin-top:4px">
          🎁 Tích lũy sau khi thanh toán: <strong>+${earn} điểm</strong> • Tự động xuất Hóa đơn điện tử VAT
        </div>
      `;
    };

    document.getElementById("chkCarrier").addEventListener("change", updateTotals);
    document.getElementById("chkUsePoints").addEventListener("input", updateTotals);
    document.getElementById("chkVoucher").addEventListener("change", updateTotals);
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
        usePoints: Number(fd.get("usePoints")) || 0,
        voucherCode: fd.get("voucherCode"),
        ctvCode: fd.get("ctvCode"),
        note: fd.get("note")
      });
      if (!customItems) Store.clearCart();
      showToast(`Đã tạo đơn hàng #${order.id}!`);
      openVietQRModal(order.id);
    });

    openOverlay("rcdCheckoutOverlay");
  }

  function openVietQRModal(orderId) {
    const body = document.getElementById("rcdCheckoutBody");
    const title = document.getElementById("rcdCheckoutTitle");
    if (!body) return;

    const renderView = (webhookPayload) => {
      const order = Store.getState().orders.find(o => o.id === orderId);
      if (!order) return;
      const isPaid = order.paymentStatus === "paid";
      const qrUrl = Store.getVietQRUrl(order.total, order.transferCode);
      const fallbackSvg = Store.generateQRSVG(`VIETQR|MB|0395193922|${order.total}|${order.transferCode}`, 210);

      title.textContent = isPaid
        ? `✅ Thanh toán thành công • Đơn #${order.id}`
        : `🏦 Quét mã VietQR Tự động • Đơn #${order.id}`;

      body.innerHTML = `
        <div class="vietqr-grid">
          <div class="vietqr-card">
            <div style="font-weight:800;color:#144a24;margin-bottom:6px;font-size:0.9rem">MB BANK • VIETQR 24/7</div>
            <div id="vietqrImgBox">
              <img src="${qrUrl}" alt="Mã VietQR đơn ${order.id}" onerror="this.outerHTML=decodeURIComponent('${encodeURIComponent(fallbackSvg)}')">
            </div>
            <div style="font-size:0.8rem;color:#4a6651">Chủ TK: <strong>RƯỢU CÔ ĐÀO</strong></div>
            <div style="font-size:0.84rem;font-weight:800;color:#144a24">STK: 0395 193 922 (MBBank)</div>
            <div style="font-size:1.1rem;font-weight:900;color:#dc2626;margin-top:4px">${Store.formatVND(order.total)}</div>
          </div>

          <div style="display:flex;flex-direction:column;gap:0.8rem">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
              <span class="status-pulse ${isPaid ? "paid" : "pending"}">
                <span class="pulse-dot"></span>
                ${isPaid ? "Đã nhận tiền tự động qua Webhook VietQR" : "Đang chờ chuyển khoản (Webhook lắng nghe real-time)..."}
              </span>
              <span class="badge badge-blue">Đơn #${order.id}</span>
            </div>

            <div class="vietqr-code-box">
              <div>
                <div style="font-size:0.72rem;color:var(--muted)">Nội dung chuyển khoản bắt buộc:</div>
                <strong style="font-size:1rem">${order.transferCode}</strong>
              </div>
              <button type="button" class="btn-xs" id="copyTransferCodeBtn">📋 Copy mã</button>
            </div>

            ${!isPaid ? `
              <div style="padding:0.9rem;background:#fefce8;border:1px solid #fde047;border-radius:12px;color:#713f12;font-size:0.85rem">
                <strong>🧪 Trải nghiệm Demo Webhook Ngân hàng:</strong><br>
                Bấm nút bên dưới để giả lập ngân hàng MBBank bắn Webhook về máy chủ Rượu Cô Đào — hệ thống sẽ <strong>tự xác nhận tiền, trừ kho, cộng điểm và xuất hóa đơn VAT</strong> trong 1 giây!
                <div style="margin-top:0.7rem">
                  <button type="button" id="simWebhookNowBtn" class="btn" style="width:100%;padding:0.75rem 1rem">
                    ⚡ Giả lập Webhook Ngân hàng báo có (+${Store.formatVND(order.total)})
                  </button>
                </div>
              </div>
            ` : `
              <div style="padding:0.9rem;background:var(--success-bg);border:1px solid var(--success-border);border-radius:12px;color:var(--success-text);font-size:0.88rem">
                <strong>🎉 Tự động hoàn tất 4 tác vụ hậu đài:</strong>
                <ul style="margin:0.45rem 0 0 1.2rem;line-height:1.6">
                  <li>Xác nhận thanh toán VietQR thành công (${Store.formatDateTime(order.paidAt)})</li>
                  <li>Đã xuất Hóa đơn điện tử số <strong>1C26TCD-${order.invoiceNumber}</strong></li>
                  <li>Đã tự động trừ tồn kho thực tế trong hệ thống Kho (WMS)</li>
                  <li>Đã cộng điểm thưởng thành viên vào ví khách hàng</li>
                </ul>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px">
                <button type="button" id="openAutoInvoiceBtn" class="btn">🧾 Xem &amp; In Hóa đơn điện tử</button>
                <a href="admin.html#shipping" class="btn btn-outline">🚚 Đẩy vận đơn GHN/GHTK trong Admin</a>
                <a href="tai-khoan.html" class="btn btn-outline">👤 Xem lịch sử đơn</a>
              </div>
            `}

            <div>
              <div style="font-size:0.78rem;font-weight:700;color:var(--muted);margin-bottom:4px">
                📡 Webhook Endpoint Log (POST /api/webhooks/vietqr-sepay)
              </div>
              <pre class="webhook-terminal">${Store.escapeHTML(
                webhookPayload
                  ? JSON.stringify(webhookPayload, null, 2)
                  : `// Listening on wss://api.ruoucodao.vn/webhooks/vietqr\n// Waiting for incoming bank transfer matching "${order.transferCode}"...\n// Expected amount: ${order.total} VND`
              )}</pre>
            </div>
          </div>
        </div>
      `;

      const copyBtn = document.getElementById("copyTransferCodeBtn");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => {
          navigator.clipboard?.writeText(order.transferCode).catch(() => {});
          showToast(`Đã sao chép nội dung CK: ${order.transferCode}`);
        });
      }

      const simBtn = document.getElementById("simWebhookNowBtn");
      if (simBtn) {
        simBtn.addEventListener("click", () => {
          simBtn.disabled = true;
          simBtn.textContent = "⏳ Đang nhận gói tin Webhook từ MBBank...";
          setTimeout(() => {
            const res = Store.simulateVietQRWebhook(order.id);
            if (res.ok) {
              showToast(`✅ Webhook 200 OK! Đã duyệt đơn #${order.id} & xuất hóa đơn #${res.order.invoiceNumber}`);
              renderView(res.logEntry.payload);
            }
          }, 850);
        });
      }

      const invBtn = document.getElementById("openAutoInvoiceBtn");
      if (invBtn) {
        invBtn.addEventListener("click", () => openInvoiceModal(order.id));
      }
    };

    const existingLog = Store.getState().webhookLogs.find(l => l.orderId === orderId);
    renderView(existingLog ? existingLog.payload : null);
    openOverlay("rcdCheckoutOverlay");
  }

  // ========================================================================
  // 5. E-INVOICE & BATCH A6 WAYBILL PRINT MODALS
  // ========================================================================
  function openInvoiceModal(orderId) {
    const order = Store.getState().orders.find(o => o.id === orderId);
    if (!order) return;
    const area = document.getElementById("rcdPrintArea");
    const title = document.getElementById("rcdDocTitle");
    if (!area) return;

    const invNo = order.invoiceNumber || "DỰ THẢO";
    const vatAmount = Math.round(order.subtotal * 0.08);
    const preVat = order.subtotal - vatAmount;

    title.textContent = `🧾 Hóa đơn điện tử #1C26TCD-${invNo}`;
    area.innerHTML = `
      <div class="invoice-sheet">
        <div class="invoice-header">
          <div>
            <div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:1.5px;color:#2a8c47;font-weight:800">HÓA ĐƠN GIÁ TRỊ GIA TĂNG (BẢN THỂ HIỆN ĐIỆN TỬ)</div>
            <h2 style="margin:4px 0 2px;color:#144a24;font-size:1.4rem">CƠ SỞ RƯỢU GẠO TRUYỀN THỐNG CÔ ĐÀO</h2>
            <div style="font-size:0.84rem;color:#374151">
              Địa chỉ: Xã Bảo Lâm 5, tỉnh Lâm Đồng • ĐT: 0395 193 922<br>
              MST: <strong>5801492831</strong> • STK: 0395193922 (MBBank)
            </div>
          </div>
          <div style="text-align:right;font-size:0.84rem">
            <div>Ký hiệu: <strong>1C26TCD</strong></div>
            <div>Số hóa đơn: <strong style="color:#dc2626;font-size:1.05rem">${invNo}</strong></div>
            <div>Ngày lập: <strong>${Store.formatDateTime(order.paidAt || order.createdAt)}</strong></div>
            <div>Mã CQT: <code>M1-26-${order.id.slice(-6)}</code></div>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr auto;gap:1rem;margin-bottom:0.85rem;font-size:0.88rem">
          <div>
            <div><strong>Khách hàng:</strong> ${Store.escapeHTML(order.customerName)}</div>
            <div><strong>Điện thoại:</strong> ${Store.escapeHTML(order.phone)}</div>
            <div><strong>Địa chỉ giao hàng:</strong> ${Store.escapeHTML(order.address)}</div>
            <div><strong>Hình thức thanh toán:</strong> ${order.paymentMethod === "vietqr" ? "Chuyển khoản VietQR Tự động" : "Thu hộ (COD)"} — Đơn #${order.id}</div>
          </div>
          <div>${Store.generateQRSVG(`EINVOICE|1C26TCD-${invNo}|${order.total}`, 86)}</div>
        </div>

        <table class="invoice-table">
          <thead>
            <tr>
              <th style="width:42px">STT</th>
              <th>Tên hàng hóa, dịch vụ</th>
              <th>Quy cách</th>
              <th style="text-align:right">SL</th>
              <th style="text-align:right">Đơn giá/lít</th>
              <th style="text-align:right">Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            ${order.items.map((it, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td><strong>${Store.escapeHTML(it.name)}</strong><br><small style="color:#6b7280">SKU: ${Store.escapeHTML(it.sku)}</small></td>
                <td>${Store.escapeHTML(it.pack)}</td>
                <td style="text-align:right">${it.qty}</td>
                <td style="text-align:right">${Store.formatVND(it.unitPricePerLiter)}</td>
                <td style="text-align:right"><strong>${Store.formatVND(it.total)}</strong></td>
              </tr>
            `).join("")}
          </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:1rem;margin-top:1rem">
          <div class="digital-sign-box">
            <strong>✔ KÝ SỐ HỢP LỆ (SIGNATURE VALID)</strong><br>
            Ký bởi: <strong>CƠ SỞ RƯỢU CÔ ĐÀO BẢO LÂM 5</strong><br>
            Thời gian ký: ${Store.formatDateTime(order.paidAt || Date.now())}
          </div>
          <div style="min-width:250px;font-size:0.9rem">
            <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>Cộng tiền trước thuế:</span><span>${Store.formatVND(preVat)}</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>Thuế GTGT (8%):</span><span>${Store.formatVND(vatAmount)}</span></div>
            <div style="display:flex;justify-content:space-between;margin-bottom:3px"><span>Phí vận chuyển (${order.carrier}):</span><span>${Store.formatVND(order.shippingFee)}</span></div>
            ${order.discount > 0 ? `<div style="display:flex;justify-content:space-between;margin-bottom:3px;color:#16a34a"><span>Chiết khấu / Điểm thưởng:</span><span>-${Store.formatVND(order.discount)}</span></div>` : ""}
            <div style="display:flex;justify-content:space-between;font-size:1.12rem;border-top:2px solid #144a24;padding-top:6px;margin-top:6px">
              <strong>TỔNG THANH TOÁN:</strong><strong style="color:#144a24">${Store.formatVND(order.total)}</strong>
            </div>
          </div>
        </div>
      </div>
    `;
    openOverlay("rcdDocOverlay");
  }

  function openWaybillPrintModal(orderIds) {
    const orders = Store.getState().orders.filter(o => orderIds.includes(o.id));
    if (orders.length === 0) {
      showToast("Vui lòng chọn ít nhất 1 đơn hàng để in mã vận đơn.", "warn");
      return;
    }
    const area = document.getElementById("rcdPrintArea");
    const title = document.getElementById("rcdDocTitle");
    if (!area) return;

    title.textContent = `🖨️ In mã vận đơn hàng loạt (${orders.length} phiếu khổ A6)`;
    area.innerHTML = `
      <div class="no-print" style="margin-bottom:1rem;padding:0.75rem 1rem;background:var(--g50);border:1px solid var(--border);border-radius:10px;font-size:0.86rem">
        Sẵn sàng in <strong>${orders.length} tem vận đơn nhiệt khổ A6 (100×150mm)</strong>. Bấm nút <strong>"In / Lưu PDF"</strong> ở góc trên để in hàng loạt.
      </div>
      <div class="waybill-grid">
        ${orders.map(o => {
          const c = Store.CARRIERS[o.carrier] || Store.CARRIERS.GHN;
          const track = o.trackingCode || `${c.prefix}-DRAFT`;
          const cod = o.paymentStatus === "paid" ? 0 : o.total;
          const totalLiters = o.items.reduce((s, it) => s + it.qty * it.litersPerUnit, 0);
          return `
            <div class="waybill-a6">
              <div class="waybill-a6-top">
                <span class="waybill-carrier-tag" style="background:${c.color}">${c.short}</span>
                <div style="text-align:right">
                  <div style="font-size:0.7rem;color:#555">Mã đơn: #${o.id}</div>
                  <div style="font-weight:900;font-size:0.9rem">${track}</div>
                </div>
              </div>
              <div style="text-align:center;margin:0.4rem 0">${Store.generateBarcodeSVG(track)}</div>
              <div style="display:grid;grid-template-columns:1fr auto;gap:8px;border-top:1px solid #ccc;border-bottom:1px solid #ccc;padding:0.5rem 0;margin:0.45rem 0">
                <div>
                  <div><strong>TỪ:</strong> Rượu Cô Đào • Bảo Lâm 5, Lâm Đồng (0395 193 922)</div>
                  <div style="margin-top:4px"><strong>ĐẾN:</strong> <strong>${Store.escapeHTML(o.customerName)}</strong> — ${Store.escapeHTML(o.phone)}</div>
                  <div style="color:#333">${Store.escapeHTML(o.address)}</div>
                </div>
                <div>${Store.generateQRSVG(track, 68)}</div>
              </div>
              <div style="margin-bottom:0.45rem">
                <strong>Nội dung hàng (${totalLiters}L • ~${Math.ceil(totalLiters * 1.1)}kg):</strong>
                ${o.items.map(it => `<div>• ${Store.escapeHTML(it.name)} (${it.pack}) × ${it.qty}</div>`).join("")}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;border-top:2px dashed #111;padding-top:0.45rem">
                <div>
                  <div style="font-size:0.72rem">TIỀN THU HỘ (COD):</div>
                  <div style="font-size:1.15rem;font-weight:900">${cod === 0 ? "0đ (ĐÃ THANH TOÁN)" : Store.formatVND(cod)}</div>
                </div>
                <span style="border:1.5px solid #dc2626;color:#dc2626;font-weight:900;font-size:0.72rem;padding:2px 6px;border-radius:4px">⚠ HÀNG DỄ VỠ</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    openOverlay("rcdDocOverlay");
  }

  // ========================================================================
  // 6. ENHANCE STOREFRONT PAGES (HOME, PRODUCTS + WOOCOMMERCE, GUIDE + CMS)
  // ========================================================================
  function enhanceHomePage() {
    const hero = document.querySelector("main > .hero");
    if (!hero || document.getElementById("demoPillarsSection")) return;

    // Insert 4-Pillar Interactive Demo Showcase right after Hero
    const sec = document.createElement("section");
    sec.id = "demoPillarsSection";
    sec.className = "section";
    sec.style.paddingTop = "2rem";
    sec.style.paddingBottom = "1.5rem";
    sec.innerHTML = `
      <div class="container">
        <div class="section-header" style="margin-bottom:1rem">
          <span class="sec-label">Trải nghiệm trực tiếp 4 hệ thống nâng cao</span>
          <h2 class="sec-title" style="margin-bottom:0.4rem">Bản Demo Đầy Đủ Cho Website Rượu Cô Đào</h2>
          <p class="lead" style="max-width:780px;margin-bottom:0">Bấm trực tiếp vào từng phân hệ bên dưới để xem thử cách website vận hành như một sàn thương mại điện tử chuyên nghiệp (dữ liệu tương tác thật, lưu ngay trên trình duyệt).</p>
        </div>
        <div class="demo-pillars-grid">
          <article class="pillar-card">
            <span class="pillar-num">Phân hệ 01 • Sàn TMĐT</span>
            <h3>💳 Tài khoản, Tích điểm, VietQR &amp; Hóa đơn</h3>
            <p>Khách tự đăng ký, tích điểm đổi quà, quét mã VietQR tự động duyệt qua Webhook ngân hàng và xuất hóa đơn VAT tức thì.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="tai-khoan.html">Mở Tài khoản</a>
              <button type="button" class="btn-xs" id="homeDemoCheckoutBtn">Thử VietQR ngay</button>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">Phân hệ 02 • Kho &amp; Vận chuyển</span>
            <h3>🚚 GHN / GHTK / VTP, In A6 &amp; Phân quyền</h3>
            <p>Đẩy đơn sang hãng vận chuyển, in hàng loạt mã vận đơn A6, quản lý tồn kho theo SKU và chuyển đổi quyền Admin / Thủ kho / CTV.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#shipping">Vận chuyển &amp; Kho</a>
              <a class="btn-xs" href="admin.html#staff">Thử đổi quyền CTV</a>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">Phân hệ 03 • WP / WooCommerce</span>
            <h3>🧩 Đăng 150+ sản phẩm &amp; Kéo-thả No-code</h3>
            <p>Tự bấm đăng hàng trăm sản phẩm và kéo-thả thiết kế bài viết trực quan như WordPress / Elementor mà không đụng mã nguồn.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#cms">Mở Trình Kéo-thả</a>
              <a class="btn-xs" href="san-pham.html#cms-catalog">Xem trên Web</a>
            </div>
          </article>
          <article class="pillar-card">
            <span class="pillar-num">Phân hệ 04 • Big Data &amp; AI</span>
            <h3>🚀 50.000 KH, Cloud Media &amp; AI Worker</h3>
            <p>Tìm kiếm 50.000 khách hàng tốc độ mili-giây, tải ảnh/video lên server, nén ảnh đóng dấu watermark &amp; AI viết bài tự động.</p>
            <div class="pillar-actions">
              <a class="btn-xs primary" href="admin.html#bigdata">Mở Big Data 50K</a>
              <a class="btn-xs" href="admin.html#bigdata">Thử AI &amp; Media</a>
            </div>
          </article>
        </div>
      </div>
    `;
    hero.insertAdjacentElement("afterend", sec);
    document.getElementById("homeDemoCheckoutBtn").addEventListener("click", () => {
      if (Store.getCartSummary().count === 0) {
        Store.addToCart("rcd-50", "Chai 1 lít", 2);
      }
      openCheckoutModal();
    });

    // Add quick "Thêm vào giỏ" buttons to featured cards on index.html
    const mapIds = ["rcd-30", "rcd-40", "rcd-50"];
    document.querySelectorAll(".product-card").forEach((card, idx) => {
      const footer = card.querySelector(".product-card-footer");
      if (!footer || footer.querySelector(".quick-add-cart")) return;
      const pid = mapIds[idx] || "rcd-30";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-xs primary quick-add-cart";
      btn.textContent = "+ Giỏ hàng";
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

    // Add Cart buttons (Chai 1L & Can 30L) on the 3 core rows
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

    // Inject Live WooCommerce Catalog section synced from Admin CMS
    if (!document.getElementById("cms-catalog")) {
      const sec = document.createElement("section");
      sec.id = "cms-catalog";
      sec.style.marginTop = "3rem";
      sec.innerHTML = `
        <div class="section-header" style="margin-bottom:1rem">
          <span class="sec-label">Đồng bộ trực tiếp từ WooCommerce CMS</span>
          <h2 class="sec-title" style="margin-bottom:0.4rem">Danh mục mở rộng (Đăng không cần đụng mã nguồn)</h2>
          <p class="lead" style="max-width:740px;margin-bottom:0">Mọi sản phẩm bạn thêm mới hoặc nạp hàng loạt 150+ mẫu trong <a href="admin.html#cms" style="color:var(--g700);font-weight:700;text-decoration:underline">Quản trị WooCommerce</a> sẽ tự động hiển thị ngay tại đây.</p>
        </div>
        <div class="cms-catalog-bar">
          <input id="cmsSearchInput" class="form-control" style="max-width:300px" placeholder="🔍 Tìm trong danh mục WooCommerce...">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
            <select id="cmsCatFilter" class="form-control" style="width:auto">
              <option value="">Tất cả danh mục</option>
              <option value="Rượu gạo truyền thống">Rượu gạo truyền thống</option>
              <option value="Rượu ngâm thảo mộc">Rượu ngâm thảo mộc</option>
              <option value="Combo quà biếu">Combo quà biếu</option>
              <option value="Bình thủy tinh & Phụ kiện">Bình thủy tinh &amp; Phụ kiện</option>
            </select>
            <span id="cmsCountBadge" class="badge badge-green"></span>
            <a href="admin.html#cms" class="btn-xs primary">+ Đăng thêm trong WooCommerce</a>
          </div>
        </div>
        <div id="cmsCatalogGrid" class="cms-catalog-grid"></div>
        <div id="cmsCatalogPager" style="display:flex;justify-content:center;gap:8px;margin-top:1.25rem;flex-wrap:wrap"></div>
      `;
      productList.insertAdjacentElement("afterend", sec);

      let page = 1;
      const perPage = 12;

      const renderCmsCatalog = () => {
        const q = (document.getElementById("cmsSearchInput").value || "").trim().toLowerCase();
        const cat = document.getElementById("cmsCatFilter").value;
        const list = Store.getState().products.filter(p =>
          p.status === "published" && !p.isCore &&
          (!cat || p.category === cat) &&
          (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
        );
        const totalPages = Math.max(1, Math.ceil(list.length / perPage));
        if (page > totalPages) page = 1;
        const slice = list.slice((page - 1) * perPage, page * perPage);

        document.getElementById("cmsCountBadge").textContent = `${list.length} sản phẩm đang bán`;
        const grid = document.getElementById("cmsCatalogGrid");
        if (slice.length === 0) {
          grid.innerHTML = `<div class="panel-card" style="grid-column:1/-1;text-align:center">Không tìm thấy sản phẩm phù hợp. Hãy vào <a href="admin.html#cms" style="color:var(--g700);font-weight:700">WooCommerce Admin</a> để thêm hoặc nạp 150 sản phẩm mẫu!</div>`;
        } else {
          grid.innerHTML = slice.map(p => `
            <article class="product-card" style="display:flex;flex-direction:column">
              <div class="product-card-media" style="height:190px;overflow:hidden">
                <img src="${Store.escapeHTML(p.image)}" alt="${Store.escapeHTML(p.name)}" loading="lazy" style="width:100%;height:100%;object-fit:cover">
                <span class="label">${p.degree}°</span>
              </div>
              <div class="product-card-body" style="flex:1;display:flex;flex-direction:column">
                <span style="font-size:0.72rem;color:var(--g600);font-weight:700">${Store.escapeHTML(p.category)} • ${Store.escapeHTML(p.sku)}</span>
                <h3 style="font-size:1.05rem;margin:4px 0 6px">${Store.escapeHTML(p.name)}</h3>
                <p class="small" style="flex:1">${Store.escapeHTML(p.desc)}</p>
                <div class="product-card-footer" style="margin-top:0.75rem">
                  <div>
                    <span class="product-card-price">${Store.formatVND(p.pricePerLiter)}/lít</span>
                    ${p.oldPrice > p.pricePerLiter ? `<div style="font-size:0.74rem;text-decoration:line-through;color:var(--muted)">${Store.formatVND(p.oldPrice)}</div>` : ""}
                  </div>
                  <button type="button" class="btn-xs primary" data-cms-buy="${p.id}">🛒 + Giỏ</button>
                </div>
              </div>
            </article>
          `).join("");

          grid.querySelectorAll("[data-cms-buy]").forEach(btn => {
            btn.addEventListener("click", () => {
              Store.addToCart(btn.dataset.cmsBuy, "Chai 1 lít", 1);
              showToast("Đã thêm sản phẩm vào giỏ hàng!");
              openCartDrawer();
            });
          });
        }

        const pager = document.getElementById("cmsCatalogPager");
        if (totalPages <= 1) {
          pager.innerHTML = "";
        } else {
          pager.innerHTML = `
            <button type="button" class="btn-xs" id="cmsPrev" ${page <= 1 ? "disabled" : ""}>← Trang trước</button>
            <span class="badge badge-gray">Trang ${page} / ${totalPages}</span>
            <button type="button" class="btn-xs" id="cmsNext" ${page >= totalPages ? "disabled" : ""}>Trang sau →</button>
          `;
          document.getElementById("cmsPrev")?.addEventListener("click", () => { page--; renderCmsCatalog(); });
          document.getElementById("cmsNext")?.addEventListener("click", () => { page++; renderCmsCatalog(); });
        }
      };

      document.getElementById("cmsSearchInput").addEventListener("input", () => { page = 1; renderCmsCatalog(); });
      document.getElementById("cmsCatFilter").addEventListener("change", () => { page = 1; renderCmsCatalog(); });
      renderCmsCatalog();
      Store.subscribe(renderCmsCatalog);
    }
  }

  function enhanceGuidePage() {
    if (!window.location.pathname.includes("cam-nang")) return;
    const container = document.querySelector("main .container");
    if (!container || document.getElementById("cmsPostsSection")) return;

    const sec = document.createElement("section");
    sec.id = "cmsPostsSection";
    sec.style.marginTop = "2.5rem";
    container.appendChild(sec);

    const renderPosts = () => {
      const posts = Store.getState().cmsPosts.filter(p => p.published);
      const products = Store.getState().products;
      sec.innerHTML = `
        <div class="section-header" style="margin-bottom:1.1rem">
          <span class="sec-label">Bài viết từ trình kéo-thả CMS (WordPress Style)</span>
          <h2 class="sec-title" style="margin-bottom:0.4rem">Bài viết mới xuất bản</h2>
          <p class="lead" style="max-width:740px;margin-bottom:0">Được soạn thảo và sắp xếp bằng trình kéo-thả tại <a href="admin.html#cms" style="color:var(--g700);font-weight:700;text-decoration:underline">Quản trị CMS</a> — cập nhật ngay lập tức không cần sửa mã HTML.</p>
        </div>
        <div style="display:flex;flex-direction:column;gap:1.25rem">
          ${posts.map(post => `
            <article class="panel-card">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:0.65rem">
                <span class="badge badge-green">${Store.escapeHTML(post.category)}</span>
                <span style="font-size:0.8rem;color:var(--muted)">Đăng bởi ${Store.escapeHTML(post.author)} • ${Store.formatDateTime(post.updatedAt)}</span>
              </div>
              <h3 style="font-size:1.4rem;margin-bottom:0.9rem">${Store.escapeHTML(post.title)}</h3>
              <div style="display:flex;flex-direction:column;gap:0.75rem">
                ${(post.blocks || []).map(b => renderCmsBlockHTML(b, products)).join("")}
              </div>
            </article>
          `).join("")}
        </div>
      `;

      sec.querySelectorAll("[data-block-buy]").forEach(btn => {
        btn.addEventListener("click", () => {
          Store.addToCart(btn.dataset.blockBuy, "Chai 1 lít", 1);
          showToast("Đã thêm sản phẩm từ bài viết CMS vào giỏ hàng!");
          openCartDrawer();
        });
      });
    };

    renderPosts();
    Store.subscribe(renderPosts);
  }

  function renderCmsBlockHTML(b, products) {
    if (b.type === "heading") {
      return `<h4 style="font-size:1.15rem;color:var(--heading);margin:0.35rem 0 0">${Store.escapeHTML(b.text)}</h4>`;
    }
    if (b.type === "paragraph") {
      return `<p style="color:var(--text);line-height:1.7">${Store.escapeHTML(b.text)}</p>`;
    }
    if (b.type === "image") {
      return `
        <figure style="margin:0.4rem 0">
          <img src="${Store.escapeHTML(b.src || "assets/ruou-co-dao.webp")}" alt="${Store.escapeHTML(b.caption || "")}" style="max-height:320px;border-radius:12px;object-fit:cover">
          ${b.caption ? `<figcaption style="font-size:0.82rem;color:var(--muted);margin-top:4px">${Store.escapeHTML(b.caption)}</figcaption>` : ""}
        </figure>
      `;
    }
    if (b.type === "promo") {
      return `
        <div style="padding:1rem 1.15rem;border-radius:12px;background:var(--g50);border-left:4px solid var(--g600)">
          <strong style="color:var(--g800)">${Store.escapeHTML(b.title || "Ưu đãi")}</strong>
          <p style="margin-top:4px;font-size:0.9rem;color:var(--muted)">${Store.escapeHTML(b.text)}</p>
        </div>
      `;
    }
    if (b.type === "product") {
      const prod = (products || Store.getState().products).find(p => p.id === b.productId) || (products || Store.getState().products)[0];
      if (!prod) return "";
      return `
        <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;padding:0.85rem;border:1px solid var(--border);border-radius:12px;background:var(--cream)">
          <img src="${Store.escapeHTML(prod.image)}" alt="${Store.escapeHTML(prod.name)}" style="width:68px;height:68px;border-radius:10px;object-fit:cover">
          <div style="flex:1;min-width:180px">
            <strong>${Store.escapeHTML(prod.name)}</strong>
            <div style="font-size:0.85rem;color:var(--g700);font-weight:800">${Store.formatVND(prod.pricePerLiter)} / lít</div>
          </div>
          <button type="button" class="btn-xs primary" data-block-buy="${prod.id}">🛒 Thêm vào giỏ</button>
        </div>
      `;
    }
    if (b.type === "cta") {
      return `<div><a href="${Store.escapeHTML(b.url || "san-pham.html")}" class="btn btn-sm">${Store.escapeHTML(b.text || "Đặt mua ngay")}</a></div>`;
    }
    return "";
  }
  window.RCDRenderCmsBlock = renderCmsBlockHTML;

  // Intercept legacy orderForm so submitting creates a live demo order + VietQR modal!
  function interceptLegacyOrderForm() {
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
      const priceMap = { "Rượu 30 độ": 20000, "Rượu 40 độ": 25000, "Rượu 50 độ": 30000 };
      const pid = pidMap[productName] || "rcd-30";
      const litersPerUnit = pack === "Can 30 lít" ? 30 : 1;

      const order = Store.createOrder({
        customerName: fd.get("name"),
        phone: fd.get("phone"),
        address: fd.get("address"),
        items: [{
          productId: pid,
          name: productName,
          pack,
          litersPerUnit,
          qty,
          unitPricePerLiter: priceMap[productName] || 20000
        }],
        carrier: "GHN",
        paymentMethod: "vietqr",
        note: fd.get("note")
      });

      showToast(`🎉 Đã tạo đơn #${order.id}! Mời bạn test Webhook VietQR tự động.`);
      openVietQRModal(order.id);
    }, true);
  }

  // Initialize after main.js DOMContentLoaded
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      mountStorefrontChrome();
      enhanceHomePage();
      enhanceProductsPage();
      enhanceGuidePage();
      interceptLegacyOrderForm();
      Store.subscribe(syncHeaderBadges);
    }, 0);
  });
})(window, document);

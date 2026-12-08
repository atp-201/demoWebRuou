/* ==========================================================================
   RƯỢU CÔ ĐÀO – CUSTOMER ACCOUNT PORTAL (js/account-page.js)
   ========================================================================== */
(function (window, document) {
  "use strict";

  const Store = window.RCDStore;
  let activeTab = "orders";

  function renderAccountPage() {
    const root = document.getElementById("accountPortalRoot");
    if (!root || !Store) return;

    const cust = Store.getCurrentCustomer();
    const state = Store.getState();

    if (!cust) {
      root.innerHTML = `
        <div class="panel-card" style="max-width:560px;margin:0 auto;text-align:center;padding:2.2rem 1.5rem">
          <div style="font-size:2.8rem;margin-bottom:0.5rem">👤</div>
          <h2>Bạn chưa đăng nhập tài khoản thành viên</h2>
          <p class="muted" style="margin:0.6rem 0 1.25rem">Đăng nhập hoặc tạo tài khoản mới (tặng ngay 100 điểm thưởng + voucher 20.000đ) để trải nghiệm đầy đủ tính năng tích điểm &amp; lịch sử đơn hàng.</p>
          <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:1.25rem">
            <button type="button" id="accOpenLogin" class="btn">Đăng nhập</button>
            <button type="button" id="accOpenReg" class="btn btn-outline">Tạo tài khoản mới (+100⭐)</button>
          </div>
          <div style="font-size:0.82rem;color:var(--muted);margin-bottom:0.5rem">Hoặc chọn nhanh 1 tài khoản mẫu:</div>
          <div class="demo-switch-row" style="justify-content:center">
            ${state.customers.slice(0, 3).map(c => {
              const t = Store.getTier(c.points).current;
              return `<button type="button" class="chip-btn" data-sw-cust="${c.id}">${t.icon} ${Store.escapeHTML(c.name.split(" (")[0])} (${c.points}⭐)</button>`;
            }).join("")}
          </div>
        </div>
      `;
      document.getElementById("accOpenLogin")?.addEventListener("click", () => window.RCDUI.openAuthModal("login"));
      document.getElementById("accOpenReg")?.addEventListener("click", () => window.RCDUI.openAuthModal("register"));
      root.querySelectorAll("[data-sw-cust]").forEach(b => b.addEventListener("click", () => {
        Store.switchDemoCustomer(b.dataset.swCust);
      }));
      return;
    }

    const { current: tier, next: nextTier } = Store.getTier(cust.points);
    const pct = nextTier ? Math.min(100, Math.round((cust.points / nextTier.minPoints) * 100)) : 100;
    const myOrders = state.orders.filter(o => o.customerId === cust.id || o.phone.replace(/\s+/g, "") === cust.phone.replace(/\s+/g, ""));

    root.innerHTML = `
      <div class="account-grid">
        <aside style="display:flex;flex-direction:column;gap:1rem">
          <div class="member-card">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span style="font-size:0.75rem;letter-spacing:1.5px;text-transform:uppercase;opacity:0.85">THẺ THÀNH VIÊN RƯỢU CÔ ĐÀO</span>
              <span style="font-size:1.35rem">${tier.icon}</span>
            </div>
            <h2 style="margin:0.4rem 0 0.15rem;font-size:1.35rem">${Store.escapeHTML(cust.name)}</h2>
            <div style="font-size:0.84rem;opacity:0.9">${Store.escapeHTML(cust.phone)} • ${Store.escapeHTML(cust.email)}</div>

            <div style="margin-top:1rem;padding-top:0.85rem;border-top:1px solid rgba(255,255,255,0.2)">
              <div style="display:flex;justify-content:space-between;align-items:baseline">
                <span style="font-size:0.82rem;opacity:0.9">Hạng: <strong>${tier.name}</strong></span>
                <span style="font-size:1.45rem;font-weight:900;color:#fde047">⭐ ${cust.points.toLocaleString("vi-VN")} điểm</span>
              </div>
              <div class="tier-bar-bg"><div class="tier-bar-fill" style="width:${pct}%"></div></div>
              <div style="font-size:0.76rem;opacity:0.85">
                ${nextTier ? `Còn <strong>${nextTier.minPoints - cust.points} điểm</strong> để lên ${nextTier.name}` : "Bạn đã đạt hạng cao nhất (Ưu đãi đại lý 10%)!"}
              </div>
            </div>

            <div style="display:flex;justify-content:space-between;margin-top:0.9rem;font-size:0.82rem;opacity:0.92">
              <span>Tổng chi tiêu: <strong>${Store.formatVND(cust.totalSpent || 0)}</strong></span>
              <span>Đơn hàng: <strong>${myOrders.length}</strong></span>
            </div>
          </div>

          <div class="panel-card" style="margin-bottom:0">
            <div style="font-weight:800;font-size:0.86rem;margin-bottom:0.5rem">⚡ Chuyển nhanh tài khoản Demo</div>
            <div class="demo-switch-row">
              ${state.customers.slice(0, 4).map(c => `
                <button type="button" class="chip-btn ${c.id === cust.id ? "active" : ""}" data-sw-cust="${c.id}">
                  ${Store.getTier(c.points).current.icon} ${Store.escapeHTML(c.name.split(" (")[0])}
                </button>
              `).join("")}
            </div>
            <div style="display:flex;gap:8px;margin-top:0.9rem">
              <button type="button" id="accNewRegBtn" class="btn-xs primary" style="flex:1;justify-content:center">+ Tạo TK mới</button>
              <button type="button" id="accLogoutBtn" class="btn-xs danger">Đăng xuất</button>
            </div>
          </div>
        </aside>

        <div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:1rem">
            <button type="button" class="chip-btn ${activeTab === "orders" ? "active" : ""}" data-acc-tab="orders">📦 Lịch sử đơn hàng (${myOrders.length})</button>
            <button type="button" class="chip-btn ${activeTab === "points" ? "active" : ""}" data-acc-tab="points">⭐ Tích điểm &amp; Đổi Voucher</button>
            <button type="button" class="chip-btn ${activeTab === "reviews" ? "active" : ""}" data-acc-tab="reviews">📸 Đánh giá &amp; Tải ảnh/video</button>
          </div>

          <div id="accTabContent"></div>
        </div>
      </div>
    `;

    root.querySelectorAll("[data-sw-cust]").forEach(b => b.addEventListener("click", () => {
      Store.switchDemoCustomer(b.dataset.swCust);
    }));
    document.getElementById("accNewRegBtn")?.addEventListener("click", () => window.RCDUI.openAuthModal("register"));
    document.getElementById("accLogoutBtn")?.addEventListener("click", () => {
      Store.logoutCustomer();
      window.RCDUI.showToast("Đã đăng xuất tài khoản.");
    });
    root.querySelectorAll("[data-acc-tab]").forEach(b => b.addEventListener("click", () => {
      activeTab = b.dataset.accTab;
      renderAccountPage();
    }));

    const content = document.getElementById("accTabContent");
    if (activeTab === "orders") renderOrdersTab(content, myOrders);
    else if (activeTab === "points") renderPointsTab(content, cust);
    else renderReviewsTab(content, cust, state.reviews);
  }

  function shippingBadge(status) {
    const map = {
      awaiting_push: `<span class="badge badge-gray">⏳ Chờ đẩy vận đơn</span>`,
      pushed: `<span class="badge badge-blue">📦 Đã tạo vận đơn</span>`,
      in_transit: `<span class="badge badge-amber">🚚 Đang vận chuyển</span>`,
      delivered: `<span class="badge badge-green">✅ Giao thành công</span>`
    };
    return map[status] || map.awaiting_push;
  }

  function renderOrdersTab(container, orders) {
    if (orders.length === 0) {
      container.innerHTML = `<div class="panel-card" style="text-align:center;padding:2rem">Bạn chưa có đơn hàng nào. <a href="san-pham.html" style="color:var(--g700);font-weight:700">Đặt đơn ngay →</a></div>`;
      return;
    }

    container.innerHTML = orders.map(o => `
      <div class="panel-card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-bottom:0.75rem;border-bottom:1px solid var(--border);margin-bottom:0.75rem">
          <div>
            <strong>Đơn hàng #${o.id}</strong>
            <span style="font-size:0.8rem;color:var(--muted);margin-left:8px">${Store.formatDateTime(o.createdAt)}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${o.paymentStatus === "paid"
              ? `<span class="badge badge-green">💳 Đã thanh toán</span>`
              : `<span class="badge badge-amber">⏳ Chờ CK VietQR</span>`}
            ${shippingBadge(o.shippingStatus)}
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:4px;font-size:0.9rem;margin-bottom:0.75rem">
          ${o.items.map(it => `
            <div style="display:flex;justify-content:space-between;gap:8px">
              <span>• <strong>${Store.escapeHTML(it.name)}</strong> (${Store.escapeHTML(it.pack)} × ${it.qty})</span>
              <strong>${Store.formatVND(it.total)}</strong>
            </div>
          `).join("")}
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding-top:0.65rem;border-top:1px dashed var(--border);font-size:0.85rem">
          <div>
            <span>Vận chuyển: <strong>${o.carrier}</strong> ${o.trackingCode ? `(Mã: <code>${o.trackingCode}</code>)` : "(chưa đẩy)"}</span>
            ${o.invoiceNumber ? ` • <span>Hóa đơn VAT: <strong>1C26TCD-${o.invoiceNumber}</strong></span>` : ""}
          </div>
          <div style="font-size:1.05rem">Tổng: <strong style="color:var(--g700)">${Store.formatVND(o.total)}</strong></div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:0.85rem">
          ${o.paymentStatus !== "paid" ? `<button type="button" class="btn-xs primary" data-pay-order="${o.id}">⚡ Quét VietQR &amp; Test Webhook</button>` : ""}
          <button type="button" class="btn-xs" data-inv-order="${o.id}">🧾 Xem &amp; In Hóa đơn điện tử</button>
          <button type="button" class="btn-xs" data-rebuy-order="${o.id}">🔄 Mua lại đơn này</button>
        </div>
      </div>
    `).join("");

    container.querySelectorAll("[data-pay-order]").forEach(b => b.addEventListener("click", () => window.RCDUI.openVietQRModal(b.dataset.payOrder)));
    container.querySelectorAll("[data-inv-order]").forEach(b => b.addEventListener("click", () => window.RCDUI.openInvoiceModal(b.dataset.invOrder)));
    container.querySelectorAll("[data-rebuy-order]").forEach(b => b.addEventListener("click", () => {
      const ord = Store.getState().orders.find(x => x.id === b.dataset.rebuyOrder);
      if (!ord) return;
      ord.items.forEach(it => Store.addToCart(it.productId, it.pack, it.qty));
      window.RCDUI.showToast("Đã thêm lại các sản phẩm vào giỏ hàng!");
      window.RCDUI.openCartDrawer();
    }));
  }

  function renderPointsTab(container, cust) {
    const vouchers = cust.vouchers || [];
    const logs = cust.pointsLog || [];

    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head"><h3>🎁 Đổi điểm thành viên lấy Voucher giảm giá</h3><span class="badge badge-green">Đang có: ⭐ ${cust.points} điểm</span></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0.85rem">
          <div style="border:1px solid var(--border);border-radius:12px;padding:0.9rem;background:var(--cream)">
            <div style="font-weight:800;font-size:1.05rem;color:var(--g700)">Giảm 50.000đ</div>
            <div class="small muted" style="margin:4px 0 0.7rem">Áp dụng cho mọi đơn hàng rượu 30°, 40°, 50°</div>
            <button type="button" class="btn-xs primary" data-redeem="50|50000|Voucher giảm 50.000đ">Đổi bằng 50 điểm</button>
          </div>
          <div style="border:1px solid var(--border);border-radius:12px;padding:0.9rem;background:var(--cream)">
            <div style="font-weight:800;font-size:1.05rem;color:var(--g700)">Giảm 120.000đ</div>
            <div class="small muted" style="margin:4px 0 0.7rem">Tiết kiệm hơn 20% khi đổi gói lớn</div>
            <button type="button" class="btn-xs primary" data-redeem="100|120000|Voucher giảm 120.000đ">Đổi bằng 100 điểm</button>
          </div>
          <div style="border:1px solid var(--border);border-radius:12px;padding:0.9rem;background:var(--cream)">
            <div style="font-weight:800;font-size:1.05rem;color:var(--g700)">Giảm 300.000đ</div>
            <div class="small muted" style="margin:4px 0 0.7rem">Ưu đãi đặc biệt cho đơn Can 30 lít</div>
            <button type="button" class="btn-xs primary" data-redeem="240|300000|Voucher Can 30L giảm 300.000đ">Đổi bằng 240 điểm</button>
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>🎟️ Ví Voucher của bạn (${vouchers.length})</h3></div>
        ${vouchers.length === 0 ? `<p class="muted small">Chưa có voucher nào. Hãy đổi điểm ở trên!</p>` : `
          <div style="display:flex;flex-wrap:wrap;gap:0.75rem">
            ${vouchers.map(v => `
              <div style="border:1.5px dashed var(--g400);border-radius:10px;padding:0.7rem 1rem;background:var(--g50);opacity:${v.used ? 0.5 : 1}">
                <strong style="color:var(--g800)">${v.code}</strong> — ${Store.escapeHTML(v.label)}
                <div style="font-size:0.76rem;color:var(--muted)">${v.used ? "Đã sử dụng" : "Sẵn sàng dùng tại bước Thanh toán"}</div>
              </div>
            `).join("")}
          </div>
        `}
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>📜 Lịch sử tích &amp; tiêu điểm</h3></div>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead><tr><th>Thời gian</th><th>Biến động</th><th>Nội dung</th></tr></thead>
            <tbody>
              ${logs.map(l => `
                <tr>
                  <td>${Store.formatDateTime(l.date)}</td>
                  <td><strong style="color:${l.change >= 0 ? "#16a34a" : "#dc2626"}">${l.change >= 0 ? "+" : ""}${l.change} ⭐</strong></td>
                  <td>${Store.escapeHTML(l.note)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-redeem]").forEach(btn => {
      btn.addEventListener("click", () => {
        const [pts, val, label] = btn.dataset.redeem.split("|");
        const res = Store.redeemVoucher(Number(pts), Number(val), label);
        if (!res.ok) {
          window.RCDUI.showToast(res.message, "err");
          return;
        }
        window.RCDUI.showToast(`🎉 Đổi thành công voucher ${res.code}! Dùng ngay ở bước Thanh toán.`);
      });
    });
  }

  function renderReviewsTab(container, cust, reviews) {
    container.innerHTML = `
      <div class="panel-card">
        <div class="panel-head"><h3>📸 Gửi đánh giá kèm Ảnh / Video (Đồng bộ lên Cloud Media Server)</h3></div>
        <form id="accReviewForm" style="display:flex;flex-direction:column;gap:0.75rem">
          <div class="form-row">
            <div class="form-group">
              <label>Sản phẩm đã mua</label>
              <select class="form-control" name="productName">
                <option>Rượu Cô Đào 30°</option>
                <option>Rượu Cô Đào 40°</option>
                <option selected>Rượu Cô Đào 50°</option>
              </select>
            </div>
            <div class="form-group">
              <label>Đánh giá</label>
              <select class="form-control" name="rating">
                <option value="5">⭐⭐⭐⭐⭐ (5/5 - Rất hài lòng)</option>
                <option value="4">⭐⭐⭐⭐ (4/5 - Tốt)</option>
                <option value="3">⭐⭐⭐ (3/5 - Bình thường)</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label>Nhận xét của bạn *</label>
            <textarea class="form-control" name="comment" rows="2" placeholder="Chia sẻ cảm nhận về hương vị, đóng gói..." required></textarea>
          </div>
          <div class="form-group">
            <label>Đính kèm Ảnh hoặc Video thật từ máy (lưu vào Media Server trong Admin)</label>
            <input class="form-control" type="file" id="accReviewFile" accept="image/*,video/*">
          </div>
          <button type="submit" class="btn btn-sm" style="align-self:flex-start">Gửi đánh giá &amp; Tải lên Server</button>
        </form>
      </div>

      <div class="panel-card">
        <div class="panel-head"><h3>💬 Đánh giá gần đây (${reviews.length})</h3></div>
        <div style="display:flex;flex-direction:column;gap:0.85rem">
          ${reviews.map(r => `
            <div style="border:1px solid var(--border);border-radius:12px;padding:0.9rem;background:var(--cream)">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
                <strong>${Store.escapeHTML(r.customerName)}</strong>
                <span style="color:#ca8a04">${"⭐".repeat(r.rating)}</span>
              </div>
              <div style="font-size:0.78rem;color:var(--muted);margin-bottom:6px">${Store.escapeHTML(r.productName)} • ${Store.formatDateTime(r.createdAt)}</div>
              <p style="font-size:0.9rem;margin-bottom:0.5rem">${Store.escapeHTML(r.comment)}</p>
              ${r.mediaUrl ? (r.mediaType === "video"
                ? `<video src="${r.mediaUrl}" controls style="max-height:190px;border-radius:10px"></video>`
                : `<img src="${r.mediaUrl}" alt="Ảnh đánh giá" style="max-height:160px;border-radius:10px;object-fit:cover">`) : ""}
            </div>
          `).join("")}
        </div>
      </div>
    `;

    document.getElementById("accReviewForm")?.addEventListener("submit", e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const fileInput = document.getElementById("accReviewFile");
      const file = fileInput?.files?.[0];

      const finish = (mediaUrl, mediaType) => {
        Store.addReview({
          customerName: cust.name,
          productName: fd.get("productName"),
          rating: fd.get("rating"),
          comment: fd.get("comment"),
          mediaUrl,
          mediaType
        });
        window.RCDUI.showToast("🎉 Đã đăng đánh giá & đồng bộ tệp lên Media Server!");
      };

      if (!file) {
        finish("", "image");
        return;
      }

      const isVideo = file.type.startsWith("video/");
      if (isVideo) {
        const objUrl = URL.createObjectURL(file);
        Store.addMediaItem({
          name: file.name,
          type: "video",
          mime: file.type,
          sizeKB: Math.max(1, Math.round(file.size / 1024)),
          dimensions: "HD Video",
          url: objUrl,
          uploader: `${cust.name} (Khách hàng)`,
          tag: "Video review khách"
        });
        finish(objUrl, "video");
      } else {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = String(reader.result || "");
          Store.addMediaItem({
            name: file.name,
            type: "image",
            mime: file.type,
            sizeKB: Math.max(1, Math.round(file.size / 1024)),
            dimensions: "Ảnh review",
            url: dataUrl.length < 350000 ? dataUrl : URL.createObjectURL(file),
            uploader: `${cust.name} (Khách hàng)`,
            tag: "Ảnh review khách"
          });
          finish(dataUrl.length < 350000 ? dataUrl : URL.createObjectURL(file), "image");
        };
        reader.readAsDataURL(file);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      renderAccountPage();
      Store.subscribe(renderAccountPage);
    }, 10);
  });
})(window, document);

/* ==========================================================================
   RƯỢU CÔ ĐÀO – HỆ THỐNG QUẢN LÝ GỌN NHẸ CHO 2 VỢ CHỒNG (js/demo-store.js)
   - Chỉ 2 tài khoản chủ shop: Chồng & Vợ (khóa bảo mật + che thông tin khách)
   - Đơn hàng, kiểm tra thanh toán VietQR, lịch sử 2025–2026 thống kê Tháng/Quý/Năm
   - Đẩy đơn tự động sang GHN / GHTK / Viettel Post & in phiếu dán thùng A6
   ========================================================================== */
(function (window) {
  "use strict";

  const STORAGE_KEY = "rcd_admin2_v3";

  const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  function generateSecureOrderId() {
    const pick = (n) => {
      let s = "";
      for (let i = 0; i < n; i++) s += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      return s;
    };
    return `RCD-${pick(4)}-${pick(4)}`;
  }

  const OWNERS = {
    admin1: {
      id: "admin1",
      username: "admin1",
      pin: "1234",
      name: "Admin 1",
      roleLabel: "Quản trị viên • Đồng quản lý",
      avatar: "👤"
    },
    admin2: {
      id: "admin2",
      username: "admin2",
      pin: "1234",
      name: "Admin 2",
      roleLabel: "Quản trị viên • Đồng quản lý",
      avatar: "👤"
    }
  };

  const PRODUCTS = [
    {
      id: "rcd-30",
      name: "Rượu Cô Đào 30°",
      degree: 30,
      pricePerLiter: 20000,
      image: "assets/ruou-co-dao-30-do.webp"
    },
    {
      id: "rcd-40",
      name: "Rượu Cô Đào 40°",
      degree: 40,
      pricePerLiter: 25000,
      image: "assets/ruou-co-dao-40-do.webp"
    },
    {
      id: "rcd-50",
      name: "Rượu Cô Đào 50°",
      degree: 50,
      pricePerLiter: 30000,
      image: "assets/ruou-co-dao-50-do.webp"
    }
  ];

  const CARRIERS = {
    GHN: {
      code: "GHN",
      name: "Giao Hàng Nhanh (GHN)",
      short: "GHN",
      color: "#f26522",
      baseFee: 24000,
      perKg: 4500,
      eta: "1–2 ngày",
      prefix: "GHN-BL5"
    },
    GHTK: {
      code: "GHTK",
      name: "Giao Hàng Tiết Kiệm (GHTK)",
      short: "GHTK",
      color: "#00904a",
      baseFee: 22000,
      perKg: 4000,
      eta: "2–3 ngày",
      prefix: "S2198.LD"
    },
    VTP: {
      code: "VTP",
      name: "Viettel Post",
      short: "Viettel Post",
      color: "#ee0033",
      baseFee: 25000,
      perKg: 4200,
      eta: "2–3 ngày",
      prefix: "VTP26"
    }
  };

  function calcShippingFee(carrierCode, totalLiters) {
    const c = CARRIERS[carrierCode] || CARRIERS.GHN;
    const weightKg = Math.max(1, Math.ceil((totalLiters || 1) * 1.1));
    if (weightKg >= 30) {
      return Math.round(c.baseFee + 12 * c.perKg + (weightKg - 12) * 1800);
    }
    return Math.round(c.baseFee + Math.max(0, weightKg - 1) * c.perKg);
  }

  function makeDate(year, month, day, hour = 10, min = 15) {
    return new Date(year, month - 1, day, hour, min, 0).getTime();
  }

  function buildSeedOrders() {
    // Realistic family-business orders across 2025 & 2026 so Monthly / Quarterly / Yearly charts are meaningful!
    const raw = [
      // --- Tháng 12/2026 (mã đơn ngẫu nhiên chống đoán mò tuần tự) ---
      { id: "RCD-7K9M-2P4X", y: 2026, m: 12, d: 14, h: 9, cust: "Nguyễn Minh Tuấn", phone: "0918456789", addr: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng", pid: "rcd-50", pack: "Chai 1 lít", qty: 10, pay: "vietqr", paid: false, carrier: "GHN", track: "", ship: "awaiting_push", note: "Giao giờ hành chính, đóng thùng xốp kỹ" },
      { id: "RCD-4H8T-9W3N", y: 2026, m: 12, d: 13, h: 15, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-50", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "VTP", track: "", ship: "awaiting_push", note: "Khách sỉ quen, hẹn lấy buổi sáng" },
      { id: "RCD-6C2V-5R8Q", y: 2026, m: 12, d: 11, h: 11, cust: "Phạm Quốc Bảo", phone: "0909341228", addr: "22 Lê Hồng Phong, Quận 5, TP. Hồ Chí Minh", pid: "rcd-40", pack: "Chai 1 lít", qty: 15, pay: "cod", paid: false, carrier: "GHTK", track: "S2198.LD.49102", ship: "in_transit", note: "Gọi trước 15 phút khi giao" },
      { id: "RCD-9M3P-4B7K", y: 2026, m: 12, d: 6, h: 16, cust: "Lê Hoàng Nam", phone: "0903777119", addr: "Thôn 3, Xã Bảo Lâm 5, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 1, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-772910", ship: "delivered", note: "" },
      { id: "RCD-2N5F-8D6J", y: 2026, m: 12, d: 2, h: 10, cust: "Võ Thị Kim Oanh", phone: "0934618205", addr: "78 Hùng Vương, Di Linh, Lâm Đồng", pid: "rcd-50", pack: "Chai 1 lít", qty: 12, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.44811", ship: "delivered", note: "Ngâm chuối hột đón Tết" },

      // --- Các tháng khác trong năm 2026 (Q1, Q2, Q3, Q4) ---
      { id: "RCD26112401", y: 2026, m: 11, d: 24, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-40", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "VTP", track: "VTP26881011", ship: "delivered" },
      { id: "RCD26111002", y: 2026, m: 11, d: 10, cust: "Đặng Văn Hùng", phone: "0975114982", addr: "19 Phạm Văn Đồng, TP. Thủ Đức, TP.HCM", pid: "rcd-50", pack: "Can 30 lít", qty: 1, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-691204", ship: "delivered" },
      { id: "RCD26101901", y: 2026, m: 10, d: 19, cust: "Nguyễn Minh Tuấn", phone: "0918456789", addr: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-650112", ship: "delivered" },
      { id: "RCD26100502", y: 2026, m: 10, d: 5, cust: "Bùi Thanh Sơn", phone: "0962889410", addr: "302 Quốc lộ 20, Đức Trọng, Lâm Đồng", pid: "rcd-50", pack: "Chai 1 lít", qty: 20, pay: "cod", paid: true, carrier: "GHTK", track: "S2198.LD.39821", ship: "delivered" },

      { id: "RCD26092101", y: 2026, m: 9, d: 21, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 3, pay: "vietqr", paid: true, carrier: "VTP", track: "VTP26771001", ship: "delivered" },
      { id: "RCD26081401", y: 2026, m: 8, d: 14, cust: "Hoàng Thị Lan", phone: "0938552719", addr: "14 Nguyễn Huệ, TP. Biên Hòa, Đồng Nai", pid: "rcd-50", pack: "Can 30 lít", qty: 1, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-582019", ship: "delivered" },
      { id: "RCD26080302", y: 2026, m: 8, d: 3, cust: "Phạm Quốc Bảo", phone: "0909341228", addr: "22 Lê Hồng Phong, Quận 5, TP. Hồ Chí Minh", pid: "rcd-40", pack: "Can 30 lít", qty: 1, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.32104", ship: "delivered" },
      { id: "RCD26071801", y: 2026, m: 7, d: 18, cust: "Lê Hoàng Nam", phone: "0903777119", addr: "Thôn 3, Xã Bảo Lâm 5, Lâm Đồng", pid: "rcd-40", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-540982", ship: "delivered" },

      { id: "RCD26062201", y: 2026, m: 6, d: 22, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-50", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "VTP", track: "VTP26641209", ship: "delivered" },
      { id: "RCD26051601", y: 2026, m: 5, d: 16, cust: "Nguyễn Minh Tuấn", phone: "0918456789", addr: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-491022", ship: "delivered" },
      { id: "RCD26041101", y: 2026, m: 4, d: 11, cust: "Đặng Văn Hùng", phone: "0975114982", addr: "19 Phạm Văn Đồng, TP. Thủ Đức, TP.HCM", pid: "rcd-50", pack: "Chai 1 lít", qty: 25, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.24198", ship: "delivered" },

      { id: "RCD26032001", y: 2026, m: 3, d: 20, cust: "Bùi Thanh Sơn", phone: "0962889410", addr: "302 Quốc lộ 20, Đức Trọng, Lâm Đồng", pid: "rcd-40", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-391820", ship: "delivered" },
      { id: "RCD26020801", y: 2026, m: 2, d: 8, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-50", pack: "Can 30 lít", qty: 3, pay: "vietqr", paid: true, carrier: "VTP", track: "VTP26218944", ship: "delivered" },
      { id: "RCD26012201", y: 2026, m: 1, d: 22, cust: "Võ Thị Kim Oanh", phone: "0934618205", addr: "78 Hùng Vương, Di Linh, Lâm Đồng", pid: "rcd-50", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.11209", ship: "delivered" },
      { id: "RCD26011002", y: 2026, m: 1, d: 10, cust: "Nguyễn Minh Tuấn", phone: "0918456789", addr: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 3, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-102911", ship: "delivered" },

      // --- Năm 2025 (để so sánh tăng trưởng theo Năm & Quý) ---
      { id: "RCD25121801", y: 2025, m: 12, d: 18, cust: "Trần Thu Hà (Quán Ăn Phố Núi)", phone: "0987222888", addr: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng", pid: "rcd-50", pack: "Can 30 lít", qty: 3, pay: "vietqr", paid: true, carrier: "VTP", track: "VTP25991822", ship: "delivered" },
      { id: "RCD25101501", y: 2025, m: 10, d: 15, cust: "Nguyễn Minh Tuấn", phone: "0918456789", addr: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng", pid: "rcd-40", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHN", track: "GHN-BL5-918221", ship: "delivered" },
      { id: "RCD25081201", y: 2025, m: 8, d: 12, cust: "Phạm Quốc Bảo", phone: "0909341228", addr: "22 Lê Hồng Phong, Quận 5, TP. Hồ Chí Minh", pid: "rcd-50", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.88102", ship: "delivered" },
      { id: "RCD25052001", y: 2025, m: 5, d: 20, cust: "Lê Hoàng Nam", phone: "0903777119", addr: "Thôn 3, Xã Bảo Lâm 5, Lâm Đồng", pid: "rcd-30", pack: "Can 30 lít", qty: 2, pay: "cod", paid: true, carrier: "GHN", track: "GHN-BL5-740112", ship: "delivered" },
      { id: "RCD25021401", y: 2025, m: 2, d: 14, cust: "Hoàng Thị Lan", phone: "0938552719", addr: "14 Nguyễn Huệ, TP. Biên Hòa, Đồng Nai", pid: "rcd-50", pack: "Can 30 lít", qty: 2, pay: "vietqr", paid: true, carrier: "GHTK", track: "S2198.LD.60121", ship: "delivered" }
    ];

    return raw.map(r => {
      const prod = PRODUCTS.find(p => p.id === r.pid) || PRODUCTS[0];
      const litersPerUnit = r.pack === "Can 30 lít" ? 30 : 1;
      const totalLiters = r.qty * litersPerUnit;
      const subtotal = totalLiters * prod.pricePerLiter;
      const shippingFee = calcShippingFee(r.carrier, totalLiters);
      const ts = makeDate(r.y, r.m, r.d, r.h || 10, 20);
      return {
        id: r.id,
        customerName: r.cust,
        phone: r.phone,
        address: r.addr,
        items: [{
          productId: prod.id,
          name: prod.name,
          degree: prod.degree,
          pack: r.pack,
          litersPerUnit,
          qty: r.qty,
          unitPricePerLiter: prod.pricePerLiter,
          total: subtotal
        }],
        totalLiters,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        paymentMethod: r.pay,
        paymentStatus: r.paid ? "paid" : "pending",
        paidAt: r.paid ? ts + 1800000 : null,
        transferCode: r.id,
        carrier: r.carrier,
        trackingCode: r.track,
        shippingStatus: r.ship,
        createdAt: ts,
        note: r.note || ""
      };
    });
  }

  function getDefaultState() {
    return {
      version: 2,
      loggedInOwnerId: null, // null = đang khóa màn hình bảo mật!
      privacyMasked: true,   // Mặc định CHE SĐT & địa chỉ chống nhìn trộm
      defaultCarrier: "GHN",
      pickupAddress: "Cơ sở Rượu Cô Đào, Xã Bảo Lâm 5, tỉnh Lâm Đồng (0395 193 922)",
      carrierConnected: { GHN: true, GHTK: true, VTP: true },
      cart: [
        {
          productId: "rcd-50",
          name: "Rượu Cô Đào 50°",
          degree: 50,
          pack: "Chai 1 lít",
          litersPerUnit: 1,
          unitPricePerLiter: 30000,
          qty: 2,
          image: "assets/ruou-co-dao-50-do.webp"
        }
      ],
      orders: buildSeedOrders(),
      customerNotes: {
        "0987222888": "Khách sỉ quán ăn Đà Lạt, hay lấy Can 30L 50° đều mỗi tháng.",
        "0918456789": "Khách quen ở Bảo Lộc, thích đóng thùng xốp kỹ."
      },
      accessLogs: [
        { time: makeDate(2026, 12, 14, 8, 45), actor: "Admin 2", action: "Đăng nhập kiểm tra đơn buổi sáng" },
        { time: makeDate(2026, 12, 13, 19, 10), actor: "Admin 1", action: "Xác nhận chuyển khoản VietQR đơn #RCD-4H8T-9W3N" },
        { time: makeDate(2026, 12, 11, 14, 22), actor: "Admin 1", action: "Đẩy đơn #RCD-6C2V-5R8Q sang GHTK (S2198.LD.49102)" }
      ]
    };
  }

  let state = loadState();
  const listeners = new Set();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.orders)) return getDefaultState();
      return parsed;
    } catch (e) {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Storage warning:", e);
    }
    listeners.forEach(fn => {
      try { fn(state); } catch (err) { console.error(err); }
    });
  }

  function escapeHTML(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatVND(amount) {
    return new Intl.NumberFormat("vi-VN").format(Math.round(amount || 0)) + "đ";
  }

  function formatDateTime(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function formatDateShort(ts) {
    if (!ts) return "—";
    const d = new Date(ts);
    const pad = n => String(n).padStart(2, "0");
    return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  }

  function maskPhone(phone) {
    const clean = String(phone || "").replace(/\s+/g, "");
    if (clean.length < 7) return "***";
    return clean.slice(0, 4) + " *** " + clean.slice(-3);
  }

  function maskName(name) {
    const parts = String(name || "").trim().split(/\s+/);
    if (parts.length <= 1) return "***";
    if (parts.length === 2) return parts[0] + " ***";
    return parts[0] + " *** " + parts[parts.length - 1];
  }

  function maskAddress(addr) {
    const parts = String(addr || "").split(",");
    if (parts.length <= 1) return "*** (đã ẩn địa chỉ chi tiết)";
    return "***, " + parts.slice(-2).join(",").trim();
  }

  function getVietQRUrl(amount, content) {
    const cleanInfo = encodeURIComponent(content || "RUOU CO DAO");
    const accName = encodeURIComponent("RUOU CO DAO BAO LAM 5");
    return `https://img.vietqr.io/image/MB-0395193922-compact2.png?amount=${Math.round(amount || 0)}&addInfo=${cleanInfo}&accountName=${accName}`;
  }

  function generateBarcodeSVG(code) {
    const str = String(code || "RCD000000");
    let bars = "";
    let x = 8;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      for (let b = 0; b < 4; b++) {
        const w = ((ch >> b) & 1) ? 3 : 1.5;
        const gap = ((ch >> (b + 2)) & 1) ? 2.5 : 1.5;
        bars += `<rect x="${x.toFixed(1)}" y="4" width="${w}" height="42" fill="#111"/>`;
        x += w + gap;
      }
    }
    const width = Math.max(180, Math.ceil(x + 8));
    return `<svg viewBox="0 0 ${width} 50" width="100%" height="44" xmlns="http://www.w3.org/2000/svg">${bars}</svg>`;
  }

  function generateQRSVG(seedText, size = 120) {
    const str = String(seedText || "RCD");
    const cells = 21;
    let hash = 2166136261;
    for (let i = 0; i < str.length; i++) {
      hash ^= str.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const rects = [];
    const isFinder = (r, c) =>
      (r < 7 && c < 7) || (r < 7 && c >= cells - 7) || (r >= cells - 7 && c < 7);
    const drawFinder = (ox, oy) => {
      rects.push(`<rect x="${ox}" y="${oy}" width="7" height="7" fill="#111"/>`);
      rects.push(`<rect x="${ox + 1}" y="${oy + 1}" width="5" height="5" fill="#fff"/>`);
      rects.push(`<rect x="${ox + 2}" y="${oy + 2}" width="3" height="3" fill="#111"/>`);
    };
    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);
    let s = hash >>> 0;
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if (isFinder(r, c)) continue;
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        if ((s & 7) < 4) rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#111"/>`);
      }
    }
    return `<svg viewBox="-1 -1 ${cells + 2} ${cells + 2}" width="${size}" height="${size}" style="background:#fff;border-radius:6px" xmlns="http://www.w3.org/2000/svg">${rects.join("")}</svg>`;
  }

  function logAccess(action) {
    const owner = OWNERS[state.loggedInOwnerId];
    state.accessLogs = state.accessLogs || [];
    state.accessLogs.unshift({
      time: Date.now(),
      actor: owner ? owner.name : "Hệ thống",
      action
    });
    if (state.accessLogs.length > 30) state.accessLogs.length = 30;
  }

  const RCDStore = {
    OWNERS,
    PRODUCTS,
    CARRIERS,
    escapeHTML,
    formatVND,
    formatDateTime,
    formatDateShort,
    maskPhone,
    maskName,
    maskAddress,
    calcShippingFee,
    getVietQRUrl,
    generateBarcodeSVG,
    generateQRSVG,

    getState() { return state; },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    resetAll() {
      localStorage.removeItem(STORAGE_KEY);
      state = getDefaultState();
      saveState();
      return state;
    },

    // --- 2-OWNER SECURITY AUTH ---
    getLoggedInOwner() {
      return state.loggedInOwnerId ? (OWNERS[state.loggedInOwnerId] || null) : null;
    },

    loginOwner(username, pin) {
      const key = String(username || "").trim().toLowerCase();
      const owner = OWNERS[key];
      if (!owner) return { ok: false, message: "Tài khoản không hợp lệ. Chỉ chấp nhận Admin 1 (admin1) hoặc Admin 2 (admin2)." };
      if (String(pin || "").trim() !== owner.pin) {
        return { ok: false, message: "Mã PIN chưa đúng (mã PIN demo là 1234)." };
      }
      state.loggedInOwnerId = owner.id;
      logAccess("Đăng nhập vào hệ thống quản lý");
      saveState();
      return { ok: true, owner };
    },

    // 2-Factor private order lookup (requires exact Order Code + matching Phone) with rate limiting
    lookupOrderByCodeAndPhone(rawCode, rawPhone) {
      const RATE_KEY = "rcd_lookup_rl";
      const MAX_FAILS = 5;
      const LOCK_MS = 60 * 1000; // 60s demo lock (10 minutes in production server)
      let rl = { fails: 0, lockedUntil: 0 };
      try { rl = JSON.parse(sessionStorage.getItem(RATE_KEY) || "null") || rl; } catch (e) {}

      const now = Date.now();
      if (rl.lockedUntil && now < rl.lockedUntil) {
        const remainSec = Math.ceil((rl.lockedUntil - now) / 1000);
        return { ok: false, locked: true, remainSec };
      }
      if (rl.lockedUntil && now >= rl.lockedUntil) {
        rl = { fails: 0, lockedUntil: 0 };
      }

      const code = String(rawCode || "").trim().toUpperCase().replace(/^#/, "");
      const phone = String(rawPhone || "").replace(/\D/g, "");
      const found = (code.length >= 6 && phone.length >= 9)
        ? state.orders.find(o => o.id.toUpperCase() === code && String(o.phone || "").replace(/\D/g, "") === phone)
        : null;

      if (!found) {
        rl.fails += 1;
        if (rl.fails >= MAX_FAILS) {
          rl.lockedUntil = now + LOCK_MS;
        }
        try { sessionStorage.setItem(RATE_KEY, JSON.stringify(rl)); } catch (e) {}
        return {
          ok: false,
          locked: rl.fails >= MAX_FAILS,
          remainSec: rl.fails >= MAX_FAILS ? Math.ceil(LOCK_MS / 1000) : 0,
          attemptsLeft: Math.max(0, MAX_FAILS - rl.fails)
        };
      }

      // Reset failure counter on match
      try { sessionStorage.removeItem(RATE_KEY); } catch (e) {}
      const carrierInfo = CARRIERS[found.carrier] || CARRIERS.GHN;
      return {
        ok: true,
        order: {
          id: found.id,
          maskedCustomerName: maskName(found.customerName),
          maskedPhone: maskPhone(found.phone),
          maskedAddress: maskAddress(found.address),
          items: found.items.map(it => ({ name: it.name, pack: it.pack, qty: it.qty, total: it.total })),
          totalLiters: found.totalLiters,
          subtotal: found.subtotal,
          shippingFee: found.shippingFee,
          total: found.total,
          paymentMethod: found.paymentMethod,
          paymentStatus: found.paymentStatus,
          paidAt: found.paidAt,
          carrierCode: carrierInfo.code,
          carrierName: carrierInfo.name,
          carrierColor: carrierInfo.color,
          carrierEta: carrierInfo.eta,
          trackingCode: found.trackingCode,
          shippingStatus: found.shippingStatus,
          createdAt: found.createdAt
        }
      };
    },

    logoutOwner() {
      if (state.loggedInOwnerId) logAccess("Khóa màn hình / Đăng xuất");
      state.loggedInOwnerId = null;
      saveState();
    },

    togglePrivacyMask() {
      state.privacyMasked = !state.privacyMasked;
      logAccess(state.privacyMasked ? "Bật chế độ che thông tin khách hàng" : "Mở xem đầy đủ SĐT & địa chỉ khách");
      saveState();
    },

    // --- CART ---
    addToCart(productId, pack = "Chai 1 lít", qty = 1) {
      const prod = PRODUCTS.find(p => p.id === productId) || PRODUCTS[0];
      const litersPerUnit = pack === "Can 30 lít" ? 30 : 1;
      const existing = state.cart.find(it => it.productId === prod.id && it.pack === pack);
      if (existing) existing.qty += qty;
      else {
        state.cart.push({
          productId: prod.id,
          name: prod.name,
          degree: prod.degree,
          pack,
          litersPerUnit,
          unitPricePerLiter: prod.pricePerLiter,
          qty,
          image: prod.image
        });
      }
      saveState();
    },

    updateCartQty(index, delta) {
      const it = state.cart[index];
      if (!it) return;
      it.qty += delta;
      if (it.qty <= 0) state.cart.splice(index, 1);
      saveState();
    },

    removeCartItem(index) {
      state.cart.splice(index, 1);
      saveState();
    },

    clearCart() {
      state.cart = [];
      saveState();
    },

    getCartSummary() {
      let count = 0, totalLiters = 0, subtotal = 0;
      state.cart.forEach(it => {
        count += it.qty;
        const l = it.qty * it.litersPerUnit;
        totalLiters += l;
        subtotal += l * it.unitPricePerLiter;
      });
      return { count, totalLiters, subtotal };
    },

    // --- ORDERS & PAYMENT ---
    createOrder({ customerName, phone, address, items, carrier, paymentMethod, note = "" }) {
      const orderItems = items.map(it => {
        const prod = PRODUCTS.find(p => p.id === it.productId) || PRODUCTS[0];
        const lpu = it.litersPerUnit || (it.pack === "Can 30 lít" ? 30 : 1);
        const total = it.qty * lpu * prod.pricePerLiter;
        return {
          productId: prod.id,
          name: prod.name,
          degree: prod.degree,
          pack: it.pack || "Chai 1 lít",
          litersPerUnit: lpu,
          qty: it.qty,
          unitPricePerLiter: prod.pricePerLiter,
          total
        };
      });
      const totalLiters = orderItems.reduce((s, it) => s + it.qty * it.litersPerUnit, 0);
      const subtotal = orderItems.reduce((s, it) => s + it.total, 0);
      const chosenCarrier = carrier || state.defaultCarrier || "GHN";
      const shippingFee = calcShippingFee(chosenCarrier, totalLiters);
      const orderId = generateSecureOrderId();

      const order = {
        id: orderId,
        customerName: (customerName || "Khách đặt hàng").trim(),
        phone: (phone || "").replace(/\s+/g, "").trim(),
        address: (address || "").trim(),
        items: orderItems,
        totalLiters,
        subtotal,
        shippingFee,
        total: subtotal + shippingFee,
        paymentMethod: paymentMethod || "vietqr",
        paymentStatus: "pending",
        paidAt: null,
        transferCode: orderId,
        carrier: chosenCarrier,
        trackingCode: "",
        shippingStatus: "awaiting_push",
        createdAt: Date.now(),
        note: (note || "").trim()
      };

      state.orders.unshift(order);
      if (state.loggedInOwnerId) logAccess(`Tạo đơn mới #${order.id} (${order.customerName})`);
      saveState();
      return order;
    },

    markOrderPaid(orderId, source = "manual") {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return null;
      order.paymentStatus = "paid";
      order.paidAt = Date.now();
      logAccess(source === "webhook"
        ? `Webhook VietQR tự động xác nhận tiền đơn #${order.id} (+${formatVND(order.total)})`
        : `Xác nhận đã thu tiền đơn #${order.id} (${formatVND(order.total)})`);
      saveState();
      return order;
    },

    toggleOrderPaid(orderId) {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return null;
      if (order.paymentStatus === "paid") {
        order.paymentStatus = "pending";
        order.paidAt = null;
        logAccess(`Đổi đơn #${order.id} về Chưa thanh toán`);
      } else {
        order.paymentStatus = "paid";
        order.paidAt = Date.now();
        logAccess(`Xác nhận đã thanh toán đơn #${order.id}`);
      }
      saveState();
      return order;
    },

    // --- SHIPPING (GHN / GHTK / VIETTEL POST) ---
    pushOrderToCarrier(orderId, carrierCode) {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return { ok: false };
      const c = CARRIERS[carrierCode || order.carrier || state.defaultCarrier] || CARRIERS.GHN;
      order.carrier = c.code;
      order.shippingFee = calcShippingFee(c.code, order.totalLiters);
      order.total = order.subtotal + order.shippingFee;
      order.trackingCode = `${c.prefix}-${Math.floor(100000 + Math.random() * 899999)}`;
      order.shippingStatus = "pushed";
      order.pushedAt = Date.now();
      logAccess(`Đẩy đơn #${order.id} sang ${c.short} — Mã vận đơn: ${order.trackingCode}`);
      saveState();
      return { ok: true, order, carrier: c };
    },

    advanceShippingStatus(orderId) {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return;
      const flow = ["awaiting_push", "pushed", "in_transit", "delivered"];
      const idx = flow.indexOf(order.shippingStatus);
      if (idx >= 0 && idx < flow.length - 1) {
        order.shippingStatus = flow[idx + 1];
        if (order.shippingStatus === "delivered" && order.paymentStatus !== "paid") {
          order.paymentStatus = "paid";
          order.paidAt = Date.now();
        }
        logAccess(`Cập nhật giao hàng đơn #${order.id} → ${order.shippingStatus}`);
        saveState();
      }
    },

    setShippingSettings({ defaultCarrier, pickupAddress }) {
      if (defaultCarrier && CARRIERS[defaultCarrier]) state.defaultCarrier = defaultCarrier;
      if (pickupAddress) state.pickupAddress = pickupAddress.trim();
      logAccess(`Cập nhật hãng vận chuyển mặc định: ${state.defaultCarrier}`);
      saveState();
    },

    // --- CUSTOMERS AGGREGATION ---
    getAggregatedCustomers() {
      const map = new Map();
      state.orders.forEach(o => {
        const key = (o.phone || o.customerName).replace(/\s+/g, "");
        if (!map.has(key)) {
          map.set(key, {
            key,
            name: o.customerName,
            phone: o.phone,
            address: o.address,
            orderCount: 0,
            totalLiters: 0,
            totalSpent: 0,
            unpaidCount: 0,
            lastOrderAt: o.createdAt,
            note: (state.customerNotes && state.customerNotes[key]) || ""
          });
        }
        const entry = map.get(key);
        entry.orderCount += 1;
        entry.totalLiters += o.totalLiters || 0;
        entry.totalSpent += o.subtotal || 0;
        if (o.paymentStatus !== "paid") entry.unpaidCount += 1;
        if (o.createdAt > entry.lastOrderAt) {
          entry.lastOrderAt = o.createdAt;
          entry.address = o.address || entry.address;
        }
      });
      return Array.from(map.values()).sort((a, b) => b.lastOrderAt - a.lastOrderAt);
    },

    saveCustomerNote(phoneKey, note) {
      state.customerNotes = state.customerNotes || {};
      state.customerNotes[phoneKey] = (note || "").trim();
      logAccess(`Cập nhật ghi chú cho khách ${maskPhone(phoneKey)}`);
      saveState();
    }
  };

  // Live cross-tab sync: placing an order in the Customer tab updates the Admin tab immediately
  window.addEventListener("storage", function (e) {
    if (e.key === STORAGE_KEY) {
      state = loadState();
      listeners.forEach(fn => {
        try { fn(state); } catch (err) { console.error(err); }
      });
    }
  });

  window.RCDStore = RCDStore;
})(window);

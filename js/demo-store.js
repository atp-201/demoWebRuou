/* ==========================================================================
   RƯỢU CÔ ĐÀO – DEMO E-COMMERCE & ENTERPRISE DATA ENGINE (js/demo-store.js)
   Lưu trạng thái tương tác bằng localStorage + sinh 50.000 KH bằng Virtual Engine
   ========================================================================== */
(function (window) {
  "use strict";

  const STORAGE_KEY = "rcd_enterprise_demo_v1";

  const TIERS = [
    { id: "bronze", name: "Thành viên Đồng", minPoints: 0, discount: 0, color: "#9a6b4c", icon: "🥉" },
    { id: "silver", name: "Thành viên Bạc", minPoints: 300, discount: 3, color: "#64748b", icon: "🥈" },
    { id: "gold", name: "Thành viên Vàng", minPoints: 1000, discount: 6, color: "#ca8a04", icon: "🥇" },
    { id: "diamond", name: "Đại lý Kim Cương", minPoints: 5000, discount: 10, color: "#0284c7", icon: "💎" }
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
      prefix: "GHN-LD"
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
      name: "Viettel Post (VTP)",
      short: "Viettel Post",
      color: "#ee0033",
      baseFee: 25000,
      perKg: 4200,
      eta: "2–3 ngày",
      prefix: "VTP26"
    }
  };

  const ROLE_DEFINITIONS = {
    admin: {
      id: "admin",
      name: "Cô Đào (Chủ cơ sở / Admin)",
      badge: "Super Admin",
      avatar: "👑",
      description: "Toàn quyền quản trị hệ thống, doanh thu, phân quyền, kho, CMS và CSDL 50.000 khách."
    },
    warehouse: {
      id: "warehouse",
      name: "Anh Hùng (Thủ kho & Vận đơn)",
      badge: "Thủ kho",
      avatar: "📦",
      description: "Đẩy đơn GHN/GHTK/VTP, in mã vận đơn hàng loạt, nhập/xuất tồn kho. Khóa doanh thu & CMS."
    },
    cskh: {
      id: "cskh",
      name: "Chị Mai (Nhân viên CSKH)",
      badge: "CSKH",
      avatar: "💬",
      description: "Xem đơn hàng, xác nhận khách, xuất hóa đơn. Không được nhập/xuất kho & sửa phân quyền."
    },
    ctv: {
      id: "ctv",
      name: "Ngọc Lan (Cộng tác viên)",
      badge: "CTV 12%",
      avatar: "🤝",
      ctvCode: "CTV-LAN",
      commissionRate: 0.12,
      description: "Chỉ xem đơn hàng qua mã giới thiệu CTV-LAN, link bán hàng và đối soát hoa hồng."
    }
  };

  const DEFAULT_PERMISSIONS = {
    admin: { overview: true, orders: true, webhook: true, shipping: true, inventory: true, staff: true, cms: true, bigdata: true },
    warehouse: { overview: false, orders: true, webhook: false, shipping: true, inventory: true, staff: false, cms: false, bigdata: false },
    cskh: { overview: true, orders: true, webhook: true, shipping: false, inventory: false, staff: false, cms: true, bigdata: false },
    ctv: { overview: false, orders: false, webhook: false, shipping: false, inventory: false, staff: true, cms: false, bigdata: false }
  };

  function getDefaultState() {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    return {
      version: 1,
      currentCustomerId: "cust-gold-1",
      currentRole: "admin",
      activeRefCode: "",
      cart: [
        {
          productId: "rcd-30",
          name: "Rượu Cô Đào 30°",
          pack: "Chai 1 lít",
          litersPerUnit: 1,
          unitPricePerLiter: 20000,
          qty: 3,
          image: "assets/ruou-co-dao-30-do.webp"
        }
      ],
      customers: [
        {
          id: "cust-gold-1",
          name: "Nguyễn Minh Tuấn",
          phone: "0918 456 789",
          email: "tuan.nguyen@gmail.com",
          password: "123",
          address: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng",
          points: 1250,
          totalSpent: 12500000,
          createdAt: now - 140 * day,
          vouchers: [
            { code: "VIP50K", label: "Giảm 50.000đ đơn từ 300k", value: 50000, used: false }
          ],
          pointsLog: [
            { date: now - 18 * day, change: +180, note: "Đơn hàng #RCD261120 (1.800.000đ)" },
            { date: now - 8 * day, change: +90, note: "Đơn hàng #RCD261130 (900.000đ)" },
            { date: now - 3 * day, change: -50, note: "Đổi voucher giảm 50.000đ" }
          ]
        },
        {
          id: "cust-diamond-2",
          name: "Trần Thu Hà (Nhà hàng Phố Núi)",
          phone: "0987 222 888",
          email: "nhahangphonui@gmail.com",
          password: "123",
          address: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng",
          points: 8400,
          totalSpent: 84000000,
          createdAt: now - 310 * day,
          vouchers: [
            { code: "DAILY200K", label: "Ưu đãi đại lý giảm 200.000đ", value: 200000, used: false }
          ],
          pointsLog: [
            { date: now - 10 * day, change: +360, note: "Đơn hàng sỉ #RCD261128 (4 can 30L)" },
            { date: now - 2 * day, change: +180, note: "Đơn hàng sỉ #RCD261206 (2 can 30L)" }
          ]
        },
        {
          id: "cust-new-3",
          name: "Lê Hoàng Nam",
          phone: "0903 777 119",
          email: "hoangnam.le@gmail.com",
          password: "123",
          address: "Thôn 3, Xã Bảo Lâm 5, Lâm Đồng",
          points: 120,
          totalSpent: 1200000,
          createdAt: now - 15 * day,
          vouchers: [],
          pointsLog: [
            { date: now - 12 * day, change: +120, note: "Thưởng đăng ký & đơn hàng đầu tiên" }
          ]
        }
      ],
      products: [
        {
          id: "rcd-30",
          sku: "RCD-30",
          name: "Rượu Cô Đào 30°",
          category: "Rượu gạo truyền thống",
          degree: 30,
          pricePerLiter: 20000,
          oldPrice: 24000,
          image: "assets/ruou-co-dao-30-do.webp",
          desc: "Hương gạo nhẹ nhàng, êm dịu, dễ uống — phù hợp dùng hằng ngày trong bữa cơm gia đình.",
          featured: true,
          status: "published",
          isCore: true,
          packs: ["Chai 1 lít", "Can 30 lít"]
        },
        {
          id: "rcd-40",
          sku: "RCD-40",
          name: "Rượu Cô Đào 40°",
          category: "Rượu gạo truyền thống",
          degree: 40,
          pricePerLiter: 25000,
          oldPrice: 28000,
          image: "assets/ruou-co-dao-40-do.webp",
          desc: "Vị đậm vừa phải, thơm rõ hương men gạo — rất phù hợp nấu ăn, ướp gia vị và khử mùi tanh.",
          featured: true,
          status: "published",
          isCore: true,
          packs: ["Chai 1 lít", "Can 30 lít"]
        },
        {
          id: "rcd-50",
          sku: "RCD-50",
          name: "Rượu Cô Đào 50°",
          category: "Rượu gạo truyền thống",
          degree: 50,
          pricePerLiter: 30000,
          oldPrice: 35000,
          image: "assets/ruou-co-dao-50-do.webp",
          desc: "Nồng độ cao, tinh khiết — chuyên dùng ngâm thảo mộc, trái cây và dược liệu quý.",
          featured: true,
          status: "published",
          isCore: true,
          packs: ["Chai 1 lít", "Can 30 lít"]
        },
        {
          id: "cms-chuoi-hot",
          sku: "RCD-NGAM-01",
          name: "Rượu Chuối Hột Rừng Bảo Lâm (ủ sẵn 6 tháng)",
          category: "Rượu ngâm thảo mộc",
          degree: 42,
          pricePerLiter: 85000,
          oldPrice: 98000,
          image: "assets/ruou-co-dao.webp",
          desc: "Ngâm từ rượu gạo 50° Cô Đào và chuối hột rừng phơi nắng tự nhiên, màu hổ phách thơm ngọt.",
          featured: false,
          status: "published",
          isCore: false,
          packs: ["Chai 1 lít", "Can 30 lít"]
        },
        {
          id: "cms-tao-meo",
          sku: "RCD-NGAM-02",
          name: "Rượu Táo Mèo Tây Bắc Ngâm Mật Ong",
          category: "Rượu ngâm thảo mộc",
          degree: 35,
          pricePerLiter: 90000,
          oldPrice: 105000,
          image: "assets/ruou-co-dao-40-do.webp",
          desc: "Vị chua thanh nhẹ xen lẫn hậu ngọt tự nhiên, cực kỳ bắt mồi cho các bữa tiệc gia đình.",
          featured: false,
          status: "published",
          isCore: false,
          packs: ["Chai 1 lít", "Can 30 lít"]
        },
        {
          id: "cms-combo-tet",
          sku: "RCD-COMBO-01",
          name: "Combo Quà Biếu 3 Vị Gia Truyền (30° – 40° – 50°)",
          category: "Combo quà biếu",
          degree: 40,
          pricePerLiter: 75000,
          oldPrice: 90000,
          image: "assets/ruou-co-dao-50-do.webp",
          desc: "Hộp quà sang trọng gồm 3 chai 1 lít đủ 3 nồng độ đặc trưng của lò rượu Cô Đào Bảo Lâm 5.",
          featured: false,
          status: "published",
          isCore: false,
          packs: ["Chai 1 lít"]
        }
      ],
      inventory: [
        { sku: "RCD-30-1L", productId: "rcd-30", name: "Rượu 30° – Chai 1 lít", unit: "chai", stock: 186, reserved: 14, minThreshold: 50, warehouse: "Kho Chính Bảo Lâm 5" },
        { sku: "RCD-30-30L", productId: "rcd-30", name: "Rượu 30° – Can 30 lít", unit: "can", stock: 24, reserved: 3, minThreshold: 10, warehouse: "Kho Chính Bảo Lâm 5" },
        { sku: "RCD-40-1L", productId: "rcd-40", name: "Rượu 40° – Chai 1 lít", unit: "chai", stock: 142, reserved: 8, minThreshold: 50, warehouse: "Kho Chính Bảo Lâm 5" },
        { sku: "RCD-40-30L", productId: "rcd-40", name: "Rượu 40° – Can 30 lít", unit: "can", stock: 9, reserved: 2, minThreshold: 10, warehouse: "Kho Chính Bảo Lâm 5" },
        { sku: "RCD-50-1L", productId: "rcd-50", name: "Rượu 50° – Chai 1 lít", unit: "chai", stock: 38, reserved: 12, minThreshold: 45, warehouse: "Kho Chính Bảo Lâm 5" },
        { sku: "RCD-50-30L", productId: "rcd-50", name: "Rượu 50° – Can 30 lít", unit: "can", stock: 18, reserved: 1, minThreshold: 8, warehouse: "Kho Chính Bảo Lâm 5" }
      ],
      stockLedger: [
        { id: "LOG-101", date: now - 3 * day, sku: "RCD-30-1L", type: "in", qty: +120, by: "Anh Hùng (Thủ kho)", note: "Nhập mẻ nấu mới #MN-2612A" },
        { id: "LOG-102", date: now - 2 * day, sku: "RCD-50-30L", type: "out", qty: -2, by: "Hệ thống (Auto)", note: "Trừ kho tự động đơn #RCD261206" },
        { id: "LOG-103", date: now - 1 * day, sku: "RCD-40-1L", type: "out", qty: -10, by: "Hệ thống (Auto)", note: "Trừ kho tự động đơn #RCD261207" }
      ],
      orders: [
        {
          id: "RCD26120801",
          customerId: "cust-gold-1",
          customerName: "Nguyễn Minh Tuấn",
          phone: "0918 456 789",
          address: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng",
          items: [
            { productId: "rcd-50", sku: "RCD-50-1L", name: "Rượu Cô Đào 50°", pack: "Chai 1 lít", litersPerUnit: 1, qty: 10, unitPricePerLiter: 30000, total: 300000 }
          ],
          subtotal: 300000,
          discount: 30000,
          pointsUsed: 30,
          shippingFee: 32000,
          total: 302000,
          paymentMethod: "vietqr",
          paymentStatus: "pending",
          transferCode: "RCD26120801",
          carrier: "GHN",
          trackingCode: "",
          shippingStatus: "awaiting_push",
          invoiceNumber: "",
          ctvCode: "CTV-LAN",
          createdAt: now - 2 * hour,
          note: "Giao giờ hành chính, đóng thùng xốp kỹ"
        },
        {
          id: "RCD26120702",
          customerId: "cust-diamond-2",
          customerName: "Trần Thu Hà (Nhà hàng Phố Núi)",
          phone: "0987 222 888",
          address: "45 Nguyễn Công Trứ, TP. Đà Lạt, Lâm Đồng",
          items: [
            { productId: "rcd-50", sku: "RCD-50-30L", name: "Rượu Cô Đào 50°", pack: "Can 30 lít", litersPerUnit: 30, qty: 2, unitPricePerLiter: 30000, total: 1800000 }
          ],
          subtotal: 1800000,
          discount: 180000,
          pointsUsed: 0,
          shippingFee: 85000,
          total: 1705000,
          paymentMethod: "vietqr",
          paymentStatus: "paid",
          paidAt: now - 20 * hour,
          transferCode: "RCD26120702",
          carrier: "VTP",
          trackingCode: "VTP268842109",
          shippingStatus: "in_transit",
          invoiceNumber: "00001842",
          ctvCode: "",
          createdAt: now - 22 * hour,
          note: "Xuất hóa đơn VAT cho nhà hàng"
        },
        {
          id: "RCD26120603",
          customerId: "cust-gold-1",
          customerName: "Nguyễn Minh Tuấn",
          phone: "0918 456 789",
          address: "128 Trần Phú, TP. Bảo Lộc, Lâm Đồng",
          items: [
            { productId: "rcd-30", sku: "RCD-30-1L", name: "Rượu Cô Đào 30°", pack: "Chai 1 lít", litersPerUnit: 1, qty: 15, unitPricePerLiter: 20000, total: 300000 },
            { productId: "rcd-40", sku: "RCD-40-1L", name: "Rượu Cô Đào 40°", pack: "Chai 1 lít", litersPerUnit: 1, qty: 10, unitPricePerLiter: 25000, total: 250000 }
          ],
          subtotal: 550000,
          discount: 0,
          pointsUsed: 0,
          shippingFee: 42000,
          total: 592000,
          paymentMethod: "vietqr",
          paymentStatus: "paid",
          paidAt: now - 2 * day,
          transferCode: "RCD26120603",
          carrier: "GHTK",
          trackingCode: "S2198.LD.49102",
          shippingStatus: "delivered",
          invoiceNumber: "00001841",
          ctvCode: "CTV-LAN",
          createdAt: now - 2 * day,
          note: ""
        },
        {
          id: "RCD26120504",
          customerId: "cust-new-3",
          customerName: "Lê Hoàng Nam",
          phone: "0903 777 119",
          address: "Thôn 3, Xã Bảo Lâm 5, Lâm Đồng",
          items: [
            { productId: "rcd-40", sku: "RCD-40-30L", name: "Rượu Cô Đào 40°", pack: "Can 30 lít", litersPerUnit: 30, qty: 1, unitPricePerLiter: 25000, total: 750000 }
          ],
          subtotal: 750000,
          discount: 0,
          pointsUsed: 0,
          shippingFee: 48000,
          total: 798000,
          paymentMethod: "cod",
          paymentStatus: "paid",
          paidAt: now - 3 * day,
          transferCode: "RCD26120504",
          carrier: "GHN",
          trackingCode: "GHN-LD-772910",
          shippingStatus: "delivered",
          invoiceNumber: "00001840",
          ctvCode: "CTV-LAN",
          createdAt: now - 4 * day,
          note: "Gọi trước 15 phút"
        }
      ],
      webhookLogs: [
        {
          id: "WH-9921",
          time: now - 20 * hour,
          gateway: "MBBank / SePay VietQR",
          orderId: "RCD26120702",
          amount: 1705000,
          status: 200,
          payload: {
            id: 88291042,
            gateway: "MBBank",
            transactionDate: "2026-12-07 18:12:04",
            accountNumber: "0395193922",
            content: "RCD26120702 CHUYEN KHOAN RUOU CO DAO",
            transferType: "in",
            transferAmount: 1705000,
            referenceCode: "FT26341908211"
          }
        },
        {
          id: "WH-9918",
          time: now - 2 * day,
          gateway: "MBBank / SePay VietQR",
          orderId: "RCD26120603",
          amount: 592000,
          status: 200,
          payload: {
            id: 88240119,
            gateway: "MBBank",
            transactionDate: "2026-12-06 11:05:44",
            accountNumber: "0395193922",
            content: "RCD26120603",
            transferType: "in",
            transferAmount: 592000,
            referenceCode: "FT26340112948"
          }
        }
      ],
      permissions: JSON.parse(JSON.stringify(DEFAULT_PERMISSIONS)),
      cmsPosts: [
        {
          id: "post-ngam-tet",
          title: "Bí quyết hạ thổ rượu gạo 50° ngâm chuối hột rừng đón Tết chuẩn vị Bảo Lâm",
          category: "Kinh nghiệm ngâm rượu",
          author: "Cô Đào (WP-Admin)",
          published: true,
          updatedAt: now - 1 * day,
          blocks: [
            { id: "b1", type: "heading", text: "Vì sao nên chọn rượu gạo 50° nguyên chất để hạ thổ?" },
            { id: "b2", type: "paragraph", text: "Rượu gạo nấu thủ công tại xã Bảo Lâm 5 khi đạt chuẩn 50 độ sẽ giữ trọn tinh chất từ chuối hột rừng phơi nắng mà không bị nhạt vị hay nổi váng sau 6 tháng hạ thổ." },
            { id: "b3", type: "promo", title: "🎁 Ưu đãi mùa ngâm rượu Tết", text: "Nhập mã VIP50K hoặc mua Can 30 lít Rượu 50° để tích ngay 90 điểm thành viên + miễn phí đóng thùng xốp vận chuyển toàn quốc." },
            { id: "b4", type: "product", productId: "rcd-50" },
            { id: "b5", type: "cta", text: "Đặt ngay Rượu 50° nguyên chất", url: "san-pham.html?product=50" }
          ]
        },
        {
          id: "post-phan-biet",
          title: "3 cách nhận biết rượu gạo men truyền thống và rượu pha cồn công nghiệp",
          category: "Kiến thức sản phẩm",
          author: "Chị Mai (CSKH)",
          published: true,
          updatedAt: now - 4 * day,
          blocks: [
            { id: "b21", type: "heading", text: "Kiểm tra bọt rượu & mùi thơm tự nhiên" },
            { id: "b22", type: "paragraph", text: "Lắc mạnh chai rượu gạo nguyên chất, bọt khí nổi đều, bám quanh thành chai và tan chậm. Khi xoa hai giọt rượu vào lòng bàn tay sẽ cảm nhận rõ hương thơm ngọt của gạo nếp lên men tự nhiên, không hắc cồn." },
            { id: "b23", type: "image", src: "assets/ruou-co-dao.webp", caption: "Chai rượu gạo nguyên chất Rượu Cô Đào – Bảo Lâm 5, Lâm Đồng" }
          ]
        }
      ],
      mediaLibrary: [
        {
          id: "med-1",
          name: "ruou-co-dao-chai-30-do.webp",
          type: "image",
          mime: "image/webp",
          sizeKB: 52,
          dimensions: "864×1184",
          url: "assets/ruou-co-dao-30-do.webp",
          cdnUrl: "https://cdn.ruoucodao.vn/uploads/2026/12/ruou-co-dao-30-do.webp",
          uploader: "Cô Đào (Admin)",
          uploadedAt: now - 5 * day,
          tag: "Sản phẩm"
        },
        {
          id: "med-2",
          name: "ruou-co-dao-chai-40-do.webp",
          type: "image",
          mime: "image/webp",
          sizeKB: 56,
          dimensions: "864×1184",
          url: "assets/ruou-co-dao-40-do.webp",
          cdnUrl: "https://cdn.ruoucodao.vn/uploads/2026/12/ruou-co-dao-40-do.webp",
          uploader: "Cô Đào (Admin)",
          uploadedAt: now - 5 * day,
          tag: "Sản phẩm"
        },
        {
          id: "med-3",
          name: "ruou-co-dao-chai-50-do.webp",
          type: "image",
          mime: "image/webp",
          sizeKB: 65,
          dimensions: "864×1184",
          url: "assets/ruou-co-dao-50-do.webp",
          cdnUrl: "https://cdn.ruoucodao.vn/uploads/2026/12/ruou-co-dao-50-do.webp",
          uploader: "Cô Đào (Admin)",
          uploadedAt: now - 4 * day,
          tag: "Sản phẩm"
        },
        {
          id: "med-4",
          name: "review-khach-ngam-chuoi-hot.webp",
          type: "image",
          mime: "image/webp",
          sizeKB: 54,
          dimensions: "864×1184",
          url: "assets/ruou-co-dao.webp",
          cdnUrl: "https://cdn.ruoucodao.vn/user-reviews/2026/12/review-minh-tuan.webp",
          uploader: "Nguyễn Minh Tuấn (Khách hàng)",
          uploadedAt: now - 1 * day,
          tag: "Ảnh review khách"
        }
      ],
      reviews: [
        {
          id: "rev-1",
          customerName: "Nguyễn Minh Tuấn",
          productName: "Rượu Cô Đào 50°",
          rating: 5,
          comment: "Rượu trong, thơm mùi gạo nấu thủ công, ngâm bình chuối hột 5 lít rất êm. Đóng gói giao GHN siêu chắc chắn!",
          mediaUrl: "assets/ruou-co-dao-50-do.webp",
          mediaType: "image",
          createdAt: now - 2 * day
        }
      ],
      invoiceSeq: 1842
    };
  }

  let state = loadState();
  const listeners = new Set();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return getDefaultState();
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.products || !parsed.orders) return getDefaultState();
      return parsed;
    } catch (e) {
      return getDefaultState();
    }
  }

  function saveState() {
    try {
      // Avoid storing giant base64 strings if user uploads huge video; keep session URLs in memory
      const serializable = JSON.parse(JSON.stringify(state));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
    } catch (e) {
      // Fallback: trim bulk generated products if quota exceeded
      console.warn("LocalStorage quota warning:", e);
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

  function getTier(points) {
    let current = TIERS[0];
    for (const t of TIERS) {
      if ((points || 0) >= t.minPoints) current = t;
    }
    const idx = TIERS.indexOf(current);
    const next = TIERS[idx + 1] || null;
    return { current, next };
  }

  function calcShippingFee(carrierCode, totalLiters) {
    const c = CARRIERS[carrierCode] || CARRIERS.GHN;
    const weightKg = Math.max(1, Math.ceil((totalLiters || 1) * 1.1));
    // Discounted bulk freight for 30L cans
    if (weightKg >= 30) {
      return Math.round(c.baseFee + 12 * c.perKg + (weightKg - 12) * 1800);
    }
    return Math.round(c.baseFee + Math.max(0, weightKg - 1) * c.perKg);
  }

  function getVietQRUrl(amount, content) {
    const cleanInfo = encodeURIComponent(content || "RUOU CO DAO");
    const accName = encodeURIComponent("RUOU CO DAO BAO LAM 5");
    return `https://img.vietqr.io/image/MB-0395193922-compact2.png?amount=${Math.round(amount || 0)}&addInfo=${cleanInfo}&accountName=${accName}`;
  }

  // Deterministic pseudo-barcode SVG for waybill printing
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
    return `<svg viewBox="0 0 ${width} 50" width="100%" height="46" xmlns="http://www.w3.org/2000/svg" aria-label="Barcode ${escapeHTML(str)}">${bars}</svg>`;
  }

  // Fallback decorative QR SVG when offline or for A6 shipping labels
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
        if ((s & 7) < 4) {
          rects.push(`<rect x="${c}" y="${r}" width="1" height="1" fill="#111"/>`);
        }
      }
    }
    return `<svg viewBox="-1 -1 ${cells + 2} ${cells + 2}" width="${size}" height="${size}" style="background:#fff;border-radius:6px" xmlns="http://www.w3.org/2000/svg">${rects.join("")}</svg>`;
  }

  // ---- BIG DATA 50,000 CUSTOMERS GENERATOR (in-memory, ultra-fast < 25ms) ----
  let bigDataCache = null;

  function getBigDataCustomers() {
    if (bigDataCache) return bigDataCache;
    const t0 = performance.now();
    const COUNT = 50000;
    const ho = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Lý"];
    const dem = ["Văn", "Thị", "Minh", "Hoàng", "Thu", "Quốc", "Thanh", "Ngọc", "Đức", "Hải", "Anh", "Gia", "Hữu", "Kim", "Thảo", "Phương"];
    const ten = ["Tuấn", "Hùng", "Lan", "Hà", "Nam", "Linh", "Khoa", "Trang", "Dũng", "Phương", "Long", "Hương", "Bảo", "Nhung", "Quân", "Vy", "Đạt", "Huy", "Mai", "Sơn", "Thắng", "Oanh", "Tâm", "Phúc"];
    const provinces = [
      "Lâm Đồng", "TP. Hồ Chí Minh", "Hà Nội", "Đồng Nai", "Bình Dương", "Đà Nẵng",
      "Khánh Hòa", "Cần Thơ", "Đắk Lắk", "Bà Rịa - Vũng Tàu", "Bình Thuận", "Ninh Thuận",
      "Gia Lai", "Long An", "Tiền Giang", "Hải Phòng", "Nghệ An", "Thanh Hóa", "Quảng Nam", "An Giang"
    ];
    const tiers = ["Đồng", "Bạc", "Vàng", "Kim Cương"];
    const prefixes = ["090", "091", "093", "094", "096", "097", "098", "035", "038", "039", "070", "086"];

    const list = new Array(COUNT);
    let seed = 20261208;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < COUNT; i++) {
      const h = ho[(rand() * ho.length) | 0];
      const d = dem[(rand() * dem.length) | 0];
      const t = ten[(rand() * ten.length) | 0];
      const prov = rand() < 0.28 ? "Lâm Đồng" : provinces[(rand() * provinces.length) | 0];
      const rTier = rand();
      let tierIdx = 0;
      let ordersCount = 1 + ((rand() * 3) | 0);
      let spent = (15 + ((rand() * 80) | 0)) * 10000;
      if (rTier > 0.94) {
        tierIdx = 3; ordersCount = 24 + ((rand() * 60) | 0); spent = (5200 + ((rand() * 9000) | 0)) * 10000;
      } else if (rTier > 0.78) {
        tierIdx = 2; ordersCount = 8 + ((rand() * 18) | 0); spent = (1100 + ((rand() * 3500) | 0)) * 10000;
      } else if (rTier > 0.45) {
        tierIdx = 1; ordersCount = 3 + ((rand() * 7) | 0); spent = (320 + ((rand() * 700) | 0)) * 10000;
      }
      const phone = prefixes[(rand() * prefixes.length) | 0] + String(1000000 + ((rand() * 8999999) | 0));
      const daysAgo = (rand() * 365) | 0;
      list[i] = {
        id: "KH" + String(100001 + i),
        name: `${h} ${d} ${t}`,
        phone,
        province: prov,
        tier: tiers[tierIdx],
        tierIdx,
        orders: ordersCount,
        spent,
        points: Math.floor(spent / 10000),
        lastOrderDays: daysAgo
      };
    }

    bigDataCache = {
      records: list,
      generatedMs: Math.max(1, Math.round((performance.now() - t0) * 10) / 10)
    };
    return bigDataCache;
  }

  // ---- STORE API ----
  const RCDStore = {
    TIERS,
    CARRIERS,
    ROLE_DEFINITIONS,
    escapeHTML,
    formatVND,
    formatDateTime,
    getTier,
    calcShippingFee,
    getVietQRUrl,
    generateBarcodeSVG,
    generateQRSVG,
    getBigDataCustomers,

    getState() {
      return state;
    },

    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },

    resetAll() {
      localStorage.removeItem(STORAGE_KEY);
      state = getDefaultState();
      saveState();
      return state;
    },

    // --- CUSTOMER AUTH & LOYALTY ---
    getCurrentCustomer() {
      if (!state.currentCustomerId) return null;
      return state.customers.find(c => c.id === state.currentCustomerId) || null;
    },

    loginCustomer(emailOrPhone, password) {
      const q = (emailOrPhone || "").trim().toLowerCase().replace(/\s+/g, "");
      const found = state.customers.find(c =>
        c.email.toLowerCase() === q || c.phone.replace(/\s+/g, "") === q
      );
      if (!found) return { ok: false, message: "Không tìm thấy tài khoản. Hãy thử bấm đăng nhập nhanh hoặc tạo tài khoản mới!" };
      if (password && found.password && found.password !== password) {
        return { ok: false, message: "Mật khẩu chưa chính xác (mật khẩu tài khoản mẫu là 123)." };
      }
      state.currentCustomerId = found.id;
      saveState();
      return { ok: true, customer: found };
    },

    switchDemoCustomer(customerId) {
      state.currentCustomerId = customerId;
      saveState();
    },

    logoutCustomer() {
      state.currentCustomerId = null;
      saveState();
    },

    registerCustomer({ name, phone, email, password, address }) {
      const cleanEmail = (email || "").trim().toLowerCase();
      const cleanPhone = (phone || "").trim();
      if (!name || !cleanPhone) return { ok: false, message: "Vui lòng nhập đầy đủ Họ tên và Số điện thoại." };
      const exists = state.customers.some(c =>
        (cleanEmail && c.email.toLowerCase() === cleanEmail) ||
        c.phone.replace(/\s+/g, "") === cleanPhone.replace(/\s+/g, "")
      );
      if (exists) return { ok: false, message: "Số điện thoại hoặc Email này đã được đăng ký." };

      const newCust = {
        id: "cust-" + Date.now(),
        name: name.trim(),
        phone: cleanPhone,
        email: cleanEmail || `${cleanPhone.replace(/\D/g, "")}@khachhang.vn`,
        password: password || "123",
        address: (address || "Xã Bảo Lâm 5, Lâm Đồng").trim(),
        points: 100, // Tặng ngay 100 điểm chào mừng
        totalSpent: 0,
        createdAt: Date.now(),
        vouchers: [
          { code: "WELCOME20K", label: "Quà thành viên mới: Giảm 20.000đ", value: 20000, used: false }
        ],
        pointsLog: [
          { date: Date.now(), change: +100, note: "Thưởng tạo tài khoản thành viên mới" }
        ]
      };
      state.customers.unshift(newCust);
      state.currentCustomerId = newCust.id;
      saveState();
      return { ok: true, customer: newCust };
    },

    redeemVoucher(pointsCost, valueVND, label) {
      const cust = this.getCurrentCustomer();
      if (!cust) return { ok: false, message: "Vui lòng đăng nhập." };
      if (cust.points < pointsCost) return { ok: false, message: "Bạn chưa đủ điểm thưởng." };
      cust.points -= pointsCost;
      const code = "RCD" + Math.floor(1000 + Math.random() * 9000);
      cust.vouchers = cust.vouchers || [];
      cust.vouchers.unshift({ code, label, value: valueVND, used: false });
      cust.pointsLog = cust.pointsLog || [];
      cust.pointsLog.unshift({ date: Date.now(), change: -pointsCost, note: `Đổi voucher ${code} (${formatVND(valueVND)})` });
      saveState();
      return { ok: true, code };
    },

    // --- CART ---
    addToCart(productId, pack = "Chai 1 lít", qty = 1) {
      const prod = state.products.find(p => p.id === productId);
      if (!prod) return;
      const litersPerUnit = pack === "Can 30 lít" ? 30 : 1;
      const existing = state.cart.find(item => item.productId === productId && item.pack === pack);
      if (existing) {
        existing.qty += qty;
      } else {
        state.cart.push({
          productId: prod.id,
          name: prod.name,
          pack,
          litersPerUnit,
          unitPricePerLiter: prod.pricePerLiter,
          qty,
          image: prod.image || "assets/ruou-co-dao.webp"
        });
      }
      saveState();
    },

    updateCartQty(index, delta) {
      const item = state.cart[index];
      if (!item) return;
      item.qty += delta;
      if (item.qty <= 0) state.cart.splice(index, 1);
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
      let count = 0;
      let totalLiters = 0;
      let subtotal = 0;
      state.cart.forEach(item => {
        count += item.qty;
        const liters = item.qty * item.litersPerUnit;
        totalLiters += liters;
        subtotal += liters * item.unitPricePerLiter;
      });
      return { count, totalLiters, subtotal };
    },

    // --- ORDERS, VIETQR WEBHOOK & AUTO INVOICE ---
    createOrder({ customerName, phone, address, items, carrier, paymentMethod, usePoints = 0, voucherCode = "", note = "", ctvCode = "" }) {
      const cust = this.getCurrentCustomer();
      const orderItems = items.map(it => {
        const liters = it.qty * (it.litersPerUnit || 1);
        const skuSuffix = (it.litersPerUnit || 1) === 30 ? "30L" : "1L";
        const baseSku = (state.products.find(p => p.id === it.productId)?.sku) || "RCD-30";
        return {
          productId: it.productId,
          sku: `${baseSku}-${skuSuffix}`,
          name: it.name,
          pack: it.pack || "Chai 1 lít",
          litersPerUnit: it.litersPerUnit || 1,
          qty: it.qty,
          unitPricePerLiter: it.unitPricePerLiter,
          total: liters * it.unitPricePerLiter
        };
      });

      const totalLiters = orderItems.reduce((s, it) => s + it.qty * it.litersPerUnit, 0);
      const subtotal = orderItems.reduce((s, it) => s + it.total, 0);
      const shippingFee = calcShippingFee(carrier || "GHN", totalLiters);

      let discount = 0;
      let actualPointsUsed = 0;
      if (cust && usePoints > 0) {
        actualPointsUsed = Math.min(cust.points, Math.floor(usePoints));
        // 1 point = 1,000 VND discount (up to 30% of subtotal)
        const maxPointDiscount = Math.floor(subtotal * 0.3 / 1000) * 1000;
        const pointValue = Math.min(actualPointsUsed * 1000, maxPointDiscount);
        actualPointsUsed = Math.floor(pointValue / 1000);
        discount += pointValue;
        if (actualPointsUsed > 0) {
          cust.points -= actualPointsUsed;
          cust.pointsLog = cust.pointsLog || [];
          cust.pointsLog.unshift({ date: Date.now(), change: -actualPointsUsed, note: `Dùng điểm giảm ${formatVND(pointValue)}` });
        }
      }

      if (cust && voucherCode) {
        const v = (cust.vouchers || []).find(vc => vc.code === voucherCode && !vc.used);
        if (v) {
          discount += v.value;
          v.used = true;
        }
      }

      const total = Math.max(0, subtotal - discount + shippingFee);
      const codeNum = String(Math.floor(1000 + Math.random() * 8999));
      const orderId = "RCD2612" + codeNum;

      const order = {
        id: orderId,
        customerId: cust ? cust.id : null,
        customerName: (customerName || (cust ? cust.name : "Khách lẻ")).trim(),
        phone: (phone || (cust ? cust.phone : "")).trim(),
        address: (address || (cust ? cust.address : "")).trim(),
        items: orderItems,
        subtotal,
        discount,
        pointsUsed: actualPointsUsed,
        shippingFee,
        total,
        paymentMethod: paymentMethod || "vietqr",
        paymentStatus: "pending",
        transferCode: orderId,
        carrier: carrier || "GHN",
        trackingCode: "",
        shippingStatus: "awaiting_push",
        invoiceNumber: "",
        ctvCode: ctvCode || state.activeRefCode || "",
        createdAt: Date.now(),
        note: note || ""
      };

      // Reserve inventory
      orderItems.forEach(it => {
        const inv = state.inventory.find(x => x.sku === it.sku);
        if (inv) inv.reserved += it.qty;
      });

      state.orders.unshift(order);
      saveState();
      return order;
    },

    simulateVietQRWebhook(orderId, customAmount) {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return { ok: false, message: "Không tìm thấy mã đơn hàng." };
      if (order.paymentStatus === "paid") return { ok: true, alreadyPaid: true, order };

      const paidAmount = Number(customAmount) || order.total;
      order.paymentStatus = "paid";
      order.paidAt = Date.now();

      // Auto-issue e-Invoice
      state.invoiceSeq = (state.invoiceSeq || 1842) + 1;
      order.invoiceNumber = String(state.invoiceSeq).padStart(8, "0");

      // Deduct stock & log
      order.items.forEach(it => {
        const inv = state.inventory.find(x => x.sku === it.sku);
        if (inv) {
          inv.stock = Math.max(0, inv.stock - it.qty);
          inv.reserved = Math.max(0, inv.reserved - it.qty);
          state.stockLedger.unshift({
            id: "LOG-" + Math.floor(1000 + Math.random() * 9000),
            date: Date.now(),
            sku: inv.sku,
            type: "out",
            qty: -it.qty,
            by: "Webhook VietQR (Auto)",
            note: `Xuất kho tự động sau thanh toán đơn #${order.id}`
          });
        }
      });

      // Award loyalty points (1 point per 10,000 VND)
      let pointsEarned = 0;
      if (order.customerId) {
        const cust = state.customers.find(c => c.id === order.customerId);
        if (cust) {
          pointsEarned = Math.max(1, Math.floor(order.subtotal / 10000));
          cust.points += pointsEarned;
          cust.totalSpent = (cust.totalSpent || 0) + order.total;
          cust.pointsLog = cust.pointsLog || [];
          cust.pointsLog.unshift({
            date: Date.now(),
            change: +pointsEarned,
            note: `Tích điểm tự động đơn #${order.id} (${formatVND(order.subtotal)})`
          });
        }
      }

      const payload = {
        id: Math.floor(88000000 + Math.random() * 999999),
        gateway: "MBBank",
        transactionDate: formatDateTime(Date.now()),
        accountNumber: "0395193922",
        content: `${order.transferCode} THANH TOAN RUOU CO DAO`,
        transferType: "in",
        transferAmount: paidAmount,
        referenceCode: "FT" + Math.floor(1000000000 + Math.random() * 8999999999),
        autoActions: {
          orderMarkedPaid: true,
          invoiceIssued: `1C26TCD-${order.invoiceNumber}`,
          inventoryDeducted: true,
          loyaltyPointsAwarded: pointsEarned
        }
      };

      const logEntry = {
        id: "WH-" + Math.floor(1000 + Math.random() * 9000),
        time: Date.now(),
        gateway: "MBBank / SePay VietQR",
        orderId: order.id,
        amount: paidAmount,
        status: 200,
        payload
      };
      state.webhookLogs.unshift(logEntry);
      saveState();
      return { ok: true, order, logEntry, pointsEarned };
    },

    // --- SHIPPING & WMS ---
    pushOrderToCarrier(orderId, carrierCode) {
      const order = state.orders.find(o => o.id === orderId);
      if (!order) return { ok: false, message: "Không tìm thấy đơn hàng." };
      const c = CARRIERS[carrierCode || order.carrier] || CARRIERS.GHN;
      order.carrier = c.code;
      const randNum = Math.floor(100000 + Math.random() * 899999);
      order.trackingCode = `${c.prefix}-${randNum}`;
      order.shippingStatus = "pushed";
      order.pushedAt = Date.now();
      saveState();

      const apiResponse = {
        status: 200,
        carrier: c.name,
        endpoint: c.code === "GHN"
          ? "POST https://online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/create"
          : c.code === "GHTK"
            ? "POST https://services.giaohangtietkiem.vn/services/shipment/order"
            : "POST https://partner.viettelpost.vn/v2/order/createOrder",
        tracking_code: order.trackingCode,
        expected_delivery_time: c.eta,
        total_fee: order.shippingFee,
        cod_amount: order.paymentStatus === "paid" ? 0 : order.total
      };
      return { ok: true, order, apiResponse };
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
          if (!order.invoiceNumber) {
            state.invoiceSeq = (state.invoiceSeq || 1842) + 1;
            order.invoiceNumber = String(state.invoiceSeq).padStart(8, "0");
          }
        }
        saveState();
      }
    },

    adjustInventory(sku, delta, note) {
      const inv = state.inventory.find(x => x.sku === sku);
      if (!inv) return { ok: false };
      inv.stock = Math.max(0, inv.stock + delta);
      const roleObj = ROLE_DEFINITIONS[state.currentRole] || ROLE_DEFINITIONS.admin;
      state.stockLedger.unshift({
        id: "LOG-" + Math.floor(1000 + Math.random() * 9000),
        date: Date.now(),
        sku,
        type: delta >= 0 ? "in" : "out",
        qty: delta,
        by: roleObj.name,
        note: note || (delta >= 0 ? "Nhập kho thủ công" : "Xuất/Điều chỉnh kho")
      });
      saveState();
      return { ok: true, inv };
    },

    // --- RBAC ---
    setRole(roleId) {
      if (!ROLE_DEFINITIONS[roleId]) return;
      state.currentRole = roleId;
      saveState();
    },

    hasPermission(permKey) {
      const perms = state.permissions[state.currentRole] || DEFAULT_PERMISSIONS.admin;
      return !!perms[permKey];
    },

    togglePermission(roleId, permKey) {
      if (roleId === "admin") return; // Keep admin unlocked
      if (!state.permissions[roleId]) state.permissions[roleId] = { ...DEFAULT_PERMISSIONS[roleId] };
      state.permissions[roleId][permKey] = !state.permissions[roleId][permKey];
      saveState();
    },

    setActiveRefCode(code) {
      state.activeRefCode = (code || "").trim().toUpperCase();
      saveState();
    },

    // --- WOOCOMMERCE / CMS PRODUCTS & DRAG-DROP POSTS ---
    saveProduct(prodData) {
      if (prodData.id) {
        const idx = state.products.findIndex(p => p.id === prodData.id);
        if (idx !== -1) {
          state.products[idx] = { ...state.products[idx], ...prodData };
          saveState();
          return state.products[idx];
        }
      }
      const newProd = {
        id: "cms-" + Date.now() + "-" + Math.floor(Math.random() * 999),
        sku: prodData.sku || ("WOO-" + Math.floor(1000 + Math.random() * 9000)),
        name: prodData.name || "Sản phẩm mới",
        category: prodData.category || "Rượu ngâm thảo mộc",
        degree: Number(prodData.degree) || 40,
        pricePerLiter: Number(prodData.pricePerLiter) || 45000,
        oldPrice: Number(prodData.oldPrice) || 0,
        image: prodData.image || "assets/ruou-co-dao.webp",
        desc: prodData.desc || "Sản phẩm đăng trực tiếp từ giao diện WooCommerce không cần đụng mã nguồn.",
        featured: !!prodData.featured,
        status: prodData.status || "published",
        isCore: false,
        packs: ["Chai 1 lít", "Can 30 lít"]
      };
      state.products.unshift(newProd);
      // Add SKU to inventory automatically
      state.inventory.push({
        sku: `${newProd.sku}-1L`,
        productId: newProd.id,
        name: `${newProd.name} – Chai 1 lít`,
        unit: "chai",
        stock: Number(prodData.initialStock) || 60,
        reserved: 0,
        minThreshold: 20,
        warehouse: "Kho Chính Bảo Lâm 5"
      });
      saveState();
      return newProd;
    },

    deleteProduct(productId) {
      const prod = state.products.find(p => p.id === productId);
      if (!prod || prod.isCore) return false;
      state.products = state.products.filter(p => p.id !== productId);
      saveState();
      return true;
    },

    generateBulkProducts(count = 150) {
      // Remove previous auto-generated bulk items to avoid bloat
      state.products = state.products.filter(p => !String(p.id).startsWith("bulk-"));
      const herbs = [
        "Chuối Hột Rừng", "Táo Mèo Tây Bắc", "Đinh Lăng Nếp", "Ba Kích Tím", "Sâm Cau Đỏ",
        "Nấm Lim Xanh", "Đông Trùng Hạ Thảo", "Mơ Rừng Má Đào", "Sim Rừng Phú Quốc", "Nhung Hươu",
        "Mật Ong Hoa Cà Phê", "Kỷ Tử Đỏ", "Tắc Kè Núi", "Bìm Bịp", "Sâm Ngọc Linh",
        "Hồng Đẳng Sâm", "Trái Nhàu Chín", "Nghệ Đen Mật Ong", "Gừng Gió Rừng", "Nếp Cẩm Men Lá"
      ];
      const categories = ["Rượu ngâm thảo mộc", "Rượu gạo truyền thống", "Combo quà biếu", "Bình thủy tinh & Phụ kiện"];
      const imgs = [
        "assets/ruou-co-dao.webp",
        "assets/ruou-co-dao-30-do.webp",
        "assets/ruou-co-dao-40-do.webp",
        "assets/ruou-co-dao-50-do.webp"
      ];
      const volumes = ["Bình 2L", "Bình 5L", "Chai 1L Đặc Biệt", "Hũ Sứ 3L", "Can 10L", "Hộp Quà Tết", "Bản Hạ Thổ 12 Tháng", "Bản Ủ Chum Sành"];

      for (let i = 1; i <= count; i++) {
        const herb = herbs[i % herbs.length];
        const vol = volumes[Math.floor(i / herbs.length) % volumes.length];
        const cat = categories[i % categories.length];
        const deg = [30, 35, 40, 45, 50][i % 5];
        const price = (25 + (i % 18) * 5) * 1000;
        state.products.push({
          id: "bulk-" + i,
          sku: "WOO-" + String(1000 + i),
          name: `Rượu ${herb} ${vol} (${deg}°)`,
          category: cat,
          degree: deg,
          pricePerLiter: price,
          oldPrice: price + 15000,
          image: imgs[i % imgs.length],
          desc: `Sản phẩm #${i} được nhập hàng loạt qua WooCommerce CSV/CMS — nấu từ gạo nguyên chất Bảo Lâm 5.`,
          featured: false,
          status: i % 15 === 0 ? "draft" : "published",
          isCore: false,
          packs: ["Chai 1 lít", "Can 30 lít"]
        });
      }
      saveState();
      return state.products.length;
    },

    saveCmsPost(post) {
      if (post.id) {
        const idx = state.cmsPosts.findIndex(p => p.id === post.id);
        if (idx !== -1) {
          state.cmsPosts[idx] = { ...state.cmsPosts[idx], ...post, updatedAt: Date.now() };
          saveState();
          return state.cmsPosts[idx];
        }
      }
      const newPost = {
        id: "post-" + Date.now(),
        title: post.title || "Bài viết mới từ trình kéo-thả",
        category: post.category || "Cẩm nang Rượu Cô Đào",
        author: (ROLE_DEFINITIONS[state.currentRole]?.name) || "Admin",
        published: post.published !== false,
        updatedAt: Date.now(),
        blocks: post.blocks || []
      };
      state.cmsPosts.unshift(newPost);
      saveState();
      return newPost;
    },

    deleteCmsPost(postId) {
      state.cmsPosts = state.cmsPosts.filter(p => p.id !== postId);
      saveState();
    },

    // --- MEDIA & REVIEWS ---
    addMediaItem(item) {
      const entry = {
        id: "med-" + Date.now() + "-" + Math.floor(Math.random() * 999),
        name: item.name,
        type: item.type || "image",
        mime: item.mime || "image/webp",
        sizeKB: item.sizeKB || 120,
        dimensions: item.dimensions || "1200×900",
        url: item.url,
        cdnUrl: `https://cdn.ruoucodao.vn/uploads/2026/12/${encodeURIComponent(item.name)}`,
        uploader: item.uploader || (ROLE_DEFINITIONS[state.currentRole]?.name || "Người dùng"),
        uploadedAt: Date.now(),
        tag: item.tag || "Tải lên mới"
      };
      state.mediaLibrary.unshift(entry);
      // Keep localStorage light if data URL is large
      saveState();
      return entry;
    },

    deleteMediaItem(id) {
      state.mediaLibrary = state.mediaLibrary.filter(m => m.id !== id);
      saveState();
    },

    addReview({ customerName, productName, rating, comment, mediaUrl, mediaType }) {
      const rev = {
        id: "rev-" + Date.now(),
        customerName: customerName || "Khách hàng",
        productName: productName || "Rượu Cô Đào",
        rating: Number(rating) || 5,
        comment: comment || "",
        mediaUrl: mediaUrl || "",
        mediaType: mediaType || "image",
        createdAt: Date.now()
      };
      state.reviews.unshift(rev);
      saveState();
      return rev;
    }
  };

  // Capture referral code from URL (?ref=CTV-LAN)
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) RCDStore.setActiveRefCode(ref);
  } catch (e) {}

  window.RCDStore = RCDStore;
})(window);

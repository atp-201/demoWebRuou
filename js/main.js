document.addEventListener("DOMContentLoaded", () => {
    renderCommonUI();       // 1. Tự động vẽ Header, Footer, Nhạc, Zalo, Nút cuộn lên
    initNavActiveState();   // 2. Tự động đánh dấu menu đang xem
    initThemeToggle();      // 3. Kích hoạt Dark Mode
    initMusicPlayer();      // 4. Kích hoạt trình phát nhạc
    initLightbox();         // 5. Kích hoạt xem ảnh phóng to
    initHeaderHide();       // 6. Hiệu ứng ẩn header khi cuộn
    initScrollToTop();      // 7. Kích hoạt nút cuộn lên đầu trang
    initSeasonalEffects();  // 8. Hiệu ứng hoa anh đào / tuyết rơi thông minh
    initOrderForm();        // 9. Kích hoạt form đặt hàng & tính tiền tạm tính
    initSoakCalculator();   // 10. Công cụ tính tỷ lệ ngâm rượu (trang Cẩm nang)
    initScrollReveal();     // 11. Hiệu ứng cuộn trang hiện từng lớp nối tiếp
});

const PRODUCT_PRICES = {
    "Rượu 30 độ": 20000,
    "Rượu 40 độ": 25000,
    "Rượu 50 độ": 30000
};

function formatVND(amount) {
    return new Intl.NumberFormat("vi-VN").format(amount) + " VND";
}

// ==========================================
// 1. TỰ ĐỘNG CHÈN CÁC THÀNH PHẦN CHUNG
// ==========================================
function renderCommonUI() {
    if (!document.getElementById("header")) {
        const headerHTML = `
          <header class="site-header" id="header">
            <div class="container">
              <a href="index.html" class="brand">
                <span class="brand-top">Rượu</span>
                <span class="brand-strong">Cô Đào</span>
              </a>
              <nav class="nav" aria-label="Điều hướng chính">
                <a href="index.html">Trang chủ</a>
                <a href="gioi-thieu.html">Giới thiệu</a>
                <a href="san-pham.html">Sản phẩm</a>
                <a href="cam-nang.html">Cẩm nang</a>
                <a href="lien-he.html">Liên hệ</a>
                <a href="web-khac.html">Web khác</a>
                <button type="button" id="themeToggle" title="Bật/Tắt giao diện tối" aria-label="Bật/Tắt giao diện tối" aria-pressed="false">🌙</button>
              </nav>
            </div>
          </header>
        `;
        document.body.insertAdjacentHTML("afterbegin", headerHTML);
    }

    if (!document.querySelector(".site-footer")) {
        const currentYear = new Date().getFullYear();
        const footerHTML = `
          <footer class="site-footer">
            <div class="container">
              <p class="age-warning">⚠️ Thưởng thức có trách nhiệm. Sản phẩm không dành cho người dưới 18 tuổi và phụ nữ mang thai.</p>
              <p>&copy; ${currentYear} <a href="https://atp-201.github.io/ruou-co-dao/" class="footer-link">Rượu Cô Đào</a> • Xã Bảo Lâm 5, tỉnh Lâm Đồng</p>
            </div>
          </footer>
        `;
        const mainArea = document.querySelector("main");
        if (mainArea) {
            mainArea.insertAdjacentHTML("afterend", footerHTML);
        } else {
            document.body.insertAdjacentHTML("beforeend", footerHTML);
        }
    }

    if (!document.getElementById("musicBtn")) {
        const floatingUI = `
          <div class="music-player">
            <button type="button" id="musicBtn" aria-label="Bật hoặc tắt nhạc nền">🔊 Nhạc</button>
          </div>
          <audio id="bgMusic" loop preload="auto">
            <source src="mp3/TinhVeSlowed.mp3" type="audio/mpeg">
          </audio>

          <button type="button" id="scrollTopBtn" class="scroll-top-btn" title="Lên đầu trang" aria-label="Lên đầu trang">⬆️</button>

          <div class="floating-cta">
            <a href="https://zalo.me/0395193922" target="_blank" rel="noopener noreferrer" class="cta-item zalo-color" aria-label="Nhắn tin Zalo Rượu Cô Đào">
              💬 <span>Nhắn Zalo</span>
            </a>
          </div>
        `;
        document.body.insertAdjacentHTML("beforeend", floatingUI);
    }
}

// ==========================================
// 2. TỰ ĐỘNG ĐÁNH DẤU MENU THEO TRANG
// ==========================================
function initNavActiveState() {
    let currentFile = window.location.pathname.split("/").pop();
    if (!currentFile || currentFile === "") currentFile = "index.html";

    document.querySelectorAll(".nav a").forEach(link => {
        if (link.getAttribute("href") === currentFile) {
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
        } else {
            link.classList.remove("active");
            link.removeAttribute("aria-current");
        }
    });
}

// ==========================================
// 3. DARK MODE (CHẾ ĐỘ TỐI)
// ==========================================
function initThemeToggle() {
    const toggleBtn = document.getElementById("themeToggle");
    if (!toggleBtn) return;

    const applyTheme = (isDark) => {
        document.documentElement.classList.toggle("dark-mode", isDark);
        document.body.classList.toggle("dark-mode", isDark);
        toggleBtn.textContent = isDark ? "☀️" : "🌙";
        toggleBtn.setAttribute("aria-pressed", String(isDark));
        toggleBtn.title = isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
    };

    const initialDark = localStorage.getItem("dark-theme") === "enabled";
    applyTheme(initialDark);

    toggleBtn.addEventListener("click", () => {
        const nextDark = !document.documentElement.classList.contains("dark-mode");
        applyTheme(nextDark);
        localStorage.setItem("dark-theme", nextDark ? "enabled" : "disabled");
    });
}

// ==========================================
// 4. TRÌNH PHÁT NHẠC XUYÊN SUỐT (TỰ PHÁT MẶC ĐỊNH)
// ==========================================
function initMusicPlayer() {
    const music = document.getElementById("bgMusic");
    const btn = document.getElementById("musicBtn");
    if (!music || !btn) return;

    const savedTime = parseFloat(sessionStorage.getItem("musicTime")) || 0;
    const shouldAutoPlay = () => localStorage.getItem("music") !== "off";

    const syncBtn = () => {
        btn.textContent = music.paused ? "🔊 Nhạc" : "🔇 Tắt nhạc";
        btn.setAttribute("aria-pressed", String(!music.paused));
    };

    const restorePosition = () => {
        if (savedTime > 0 && Number.isFinite(music.duration) && savedTime < music.duration) {
            music.currentTime = savedTime;
        }
    };

    if (music.readyState >= 1) {
        restorePosition();
    } else {
        music.addEventListener("loadedmetadata", restorePosition, { once: true });
    }

    music.addEventListener("play", syncBtn);
    music.addEventListener("pause", syncBtn);

    const unlockEvents = ["pointerdown", "touchstart", "keydown"];
    const removeUnlockListeners = () => {
        unlockEvents.forEach(ev => document.removeEventListener(ev, unlockAutoPlay, true));
    };

    function unlockAutoPlay(e) {
        if (e && e.target && btn.contains(e.target)) return;
        if (!shouldAutoPlay() || !music.paused) {
            removeUnlockListeners();
            return;
        }
        music.play().then(removeUnlockListeners).catch(() => {});
    }

    syncBtn();
    if (shouldAutoPlay()) {
        const playPromise = music.play();
        if (playPromise && typeof playPromise.then === "function") {
            playPromise.catch(() => {
                // Trình duyệt chặn tự phát lần đầu -> phát ngay khi khách chạm/bấm bất kỳ đâu
                unlockEvents.forEach(ev => document.addEventListener(ev, unlockAutoPlay, { capture: true, passive: true }));
            });
        }
    }

    btn.addEventListener("click", () => {
        if (music.paused) {
            localStorage.setItem("music", "on");
            removeUnlockListeners();
            music.play().catch(() => {});
        } else {
            localStorage.setItem("music", "off");
            removeUnlockListeners();
            music.pause();
        }
    });

    let lastSavedAt = 0;
    music.addEventListener("timeupdate", () => {
        const now = Date.now();
        if (!music.paused && now - lastSavedAt >= 1000) {
            sessionStorage.setItem("musicTime", String(music.currentTime));
            lastSavedAt = now;
        }
    });

    window.addEventListener("pagehide", () => {
        if (!music.paused) {
            sessionStorage.setItem("musicTime", String(music.currentTime));
        }
    });
}

// ==========================================
// 5. HIỆU ỨNG PHÓNG TO ẢNH (LIGHTBOX)
// ==========================================
function initLightbox() {
    const images = document.querySelectorAll(".product-img img, .product-card img, .hero-image img");
    if (images.length === 0) return;

    const lightboxHTML = `
      <div id="lightbox" class="lightbox" role="dialog" aria-modal="true" aria-label="Xem ảnh phóng to">
        <button type="button" class="lightbox-close" aria-label="Đóng ảnh">&times;</button>
        <img class="lightbox-content" id="lightbox-img" src="" alt="Ảnh phóng to">
        <p class="lightbox-caption" id="lightbox-caption"></p>
      </div>
    `;
    document.body.insertAdjacentHTML("beforeend", lightboxHTML);

    const lightbox = document.getElementById("lightbox");
    const lightboxImg = document.getElementById("lightbox-img");
    const lightboxCaption = document.getElementById("lightbox-caption");
    const closeBtn = lightbox.querySelector(".lightbox-close");

    const closeLightbox = () => {
        lightbox.classList.remove("open");
    };

    images.forEach(img => {
        img.style.cursor = "zoom-in";
        img.addEventListener("click", () => {
            lightboxImg.src = img.currentSrc || img.src;
            lightboxImg.alt = img.alt || "Ảnh sản phẩm";
            lightboxCaption.textContent = img.alt || "";
            lightbox.classList.add("open");
            closeBtn.focus();
        });
    });

    closeBtn.addEventListener("click", closeLightbox);
    lightbox.addEventListener("click", (e) => {
        if (e.target === lightbox) closeLightbox();
    });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && lightbox.classList.contains("open")) {
            closeLightbox();
        }
    });
}

// ==========================================
// 6. ẨN HEADER KHI CUỘN TRANG XUỐNG
// ==========================================
function initHeaderHide() {
    let lastScroll = 0;
    const header = document.getElementById("header");
    if (!header) return;

    window.addEventListener("scroll", () => {
        const currentScroll = window.scrollY;
        if (currentScroll <= 0) {
            header.classList.remove("hide");
        } else if (currentScroll > lastScroll && currentScroll > 80) {
            header.classList.add("hide");
        } else {
            header.classList.remove("hide");
        }
        lastScroll = currentScroll;
    }, { passive: true });
}

// ==========================================
// 7. NÚT CUỘN LÊN ĐẦU TRANG (SCROLL TO TOP)
// ==========================================
function initScrollToTop() {
    const scrollTopBtn = document.getElementById("scrollTopBtn");
    if (!scrollTopBtn) return;

    const toggleVisibility = () => {
        if (window.scrollY > 300) {
            scrollTopBtn.classList.add("show");
        } else {
            scrollTopBtn.classList.remove("show");
        }
    };

    toggleVisibility();
    window.addEventListener("scroll", toggleVisibility, { passive: true });

    scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// ==========================================
// 8. TRANG TRÍ GIÁNG SINH & CÁC NGÀY LỄ LỚN VN
//    (Tự bật đúng dịp lễ, hết lễ tự tắt hoàn toàn)
// ==========================================
const LUNAR_HOLIDAY_DATES = {
    // Mùng 1 Tết Nguyên Đán (YYYY-MM-DD)
    tet: {
        2026: "2026-02-17",
        2027: "2027-02-06",
        2028: "2028-01-26",
        2029: "2029-02-13",
        2030: "2030-02-03",
        2031: "2031-01-23",
        2032: "2032-02-11"
    },
    // Giỗ Tổ Hùng Vương – 10/3 Âm lịch
    gioTo: {
        2026: "2026-04-26",
        2027: "2027-04-16",
        2028: "2028-04-04",
        2029: "2029-04-23",
        2030: "2030-04-12",
        2031: "2031-05-01",
        2032: "2032-04-20"
    },
    // Tết Trung Thu – 15/8 Âm lịch
    trungThu: {
        2026: "2026-09-25",
        2027: "2027-09-15",
        2028: "2028-10-03",
        2029: "2029-09-22",
        2030: "2030-09-12",
        2031: "2031-10-01",
        2032: "2032-09-19"
    }
};

function getHolidayDefinitions(year) {
    return {
        "noel": {
            id: "noel",
            bodyClass: "holiday-noel",
            badgeText: "🎄 Giáng Sinh An Lành • Gia Truyền",
            decor: "noel",
            particles: "snow"
        },
        "new-year": {
            id: "new-year",
            bodyClass: "holiday-new-year",
            badgeText: `🎆 Chúc Mừng Năm Mới ${year}`,
            decor: "none",
            particles: "sparkle"
        },
        "tet": {
            id: "tet",
            bodyClass: "",
            badgeText: "",
            decor: "none",
            particles: "tet-flower"
        },
        "8-3": {
            id: "8-3",
            bodyClass: "holiday-women",
            badgeText: "💐 Chúc Mừng Ngày Quốc Tế Phụ Nữ 8/3",
            decor: "none",
            particles: "rose"
        },
        "gio-to": {
            id: "gio-to",
            bodyClass: "holiday-gio-to",
            badgeText: "🇻🇳 Giỗ Tổ Hùng Vương 10/3 Âm Lịch",
            decor: "none",
            particles: "gold"
        },
        "30-4": {
            id: "30-4",
            bodyClass: "holiday-national",
            badgeText: "🇻🇳 Chào Mừng Ngày 30/4 – 1/5",
            decor: "none",
            particles: "star"
        },
        "quoc-khanh": {
            id: "quoc-khanh",
            bodyClass: "holiday-national",
            badgeText: "🇻🇳 Chào Mừng Quốc Khánh 2/9",
            decor: "none",
            particles: "star"
        },
        "trung-thu": {
            id: "trung-thu",
            bodyClass: "holiday-trung-thu",
            badgeText: "🌕 Tết Trung Thu • Đêm Trăng Đoàn Viên",
            decor: "midautumn-garland",
            particles: "moonstar"
        },
        "20-10": {
            id: "20-10",
            bodyClass: "holiday-women",
            badgeText: "💐 Chúc Mừng Ngày Phụ Nữ Việt Nam 20/10",
            decor: "none",
            particles: "rose"
        }
    };
}

function getActiveHoliday(now = new Date()) {
    const year = now.getFullYear();
    const defs = getHolidayDefinitions(year);

    // Hỗ trợ xem thử nhanh bằng URL ?holiday=noel | tet | trung-thu | quoc-khanh | 30-4 | gio-to | 8-3 | 20-10 | new-year | none
    const preview = new URLSearchParams(window.location.search).get("holiday");
    if (preview) {
        if (preview === "none") return null;
        if (defs[preview]) return defs[preview];
    }

    const today = new Date(year, now.getMonth(), now.getDate());
    const m = now.getMonth() + 1;
    const d = now.getDate();

    const inLunarWindow = (map, daysBefore, daysAfter) => {
        const iso = map[year];
        if (!iso) return false;
        const [y, mo, da] = iso.split("-").map(Number);
        const target = new Date(y, mo - 1, da);
        const diffDays = Math.round((today - target) / 86400000);
        return diffDays >= -daysBefore && diffDays <= daysAfter;
    };

    // 1. Tết Nguyên Đán: từ 23 tháng Chạp (-7 ngày) đến hết Mùng 10 (+9 ngày)
    if (inLunarWindow(LUNAR_HOLIDAY_DATES.tet, 7, 9)) return defs["tet"];

    // 2. Giáng Sinh: 01/12 – 26/12 (hết 26/12 tự tắt)
    if (m === 12 && d >= 1 && d <= 26) return defs["noel"];

    // 3. Tết Dương Lịch: 30/12 – 03/01
    if ((m === 12 && d >= 30) || (m === 1 && d <= 3)) {
        const displayYear = m === 12 ? year + 1 : year;
        return getHolidayDefinitions(displayYear)["new-year"];
    }

    // 4. Quốc tế Phụ nữ: 06/03 – 09/03
    if (m === 3 && d >= 6 && d <= 9) return defs["8-3"];

    // 5. Giỗ Tổ Hùng Vương (10/3 ÂL): 2 ngày trước đến hết ngày lễ
    if (inLunarWindow(LUNAR_HOLIDAY_DATES.gioTo, 2, 0)) return defs["gio-to"];

    // 6. Giải phóng miền Nam & Quốc tế Lao động: 27/04 – 02/05
    if ((m === 4 && d >= 27) || (m === 5 && d <= 2)) return defs["30-4"];

    // 7. Quốc Khánh: 30/08 – 03/09
    if ((m === 8 && d >= 30) || (m === 9 && d <= 3)) return defs["quoc-khanh"];

    // 8. Tết Trung Thu (15/8 ÂL): 7 ngày trước Rằm đến hết ngày 16/8 ÂL
    if (inLunarWindow(LUNAR_HOLIDAY_DATES.trungThu, 7, 1)) return defs["trung-thu"];

    // 9. Phụ nữ Việt Nam: 18/10 – 21/10
    if (m === 10 && d >= 18 && d <= 21) return defs["20-10"];

    // Hết lễ: tự tắt hoàn toàn
    return null;
}

function renderHolidayDecorations(holiday) {
    if (!holiday.bodyClass && !holiday.badgeText) return;

    const mainEl = document.querySelector("main") || document.body;
    if (holiday.bodyClass) {
        document.body.classList.add("has-holiday", holiday.bodyClass);
        // Ánh sáng bokeh ấm dịu tỏa nhẹ phần đầu trang
        mainEl.insertAdjacentHTML("afterbegin", `<div class="holiday-bokeh-bar" aria-hidden="true"></div>`);
    }

    // Tích hợp lời chúc tinh tế ngay trong .hero-badge
    const heroBadge = document.querySelector(".hero-badge");
    if (heroBadge && holiday.badgeText) {
        heroBadge.textContent = holiday.badgeText;
    }
}

function initSeasonalEffects() {
    const holiday = getActiveHoliday();
    if (!holiday) return;

    renderHolidayDecorations(holiday);

    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
    }

    const isMobile = window.innerWidth <= 600;
    initHolidayCanvas(holiday.particles, isMobile);
}

function initHolidayCanvas(mode, isMobile) {
    const canvas = document.createElement("canvas");
    canvas.id = mode === "snow" ? "snow-canvas" : "holiday-canvas";
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = `position:fixed; inset:0; width:100%; height:100%; pointer-events:none; z-index:${mode === "tet-flower" ? 2050 : 999};`;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = document.documentElement.clientWidth || window.innerWidth;
    let height = document.documentElement.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
        const rect = canvas.getBoundingClientRect();
        width = rect.width || document.documentElement.clientWidth || window.innerWidth;
        height = rect.height || document.documentElement.clientHeight || window.innerHeight;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const makeOffscreen = (drawFn) => {
        const size = 64;
        const off = document.createElement("canvas");
        off.width = size;
        off.height = size;
        const c = off.getContext("2d");
        drawFn(c, size / 2, size / 2);
        return off;
    };

    // Tinh thể tuyết 6 cánh (Giáng Sinh)
    const createSnowSprite = (variant, isDark) => makeOffscreen((c, cx, cy) => {
        if (variant === 2) {
            const grad = c.createRadialGradient(cx, cy, 1, cx, cy, 20);
            if (isDark) {
                grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
                grad.addColorStop(0.5, "rgba(205, 236, 255, 0.45)");
                grad.addColorStop(1, "rgba(205, 236, 255, 0)");
            } else {
                grad.addColorStop(0, "rgba(130, 190, 230, 0.85)");
                grad.addColorStop(0.55, "rgba(165, 212, 242, 0.35)");
                grad.addColorStop(1, "rgba(165, 212, 242, 0)");
            }
            c.fillStyle = grad;
            c.beginPath();
            c.arc(cx, cy, 20, 0, Math.PI * 2);
            c.fill();
            return;
        }

        c.translate(cx, cy);
        c.lineCap = "round";
        c.lineJoin = "round";
        c.strokeStyle = isDark ? "#eef7ff" : "#5ea5d4";
        c.shadowColor = isDark ? "rgba(180, 228, 255, 0.55)" : "rgba(55, 118, 165, 0.22)";
        c.shadowBlur = isDark ? 6 : 3;

        const armLen = variant === 0 ? 23 : 24;
        c.lineWidth = variant === 0 ? 2.1 : 1.7;

        for (let i = 0; i < 6; i++) {
            c.save();
            c.rotate((i * Math.PI) / 3);
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(0, -armLen);
            c.stroke();

            if (variant === 0) {
                [{ y: -9, len: 6.5, angle: 0.72 }, { y: -16, len: 5.2, angle: 0.68 }].forEach(b => {
                    c.beginPath();
                    c.moveTo(0, b.y);
                    c.lineTo(-Math.sin(b.angle) * b.len, b.y - Math.cos(b.angle) * b.len);
                    c.moveTo(0, b.y);
                    c.lineTo(Math.sin(b.angle) * b.len, b.y - Math.cos(b.angle) * b.len);
                    c.stroke();
                });
            } else {
                c.beginPath();
                c.moveTo(0, -14); c.lineTo(-5.5, -19.5);
                c.moveTo(0, -14); c.lineTo(5.5, -19.5);
                c.stroke();
                c.beginPath();
                c.moveTo(0, -7); c.lineTo(-3.2, -10.2); c.lineTo(0, -13.4); c.lineTo(3.2, -10.2);
                c.closePath();
                c.stroke();
            }
            c.restore();
        }
        c.fillStyle = isDark ? "#ffffff" : "#d8effc";
        c.beginPath();
        c.arc(0, 0, 2.8, 0, Math.PI * 2);
        c.fill();
    });

    // Bông hoa đào & hoa mai 5 cánh chi tiết có khía hình tim + nhụy vàng mảnh (Tết)
    const createDetailedFlowerSprite = (isMai) => makeOffscreen((c, cx, cy) => {
        c.translate(cx, cy);
        c.shadowColor = "rgba(0, 0, 0, 0.14)";
        c.shadowBlur = 3;

        for (let i = 0; i < 5; i++) {
            c.save();
            c.rotate((i * Math.PI * 2) / 5);
            const grad = c.createRadialGradient(0, -4, 1, 0, -13, 16);
            if (isMai) {
                grad.addColorStop(0, "#d97706");
                grad.addColorStop(0.28, "#facc15");
                grad.addColorStop(0.85, "#fde047");
                grad.addColorStop(1, "#fef08a");
            } else {
                grad.addColorStop(0, "#be185d");
                grad.addColorStop(0.25, "#f472b6");
                grad.addColorStop(0.75, "#fbcfe8");
                grad.addColorStop(1, "#fff1f2");
            }
            c.fillStyle = grad;
            c.beginPath();
            c.moveTo(0, -2);
            c.bezierCurveTo(9, -6, 11, -20, 3, -24);
            c.quadraticCurveTo(0, -21, -3, -24);
            c.bezierCurveTo(-11, -20, -9, -6, 0, -2);
            c.fill();
            c.restore();
        }

        c.shadowBlur = 0;
        c.strokeStyle = isMai ? "#b45309" : "#f59e0b";
        c.lineWidth = 1.1;
        for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI * 2) / 10;
            const r = i % 2 === 0 ? 8.5 : 6.2;
            c.beginPath();
            c.moveTo(0, 0);
            c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
            c.stroke();
            c.fillStyle = isMai ? "#fef08a" : "#fde047";
            c.beginPath();
            c.arc(Math.cos(a) * r, Math.sin(a) * r, 1.4, 0, Math.PI * 2);
            c.fill();
        }
        c.fillStyle = isMai ? "#92400e" : "#9d174d";
        c.beginPath();
        c.arc(0, 0, 2.3, 0, Math.PI * 2);
        c.fill();
    });

    // Cánh hoa hồng phấn (8/3 & 20/10)
    const createPetalSprite = (color1, color2) => makeOffscreen((c, cx, cy) => {
        c.translate(cx, cy);
        const grad = c.createRadialGradient(-3, -4, 2, 0, 0, 18);
        grad.addColorStop(0, color1);
        grad.addColorStop(1, color2);
        c.fillStyle = grad;
        c.beginPath();
        c.moveTo(0, -16);
        c.bezierCurveTo(13, -8, 12, 11, 0, 16);
        c.bezierCurveTo(-12, 11, -13, -8, 0, -16);
        c.fill();
    });

    // Ngôi sao 5 cánh & ánh kim (30/4, 2/9, Trung Thu, Năm Mới, Giỗ Tổ)
    const createStarSprite = (fill, glow, points = 5, innerRatio = 0.45) => makeOffscreen((c, cx, cy) => {
        c.translate(cx, cy);
        c.fillStyle = fill;
        c.shadowColor = glow;
        c.shadowBlur = 6;
        const outer = 18;
        const inner = outer * innerRatio;
        c.beginPath();
        for (let i = 0; i < points * 2; i++) {
            const r = i % 2 === 0 ? outer : inner;
            const a = (i * Math.PI) / points - Math.PI / 2;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r;
            if (i === 0) c.moveTo(x, y);
            else c.lineTo(x, y);
        }
        c.closePath();
        c.fill();
    });

    let sprites = [];
    let isDarkTheme = document.documentElement.classList.contains("dark-mode");
    const buildSprites = () => {
        isDarkTheme = document.documentElement.classList.contains("dark-mode");
        if (mode === "snow") {
            sprites = [
                createSnowSprite(0, isDarkTheme),
                createSnowSprite(1, isDarkTheme),
                createSnowSprite(2, isDarkTheme)
            ];
        } else if (mode === "tet-flower") {
            sprites = [
                createDetailedFlowerSprite(false), // Hoa đào hồng 5 cánh
                createDetailedFlowerSprite(true)   // Hoa mai vàng 5 cánh
            ];
        } else if (mode === "rose") {
            sprites = [
                createPetalSprite("#ffc4d6", "#e85d8a"),
                createPetalSprite("#ffd8e4", "#f47ca3"),
                createDetailedFlowerSprite(false)
            ];
        } else if (mode === "star") {
            sprites = [
                createStarSprite("#facc15", "rgba(250, 204, 21, 0.55)", 5, 0.44),
                createStarSprite("#ef4444", "rgba(239, 68, 68, 0.4)", 5, 0.44),
                createStarSprite("#fde047", "rgba(253, 224, 71, 0.5)", 4, 0.35)
            ];
        } else if (mode === "moonstar") {
            sprites = [
                createStarSprite("#fcd34d", "rgba(252, 211, 77, 0.6)", 4, 0.32),
                createStarSprite("#fbbf24", "rgba(251, 191, 36, 0.5)", 5, 0.45),
                createStarSprite(isDarkTheme ? "#fef3c7" : "#f59e0b", "rgba(245, 158, 11, 0.4)", 4, 0.3)
            ];
        } else {
            sprites = [
                createStarSprite("#f5c242", "rgba(245, 194, 66, 0.55)", 4, 0.32),
                createStarSprite("#fbbf24", "rgba(251, 191, 36, 0.45)", 5, 0.45),
                createStarSprite(isDarkTheme ? "#fffbeb" : "#d97706", "rgba(217, 119, 6, 0.35)", 4, 0.35)
            ];
        }
    };
    buildSprites();

    const themeObserver = new MutationObserver(buildSprites);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    // Bề mặt nút bấm hứng hoa 5 cánh đậu nhẹ dịp Tết (Noel chỉ tuyết rơi thoáng, không đọng)
    const supportsLanding = mode === "tet-flower";
    const surfaceSelector = ".hero-buttons .btn, .btn-zalo-order, .btn-open-map, .btn-submit, .music-player button, .cta-item";
    const surfaces = [];
    const bursts = [];

    const getSurfaceInset = (el, r) => {
        const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 8;
        return Math.max(6, Math.min(radius * 0.85, r.height * 0.42, r.width * 0.22));
    };

    const setupSurfaces = () => {
        if (!supportsLanding) return;
        const els = document.querySelectorAll(surfaceSelector);
        els.forEach(el => {
            if (el.dataset.fxBound === "1") return;
            el.dataset.fxBound = "1";
            const s = {
                el,
                inset: 8,
                landed: [],
                maxFlowers: 2
            };

            const triggerBlow = () => {
                if (s.landed.length === 0) return;
                const r = el.getBoundingClientRect();
                if (r.width < 20 || r.height < 16) return;
                while (s.landed.length > 0) {
                    const fl = s.landed.pop();
                    bursts.push({
                        x: r.left + fl.offsetX,
                        y: r.top,
                        vx: (Math.random() - 0.35) * 85,
                        vy: -40 - Math.random() * 50,
                        life: 1,
                        size: fl.size,
                        rot: fl.rot,
                        rotS: (Math.random() - 0.5) * 4.5,
                        variant: fl.variant
                    });
                }
            };

            el.addEventListener("click", triggerBlow, { passive: true });
            el.addEventListener("mouseenter", triggerBlow, { passive: true });
            surfaces.push(s);
        });
    };

    if (supportsLanding) {
        setTimeout(setupSurfaces, 120);
    }

    // Mật độ ít, thoáng và tinh tế
    const count = mode === "snow"
        ? (isMobile ? 12 : 24)
        : mode === "tet-flower"
            ? (isMobile ? 8 : 14)
            : (isMobile ? 10 : 18);

    const flakes = [];
    const createFlake = (randomY) => {
        const depth = 0.38 + Math.random() * 0.62;
        const isSoft = mode === "snow" && depth < 0.52;
        const variant = mode === "snow"
            ? (isSoft ? 2 : (Math.random() < 0.55 ? 0 : 1))
            : mode === "tet-flower"
                ? (Math.random() < 0.58 ? 0 : 1)
                : Math.floor(Math.random() * sprites.length);
        const size = mode === "tet-flower"
            ? (13 + depth * 7)
            : isSoft
                ? (5.5 + depth * 8)
                : (10 + depth * 10);

        return {
            x: Math.random() * width,
            y: randomY ? Math.random() * height : -size - Math.random() * 50,
            depth,
            variant,
            size,
            vy: mode === "tet-flower" ? (18 + depth * 26) : (20 + depth * 36),
            vxBase: (Math.random() - 0.5) * 12,
            swayAmp: 10 + depth * 18,
            swaySpeed: 0.65 + Math.random() * 0.95,
            phase: Math.random() * Math.PI * 2,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.85,
            opacity: isSoft ? (0.35 + depth * 0.4) : (0.55 + depth * 0.38)
        };
    };

    for (let i = 0; i < count; i++) {
        flakes.push(createFlake(true));
    }

    let targetWind = 0;
    let currentWind = 0;
    if (!isMobile) {
        window.addEventListener("mousemove", (e) => {
            const norm = (e.clientX / Math.max(width, 1)) - 0.5;
            targetWind = norm * 22;
        }, { passive: true });
    }

    let rafId = null;
    let lastTime = performance.now();

    const tick = (now) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        currentWind += (targetWind - currentWind) * Math.min(dt * 2, 1);
        ctx.clearRect(0, 0, width, height);

        // Lấy danh sách bề mặt đang hiển thị trong khung nhìn (chỉ cho Tết hoa 5 cánh)
        const activeRects = [];
        if (supportsLanding && surfaces.length > 0) {
            for (let i = 0; i < surfaces.length; i++) {
                const s = surfaces[i];
                const r = s.el.getBoundingClientRect();
                if (r.width < 24 || r.height < 16 || r.bottom < 0 || r.top > height) continue;
                if (r.top < 66 && !s.el.closest(".music-player, .floating-cta")) continue;
                s.inset = getSurfaceInset(s.el, r);
                activeRects.push({ s, r });
            }
        }

        // 1. Vẽ bông hoa 5 cánh đang đậu trên nút (chỉ dịp Tết)
        if (supportsLanding) {
            for (let i = 0; i < activeRects.length; i++) {
                const { s, r } = activeRects[i];
                for (let j = 0; j < s.landed.length; j++) {
                    const fl = s.landed[j];
                    const sprite = sprites[fl.variant];
                    if (!sprite) continue;
                    ctx.save();
                    ctx.globalAlpha = 0.94;
                    ctx.translate(r.left + fl.offsetX, r.top);
                    ctx.rotate(fl.rot);
                    ctx.drawImage(sprite, -fl.size / 2, -fl.size / 2, fl.size, fl.size);
                    ctx.restore();
                }
            }
        }

        // 2. Cập nhật và vẽ hạt rơi
        for (let i = 0; i < flakes.length; i++) {
            const f = flakes[i];
            f.phase += f.swaySpeed * dt;
            f.rotation += f.rotSpeed * dt;
            const prevY = f.y;
            f.y += f.vy * dt;
            f.x += (f.vxBase + Math.sin(f.phase) * f.swayAmp + currentWind * f.depth) * dt;

            let landed = false;
            if (supportsLanding && activeRects.length > 0) {
                for (let j = 0; j < activeRects.length; j++) {
                    const { s, r } = activeRects[j];
                    const inset = s.inset || 8;
                    const x0 = r.left + inset;
                    const x1 = r.right - inset;
                    if (f.x >= x0 && f.x <= x1 && s.landed.length < s.maxFlowers && prevY <= r.top + 1 && f.y >= r.top - 1) {
                        const offsetX = f.x - r.left;
                        const tooClose = s.landed.some(fl => Math.abs(fl.offsetX - offsetX) < 42);
                        if (!tooClose && Math.random() < 0.7) {
                            s.landed.push({
                                offsetX,
                                size: f.size,
                                rot: f.rotation,
                                variant: f.variant
                            });
                            landed = true;
                            break;
                        }
                    }
                }
            }

            if (landed || f.y > height + f.size) {
                flakes[i] = createFlake(false);
                continue;
            }
            if (f.x < -f.size) f.x = width + f.size;
            else if (f.x > width + f.size) f.x = -f.size;

            const sprite = sprites[f.variant];
            ctx.save();
            ctx.globalAlpha = f.opacity;
            ctx.translate(f.x, f.y);
            if (!(mode === "snow" && f.variant === 2)) ctx.rotate(f.rotation);
            ctx.drawImage(sprite, -f.size / 2, -f.size / 2, f.size, f.size);
            ctx.restore();
        }

        // 3. Hạt tuyết rũ ra / hoa bay tung lên khi bấm nút
        for (let i = bursts.length - 1; i >= 0; i--) {
            const b = bursts[i];
            b.life -= dt * (mode === "snow" ? 1.45 : 0.95);
            if (b.life <= 0) {
                bursts.splice(i, 1);
                continue;
            }
            b.vy += 145 * dt;
            b.vx *= (1 - dt * 0.9);
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            ctx.save();
            ctx.globalAlpha = b.life;
            if (mode === "tet-flower" && sprites[b.variant]) {
                b.rot += b.rotS * dt;
                ctx.translate(b.x, b.y);
                ctx.rotate(b.rot);
                ctx.drawImage(sprites[b.variant], -b.size / 2, -b.size / 2, b.size, b.size);
            } else {
                ctx.fillStyle = isDarkTheme ? "#eef8ff" : "#6ab0e2";
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.size * 0.65, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        rafId = requestAnimationFrame(tick);
    };

    const start = () => {
        if (rafId !== null) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
    };

    const stop = () => {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
    };

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) stop();
        else start();
    });

    window.addEventListener("resize", resize, { passive: true });
    start();
}

// ==========================================
// 9. BẢN ĐỒ & CUỘN NHANH ĐẾN FORM ĐẶT HÀNG
// ==========================================
window.openMap = function() {
    const lat = 11.735306;
    const lng = 107.645083;
    const mapUrl = `https://www.google.com/maps?q=${lat},${lng}`;
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isMobile) {
        window.location.href = mapUrl;
    } else {
        window.open(mapUrl, "_blank", "noopener,noreferrer");
    }
};

window.openOrderForm = function(productValue) {
    const productSelect = document.getElementById("productSelect");
    const section = document.getElementById("order-form-section");

    if (productSelect && productValue) {
        productSelect.value = productValue;
        productSelect.dispatchEvent(new Event("change"));
    }
    if (section) {
        section.scrollIntoView({ behavior: "smooth", block: "start" });
        const nameInput = section.querySelector('input[name="name"]');
        if (nameInput) setTimeout(() => nameInput.focus({ preventScroll: true }), 450);
    }
};

// ==========================================
// 11. FORM ĐẶT HÀNG THÔNG MINH & GOOGLE SHEETS
// ==========================================
function initOrderForm() {
    const form = document.getElementById("orderForm");
    if (!form) return;

    const productSelect = form.querySelector('select[name="product"]');
    const packagingInput = form.querySelector('input[name="packaging"]');
    const packBtns = form.querySelectorAll(".pack-btn");
    const quantityInput = form.querySelector('input[name="quantity"]');
    const quantityLabel = document.getElementById("quantityLabel");
    const qtyMinus = form.querySelector("#qtyMinus");
    const qtyPlus = form.querySelector("#qtyPlus");
    const summaryDetail = document.getElementById("orderSummaryDetail");
    const summaryTotal = document.getElementById("orderSummaryTotal");
    const statusBox = document.getElementById("orderStatus");
    const btnSubmit = document.getElementById("btnSubmit");
    const defaultBtnText = btnSubmit ? btnSubmit.textContent : "Gửi đơn đặt hàng";

    // Hỗ trợ chọn sẵn sản phẩm từ query string (?product=30 | 40 | 50)
    const params = new URLSearchParams(window.location.search);
    const presetCode = params.get("product");
    const presetMap = { "30": "Rượu 30 độ", "40": "Rượu 40 độ", "50": "Rượu 50 độ" };
    if (presetCode && presetMap[presetCode] && productSelect) {
        productSelect.value = presetMap[presetCode];
    }

    let selectedPack = { label: "Chai 1 lít", unit: "chai", liters: 1 };

    const showStatus = (type, message) => {
        if (!statusBox) return;
        statusBox.className = `form-status show ${type}`;
        statusBox.textContent = message;
    };

    const getQuantity = () => {
        if (!quantityInput) return 1;
        const parsed = parseInt(quantityInput.value, 10);
        return Number.isNaN(parsed) || parsed < 1 ? 1 : Math.min(parsed, 100);
    };

    const setPackaging = (btn) => {
        if (!btn) return;
        selectedPack = {
            label: btn.dataset.pack || "Chai 1 lít",
            unit: btn.dataset.unit || "chai",
            liters: Number(btn.dataset.liters) || 1
        };
        if (packagingInput) packagingInput.value = selectedPack.label;
        if (quantityLabel) quantityLabel.textContent = `Số lượng (${selectedPack.unit}) *`;
        packBtns.forEach(b => {
            const isActive = b === btn;
            b.classList.toggle("active", isActive);
            b.setAttribute("aria-pressed", String(isActive));
        });
        updateSummary();
    };

    const updateSummary = () => {
        if (!productSelect || !summaryTotal) return;
        const productName = productSelect.value;
        const unitPrice = PRODUCT_PRICES[productName] || 20000;
        const qty = getQuantity();
        const totalLiters = qty * selectedPack.liters;
        const total = unitPrice * totalLiters;

        if (summaryDetail) {
            summaryDetail.textContent = `${productName} – ${qty} ${selectedPack.unit} (${selectedPack.label} = ${totalLiters} lít)`;
        }
        summaryTotal.textContent = formatVND(total);
    };

    packBtns.forEach(btn => {
        btn.addEventListener("click", () => setPackaging(btn));
    });

    if (quantityInput) {
        quantityInput.addEventListener("input", updateSummary);
        quantityInput.addEventListener("blur", () => {
            quantityInput.value = String(getQuantity());
            updateSummary();
        });
    }

    if (qtyMinus && quantityInput) {
        qtyMinus.addEventListener("click", () => {
            quantityInput.value = String(Math.max(1, getQuantity() - 1));
            updateSummary();
        });
    }

    if (qtyPlus && quantityInput) {
        qtyPlus.addEventListener("click", () => {
            quantityInput.value = String(Math.min(100, getQuantity() + 1));
            updateSummary();
        });
    }

    if (productSelect) {
        productSelect.addEventListener("change", updateSummary);
    }

    updateSummary();

    form.addEventListener("submit", function(e) {
        e.preventDefault();

        const phoneInput = form.querySelector('input[name="phone"]');
        const rawPhone = phoneInput ? phoneInput.value.replace(/[\s.-]/g, "") : "";
        const vnPhoneRegex = /^(0|\+84)[35789][0-9]{8}$/;

        if (!vnPhoneRegex.test(rawPhone)) {
            showStatus("error", "⚠️ Số điện thoại chưa đúng định dạng. Vui lòng kiểm tra lại.");
            if (phoneInput) phoneInput.focus();
            return;
        }

        if (statusBox) {
            statusBox.className = "form-status";
            statusBox.textContent = "";
        }

        btnSubmit.textContent = "Đang gửi đơn hàng...";
        btnSubmit.disabled = true;

        const formData = new FormData(form);
        formData.set("phone", rawPhone);

        // Giữ tương thích hoàn toàn với Google Apps Script hiện tại:
        // gộp quy cách đóng gói, số lượng & tạm tính vào đầu trường note
        const qty = getQuantity();
        const totalLiters = qty * selectedPack.liters;
        const productName = productSelect ? productSelect.value : "";
        const unitPrice = PRODUCT_PRICES[productName] || 20000;
        const total = unitPrice * totalLiters;
        const userNote = (formData.get("note") || "").toString().trim();
        const orderMeta = `[Quy cách: ${selectedPack.label} × ${qty} (${totalLiters} lít) | Tạm tính: ${formatVND(total)}]`;
        formData.set("note", userNote ? `${orderMeta} ${userNote}` : orderMeta);
        formData.set("packaging", selectedPack.label);
        formData.set("quantity", String(totalLiters));
        formData.set("packSummary", `${selectedPack.label} × ${qty} (${totalLiters} lít)`);
        formData.set("estimatedTotal", formatVND(total));

        const scriptURL = "https://script.google.com/macros/s/AKfycbxAQDk7PF5G2_mRwDnF0aCBN_mQ5LntTLZVyPa9iw2o6ykcYJashA_3CuF-QK-btjEfjQ/exec";

        fetch(scriptURL, { method: "POST", body: formData })
            .then(response => {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                return response.text();
            })
            .then(result => {
                if (result.trim().toLowerCase() === "success") {
                    showStatus("success", `🎉 Đặt hàng thành công (${productName} – ${qty} ${selectedPack.unit} ${selectedPack.label}, tạm tính ${formatVND(total)})! Rượu Cô Đào sẽ liên hệ lại với bạn sớm nhất.`);
                    form.reset();
                    if (quantityInput) quantityInput.value = "1";
                    if (packBtns.length > 0) setPackaging(packBtns[0]);
                    else updateSummary();
                } else {
                    showStatus("error", "⚠️ Có lỗi xảy ra khi xử lý đơn hàng. Bạn vui lòng thử lại hoặc nhắn Zalo 0395 193 922.");
                }
            })
            .catch(error => {
                console.error("Lỗi gửi đơn hàng:", error);
                showStatus("error", "⚠️ Lỗi kết nối mạng, chưa gửi được đơn hàng. Vui lòng kiểm tra kết nối hoặc nhắn Zalo 0395 193 922.");
            })
            .finally(() => {
                btnSubmit.textContent = defaultBtnText;
                btnSubmit.disabled = false;
            });
    });
}

// ==========================================
// 11B. CÔNG CỤ TÍNH TỶ LỆ NGÂM RƯỢU
// ==========================================
function initSoakCalculator() {
    const calc = document.getElementById("soakCalc");
    if (!calc) return;

    const ingredientSelect = document.getElementById("soakIngredient");
    const weightInput = document.getElementById("soakWeight");
    const weightChips = calc.querySelectorAll(".weight-chip");
    const degreeEl = document.getElementById("soakDegree");
    const litersEl = document.getElementById("soakLiters");
    const timeEl = document.getElementById("soakTime");
    const packEl = document.getElementById("soakPack");
    const tipEl = document.getElementById("soakTip");
    const orderBtn = document.getElementById("soakOrderBtn");

    const RECIPES = {
        "chuoi-hot": {
            degreeCode: "50",
            degreeName: "Rượu 50 độ",
            degreeLabel: "Rượu 50° (30.000 VND/lít)",
            minRatio: 4,
            maxRatio: 5,
            time: "3 – 6 tháng",
            tip: "Mẹo sơ chế: Chọn chuối hột rừng thái lát phơi khô tự nhiên, sao nhẹ trên lửa nhỏ cho dậy mùi rồi để nguội hẳn trước khi đổ rượu ngập mặt 5–7 cm."
        },
        "tao-meo-tuoi": {
            degreeCode: "40",
            degreeName: "Rượu 40 độ",
            degreeLabel: "Rượu 40° (25.000 VND/lít)",
            minRatio: 2,
            maxRatio: 3,
            time: "3 – 6 tháng",
            tip: "Mẹo sơ chế: Tỷ lệ trên áp dụng cho táo mèo tươi (nếu dùng táo mèo khô sẽ cần 4–5 lít/kg). Bỏ núm và chỗ dập, ngâm nước muối loãng rồi để thật ráo nước trước khi đổ rượu."
        },
        "dinh-lang-tuoi": {
            degreeCode: "50",
            degreeName: "Rượu 50 độ",
            degreeLabel: "Rượu 50° (30.000 VND/lít)",
            minRatio: 4,
            maxRatio: 5,
            time: "Từ 6 tháng trở lên",
            tip: "Mẹo sơ chế: Tỷ lệ trên áp dụng cho rễ đinh lăng tươi (củ khô dùng khoảng 7–8 lít/kg). Củ tươi nhiều nước dễ làm tụt độ cồn nên chọn rượu 50°; chà kỹ đất cát và tráng qua rượu trắng."
        },
        "ba-kich-tuoi": {
            degreeCode: "50",
            degreeName: "Rượu 50 độ",
            degreeLabel: "Rượu 50° (30.000 VND/lít)",
            minRatio: 4,
            maxRatio: 5,
            time: "3 – 6 tháng",
            tip: "Căn cứ sơ chế: Theo phương pháp bào chế cổ truyền (Dược điển Việt Nam), bắt buộc tách bỏ hoàn toàn phần lõi gỗ bên trong rễ ba kích, tráng nhanh qua rượu trắng và để ráo trước khi ngâm."
        },
        "mo-man": {
            degreeCode: "40",
            degreeName: "Rượu 40 độ",
            degreeLabel: "Rượu 40° (25.000 VND/lít)",
            minRatio: 2,
            maxRatio: 3,
            time: "3 – 6 tháng",
            tip: "Mẹo sơ chế: Chọn quả vừa chín tới, không dập nát, bỏ cuống và để ráo hoàn toàn. Có thể xen kẽ 300–500 g đường phèn cho mỗi kg quả nếu thích vị êm dịu."
        },
        "gung-nghe": {
            degreeCode: "40",
            degreeName: "Rượu 40 độ",
            degreeLabel: "Rượu 40° (25.000 VND/lít)",
            minRatio: 2,
            maxRatio: 3,
            time: "1 – 2 tháng",
            tip: "Lưu ý sử dụng: Thái lát mỏng hoặc đập dập giúp tinh chất ra nhanh. Rượu gừng/nghệ đậm đặc thường dùng nấu ăn hoặc xoa bóp ngoài da, không dùng uống lượng lớn."
        },
        "nam-lim-xanh": {
            degreeCode: "40",
            degreeName: "Rượu 40 độ",
            degreeLabel: "Rượu 40° (25.000 VND/lít)",
            minRatio: 8,
            maxRatio: 10,
            time: "1 – 3 tháng",
            tip: "Lưu ý liều lượng: Cắt bỏ phần gốc dính gỗ, dùng rượu 40° để giữ hương dịu nhẹ (100 g khô ~ 1 lít). Riêng đông trùng hạ thảo khô liều nhẹ hơn nhiều, chỉ 10–20 g/lít."
        }
    };

    const formatNum = (val) => {
        const rounded = Math.round(val * 10) / 10;
        return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(".", ",");
    };

    const updateCalc = () => {
        const recipe = RECIPES[ingredientSelect.value] || RECIPES["chuoi-hot"];
        const parsed = parseFloat(weightInput.value);
        const weight = Number.isNaN(parsed) || parsed < 0.1 ? 1 : Math.min(parsed, 100);

        const minL = weight * recipe.minRatio;
        const maxL = weight * recipe.maxRatio;
        const suggestedLiters = Math.max(1, Math.ceil(maxL));
        const unitPrice = PRODUCT_PRICES[recipe.degreeName] || 25000;

        let packText = "";
        if (suggestedLiters >= 25) {
            const cans = Math.ceil(suggestedLiters / 30);
            const totalCanLiters = cans * 30;
            packText = `${cans} can 30 lít (${totalCanLiters} lít • ~${formatVND(totalCanLiters * unitPrice)})`;
        } else {
            packText = `${suggestedLiters} chai 1 lít (~${formatVND(suggestedLiters * unitPrice)})`;
        }

        if (degreeEl) degreeEl.textContent = recipe.degreeLabel;
        if (litersEl) litersEl.textContent = `${formatNum(minL)} – ${formatNum(maxL)} lít`;
        if (timeEl) timeEl.textContent = recipe.time;
        if (packEl) packEl.textContent = packText;
        if (tipEl) tipEl.textContent = recipe.tip;
        if (orderBtn) {
            orderBtn.href = `san-pham.html?product=${recipe.degreeCode}#order-form-section`;
            orderBtn.textContent = `🛒 Đặt mua Rượu ${recipe.degreeCode}° ngay`;
        }

        weightChips.forEach(chip => {
            const chipVal = parseFloat(chip.dataset.weight);
            chip.classList.toggle("active", Math.abs(chipVal - weight) < 0.001);
        });
    };

    ingredientSelect.addEventListener("change", updateCalc);
    weightInput.addEventListener("input", updateCalc);
    weightInput.addEventListener("blur", () => {
        const parsed = parseFloat(weightInput.value);
        if (Number.isNaN(parsed) || parsed < 0.1) weightInput.value = "1";
        else if (parsed > 100) weightInput.value = "100";
        updateCalc();
    });

    weightChips.forEach(chip => {
        chip.addEventListener("click", () => {
            weightInput.value = chip.dataset.weight;
            updateCalc();
        });
    });

    updateCalc();
}

// ==========================================
// 12. CUỘN TRANG HIỆN TỪNG LỚP NỐI TIẾP
// ==========================================
function initScrollReveal() {
    if (
        (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) ||
        !("IntersectionObserver" in window)
    ) {
        return;
    }

    const revealGroups = [
        // Các lớp mở đầu Hero
        ".hero-text > *",
        ".hero-image",
        // Tiêu đề & mô tả từng phần
        ".section-header > *",
        "main > .section > .container > .sec-label, main > .section > .container > h1, main > .section > .container > .lead",
        // Nhóm thẻ nối tiếp
        ".grid > .card",
        ".grid > .product-card",
        ".product-list > .product-row",
        ".process-grid > .process-step",
        ".guide-grid > .guide-card",
        ".faq-list > .faq-item",
        ".web-list > .card",
        // Trang liên hệ, donate, form, CTA
        ".contact-section > .sec-label, .contact-section > h1, .contact-section > .contact-note, .contact-section > .contact-quick-info",
        ".qr-wrapper > .qr-item",
        ".map-box",
        ".btn-open-map",
        ".donate-box",
        ".order-card",
        ".calc-card",
        ".table-wrap",
        ".cta-banner"
    ];

    const targets = [];
    const seen = new Set();

    revealGroups.forEach(selector => {
        const nodes = document.querySelectorAll(selector);
        const byParent = new Map();

        nodes.forEach(el => {
            if (seen.has(el)) return;
            seen.add(el);
            const parent = el.parentElement || document.body;
            if (!byParent.has(parent)) byParent.set(parent, []);
            byParent.get(parent).push(el);
        });

        byParent.forEach(siblings => {
            siblings.forEach((el, idx) => {
                const baseDelay = el.classList.contains("hero-image") ? 180 : idx * 110;
                const delay = Math.min(baseDelay, 440);
                el.style.setProperty("--reveal-delay", `${delay}ms`);
                el.dataset.revealDelay = String(delay);
                el.classList.add("reveal");
                targets.push(el);
            });
        });
    });

    if (targets.length === 0) return;

    const revealElement = (el) => {
        if (!el.classList.contains("reveal") || el.classList.contains("is-visible")) return;
        el.classList.add("is-visible");
        const delay = Number(el.dataset.revealDelay) || 0;
        setTimeout(() => {
            el.classList.remove("reveal", "is-visible");
            el.style.removeProperty("--reveal-delay");
            delete el.dataset.revealDelay;
        }, delay + 700);
    };

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                revealElement(entry.target);
                obs.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.08,
        rootMargin: "0px 0px -32px 0px"
    });

    requestAnimationFrame(() => {
        targets.forEach(el => observer.observe(el));
    });
}

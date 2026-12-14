# Rượu Cô Đào – Bản Quản Lý Gọn Nhẹ Cho 2 Vợ Chồng (`demoWebRuou`)

Bản demo tinh gọn xây dựng trên giao diện gốc của **Rượu Cô Đào**, tối ưu đúng theo nhu cầu quản lý thực tế của **2 vợ chồng chủ cơ sở** — bỏ toàn bộ các mục rườm rà không cần thiết.

- **Xem trực tuyến (GitHub Pages):** https://atp-201.github.io/demoWebRuou/
- **Trang Quản lý riêng tư (2 Vợ Chồng):** `admin.html` *(tài khoản demo: `chong` hoặc `vo`, mã PIN: `1234`)*

## 4 Tính năng cốt lõi

1. **🔐 Bảo mật thông tin khách hàng (chỉ 2 vợ chồng truy cập)**
   - Khóa đăng nhập riêng cho **Anh (Chồng)** và **Chị Đào (Vợ)**.
   - Mặc định **che số điện thoại & địa chỉ chi tiết** (`0918 *** 789`) chống nhìn trộm khi mở máy trước mặt người khác, bấm 👁️ để xem và gọi điện / nhắn Zalo trực tiếp.
   - Ghi nhận **Nhật ký truy cập & thao tác** của 2 vợ chồng.

2. **📋 Quản lý đơn hàng & trạng thái thanh toán (`admin.html#orders`)**
   - Biết ngay đơn nào mới, khách **Đã thanh toán (VietQR)** hay **Chưa trả / COD**.
   - Xác nhận thanh toán 1 chạm hoặc test tự động báo tiền về qua VietQR.
   - Ghi nhanh đơn hàng khi khách gọi điện thoại / nhắn Zalo và in phiếu bán hàng.

3. **📊 Thống kê tự động theo Tháng / Quý / Năm (`admin.html#stats`)**
   - Chuyển đổi trực tiếp giữa **Theo Tháng (T1–T12)**, **Theo Quý (Q1–Q4)** và **Theo Năm (2025–2026)**.
   - Biểu đồ cột doanh thu, tách rõ tiền **Thực thu** vs **Chờ thu/COD**, phân tích sản lượng lít bán ra theo từng loại **30° / 40° / 50°** và xuất báo cáo Excel (CSV).

4. **🚚 Chuyển giao hàng tự động sang GHN / GHTK / Viettel Post (`admin.html#shipping`)**
   - Bấm 1 nút đẩy đơn sang hãng vận chuyển để shipper tự tới xã Bảo Lâm 5 lấy hàng (đỡ phải tự liên hệ từng bên).
   - In phiếu dán thùng khổ A6 hàng loạt có mã vạch, QR và tiền thu hộ COD.

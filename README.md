# Rượu Cô Đào – Bản Quản Lý Gọn Nhẹ (`demoWebRuou`)

Bản demo tinh gọn xây dựng trên giao diện gốc của **Rượu Cô Đào**, gồm giao diện bán hàng + tra cứu đơn bảo mật cho khách và trang quản lý riêng cho **Admin 1 & Admin 2**.

- **Xem trực tuyến (GitHub Pages):** https://atp-201.github.io/demoWebRuou/
- **Trang Quản trị riêng tư (`admin.html`):** tài khoản demo `admin1` (Admin 1) hoặc `admin2` (Admin 2), mã PIN: **`1234`**.

## Tính năng chính

1. **Giao diện Khách hàng (`index.html`, `san-pham.html`)**
   - Giữ nguyên giao diện Rượu Cô Đào gốc, bổ sung giỏ hàng gọn nhẹ & thanh toán VietQR / COD (không bắt khách tạo tài khoản).
   - **🔍 Tra cứu đơn hàng bảo mật**: khách nhập chính xác **Mã đơn hàng** (vd `RCD26121401`, `RCD26121103`) để xem trạng thái thanh toán và hành trình shipper GHN / GHTK / Viettel Post; ẩn thông tin cá nhân và không xem được đơn của người khác.

2. **Trang Quản trị riêng tư (`admin.html` — Admin 1 & Admin 2)**
   - **🔐 Khóa bảo mật & Che thông tin khách**: chỉ 2 tài khoản `Admin 1` và `Admin 2`, mặc định che SĐT/địa chỉ chống nhìn trộm, lưu nhật ký truy cập.
   - **📋 Đơn hàng & Thanh toán**: theo dõi đã trả tiền hay chưa, xác nhận 1 chạm, ghi nhanh đơn từ Zalo/ĐT.
   - **📊 Thống kê Tháng / Quý / Năm**: biểu đồ cột doanh thu, tách rõ thực thu vs COD, sản lượng 30°/40°/50° và xuất báo cáo Excel (CSV).
   - **🚚 Đẩy đơn tự động sang GHN / GHTK / Viettel Post**: tạo mã vận đơn & in phiếu dán thùng khổ A6 hàng loạt.

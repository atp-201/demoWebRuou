# Rượu Cô Đào – Demo Tách Riêng 2 Màn Hình Khách Hàng & Admin (`demoWebRuou`)

Hai màn hình được tách biệt hoàn toàn để dễ phân biệt trải nghiệm thực tế:

- **Cổng chọn màn hình:** https://atp-201.github.io/demoWebRuou/ (`index.html`)
- **Màn hình Khách hàng (công khai, sạch 100%, không có nút Admin):** https://atp-201.github.io/demoWebRuou/shop.html
- **Màn hình Admin riêng tư (`Admin 1` / `Admin 2`, PIN `1234`):** https://atp-201.github.io/demoWebRuou/admin.html

## Tính năng chính

1. **Màn hình Khách hàng (`shop.html`, `san-pham.html`, `cam-nang.html`...)**
   - Giữ nguyên giao diện Rượu Cô Đào gốc, không có bất kỳ nút quản trị nào.
   - Giỏ hàng & đặt mua nhanh kèm mã **VietQR** động (không bắt khách tạo tài khoản).
   - **🔍 Tra cứu đơn hàng bảo mật 2 lớp**: mã đơn sinh ngẫu nhiên (`RCD-7K9M-2P4X`), bắt buộc khớp **Mã đơn + SĐT đặt hàng**, tự động khóa sau 5 lần nhập sai và che thông tin cá nhân.

2. **Màn hình Admin (`admin.html` — Admin 1 & Admin 2)**
   - **🔐 Khóa bảo mật & Che thông tin khách**: chỉ 2 tài khoản `admin1` & `admin2`, mặc định che SĐT/địa chỉ chống nhìn trộm, lưu nhật ký truy cập.
   - **📋 Đơn hàng & Thanh toán**: đồng bộ tức thì theo thời gian thực khi khách đặt hàng ở tab bên kia.
   - **📊 Thống kê Tháng / Quý / Năm**: biểu đồ doanh thu, thực thu vs COD, sản lượng 30°/40°/50° và xuất Excel (CSV).
   - **🚚 Đẩy đơn sang GHN / GHTK / Viettel Post** & in phiếu dán thùng khổ A6.

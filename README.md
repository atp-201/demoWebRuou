# Rượu Cô Đào – Demo Hệ Thống TMĐT, Kho Vận, WooCommerce & Big Data (`demoWebRuou`)

Bản demo tương tác đầy đủ xây dựng trên giao diện gốc của **Rượu Cô Đào** (`ruou-co-dao`), minh họa trực quan 4 nhóm tính năng nâng cao của website thương mại điện tử & máy chủ doanh nghiệp:

- **Xem trực tuyến (GitHub Pages):** https://atp-201.github.io/demoWebRuou/
- **Trung tâm Quản trị (Admin Suite):** `admin.html`
- **Cổng Khách hàng & Tích điểm:** `tai-khoan.html`

## 4 Phân hệ Demo tương tác thật

1. **Quản trị bán hàng như sàn TMĐT (`index.html`, `san-pham.html`, `tai-khoan.html`, `admin.html#orders`)**
   - Khách hàng tự tạo tài khoản mới / đăng nhập / chuyển nhanh tài khoản mẫu (Đồng, Vàng, Kim Cương).
   - Tích điểm thành viên tự động, đổi điểm thành mã giảm giá, trừ điểm trực tiếp khi thanh toán.
   - Xem lịch sử đơn hàng & theo dõi trạng thái vận đơn.
   - Thanh toán **VietQR Tự động** kèm nút **Giả lập Webhook Ngân hàng báo có** (log JSON payload, tự duyệt đơn, tự trừ kho, tự cộng điểm).
   - **Xuất Hóa đơn điện tử VAT** tự động ký số (`1C26TCD`), hỗ trợ xem và in / lưu PDF trực tiếp.

2. **Tích hợp vận chuyển & quản lý kho cho nhiều nhân viên (`admin.html#shipping`, `admin.html#staff`)**
   - Tự động tính cước & đẩy đơn sang **GHN / GHTK / Viettel Post**, sinh mã vận đơn và xem API response.
   - **In mã vận đơn hàng loạt khổ A6** (mã vạch + mã QR + thông tin COD).
   - **Quản lý tồn kho đa quy cách** (Chai 1L / Can 30L), cảnh báo sắp hết hàng, nhập/xuất kho và sổ nhật ký kho (Stock Ledger).
   - **Phân quyền nhiều nhân viên (RBAC)** và **Cổng Cộng tác viên (CTV)**: chuyển vai trò trực tiếp (Chủ shop Admin / Thủ kho / CSKH / Cộng tác viên 12%) kèm link giới thiệu `?ref=CTV-LAN` và ma trận phân quyền.

3. **Giao diện WordPress / WooCommerce kéo-thả không đụng mã nguồn (`admin.html#cms`)**
   - Quản lý hàng trăm sản phẩm (có nút **Nạp nhanh 150 sản phẩm mẫu**), thêm/xóa sản phẩm mới và đồng bộ tức thì sang `san-pham.html`.
   - **Trình dựng bài viết kéo-thả (Drag & Drop Block Builder)** kiểu Elementor/Gutenberg: kéo thả block Tiêu đề, Đoạn văn, Ảnh, Khuyến mãi, Thẻ sản phẩm, Nút CTA; xuất bản trực tiếp ra trang `cam-nang.html`.

4. **Lưu dữ liệu lớn & xử lý nặng phía máy chủ (`admin.html#bigdata`)**
   - **CSDL 50.000 khách hàng** chạy Virtual Scrolling 60fps, tìm kiếm & lọc tốc độ mili-giây, xuất file CSV thực tế.
   - **Kho Media Cloud (S3/R2)** hỗ trợ tải lên ảnh & video thật từ máy tính (hoặc từ form đánh giá của khách hàng).
   - **Worker Queue & AI Server**: AI viết mô tả sản phẩm SEO & đẩy sang WooCommerce, xử lý ảnh đóng dấu Watermark + nén WebP thực tế trên Canvas, và chuyển đổi/xuất báo cáo 50.000 dòng theo lô.

## Chạy thử cục bộ

```bash
python -m http.server 8080
```
Sau đó mở `http://localhost:8080/` trong trình duyệt.

# Bộ quy tắc giao diện – Quỳnh Như Florist

Chốt ngày 19/11/2026. Giữ lâu dài. Chỉ đổi khi có lý do từ khách (xem mục 4).

## 1. Phần CỐ ĐỊNH (không đổi)

| Mục | Quy tắc |
|---|---|
| Màu chính | Hồng `#C2437A` (nút chính, chữ nhấn, nhãn) |
| Màu phụ | Xanh lá sage `#8EA58C` (đường viền, khung ảnh, icon); chữ màu xanh dùng `#4F6A4D` |
| Nền | Trắng phẳng `#FFFFFF` và trắng ngà `#F6F3F0`. Riêng phần đầu trang chủ: gradient bạch kim ánh ngọc trai (trắng – bạc, ánh hồng và xanh rất nhạt, hạt mịn). Mảng nhạt khác chỉ dùng hồng phấn `#F6D9E3` và sage nhạt `#EAF0E8` |
| Chữ | Tím than `#2B1E27`. Mọi cặp chữ/nền đạt độ tương phản ≥ 4.5:1 |
| Phông chữ | 2 họ: Cormorant Garamond (tiêu đề), Be Vietnam Pro (chữ thường). Không thêm họ thứ ba |
| Bố cục | Phần đầu trang chủ giữ như cũ (chủ web chốt 19/11/2026): bó hoa xanh tách nền giữa, chữ QUYNH NHU FLORIST mờ phía sau, "Tiệm hoa sáp nhỏ" góc trái, ghi chú góc phải, mũi tên và chấm chuyển mẫu. Bên dưới theo phong cách tối giản: 3 hàng ảnh thật 01·02·03, 5 ô mẫu, blog, băng ảnh cuối trang. Trang Sản phẩm: lưới thẻ ảnh nền trắng 4:5, bấm vào mở ảnh lớn thấy trọn bó |
| Hiệu ứng | Các khối hiện mượt khi kéo trang; phần đầu trang chuyển mẫu chậm 6 giây như cũ. Không lắc, không nổi lên xuống, không cánh hoa rơi. Máy bật giảm chuyển động: tắt hiệu ứng |
| Ảnh | Chỉ ảnh thật trong Drive "Hình hoa" do tiệm làm. Ảnh sản phẩm dùng ảnh chụp gốc (không tách nền, chủ web chốt 17/12), cắt khung 4:5, để nguyên thiệp/lời chúc trên ảnh (chủ web chốt 19/12: không cần làm mờ); ảnh blog giữ khung cảnh thật. |
| Giọng viết | Ngắn, thật, nói đúng điều khách cần: mẫu gì, đặt trước bao lâu, nhận ở đâu, nhắn ai. Không hoa mỹ, không tự khen, không hứa điều tiệm chưa xác nhận |

## 2. Phần ĐƯỢC THAY ĐỔI

- Nội dung: mẫu hoa theo mùa, bài blog, câu trả lời hỏi đáp, chính sách khi tiệm có thông tin mới.
- Trải nghiệm đặt hàng: tìm kiếm, bộ lọc, nút Zalo, thông tin giao nhận và thanh toán.
- Không đổi màu, phông, bố cục, hiệu ứng chỉ vì "muốn mới".

## 3. Bài blog

Mỗi bài phải qua checklist SEO 8 bước (`tools/seo-check.mjs`; build in kết quả, bài chưa đạt thì không đăng):

1. **Từ khóa chính:** có trong tiêu đề, H1 và đoạn đầu.
2. **Tiêu đề:** ≤ 60 ký tự.
3. **Mô tả:** 120–155 ký tự.
4. **Đường dẫn:** ngắn, không dấu, có từ khóa.
5. **Cấu trúc:** ngắn. ≥ 2 mục H2, đoạn ≤ 60 chữ, cả bài 120–450 chữ.
6. **Ảnh:** ảnh thật, có chữ thay thế mô tả.
7. **Thông tin đặt hàng:** nói rõ cách đặt (Zalo 0857 380 325) và thời gian đặt trước.
8. **Thật và đúng luật:** có ngày đăng, không chữ giữ chỗ, không từ cấm, không hứa độ bền hay giá khi chưa xác nhận.

Đăng tối đa 1 bài/ngày. Đặt giờ bằng trường `publishAt`, ví dụ `"2026-11-21T12:00:00+07:00"`.

## 4. Khi nào được đổi giao diện

- Đánh giá lại sau mỗi tuần (lần đầu: 26/11/2026).
- **Có phản hồi của khách** về web, ví dụ không tìm thấy mẫu, không biết cách đặt, chữ khó đọc:
  - ghi vào `MISSING-INFO.md` mục "Phản hồi khách": ngày, kênh, nội dung
  - sửa đúng chỗ khách nói
- **Không có phản hồi:** giữ nguyên giao diện, câu chữ và hình ảnh đang dùng.

## Trang riêng từng mẫu (17/12)
- Mỗi mẫu thật có trang `/san-pham/sp-XX/` (URL theo mã, đổi tên mẫu không hỏng link). Build tự tạo từ `assets/js/products.js`.
- Nội dung chỉ ghép từ dữ liệu thật: tên, loại hoa, màu, dịp, mô tả ảnh (`look`). Kích thước còn `[CHƯA CÓ` thì tự ẩn; có rồi tự hiện.
- Ở /san-pham bấm thẻ vẫn mở popup như cũ; popup có link "Xem trang riêng của mẫu". Thẻ "Mẫu đang có" ở trang chủ trỏ thẳng trang riêng.
- Đoạn mở đầu ngắn ngay dưới tên mẫu là đoạn để Google/AI trích — giữ dạng "Tên mẫu là … gồm … tông …".

## Đợt 23/12/2026
- Nền phần đầu trang chủ (slide 1): ảnh thật hai bó hồng pastel (hoa-bo-hong) phủ lớp trắng mờ; chữ QUYNH NHU FLORIST màu trắng mờ. Không dùng lại nền bạch kim.
- Trang từng mẫu có khung "Đặt mẫu này qua Zalo": web chỉ soạn tin nhắn trên máy khách, chép vào bộ nhớ rồi mở Zalo; không lưu, không gửi dữ liệu. Chưa có giá nên tin nhắn nhờ tiệm báo giá.
- Trang nhóm /hoa-sap/ (hub "Hoa sáp Thủ Dầu Một") và /hoa-sap/<nhóm>/ theo màu, loại hoa, kiểu — tự sinh từ products.js, nhóm dưới 3 mẫu không tạo trang.
- Địa chỉ đầy đủ luôn kèm "(khu vực Thủ Dầu Một – Bình Dương cũ)" (khóa addr_note trong i18n). Cách gọi ngắn: "Thủ Dầu Một – Bình Dương" (gạch ngang).
- Phí giao (chủ tiệm báo 23/12): 5 km đầu miễn phí, mỗi km tiếp theo 4.000đ. Khung Đặt qua Zalo tạm tính theo km khách nhập, km lẻ làm tròn lên; luôn ghi "tạm tính, tiệm xác nhận khi chốt đơn".

## Trang chủ: Mẫu tiêu biểu + Chuyện của tiệm (dựng sẵn 24/12, ẩn đến khi có ảnh)
- Kế hoạch đã duyệt: https://claude.ai/artifact/1aCEYJYDGZFx6RhrqyyFC1 (14 ảnh TB-01…08, CT-01…06).
- Mẫu tiêu biểu: ngay sau phần đầu trang; 8 ô ảnh tròn, mỗi ô dẫn tới /hoa-sap/<nhóm>/; chỉ hiện khi đủ cả 8 ô có ảnh và chữ.
- Chuyện của tiệm: thay khối blog; thẻ ngang 3:2 cuộn được, nút ‹ ›; hiện khi có ít nhất 3 thẻ; bài blog nối cuối hàng.
- Chữ trên thẻ chỉ ghi điều chủ tiệm xác nhận. Lớp CSS dùng tiền tố spot__ và tale__ (story__ đã dùng ở trang Giới thiệu).

## Trang chủ: đầu trang + đoạn "năm đầu tiên" + Mẫu tiêu biểu (bản 28/12/2026, theo mẫu chủ tiệm gửi)
- Chỉ trang chủ tiếng Việt. Trang tiếng Anh giữ đầu trang cũ.
- **Đầu trang (đoạn cao 200vh, khung dính ngay dưới menu):**
  - Ảnh nền: hoa ly đính đá (phóng to bằng Canva), hồng trắng và bó hoa xanh dương giấy đen, tự đổi mỗi 6 giây.
  - Không đặt chữ lớn trên ảnh (chủ tiệm bỏ chữ "Quỳnh Như Florist" ngày 27/12). Chỉ có dòng nhỏ "Tiệm hoa nhỏ tại Thủ Dầu Một – Bình Dương" màu đậm ở góc, kèm icon mạng xã hội. Thẻ h1 ẩn, chỉ cho Google đọc.
  - Cuộn xuống: ảnh phóng lên và nghiêng nhẹ, sau đó tách 6 lát trượt so le để lộ đoạn "năm đầu tiên" nằm bên dưới.
- **Đoạn "năm đầu tiên" `.band`:**
  - Kéo lên nằm dưới đầu trang.
  - Hai dải ảnh mẫu thật chạy ngược chiều theo tay cuộn. Ảnh lấy tự động từ các mẫu đang bán.
  - Số lăn 001→500 bó hoa, lấy theo câu "gần 500 bó hoa trong năm đầu" ở trang Giới thiệu. Con số đổi thì sửa `TOTAL` trong `initBand()` (assets/js/main.js) và sửa câu trong tools/pages/home.html.
  - Mũi tên hồng đảo chiều khi cuộn ngược. Cuối đoạn hiện "Gần 500 bó hoa. Năm đầu tiên.".
- **Mẫu tiêu biểu:**
  - Lưới kiểu tạp chí: 1 ô lớn và 7 ô nhỏ, ô cuối kéo dài 2 cột.
  - Số 01–08 và tên nhóm nằm trên ảnh, ảnh vuông góc.
  - Ảnh ô lớn có thêm cỡ 1200px.
- **Hiệu ứng cuộn:**
  - Cả trang dùng chung một vòng `requestAnimationFrame` (`scrollJobs` trong main.js).
  - Chỉ đổi transform và opacity, để máy yếu vẫn mượt.
- **Người bật "giảm chuyển động" (Windows tắt hiệu ứng):** vẫn chạy hiệu ứng cuộn ở đầu trang và đoạn 500 bó, vì chủ tiệm yêu cầu (27/12) và hiệu ứng chỉ chạy theo tay cuộn. Ảnh nền đổi thì không có hiệu ứng mờ dần.
- **Dải ảnh và số đếm (chủ tiệm chốt 27/12):** hai dải tự chạy đều, ngược chiều nhau, không cần cuộn (khoảng 45px/giây, nối vòng liền mạch, tạm dừng khi khuất màn hình). Số tự đếm 1 → 500 trong khoảng 2,6 giây ngay khi ảnh đầu trang tách xong. Cuộn đi hẳn rồi quay lại thì đếm lại từ đầu. Đoạn này cao 220vh.

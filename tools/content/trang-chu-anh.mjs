// ẢNH TRANG CHỦ — 2 khối theo kế hoạch hình ảnh chủ tiệm đã duyệt (23/12/2026)
// Ảnh: bỏ ảnh gốc vào assets/img/home/raw/ đặt tên tb-01.jpg … tb-08.jpg, ct-01.jpg … ct-06.jpg
//      rồi chạy: npm i --no-save sharp && node tools/images.mjs
// Chữ: thay các dòng "[CHƯA CÓ – …]" bên dưới bằng chữ thật.
// 24/12/2026: chủ tiệm cho bật Mẫu tiêu biểu bằng ảnh gốc 8 mẫu đang bán; thay bằng ảnh chụp mới cùng nền khi có.
// Luật bật (build tự kiểm): Mẫu tiêu biểu hiện khi đủ 8 ô có ảnh + chữ; Chuyện của tiệm hiện khi có ít nhất 3 thẻ đủ ảnh + chữ.
export const TIEU_BIEU_HEAD = { title: 'Mẫu tiêu biểu', sub: 'Chọn theo màu hoặc loại hoa bạn thích.' };
export const TIEU_BIEU = [
  { code: 'tb-01', label: 'Màu hồng', group: 'mau-hong', alt: 'Bó hồng búp phấn nơ lụa (SP-05)' },
  { code: 'tb-02', label: 'Màu trắng', group: 'mau-trang', alt: 'Bó hồng trắng điểm phấn lót ren (SP-17)' },
  { code: 'tb-03', label: 'Xanh dương', group: 'mau-xanh-duong', alt: 'Bó hoa xanh dương giấy đen (SP-20)' },
  { code: 'tb-04', label: 'Màu vàng', group: 'mau-vang', alt: 'Bó hồng vàng nơ đỏ (SP-11)' },
  { code: 'tb-05', label: 'Hoa ly', group: 'hoa-ly', alt: 'Bó hồng phấn điểm hoa ly – cúc trắng (SP-04)' },
  { code: 'tb-06', label: 'Cẩm tú cầu', group: 'cam-tu-cau', alt: 'Túi cẩm tú cầu hồng nơ lụa (SP-16)' },
  { code: 'tb-07', label: 'Túi hoa', group: 'tui-hoa', alt: 'Túi hoa ly hồng lót ren (SP-03)' },
  { code: 'tb-08', label: 'Cẩm chướng', group: 'cam-chuong', alt: 'Bó hồng phấn – cẩm chướng lót ren (SP-06)' },
];
export const CHUYEN_HEAD = { title: 'Chuyện của tiệm', sub: 'Những người và những bó hoa đứng sau Quỳnh Như.' };
// link: để trống, hoặc đường dẫn bài blog, ví dụ '/blog/bo-hong-sap-phan-no-lua/'
// 24/12/2026: CT-01…04 dùng ảnh thật đang có (tạm) và chữ lấy từ điều đã ghi ở trang Giới thiệu / Chính sách. CT-05, CT-06: chủ tiệm giao mình tự xử lý, chữ lấy từ điều đã xác nhận (giữ kín người tặng; hoa sáp giữ dáng lâu).
export const CHUYEN = [
  { code: 'ct-01', title: 'Gần 500 bó hoa trong năm đầu', line: 'Chưa tới một năm, tiệm đã gửi gần 500 bó hoa đến khách.', alt: 'Hộp hồng đỏ nơ lụa đóng sẵn cạnh túi giấy, chờ giao', link: '/gioi-thieu/' },
  { code: 'ct-02', title: 'Làm đúng như hình', line: 'Tiệm làm sát với mẫu đã thống nhất cùng bạn.', alt: 'Cận cảnh bó hoa xanh dương giấy đen cạnh túi giấy', link: '/gioi-thieu/' },
  { code: 'ct-03', title: 'Kiểm tra kỹ trước khi giao', line: 'Cần chỉnh 1–5 bông, tiệm hỗ trợ nếu đủ nguyên liệu.', alt: 'Bó hồng nhiều lớp giấy, hoa ly viền ren (SP-08)', link: '/chinh-sach/#giao-nhan-h' },
  { code: 'ct-04', title: 'Dám nói “chưa phù hợp”', line: 'Mẫu chưa hợp dịp, tiệm góp ý và cùng bạn chọn lại.', alt: 'Bó hoa nhiều màu lót ren (SP-13)', link: '/gioi-thieu/' },
  { code: 'ct-05', title: 'Giao bất ngờ, giữ kín người tặng', line: 'Bạn dặn khi đặt, tiệm giữ kín tên người tặng.', alt: 'Túi hoa ly hồng – cúc trắng (SP-10)', link: '/chinh-sach/#giao-nhan-h' },
  { code: 'ct-06', title: 'Hoa sáp giữ dáng lâu', line: 'Món quà ở lại bên người nhận thật lâu sau ngày trao.', alt: 'Bó hồng trắng điểm hồng phấn, lót ren (SP-09)', link: '/gioi-thieu/' },
];

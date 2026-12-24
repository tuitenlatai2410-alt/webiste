// ẢNH TRANG CHỦ — 2 khối theo kế hoạch hình ảnh chủ tiệm đã duyệt (23/12/2026)
// Ảnh: bỏ ảnh gốc vào assets/img/home/raw/ đặt tên tb-01.jpg … tb-08.jpg, ct-01.jpg … ct-06.jpg
//      rồi chạy: npm i --no-save sharp && node tools/images.mjs
// Chữ: thay các dòng "[CHƯA CÓ – …]" bên dưới bằng chữ thật.
// Luật bật (build tự kiểm): Mẫu tiêu biểu hiện khi đủ 8 ô có ảnh + chữ; Chuyện của tiệm hiện khi có ít nhất 3 thẻ đủ ảnh + chữ.
export const TIEU_BIEU_HEAD = { title: 'Mẫu tiêu biểu', sub: 'Chọn theo màu hoặc loại hoa bạn thích.' };
export const TIEU_BIEU = [
  { code: 'tb-01', label: 'Màu hồng', group: 'mau-hong', alt: '[CHƯA CÓ – mô tả ảnh TB-01]' },
  { code: 'tb-02', label: 'Màu trắng', group: 'mau-trang', alt: '[CHƯA CÓ – mô tả ảnh TB-02]' },
  { code: 'tb-03', label: 'Xanh dương', group: 'mau-xanh-duong', alt: '[CHƯA CÓ – mô tả ảnh TB-03]' },
  { code: 'tb-04', label: 'Màu vàng', group: 'mau-vang', alt: '[CHƯA CÓ – mô tả ảnh TB-04]' },
  { code: 'tb-05', label: 'Hoa ly', group: 'hoa-ly', alt: '[CHƯA CÓ – mô tả ảnh TB-05]' },
  { code: 'tb-06', label: 'Cẩm tú cầu', group: 'cam-tu-cau', alt: '[CHƯA CÓ – mô tả ảnh TB-06]' },
  { code: 'tb-07', label: 'Túi hoa', group: 'tui-hoa', alt: '[CHƯA CÓ – mô tả ảnh TB-07]' },
  { code: 'tb-08', label: 'Cẩm chướng', group: 'cam-chuong', alt: '[CHƯA CÓ – mô tả ảnh TB-08]' },
];
export const CHUYEN_HEAD = { title: 'Chuyện của tiệm', sub: 'Những người và những bó hoa đứng sau Quỳnh Như.' };
// link: để trống, hoặc đường dẫn bài blog, ví dụ '/blog/bo-hong-sap-phan-no-lua/'
export const CHUYEN = [
  { code: 'ct-01', title: '[CHƯA CÓ – tiêu đề thẻ Ngày đầu mở tiệm]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-01]', link: '' },
  { code: 'ct-02', title: '[CHƯA CÓ – tiêu đề thẻ Bàn làm hoa]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-02]', link: '' },
  { code: 'ct-03', title: '[CHƯA CÓ – tiêu đề thẻ Từ cánh sáp đến bó hoa]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-03]', link: '' },
  { code: 'ct-04', title: '[CHƯA CÓ – tiêu đề thẻ Bó hoa đầu tiên]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-04]', link: '' },
  { code: 'ct-05', title: '[CHƯA CÓ – tiêu đề thẻ Gần 500 bó hoa]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-05]', link: '' },
  { code: 'ct-06', title: '[CHƯA CÓ – tiêu đề thẻ Một đơn đáng nhớ]', line: '[CHƯA CÓ – một dòng mô tả]', alt: '[CHƯA CÓ – mô tả ảnh CT-06]', link: '' },
];

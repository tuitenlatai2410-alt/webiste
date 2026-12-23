// CHÍNH SÁCH — trang /chinh-sach/
// - Mục nào còn chữ "[CHƯA CÓ" thì build tự ẩn cả mục. Trang không còn mục nào thì không tạo trang,
//   không có trong thanh tiện ích, menu cuối trang và sitemap.
// - Đề xuất: không in số tài khoản ngân hàng lên web; gửi qua Zalo khi chốt mẫu.
export default function policy({ C, FORM_ON, WISH_ON, ANALYTICS_ON }) {
  return [
    { id: 'thanh-toan', title: 'Thanh toán', paras: [
      'Khi chốt mẫu, bạn đặt cọc trước 50% giá trị đơn. Phần còn lại thanh toán sau khi nhận hoa.',
      'Tiệm báo số tiền cọc và cách gửi cọc qua Zalo khi chốt mẫu.',
    ] },
    { id: 'giao-nhan', title: 'Giao nhận và đóng gói', paras: [
      'Bạn nhận hoa tại tiệm, hoặc nhờ tiệm giao trong khu vực Bình Dương cũ (nay thuộc TP. Hồ Chí Minh).',
      'Tiệm giao theo hai khung giờ: trưa 12:30 – 13:15 và tối 18:30 – 23:00. Tiệm không có giao hỏa tốc; đơn trong ngày được giao theo hai khung giờ này.',
      'Phí giao tính theo khoảng cách từ tiệm: 5 km đầu miễn phí, mỗi km tiếp theo 4.000đ. Ví dụ 8 km: 12.000đ. Tiệm xác nhận phí khi chốt đơn qua Zalo.',
      'Tiệm giữ kín tên người tặng nếu bạn muốn tặng bất ngờ.',
      'Mỗi bó hoa được tiệm kiểm tra kỹ trước khi giao. Nếu nhận tại tiệm, bạn xem và xác nhận hoa trước khi mang về.',
    ] },
    { id: 'doi-sua', title: 'Đổi, sửa mẫu', paras: [
      'Nếu cần chỉnh 1 – 5 bông, tiệm hỗ trợ chỉnh khi còn đủ nguyên vật liệu.',
    ] },
    { id: 'bao-mat', title: 'Bảo mật dữ liệu', paras: [
      FORM_ON
        ? '[CHƯA CÓ – chính sách dữ liệu cho form đặt hoa (Web3Forms)]'
        : 'Website không có form thu thông tin: web không yêu cầu bạn nhập họ tên, số điện thoại hay địa chỉ.',
      'Khi bạn nhắn tin cho tiệm qua Zalo, Facebook, Instagram hoặc TikTok, cuộc trò chuyện diễn ra trên các nền tảng đó và theo chính sách riêng của từng nền tảng.',
      'Khung "Đặt mẫu này qua Zalo" trên trang từng mẫu chỉ soạn tin nhắn ngay trên máy bạn. Web không lưu và không gửi những gì bạn điền; tin nhắn chỉ đến tiệm khi bạn tự dán và gửi trong Zalo.',
      ...(WISH_ON ? ['Danh sách mẫu yêu thích (nút trái tim) chỉ lưu trên trình duyệt của bạn, không gửi về tiệm. Muốn xóa, bạn bỏ tim từng mẫu hoặc xóa dữ liệu trang web trong trình duyệt.'] : []),
      'Trình duyệt lưu một ghi chú nhỏ trong phiên truy cập để màn chào chỉ hiện một lần; ghi chú này không chứa thông tin cá nhân.',
      ANALYTICS_ON
        ? 'Web dùng Cloudflare Web Analytics để đếm lượt xem trang theo số tổng (trang nào được xem, khách đến từ đâu). Công cụ này không dùng cookie, không theo dõi từng người và không thu họ tên, số điện thoại. Web không dùng công cụ quảng cáo.'
        : 'Web không dùng công cụ quảng cáo hay đo lượt truy cập.',
      'Máy chủ của web (Cloudflare) có thể ghi nhật ký kỹ thuật như địa chỉ IP để vận hành và bảo vệ web.',
      `Bạn có câu hỏi về dữ liệu, vui lòng nhắn Zalo ${C.PHONE_DISPLAY}.`,
    ] },
  ];
}

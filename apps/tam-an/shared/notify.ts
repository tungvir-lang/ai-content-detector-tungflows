// Nội dung thông báo đẩy (push/SMS/Zalo OA). Màn hình khóa điện thoại ai cũng nhìn
// thấy, nên thông báo của bệnh viện tâm thần không bao giờ ghi chẩn đoán, tên thuốc,
// tên khoa hay số tiền. Nội dung chi tiết chỉ hiện sau khi mở app và mở khóa.

import type { NotificationKind } from './domain';

const NEUTRAL: Record<NotificationKind, string> = {
  ket_qua: 'Bạn có thông tin mới từ bệnh viện',
  thanh_toan: 'Bạn có một khoản cần xác nhận',
  lich_hen: 'Bạn có lịch hẹn sắp tới',
  thuoc: 'Đến giờ nhắc việc của bạn',
  hanh_trinh: 'Bạn có cập nhật mới',
};

/** Tiêu đề hiển thị trên màn hình khóa. */
export function lockScreenText(kind: NotificationKind): string {
  return NEUTRAL[kind];
}

// Cấu hình triển khai. Đặt qua biến môi trường VITE_* lúc build (file .env.local).

export const APP_NAME = 'Tâm An';

export const HOSPITAL_NAME = import.meta.env.VITE_HOSPITAL_NAME ?? 'Bệnh viện Sức khỏe Tâm thần Thái Bình';

/** Số đường dây nóng chính thức của bệnh viện. Để trống thì app chỉ hiện 115. */
export const HOSPITAL_HOTLINE: string = import.meta.env.VITE_HOSPITAL_HOTLINE ?? '';

/**
 * Địa chỉ cổng tích hợp. Để trống: chạy chế độ demo, dữ liệu giả lập ngay trong trình duyệt.
 * "/": cổng cùng địa chỉ với app (qua proxy của Vite khi phát triển, hoặc cùng tên miền khi triển khai).
 */
export const API_BASE: string = import.meta.env.VITE_API_BASE ?? '';

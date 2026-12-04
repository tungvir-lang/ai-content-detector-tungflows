// Bộ câu hỏi PHQ-9 tự đánh giá triệu chứng trầm cảm (Kroenke, Spitzer, Williams 2001;
// dùng miễn phí, không cần xin phép). Bản dịch dưới đây là bản làm việc của dự án:
// trước khi đưa vào sử dụng phải thay bằng bản tiếng Việt đã được chuẩn hóa và được
// Hội đồng chuyên môn bệnh viện duyệt.
//
// Đây là công cụ sàng lọc, KHÔNG phải chẩn đoán. Câu 9 khác 0 luôn kích hoạt luồng an
// toàn, bất kể tổng điểm.

export const PHQ9_STEM = 'Trong 2 tuần qua, bạn có thường gặp những vấn đề dưới đây không?';

export const PHQ9_ITEMS = [
  'Ít hứng thú hoặc không thấy vui khi làm việc gì',
  'Cảm thấy buồn, chán nản hoặc tuyệt vọng',
  'Khó ngủ, ngủ không yên giấc, hoặc ngủ quá nhiều',
  'Cảm thấy mệt mỏi hoặc thiếu năng lượng',
  'Ăn không ngon miệng hoặc ăn quá nhiều',
  'Cảm thấy tệ về bản thân, nghĩ mình là người thất bại hoặc đã làm bản thân, gia đình thất vọng',
  'Khó tập trung vào việc gì đó, như đọc báo hay xem tivi',
  'Đi lại hoặc nói chậm đến mức người khác nhận thấy; hoặc ngược lại, bồn chồn, đứng ngồi không yên hơn thường lệ',
  'Có ý nghĩ rằng mình chết đi thì tốt hơn, hoặc ý nghĩ tự làm hại bản thân theo cách nào đó',
] as const;

export const PHQ9_OPTIONS = ['Không ngày nào', 'Vài ngày', 'Hơn một nửa số ngày', 'Gần như mỗi ngày'] as const;

export type Phq9Band = 'toi_thieu' | 'nhe' | 'trung_binh' | 'trung_binh_nang' | 'nang';

export interface Phq9Result {
  score: number;
  band: Phq9Band;
  bandLabel: string;
  /** Câu 9 > 0: hiện ngay thông tin hỗ trợ khẩn cấp và khuyến khích liên hệ. */
  safetyFlag: boolean;
  advice: string;
}

const BANDS: { max: number; band: Phq9Band; label: string; advice: string }[] = [
  { max: 4, band: 'toi_thieu', label: 'Tối thiểu', advice: 'Tiếp tục giữ nhịp sinh hoạt, ngủ đủ giấc và theo dõi cảm xúc của bạn.' },
  { max: 9, band: 'nhe', label: 'Nhẹ', advice: 'Nên tự theo dõi thêm 2 tuần. Nếu không cải thiện, hãy đặt lịch trao đổi với bác sĩ.' },
  { max: 14, band: 'trung_binh', label: 'Trung bình', advice: 'Bạn nên đặt lịch khám để bác sĩ đánh giá đầy đủ.' },
  { max: 19, band: 'trung_binh_nang', label: 'Trung bình – nặng', advice: 'Bạn nên được bác sĩ chuyên khoa thăm khám sớm. Hãy đặt lịch trong tuần này.' },
  { max: 27, band: 'nang', label: 'Nặng', advice: 'Bạn nên đến khám chuyên khoa càng sớm càng tốt. Đừng ở một mình với những cảm xúc này.' },
];

export function scorePhq9(answers: number[]): Phq9Result {
  if (answers.length !== PHQ9_ITEMS.length || answers.some((a) => !Number.isInteger(a) || a < 0 || a > 3)) {
    throw new Error('Cần đủ 9 câu trả lời, mỗi câu từ 0 đến 3');
  }
  const score = answers.reduce((s, a) => s + a, 0);
  const b = BANDS.find((x) => score <= x.max)!;
  return { score, band: b.band, bandLabel: b.label, safetyFlag: answers[8] > 0, advice: b.advice };
}

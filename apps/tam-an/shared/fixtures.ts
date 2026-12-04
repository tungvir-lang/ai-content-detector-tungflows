// Dữ liệu minh họa. Toàn bộ người bệnh, bác sĩ, mã số và số liệu đều là giả lập;
// không lấy từ HIS thật. Ngày giờ tính lệch so với hôm nay để bản demo luôn "đang diễn ra".

import type {
  Appointment,
  AppNotification,
  ChargeLine,
  DiagnosticReport,
  DoseLog,
  Encounter,
  Invoice,
  MedicationRequest,
  Payment,
  Profile,
  VitalSign,
} from './domain';
import { makeReference } from './reconcile';
import { vnAt, vnYmd } from './time';

export interface Seed {
  profiles: Profile[];
  encounters: Encounter[];
  reports: DiagnosticReport[];
  charges: ChargeLine[];
  invoices: Invoice[];
  payments: Payment[];
  meds: MedicationRequest[];
  doses: DoseLog[];
  appointments: Appointment[];
  notifications: AppNotification[];
}

export const DEMO_PATIENT_SELF = 'BN-26-004521';
export const DEMO_PATIENT_FATHER = 'BN-26-003870';

export function buildSeed(now: Date): Seed {
  const at = (d: number, hm = '08:00') => vnAt(now, d, hm);
  const SELF = DEMO_PATIENT_SELF;
  const DAD = DEMO_PATIENT_FATHER;
  const NT = 'NT-26-001952';
  const NGT = 'NGT-26-018804';

  const profiles: Profile[] = [
    {
      patient: {
        id: SELF,
        fullName: 'Trần Thu Hà',
        birthDate: '1991-05-14',
        gender: 'nu',
        idMasked: '*********0123',
        bhyt: { number: 'GD4343401234567', validTo: '2027-12-31', coverage: 0.8 },
      },
      relationship: 'ban_than',
      scopes: ['xem_ket_qua', 'thanh_toan', 'nhan_thong_bao', 'dat_lich', 'xem_hanh_trinh'],
      consent: { method: 'chu_tai_khoan', at: at(-400) },
    },
    {
      patient: {
        id: DAD,
        fullName: 'Trần Văn Minh',
        birthDate: '1963-08-02',
        gender: 'nam',
        idMasked: '*********4417',
        bhyt: { number: 'GD4343409876543', validTo: '2027-06-30', coverage: 0.8 },
      },
      relationship: 'cha',
      scopes: ['xem_ket_qua', 'thanh_toan', 'nhan_thong_bao', 'dat_lich', 'xem_hanh_trinh'],
      consent: { method: 'otp', at: at(-8, '13:00') },
    },
  ];

  const sleep = [3.5, 4, 4, 4.5, 5, 5.5, 5.5, 6, 6];
  const pulse = [92, 88, 86, 85, 82, 80, 80, 78, 76];
  const vitals: VitalSign[] = sleep.map((s, i) => ({
    at: at(i - 8, '06:30'),
    pulse: pulse[i],
    systolic: 135 - i,
    diastolic: 86 - Math.round(i * 0.6),
    temperature: [36.6, 36.8, 36.7, 36.6, 36.7, 36.6, 36.8, 36.7, 36.6][i],
    sleepHours: s,
  }));

  const encounters: Encounter[] = [
    {
      id: NT,
      patientId: DAD,
      class: 'noi_tru',
      status: 'dang_dieu_tri',
      department: 'Khoa Tâm thần Nam',
      room: 'Buồng 3',
      bed: 'Giường 12',
      attendingDoctor: 'BS.CKII Nguyễn Đức An',
      diagnosis: { code: 'F33.2', label: 'Rối loạn trầm cảm tái diễn, giai đoạn hiện tại nặng' },
      startedAt: at(-8, '07:45'),
      expectedDischargeAt: at(6, '09:00'),
      events: [
        { id: 'e1', at: at(-8, '07:45'), stage: 'tiep_don', source: 'HIS', title: 'Tiếp đón bằng CCCD gắn chip tại kiosk', detail: 'Thẻ BHYT được xác thực tự động qua Cổng giám định BHYT.' },
        { id: 'e2', at: at(-8, '08:20'), stage: 'kham', source: 'EMR', title: 'Khám chuyên khoa tâm thần', detail: 'Bác sĩ chỉ định nhập viện điều trị nội trú.' },
        { id: 'e3', at: at(-8, '08:40'), stage: 'can_lam_sang', source: 'HIS', title: 'Chỉ định cận lâm sàng', detail: 'Công thức máu, sinh hóa máu, điện tim, điện não đồ, trắc nghiệm BECK.' },
        { id: 'e4', at: at(-8, '11:15'), stage: 'can_lam_sang', source: 'LIS', title: 'Đã có kết quả xét nghiệm máu' },
        { id: 'e5', at: at(-8, '13:30'), stage: 'nhap_vien', source: 'NGAN_HANG', title: 'Nộp tạm ứng 2.000.000 đ qua mã QR', detail: 'Ngân hàng báo có, hệ thống tự đối soát sau 6 giây.' },
        { id: 'e6', at: at(-8, '14:00'), stage: 'nhap_vien', source: 'HIS', title: 'Nhập Khoa Tâm thần Nam', detail: 'Buồng 3, giường 12. Điều dưỡng hướng dẫn nội quy và giờ thăm nuôi.' },
        { id: 'e7', at: at(-7, '08:30'), stage: 'dieu_tri', source: 'EMR', title: 'Bác sĩ lập kế hoạch điều trị' },
        { id: 'e8', at: at(-6, '16:00'), stage: 'dieu_tri', source: 'EMR', title: 'Bác sĩ trao đổi kết quả trắc nghiệm với gia đình' },
        { id: 'e9', at: at(-5, '09:30'), stage: 'dieu_tri', source: 'EMR', title: 'Bắt đầu liệu pháp tâm lý nhóm', detail: '5 buổi mỗi tuần, mỗi buổi 60 phút.' },
        { id: 'e10', at: at(-1, '10:00'), stage: 'dieu_tri', source: 'EMR', title: 'Đánh giá lại bằng thang Hamilton', detail: 'Bác sĩ sẽ trao đổi kết quả trong buổi họp gia đình.' },
        { id: 'e11', at: at(0, '08:30'), stage: 'dieu_tri', source: 'EMR', title: 'Khám buồng sáng nay', detail: 'Ngủ được khoảng 6 giờ, ăn uống khá hơn. Tiếp tục phác đồ hiện tại.' },
      ],
      todayPlan: [
        { time: '06:30', kind: 'sinh_hieu', title: 'Đo mạch, huyết áp, nhiệt độ' },
        { time: '07:30', kind: 'thuoc', title: 'Uống thuốc buổi sáng', note: 'Điều dưỡng phát thuốc và xác nhận trên bệnh án điện tử' },
        { time: '08:30', kind: 'kham', title: 'Bác sĩ khám buồng' },
        { time: '09:30', kind: 'tri_lieu', title: 'Liệu pháp tâm lý nhóm' },
        { time: '11:00', kind: 'an_uong', title: 'Suất ăn bệnh lý' },
        { time: '14:30', kind: 'tri_lieu', title: 'Hoạt động trị liệu: vẽ, làm vườn' },
        { time: '16:00', kind: 'tham_nuoi', title: 'Giờ thăm nuôi 16:00–18:00', note: 'Mang theo CCCD. Không mang dây, vật sắc nhọn, đồ thủy tinh, bật lửa.' },
        { time: '20:00', kind: 'thuoc', title: 'Uống thuốc buổi tối' },
      ],
      vitals,
      discharge: { summarySigned: false, prescriptionReady: false, familyMeetingDone: false, safetyPlanReviewed: false },
    },
    {
      id: NGT,
      patientId: SELF,
      class: 'ngoai_tru',
      status: 'theo_doi',
      department: 'Khoa Khám bệnh',
      room: 'Phòng khám số 4',
      attendingDoctor: 'BS. Phạm Thu Trang',
      diagnosis: { code: 'F41.1', label: 'Rối loạn lo âu lan tỏa' },
      startedAt: at(-24, '07:30'),
      endedAt: at(-24, '10:15'),
      events: [
        { id: 'o1', at: at(-24, '07:30'), stage: 'tiep_don', source: 'APP', title: 'Đặt lịch qua app, đến quét mã QR tại kiosk' },
        { id: 'o2', at: at(-24, '07:55'), stage: 'kham', source: 'EMR', title: 'Khám chuyên khoa' },
        { id: 'o3', at: at(-24, '08:10'), stage: 'can_lam_sang', source: 'HIS', title: 'Trắc nghiệm Zung, xét nghiệm hormone tuyến giáp' },
        { id: 'o4', at: at(-24, '09:40'), stage: 'ke_don', source: 'EMR', title: 'Kết luận và kê đơn điện tử 30 ngày', detail: 'Đơn đã liên thông lên Hệ thống đơn thuốc quốc gia.' },
        { id: 'o5', at: at(-24, '09:55'), stage: 'nhan_thuoc', source: 'NGAN_HANG', title: 'Thanh toán 65.800 đ qua mã QR, nhận thuốc tại quầy' },
      ],
    },
  ];

  const lab = 'Khoa Xét nghiệm';
  const reports: DiagnosticReport[] = [
    {
      id: 'r1', encounterId: NT, patientId: DAD, kind: 'xet_nghiem', title: 'Tổng phân tích tế bào máu',
      orderedAt: at(-8, '08:40'), resultAt: at(-8, '10:50'), performer: lab, sensitive: false, signedBy: 'KTV. Đỗ Thị Lan',
      conclusion: 'Các chỉ số trong giới hạn bình thường.',
      observations: [
        { code: 'WBC', name: 'Bạch cầu', value: '7,2', unit: 'G/L', refRange: '4,0–10,0' },
        { code: 'RBC', name: 'Hồng cầu', value: '4,6', unit: 'T/L', refRange: '4,2–5,4' },
        { code: 'HGB', name: 'Huyết sắc tố', value: '138', unit: 'g/L', refRange: '130–170' },
        { code: 'PLT', name: 'Tiểu cầu', value: '245', unit: 'G/L', refRange: '150–400' },
      ],
    },
    {
      id: 'r2', encounterId: NT, patientId: DAD, kind: 'xet_nghiem', title: 'Sinh hóa máu',
      orderedAt: at(-8, '08:40'), resultAt: at(-8, '11:10'), performer: lab, sensitive: false, signedBy: 'KTV. Đỗ Thị Lan',
      conclusion: 'Glucose và ALT tăng nhẹ. Bác sĩ sẽ theo dõi trong quá trình điều trị.',
      observations: [
        { code: 'GLU', name: 'Glucose', value: '6,8', unit: 'mmol/L', refRange: '3,9–6,4', flag: 'cao' },
        { code: 'URE', name: 'Ure', value: '5,1', unit: 'mmol/L', refRange: '2,5–7,5' },
        { code: 'CRE', name: 'Creatinin', value: '88', unit: 'µmol/L', refRange: '62–120' },
        { code: 'AST', name: 'AST (GOT)', value: '28', unit: 'U/L', refRange: '≤ 37' },
        { code: 'ALT', name: 'ALT (GPT)', value: '45', unit: 'U/L', refRange: '≤ 40', flag: 'cao' },
        { code: 'NA', name: 'Natri', value: '137', unit: 'mmol/L', refRange: '135–145' },
        { code: 'K', name: 'Kali', value: '4,1', unit: 'mmol/L', refRange: '3,5–5,0' },
      ],
    },
    {
      id: 'r3', encounterId: NT, patientId: DAD, kind: 'tham_do_chuc_nang', title: 'Điện tim thường',
      orderedAt: at(-8, '08:40'), resultAt: at(-8, '09:30'), performer: 'Khoa Thăm dò chức năng', sensitive: false, signedBy: 'BS. Vũ Thanh Bình',
      conclusion: 'Nhịp xoang. Khoảng QTc trong giới hạn bình thường.',
      observations: [
        { code: 'HR', name: 'Tần số tim', value: '76', unit: 'lần/phút', refRange: '60–100' },
        { code: 'QTC', name: 'QTc', value: '428', unit: 'ms', refRange: '< 450' },
      ],
    },
    {
      id: 'r4', encounterId: NT, patientId: DAD, kind: 'tham_do_chuc_nang', title: 'Điện não đồ',
      orderedAt: at(-2, '09:00'), resultAt: at(-1, '16:20'), performer: 'Khoa Thăm dò chức năng', sensitive: false, signedBy: 'BS. Vũ Thanh Bình',
      conclusion: 'Không ghi nhận hoạt động kịch phát. Điện não đồ trong giới hạn bình thường.',
      observations: [{ code: 'BG', name: 'Nhịp nền', value: 'Alpha 9–10 Hz, cân đối hai bên' }],
    },
    {
      id: 'r5', encounterId: NT, patientId: DAD, kind: 'trac_nghiem_tam_ly', title: 'Trắc nghiệm trầm cảm BECK (BDI-II)',
      orderedAt: at(-8, '08:40'), resultAt: at(-8, '15:00'), performer: 'Phòng Tâm lý lâm sàng', sensitive: true,
      releasedAt: at(-6, '16:05'), releaseNote: 'Bác sĩ điều trị đã giải thích kết quả cho người bệnh và gia đình.', signedBy: 'ThS. Tâm lý Hoàng Mai',
      conclusion: 'Mức độ trầm cảm nặng tại thời điểm nhập viện. Đây là mốc để so sánh khi đánh giá lại.',
      observations: [
        { code: 'BDI', name: 'Tổng điểm', value: '31', unit: '/ 63', refRange: '0–13: tối thiểu', flag: 'bat_thuong' },
        { code: 'BDI-L', name: 'Mức độ', value: 'Nặng' },
      ],
    },
    {
      id: 'r6', encounterId: NT, patientId: DAD, kind: 'trac_nghiem_tam_ly', title: 'Thang đánh giá trầm cảm Hamilton (HAM-D)',
      orderedAt: at(-1, '09:00'), resultAt: at(-1, '10:40'), performer: 'Phòng Tâm lý lâm sàng', sensitive: true, signedBy: 'ThS. Tâm lý Hoàng Mai',
      conclusion: 'Giảm rõ so với lúc nhập viện.',
      observations: [{ code: 'HAMD', name: 'Tổng điểm', value: '17', unit: '/ 52' }],
    },
    {
      id: 'r7', encounterId: NT, patientId: DAD, kind: 'xet_nghiem', title: 'Định lượng Natri máu (kiểm tra)',
      orderedAt: at(0, '07:00'), performer: lab, sensitive: false, observations: [],
    },
    {
      id: 'h1', encounterId: NGT, patientId: SELF, kind: 'trac_nghiem_tam_ly', title: 'Thang tự đánh giá lo âu Zung (SAS)',
      orderedAt: at(-24, '08:10'), resultAt: at(-24, '08:45'), performer: 'Phòng Tâm lý lâm sàng', sensitive: true,
      releasedAt: at(-24, '09:40'), releaseNote: 'Bác sĩ đã trao đổi kết quả trong buổi khám.', signedBy: 'ThS. Tâm lý Hoàng Mai',
      conclusion: 'Lo âu mức nhẹ đến trung bình.',
      observations: [
        { code: 'SAS-R', name: 'Điểm thô', value: '46', unit: '/ 80' },
        { code: 'SAS-I', name: 'Chỉ số lo âu', value: '58', unit: '/ 100', refRange: '< 45: bình thường', flag: 'bat_thuong' },
      ],
    },
    {
      id: 'h2', encounterId: NGT, patientId: SELF, kind: 'xet_nghiem', title: 'Hormone tuyến giáp (FT4, TSH)',
      orderedAt: at(-24, '08:10'), resultAt: at(-24, '09:20'), performer: lab, sensitive: false, signedBy: 'KTV. Đỗ Thị Lan',
      conclusion: 'Chức năng tuyến giáp bình thường.',
      observations: [
        { code: 'FT4', name: 'FT4', value: '15,2', unit: 'pmol/L', refRange: '12–22' },
        { code: 'TSH', name: 'TSH', value: '1,8', unit: 'mIU/L', refRange: '0,27–4,2' },
      ],
    },
  ];

  let lineNo = 0;
  const line = (enc: string, d: number, group: ChargeLine['group'], name: string, qty: number, unitPrice: number, bhytRate: number): ChargeLine => ({
    id: `c${++lineNo}`, encounterId: enc, at: at(d, '09:00'), group, name, qty, unitPrice, bhytRate,
  });
  const charges: ChargeLine[] = [
    line(NT, -8, 'kham', 'Khám chuyên khoa tâm thần', 1, 45_000, 0.8),
    line(NT, 0, 'giuong', 'Ngày giường bệnh chuyên khoa tâm thần', 9, 230_000, 0.8),
    line(NT, -8, 'xet_nghiem', 'Tổng phân tích tế bào máu', 1, 46_000, 0.8),
    line(NT, -8, 'xet_nghiem', 'Sinh hóa máu (7 chỉ số)', 1, 168_000, 0.8),
    line(NT, 0, 'xet_nghiem', 'Định lượng Natri máu', 1, 29_000, 0.8),
    line(NT, -8, 'cdha', 'Điện tim thường', 1, 35_000, 0.8),
    line(NT, -1, 'cdha', 'Điện não đồ', 1, 120_000, 0.8),
    line(NT, -8, 'tri_lieu', 'Trắc nghiệm BECK', 1, 60_000, 0.8),
    line(NT, -1, 'tri_lieu', 'Thang đánh giá Hamilton', 1, 60_000, 0.8),
    line(NT, 0, 'tri_lieu', 'Liệu pháp tâm lý nhóm', 5, 80_000, 0.8),
    line(NT, 0, 'thuoc', 'Sertralin 50 mg', 9, 4_500, 0.8),
    line(NT, 0, 'thuoc', 'Mirtazapin 15 mg', 9, 6_200, 0.8),
    line(NT, 0, 'dich_vu', 'Buồng điều trị theo yêu cầu (phần chênh lệch)', 9, 250_000, 0),
    line(NT, 0, 'dich_vu', 'Suất ăn bệnh lý', 9, 45_000, 0),
    line(NGT, -24, 'kham', 'Khám chuyên khoa tâm thần', 1, 45_000, 0.8),
    line(NGT, -24, 'tri_lieu', 'Trắc nghiệm Zung (SAS)', 1, 60_000, 0.8),
    line(NGT, -24, 'xet_nghiem', 'Định lượng FT4', 1, 70_000, 0.8),
    line(NGT, -24, 'xet_nghiem', 'Định lượng TSH', 1, 58_000, 0.8),
    line(NGT, -24, 'thuoc', 'Escitalopram 10 mg', 30, 3_200, 0.8),
  ];

  const ref1 = makeReference(26_004_101);
  const ref2 = makeReference(26_004_102);
  const ref3 = makeReference(26_003_377);
  const invoices: Invoice[] = [
    {
      id: 'inv-1', encounterId: NT, patientId: DAD, kind: 'tam_ung', title: 'Tạm ứng nhập viện', reference: ref1,
      amount: 2_000_000, paid: 2_000_000, status: 'da_thanh_toan', createdAt: at(-8, '13:20'), paidAt: at(-8, '13:30'),
      einvoiceCode: 'HD26-019345',
    },
    {
      id: 'inv-2', encounterId: NT, patientId: DAD, kind: 'tam_ung', title: 'Tạm ứng bổ sung', reference: ref2,
      amount: 1_500_000, paid: 0, status: 'cho_thanh_toan', createdAt: at(0, '08:00'),
    },
    {
      id: 'inv-3', encounterId: NGT, patientId: SELF, kind: 'thanh_toan', title: 'Thanh toán lượt khám ngoại trú', reference: ref3,
      amount: 65_800, paid: 65_800, status: 'da_thanh_toan', createdAt: at(-24, '09:45'), paidAt: at(-24, '09:55'),
      einvoiceCode: 'HD26-017702',
    },
  ];

  const payments: Payment[] = [
    { txnId: 'FT26-8812034', amount: 2_000_000, at: at(-8, '13:30'), channel: 'vietqr', content: `TRAN THU HA CHUYEN TIEN ${ref1} TAM UNG`, invoiceId: 'inv-1' },
    { txnId: 'FT26-7790211', amount: 65_800, at: at(-24, '09:55'), channel: 'vietqr', content: `${ref3} THANH TOAN KHAM`, invoiceId: 'inv-3' },
  ];

  const meds: MedicationRequest[] = [
    { id: 'm1', patientId: DAD, encounterId: NT, drug: 'Sertralin 50 mg', dose: '1 viên', slots: ['sang'], instructions: 'Uống sau ăn sáng', startAt: at(-8), days: 30, administeredInWard: true },
    { id: 'm2', patientId: DAD, encounterId: NT, drug: 'Mirtazapin 15 mg', dose: '1 viên', slots: ['toi'], instructions: 'Uống trước khi ngủ', startAt: at(-8), days: 30, administeredInWard: true },
    { id: 'm3', patientId: SELF, encounterId: NGT, drug: 'Escitalopram 10 mg', dose: '1 viên', slots: ['sang'], instructions: 'Uống sau ăn sáng. Không tự ý ngừng thuốc.', startAt: at(-24), days: 30, administeredInWard: false },
  ];

  const doses: DoseLog[] = [];
  for (let d = -8; d <= 0; d++) {
    const date = vnYmd(at(d));
    doses.push({ medId: 'm1', date, slot: 'sang', taken: true, by: 'dieu_duong' });
    if (d < 0) doses.push({ medId: 'm2', date, slot: 'toi', taken: true, by: 'dieu_duong' });
  }
  for (let d = -6; d <= -1; d++) {
    doses.push({ medId: 'm3', date: vnYmd(at(d)), slot: 'sang', taken: d !== -3, by: 'nguoi_benh' });
  }

  const appointments: Appointment[] = [
    { id: 'a1', patientId: SELF, at: at(6, '08:00'), kind: 'tai_kham', place: 'Khoa Khám bệnh, Phòng khám số 4', note: 'Tái khám và nhận thuốc tháng tiếp theo', status: 'da_dat', ticket: 'A-012' },
    { id: 'a2', patientId: DAD, at: at(4, '15:00'), kind: 'hop_gia_dinh', place: 'Khoa Tâm thần Nam, phòng sinh hoạt chung', note: 'Trao đổi tiến triển, hướng dẫn chăm sóc tại nhà, rà soát kế hoạch an toàn', status: 'da_dat' },
    { id: 'a3', patientId: DAD, at: at(20, '08:00'), kind: 'tai_kham', place: 'Khoa Khám bệnh', note: 'Tái khám 2 tuần sau ra viện', status: 'da_dat' },
  ];

  const notifications: AppNotification[] = [
    { id: 'n1', patientId: DAD, at: at(0, '08:01'), kind: 'thanh_toan', title: 'Yêu cầu tạm ứng bổ sung', body: 'Chi phí điều trị đã vượt số tạm ứng. Vui lòng nộp thêm 1.500.000 đ.', read: false },
    { id: 'n2', patientId: DAD, at: at(-1, '16:25'), kind: 'ket_qua', title: 'Có kết quả điện não đồ', body: 'Kết quả đã được ký số. Bấm để xem.', read: false },
    { id: 'n3', patientId: DAD, at: at(-1, '18:00'), kind: 'lich_hen', title: 'Lịch họp gia đình trước ra viện', body: 'Bác sĩ mời gia đình tham dự để cùng chuẩn bị cho ngày ra viện.', read: false },
    { id: 'n4', patientId: SELF, at: at(0, '07:30'), kind: 'thuoc', title: 'Nhắc uống thuốc buổi sáng', body: 'Escitalopram 10 mg, 1 viên sau ăn sáng.', read: false },
    { id: 'n5', patientId: SELF, at: at(-2, '09:00'), kind: 'lich_hen', title: 'Còn 8 ngày đến lịch tái khám', body: 'Bạn có thể đổi lịch ngay trong app nếu bận.', read: true },
  ];

  return { profiles, encounters, reports, charges, invoices, payments, meds, doses, appointments, notifications };
}

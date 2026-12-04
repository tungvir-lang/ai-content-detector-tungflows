import { ArrowLeft, CalendarPlus, HeartHandshake, Lock, Phone } from 'lucide-react';
import { useState } from 'react';
import { PHQ9_ITEMS, PHQ9_OPTIONS, PHQ9_STEM, scorePhq9 } from '../../shared/phq9';
import { HOSPITAL_HOTLINE } from '../config';
import { useApp } from '../store';
import { Button, Card, cx, Meter, Pill, SubHeader } from '../ui';

function SafetyCard() {
  const { openSheet } = useApp();
  return (
    <Card className="animate-rise !bg-rose-50 ring-2 !ring-rose-200">
      <div className="flex gap-3">
        <HeartHandshake className="mt-0.5 shrink-0 text-rose-600" size={22} />
        <div>
          <p className="font-semibold text-rose-900">Cảm ơn bạn đã chia sẻ điều khó nói này</p>
          <p className="mt-1 text-sm text-rose-800">
            Những ý nghĩ như vậy có thể được giúp đỡ. Hãy nói với người bạn tin tưởng ngay hôm nay, và liên hệ nhân viên y tế. Nếu bạn thấy không an toàn ngay lúc này, gọi 115.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="tel:115" className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-rose-600 px-4 text-sm font-semibold text-white">
              <Phone size={17} /> Gọi 115
            </a>
            {HOSPITAL_HOTLINE && (
              <a href={`tel:${HOSPITAL_HOTLINE.replace(/\s/g, '')}`} className="inline-flex min-h-11 items-center gap-2 rounded-2xl bg-white px-4 text-sm font-semibold text-rose-700 ring-1 ring-rose-200">
                <Phone size={17} /> Đường dây nóng
              </a>
            )}
            <button type="button" onClick={() => openSheet('support')} className="inline-flex min-h-11 items-center rounded-2xl px-3 text-sm font-medium text-rose-700 underline">
              Xem hướng dẫn hỗ trợ
            </button>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function Checkin() {
  const { back, go } = useApp();
  const [step, setStep] = useState(-1); // -1: giới thiệu, 0..8: câu hỏi, 9: kết quả
  const [answers, setAnswers] = useState<number[]>([]);
  const [share, setShare] = useState(false);

  const result = step === PHQ9_ITEMS.length ? scorePhq9(answers) : undefined;
  const item9Positive = (answers[8] ?? 0) > 0;

  function answer(v: number) {
    const next = [...answers];
    next[step] = v;
    setAnswers(next);
    setStep(step + 1);
  }

  return (
    <>
      <SubHeader title="Tự đánh giá cảm xúc" subtitle="Bộ câu hỏi PHQ-9 · khoảng 2 phút" onBack={back} />

      {step === -1 && (
        <Card className="animate-rise space-y-3">
          <p className="text-slate-700">
            9 câu hỏi ngắn giúp bạn nhìn lại tâm trạng 2 tuần qua. Đây là công cụ <strong>sàng lọc</strong>, không phải chẩn đoán. Kết quả giúp bạn quyết định có nên gặp bác sĩ hay không.
          </p>
          <p className="flex gap-2 rounded-2xl bg-calm-50 p-3 text-sm text-calm-700 ring-1 ring-calm-200">
            <Lock size={17} className="mt-0.5 shrink-0" /> Câu trả lời chỉ lưu trên máy của bạn. Bạn tự chọn có gửi cho bác sĩ điều trị hay không.
          </p>
          <Button variant="calm" className="w-full" onClick={() => setStep(0)}>
            Bắt đầu
          </Button>
        </Card>
      )}

      {step >= 0 && step < PHQ9_ITEMS.length && (
        <div className="animate-rise space-y-3" key={step}>
          <div className="px-1">
            <div className="mb-1.5 flex justify-between text-xs text-slate-500">
              <span>
                Câu {step + 1}/{PHQ9_ITEMS.length}
              </span>
              <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1 text-brand-700">
                <ArrowLeft size={13} /> Câu trước
              </button>
            </div>
            <Meter value={(step / PHQ9_ITEMS.length) * 100} label="Tiến độ trả lời" tone="calm" />
          </div>
          <Card>
            <p className="text-sm text-slate-500">{PHQ9_STEM}</p>
            <p className="mt-2 text-lg font-semibold leading-snug text-slate-900">{PHQ9_ITEMS[step]}</p>
          </Card>
          <div className="grid gap-2">
            {PHQ9_OPTIONS.map((o, v) => (
              <button
                key={o}
                type="button"
                onClick={() => answer(v)}
                className={cx(
                  'min-h-13 rounded-2xl bg-white px-4 py-3.5 text-left font-medium text-slate-800 ring-1 ring-slate-200 transition hover:ring-calm-500 active:scale-[0.99]',
                  answers[step] === v && 'ring-2 !ring-calm-600',
                )}
              >
                {o}
              </button>
            ))}
          </div>
          {step === PHQ9_ITEMS.length - 1 && item9Positive && <SafetyCard />}
        </div>
      )}

      {result && (
        <div className="animate-rise space-y-3">
          {result.safetyFlag && <SafetyCard />}
          <Card>
            <p className="text-sm text-slate-500">Tổng điểm PHQ-9</p>
            <div className="flex items-baseline gap-2">
              <p className="sensitive text-5xl font-bold text-slate-900">{result.score}</p>
              <p className="text-slate-400">/ 27</p>
            </div>
            <Pill tone={result.score >= 15 ? 'rose' : result.score >= 10 ? 'amber' : result.score >= 5 ? 'calm' : 'green'} className="mt-2">
              Mức độ triệu chứng: {result.bandLabel}
            </Pill>
            <p className="mt-3 text-slate-700">{result.advice}</p>
          </Card>
          <Card className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-slate-900">Gửi kết quả cho bác sĩ điều trị</p>
              <p className="text-sm text-slate-500">Bác sĩ xem được trước buổi tái khám</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={share}
              aria-label="Gửi kết quả cho bác sĩ điều trị"
              onClick={() => setShare(!share)}
              className={cx('relative h-7 w-12 shrink-0 rounded-full transition', share ? 'bg-brand-600' : 'bg-slate-300')}
            >
              <span className={cx('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-all', share ? 'left-[1.375rem]' : 'left-0.5')} />
            </button>
          </Card>
          {result.score >= 10 && (
            <Button className="w-full" onClick={() => go({ tab: 'home', sub: 'booking' })}>
              <CalendarPlus size={18} /> Đặt lịch khám
            </Button>
          )}
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              setAnswers([]);
              setStep(-1);
            }}
          >
            Làm lại
          </Button>
          <p className="px-1 text-xs text-slate-400">
            PHQ-9 © Pfizer, dùng miễn phí. Bản dịch trong bản mẫu là bản làm việc; khi triển khai cần dùng bản tiếng Việt đã chuẩn hóa, được Hội đồng chuyên môn duyệt.
          </p>
        </div>
      )}
    </>
  );
}

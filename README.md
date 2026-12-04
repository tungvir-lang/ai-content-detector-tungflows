# AI Content Detector by Tungflows

**An open-source toolkit for checking AI-generated text in Vietnamese.**
**Bộ công cụ mã nguồn mở kiểm tra nội dung do AI viết, dành cho tiếng Việt.**

[Live demo](https://ai-content-detector-tungflows.vercel.app) · [MIT License](LICENSE)

## Why this exists

Vietnamese is spoken by roughly 100 million people, yet most AI-detection tools are built and evaluated for English. Newsrooms, hospitals and public agencies in Vietnam need a free tool they can inspect and run themselves. This project is built by a former journalist for that purpose.

## Vì sao có dự án này

Phần lớn công cụ phát hiện nội dung AI được xây dựng và đánh giá cho tiếng Anh. Tòa soạn, bệnh viện và cơ quan công lập ở Việt Nam cần một công cụ miễn phí, có thể tự kiểm tra và tự vận hành. Dự án do một người từng làm báo nhiều năm xây dựng cho mục đích đó.

## What it does

- **Web app:** paste text, get an AI-likelihood score (0–100) with reasoning and a sentence-by-sentence breakdown.
- **MCP server:** six tools that AI agents can call directly from Claude Code, Cursor, Windsurf, VS Code or Google Antigravity: scoring, scoring from a URL, source tracing, Vietnamese writing-style analysis, fact-preserving rewriting, and batch scoring.

## Status

Early-stage, single maintainer. The detector currently runs on the Gemini API. Scores are an aid to editorial judgment, not proof that a text was written by AI.

## Roadmap

- Support for additional model providers and local models
- Test suite and a public Vietnamese evaluation set
- Packaged releases (npm, Docker)
- Contribution guide

## Contributing

Issues and pull requests are welcome, in Vietnamese or English.
## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Dùng như bộ tool AI trong Antigravity

Ngoài giao diện web, repo còn có một **MCP server** phơi 6 tool phân tích ra ngoài để agent
trong Google Antigravity (hoặc Claude Code, Cursor, Windsurf, VS Code) gọi trực tiếp:

| Tool | Việc nó làm |
| --- | --- |
| `detect_ai_content` | Chấm điểm AI 0-100 kèm lý giải và bóc tách từng câu |
| `detect_from_url` | Tải bài từ link, bóc nội dung rồi chấm điểm — khỏi copy nội dung vào |
| `trace_content_source` | Truy nguyên nguồn gốc nội dung qua Google Search grounding |
| `analyze_writing_style` | Báo cáo văn phong tiếng Việt, chỉ ra cụm sáo rỗng cần sửa |
| `humanize_text` | Viết lại tự nhiên, giữ nguyên tuyệt đối dữ kiện |
| `batch_detect_ai` | Chấm điểm hàng loạt, tối đa 20 văn bản mỗi lượt |

```bash
npm run mcp:smoke    # kiểm tra server (không cần API key)
npm run mcp:verify   # gọi thật ra Gemini để xác nhận key chạy được
npm run mcp          # chạy server trên stdio
npm run mcp:inspect  # mở MCP Inspector để gọi tool thủ công
```

Hướng dẫn khai báo đầy đủ: [docs/ANTIGRAVITY.md](docs/ANTIGRAVITY.md)

## Xưởng làm video (OpenMontage)

Script `scripts/setup-openmontage-windows.ps1` cài [OpenMontage](https://github.com/calesthio/OpenMontage)
lên máy Windows: anh mô tả video bằng lời, agent AI viết kịch bản, lồng tiếng tiếng Việt, dựng hình
và xuất MP4. Hướng dẫn và prompt mẫu: [docs/OPENMONTAGE.md](docs/OPENMONTAGE.md)

# GP Smart Workflow & Dashboard

Hệ thống **Quản trị công việc, Kanban Board, CRM Pipeline & Báo cáo KPI tự động** độc lập của **GP DIGITAL (Nguyễn Phan Gia Phát)**.

## Tính năng chính
- **Tổng quan (Dashboard):** 4 thẻ KPI xu hướng, bộ lọc thời gian (`7 ngày | 30 ngày | Quý này`), biểu đồ tiến độ công việc & doanh thu, phân bổ trạng thái và nhật ký hoạt động.
- **Kanban Board:** 4 cột (`Cần làm | Đang làm | Review | Hoàn tất`), chuyển trạng thái nhanh bằng nút `←` / `→`, lọc ưu tiên, tìm kiếm, thêm và xoá task.
- **Pipeline CRM:** Quản lý khách hàng tiềm năng qua 4 giai đoạn (`Lead | Proposal | Negotiation | Won`), đổi giai đoạn trực tiếp và xuất CSV chuẩn UTF-8 BOM.
- **Báo cáo (Reports):** Tổng hợp điều hành tự động, nút in báo cáo (`window.print()`) và xuất CSV cả tasks lẫn pipeline.
- **Python Analytics CLI:** Module `python/analytics_engine.py` (zero-dependency) tính toán velocity, tỷ lệ hoàn thành và dự báo doanh thu pipeline.

## Cấu trúc thư mục
```text
gp-smart-workflow/
├── api/                 # Vercel Serverless Functions (TypeScript strict)
├── public/              # Assets tĩnh (logo, avatar, banner, _redirects)
├── python/              # analytics_engine.py (Python 3 CLI analytics)
├── server/              # HTTP server production Node.js (zero-dependency)
├── src/                 # React 19 + Vite 6 + Tailwind v4
├── Dockerfile           # Multi-stage Node 22 build
├── docker-compose.yml   # Chạy container + volume lưu dữ liệu
├── vercel.json          # Rewrite /api/tasks/:id, /api/pipeline/:id & SPA
└── .env.example         # Mẫu biến môi trường
```

## 1. Chạy phát triển Local
Yêu cầu: **Node.js >= 20** (tuỳ chọn Python 3 để chạy module phân tích).

```bash
npm install
cp .env.example .env.local
```

Mở 2 terminal:
- Backend API (`http://localhost:3003`):
  ```bash
  npm start
  ```
- Frontend Vite (`http://localhost:5175`, tự proxy `/api` về `3003`):
  ```bash
  npm run dev
  ```

Chạy thử module Python analytics:
```bash
python python/analytics_engine.py --demo
```

Kiểm tra type & build production:
```bash
npm run typecheck
npx tsc --noEmit -p tsconfig.server.json
npm run build
```

## 2. Triển khai bằng Docker Compose
```bash
cp .env.example .env
docker compose up -d --build
```
Truy cập `http://localhost:3003`. Dữ liệu JSON được lưu bền vững trong volume `workflow_data`.

## 3. Triển khai trên Vercel
1. Push thư mục `gp-smart-workflow` lên GitHub/GitLab.
2. Tạo project mới trên Vercel (`Framework: Vite`, `Build: npm run build`, `Output: dist`).
3. `vercel.json` đã định tuyến sẵn `/api/tasks/:id`, `/api/pipeline/:id`, `/api/*` và SPA fallback.

> Khi triển khai thuần static (ví dụ Netlify với `public/_redirects`), ứng dụng tự động dùng `localStorage` kèm dữ liệu mẫu đầy đủ.

## Liên hệ GP DIGITAL
- **Founder:** Nguyễn Phan Gia Phát
- **Hotline / Zalo:** [0915 478 788](https://zalo.me/0915478788)
- **Email:** [phatgia210406@gmail.com](mailto:phatgia210406@gmail.com)
- **Facebook:** [GP DIGITAL](https://www.facebook.com/share/1Fe2fcXYem/?mibextid=wwXIfr)
- **LinkedIn:** [Nguyễn Phan Gia Phát](https://www.linkedin.com/in/gia-ph%C3%A1t-212229449/)

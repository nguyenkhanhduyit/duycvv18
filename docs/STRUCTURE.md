# SƠ ĐỒ THƯ MỤC DỰ ÁN (ĐÃ DỌN GỌN)

```text
nguyenkhanhduyit/
├── api/                  # Chỉ có Vercel serverless API endpoints
├── lib/                  # Backend helpers, data services
├── src/                  # React components, pages, styles, app logic
├── public/               # Static assets được Vite/Vercel phục vụ
├── scripts/
│   ├── audit/            # CDP test driver và test cases
│   ├── dev/              # Local API stub, KHÔNG deploy
│   ├── audit-check.mjs   # Source checks
│   ├── gen-icon-map.ps1  # Tạo danh sách icon ở docs/references
│   └── organize-project.ps1
├── docs/
│   ├── README_UPGRADE.md
│   ├── AUDIT_REPORT.md
│   └── references/icons-map.txt
├── .env.example          # Mẫu environment variables
├── .gitignore
├── index.html            # Vite entry point — phải ở gốc
├── middleware.js         # Vercel middleware — phải ở gốc
├── package.json          # npm entry — phải ở gốc
├── package-lock.json
├── vercel.json            # Vercel deployment config — phải ở gốc
└── vite.config.js        # Vite build config — phải ở gốc
```

`node_modules/` (thư viện), `dist/` (kết quả build) và `.git/` (Git history) sẽ tự xuất hiện khi cài đặt/chạy dự án. Đây là các thư mục chuẩn và **không nên di chuyển**; chúng không được đưa vào bản ZIP bàn giao. Thư mục `_assets` trong bản nguồn đã kiểm tra chỉ chứa thư mục con trống, vì vậy được loại khỏi bản ZIP mới.

## Dọn các file tạm trong thư mục đang dùng trên Windows

Dùng PowerShell tại thư mục gốc dự án:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\organize-project.ps1 -Preview
powershell -ExecutionPolicy Bypass -File .\scripts\organize-project.ps1
```

Script chuyển `.tmp_*.jsx`, `.dev-api*.log`, `.dev-api*.err`, `.vite-dev*.log`, `.auditconsole.json` vào `.local/archive/`, giữ nguyên nội dung để có thể phục hồi. Nó cũng chuyển các tài liệu và icon mapping ra khỏi thư mục gốc nếu những file đó còn nằm ở gốc. Không tác động dữ liệu CMS, Cloudinary hay KV.

**Lưu ý:** Sau khi dọn, không cần đổi `buildCommand`, `outputDirectory` hoặc route rewrites trong `vercel.json`. Chạy `npm ci`, `npm run test:audit` và `npm run build` để kiểm tra ở môi trường có dependency đầy đủ. Công cụ phát triển cục bộ vẫn chạy bằng `npm run dev:api:stub` và vẫn lưu dữ liệu ở `api/.dev-data.json` nếu file này tồn tại.

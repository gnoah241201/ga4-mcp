# ga4-mcp

MCP server cho Google Analytics 4, tích hợp với Claude Code và Claude Desktop.

## Tools

| Tool | Mô tả |
|------|-------|
| `run_report` | Chạy báo cáo GA4 tuỳ chỉnh (dimensions, metrics, date range) |
| `run_realtime_report` | Dữ liệu real-time (30 phút gần nhất) |
| `run_funnel_report` | Phân tích funnel tối đa 5 bước |
| `get_metadata` | Liệt kê toàn bộ dimensions và metrics của property |
| `get_google_ads_links` | Lấy danh sách tài khoản Google Ads liên kết |

---

## Setup

### Yêu cầu

- Node.js ≥ 18
- Tài khoản Google có quyền truy cập GA4 property

### Bước 1 — Clone và cài dependencies

```bash
git clone https://github.com/<your-username>/ga4-mcp.git
cd ga4-mcp
npm install
npm run build
```

### Bước 2 — Tạo OAuth 2.0 Client trên Google Cloud

1. Vào [Google Cloud Console](https://console.cloud.google.com/) → chọn project (hoặc tạo mới)
2. **APIs & Services → Library** → bật **Google Analytics Data API** và **Google Analytics Admin API**
3. **APIs & Services → Credentials → Create Credentials → OAuth 2.0 Client ID**
4. Application type: **Desktop app** → Đặt tên tuỳ ý → **Create**
5. Copy **Client ID** và **Client Secret**

> Nếu thấy màn hình "OAuth consent screen is required", vào **OAuth consent screen** → chọn **External** → điền App name → Save and Continue → bỏ qua các bước còn lại → Back to Dashboard.

### Bước 3 — Lấy Refresh Token

```bash
node scripts/get-token.mjs
```

Script sẽ:
1. Hỏi Client ID và Client Secret
2. Mở URL xác thực trong terminal
3. Bạn mở URL đó vào trình duyệt, đăng nhập bằng tài khoản có quyền GA4
4. Tự động lấy về `refresh_token` và in ra terminal

Lưu lại 3 giá trị: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`.

### Bước 4 — Tìm GA4 Property ID

Vào [Google Analytics](https://analytics.google.com/) → chọn property → **Admin → Property Settings** → copy **Property ID** (chỉ là số, ví dụ: `123456789`).

### Bước 5 — Cấu hình trong Claude Code / Claude Desktop

Không cần file `.env`. Điền credentials trực tiếp vào cấu hình MCP.

#### Claude Code (`~/.claude/mcp-configs/mcp-servers.json` hoặc project `.claude/settings.json`)

```json
{
  "mcpServers": {
    "ga4": {
      "command": "node",
      "args": ["/absolute/path/to/ga4-mcp/dist/index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your-client-id.apps.googleusercontent.com",
        "GOOGLE_CLIENT_SECRET": "your-client-secret",
        "GOOGLE_REFRESH_TOKEN": "your-refresh-token",
        "GA4_DEFAULT_PROPERTY_ID": "123456789"
      }
    }
  }
}
```

#### Claude Desktop (Windows: `%APPDATA%\Claude\claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "ga4": {
      "command": "node",
      "args": ["C:\\path\\to\\ga4-mcp\\dist\\index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your-client-id.apps.googleusercontent.com",
        "GOOGLE_CLIENT_SECRET": "your-client-secret",
        "GOOGLE_REFRESH_TOKEN": "your-refresh-token",
        "GA4_DEFAULT_PROPERTY_ID": "123456789"
      }
    }
  }
}
```

#### Claude Desktop (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "ga4": {
      "command": "node",
      "args": ["/Users/username/ga4-mcp/dist/index.js"],
      "env": {
        "GOOGLE_CLIENT_ID": "your-client-id.apps.googleusercontent.com",
        "GOOGLE_CLIENT_SECRET": "your-client-secret",
        "GOOGLE_REFRESH_TOKEN": "your-refresh-token",
        "GA4_DEFAULT_PROPERTY_ID": "123456789"
      }
    }
  }
}
```

Restart Claude sau khi lưu config.

---

## Ví dụ sử dụng

```
Lấy active users 7 ngày qua
→ run_report: metrics=["activeUsers"], date_ranges=[{start:"7daysAgo", end:"today"}]

Xem users theo quốc gia
→ run_report: dimensions=["country"], metrics=["activeUsers", "sessions"]

Kiểm tra real-time
→ run_realtime_report: metrics=["activeUsers"]

Phân tích funnel install → purchase
→ run_funnel_report: steps=[{event:"first_open"}, {event:"in_app_purchase"}]
```

---

## Env vars

| Biến | Bắt buộc | Mô tả |
|------|----------|-------|
| `GOOGLE_CLIENT_ID` | ✅ | OAuth2 Client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | OAuth2 Client Secret |
| `GOOGLE_REFRESH_TOKEN` | ✅ | OAuth2 Refresh Token (lấy bằng `get-token.mjs`) |
| `GA4_DEFAULT_PROPERTY_ID` | ✅ | GA4 Property ID mặc định |

---

## Build

```bash
npm run build   # compile TypeScript → dist/
npm run dev     # watch mode
npm start       # chạy server
```

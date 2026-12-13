# Lexis IELTS — IELTS Learning Platform

A single-page app (SPA) built with HTML5, CSS3 and vanilla JavaScript. No build step, no framework.

## Chạy dự án

- **Cách nhanh:** mở trực tiếp `index.html` bằng trình duyệt. Mọi trang đều hoạt động.
- **Muốn dùng ghi âm Speaking:** chạy qua localhost, vì micro cần secure context:
  ```bash
  cd lexis-ielts
  python3 -m http.server 5500
  # mở http://localhost:5500
  ```
  Nếu deploy lên Vercel, Netlify hoặc GitHub Pages thì đã có HTTPS sẵn.

## Cấu trúc

```
lexis-ielts/
├── index.html          # App shell: sidebar, topbar, vùng hiển thị nội dung
├── style.css           # Design system (biến CSS) + component + responsive
├── script.js           # Router, store, question engine, các trang
├── data.js             # Toàn bộ nội dung đề: Listening, Reading, Writing, Speaking, Vocabulary
└── assets/vendor/      # Lucide Icons 0.469.0 (đóng gói sẵn để chạy offline, ISC License)
```

## Kiến trúc

| Lớp | Vai trò |
|---|---|
| Router | Điều hướng theo hash: `#/listening/:id`, `#/reading/:id`, … Mỗi view trả về `{ html, mount() → cleanup }` |
| Store | Lưu một object JSON duy nhất trong LocalStorage (`lexis-ielts:v1`): profile, activity, attempts, progress, vocab, schedule |
| Question engine | Dùng chung cho Listening và Reading. Hỗ trợ các dạng `gap`, `summary`, `mc`, `tfng`, `ynng`, `match`, `map` |
| Tracker | Mỗi 15 giây ghi nhận thời gian học vào ngày hiện tại khi bạn đang ở trang luyện tập |

## Thêm đề mới

Thêm một object vào mảng tương ứng trong `data.js`, theo cùng cấu trúc với các đề đang có. Giao diện tự sinh từ dữ liệu, không cần sửa `script.js`.

## Giới hạn đã biết

- **Audio Listening** được đọc bằng Web Speech API, nên chất lượng giọng phụ thuộc vào trình duyệt và hệ điều hành. Để dùng file audio thật, cần viết thêm một player cho file MP3 có cùng giao diện với `SpeechPlayer` (play, pause, seek, setVolume).
- **Bản ghi Speaking** chỉ được giữ trong phiên làm việc, vì file âm thanh quá lớn để lưu vào LocalStorage. Bạn có thể tải từng bản ghi về máy. Nếu cần lưu lâu dài, hãy chuyển sang IndexedDB.
- **Band score**: Listening và Reading được quy đổi từ tỷ lệ câu đúng và chỉ mang tính ước tính. Writing và Speaking lấy theo điểm người học tự đánh giá. Ứng dụng **không** tự chấm band.

## Tích hợp chấm Writing bằng AI (tùy chọn)

Điền `CONFIG.AI_ENDPOINT` trong `script.js` bằng URL backend của bạn. Không đặt API key của nhà cung cấp AI ở frontend.

Request (POST, JSON):
```json
{ "task": 2, "prompt": "…", "essay": "…" }
```
Response mong đợi:
```json
{
  "overall": 6.5,
  "criteria": [{ "name": "Task Response", "band": 6.5, "comment": "…" }],
  "feedback": "Nhận xét tổng quát…"
}
```
Backend cần bật CORS cho domain của frontend.

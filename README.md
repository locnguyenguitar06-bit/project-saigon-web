# Project Saigon — Bến Thành (Web)
Bản chơi trực tiếp trên trình duyệt chỉ gồm Bến Thành, không Hẻm 42, mã nguồn PC hoặc save cá nhân. Hỗ trợ WebGL 2.0 và WebAssembly; tải lần đầu khoảng 149 MB trước nén HTTP.
- Desktop: WASD, E, F, M, B, P, Esc; chuột xoay camera.
- Mobile: chạm Bắt đầu để yêu cầu toàn màn hình/landscape (phụ thuộc trình duyệt); ưu tiên xoay ngang. Joystick nổi vùng trái dưới, kéo xa để chạy, vuốt vùng trống để xoay camera, chạm minimap để mở bản đồ. Nhảy/Phanh, nút tương tác/lên xuống xe chỉ xuất hiện theo ngữ cảnh; nút ba chấm mở các chức năng khác, gồm chế độ cận chiến và nâng cao. Cấu hình đồ họa Trung bình dành cho profile mobile mới; vẫn đổi Cao/Thấp trong menu.
- Lưu trong trình duyệt. Chưa chứng nhận mọi thiết bị vật lý.
Tài nguyên bản đồ: © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright), [dữ liệu và giấy phép](Map-ODbL.zip). [Godot notices](Godot-Notices.txt), [DejaVu license](DejaVu-LICENSE.txt).
WASM/PCK được ghép đúng byte sau SHA-256 từng phần. GitHub Pages đã gzip khi truyền; chỉ dùng prefetch có giới hạn, thiết bị touch không báo RAM hoặc thấp dùng tuần tự.

- Mobile smooth: independent touch positions, capped high-DPR backing buffer, adaptive render scale and economy tier (ambient population, view distance, shadows) during sustained overload. Desktop unchanged.

# ChessPath · Cờ vua từ A đến Z

Mở **index.html** bằng Chrome, Edge hoặc Firefox để học ngay. Có thể chép riêng tệp này đến máy khác. Bàn cờ và các bài học hoạt động không cần mạng. Chỉ các liên kết tới nguồn bên ngoài cần kết nối.

## Cách học

1. Chọn **Bắt đầu học** hoặc mở một trong 8 tuần. Mỗi tuần gồm nhóm bài học trọng tâm và bài tập thực hành theo 3 mức A/B/C. Tuần 4 có hướng dẫn chọn khai cuộc cho hai màu. Tuần 7 có ba câu tự kiểm tra, mỗi câu có phần đối chiếu riêng.
2. Chọn quân rồi chọn ô đích hoặc kéo thả. Chọn Vua rồi chọn ô Vua sẽ đến để nhập thành. Khi Tốt đến hàng cuối, chọn quân muốn phong.
3. Trong bài học, bấm **Tự chạy**, chọn một nước cụ thể hoặc dùng hai phím mũi tên trái và phải để xem từng lượt. Nếu tự đi vào một nhánh có sẵn, bàn cờ sẽ chuyển sang nhánh đó. Một số nhánh minh họa sai lầm. Khi con trỏ đang ở bàn cờ, các phím mũi tên giúp chuyển giữa các ô. Dùng Enter hoặc Space để chọn ô.
4. Trong bài tập, tự tìm nước đi của bên đến lượt. Bàn cờ đi nước đáp theo biến mẫu. Chọn **Gợi ý** để xem quân cần đi hoặc **Xem lời giải** để đối chiếu. **Đi tự do** cho phép thử nước hợp lệ cho cả hai bên. Ứng dụng kiểm tra luật và so sánh với dữ liệu đã cho. B047 và B057 chấp nhận thêm một biến giữ hòa đã kiểm chứng. Các nước khác mẫu vẫn có thể đúng. Gợi ý Stockfish 19 là dữ liệu tham khảo có sẵn trong bảng gốc.
5. Trong **Ván mẫu**, phát tự động sẽ dừng ở câu hỏi. Hãy đoán nước tiếp theo trước khi xem nước đi trong ván.
6. **Nhật ký** ở từng bài cho phép ghi ứng viên, dự kiến đáp trả, tự chấm trên thang 3 và đánh dấu các lần ôn sau 1, 7 và 30 ngày. Trang **Nhật ký** xuất bảng CSV có đủ 120 dòng bài tập. Ghi chú cho ví dụ và ván mẫu chỉ lưu trong trình duyệt.
7. **Thư viện** có 14 nhánh khai cuộc và 12 thế bổ sung (gồm cả thế Tượng và Mã nâng cao `L26`). Bản ngoại tuyến cho phép tải bộ luyện tập 87 tệp. Thẻ **Thế cờ** có mã FEN để bạn đọc lại vị trí xuất phát.

Dữ liệu cá nhân lưu bằng localStorage. Hãy mở web theo cùng một cách trong cùng trình duyệt để tiếp tục học. Đổi trình duyệt, đường dẫn hoặc chuyển giữa tệp cục bộ và máy chủ có thể tạo vùng lưu khác. Xóa dữ liệu trang sẽ xóa tiến độ. Ứng dụng không có tài khoản đám mây.

## Mã nguồn và dữ liệu

- `src/` chứa các thành phần React, bộ kiểm tra nước đi dùng chess.js và giao diện tiếng Việt.
- `data/course.json` chứa 212 nội dung riêng biệt (54 bài học, 120 bài tập, 12 ván mẫu, 26 mục Thư viện) và thứ tự 6 đề ôn tập. Các đề dùng lại mã bài gốc.
- `data/CHESS.zip` chứa 82 tệp PGN, hai bảng CSV, hai tệp văn bản và bàn cờ HTML. `data/topics.json` chứa mô tả và nhiệm vụ từng tuần. Tuần 1 học nền tảng và chiếu hết cơ bản, tuần 4 học khai cuộc thực chiến, tuần 7 học tàn cuộc thiết yếu.
- Mã bài được giữ cố định để tra cứu và lưu tiến độ. Thứ tự học theo tuần trong `course.json` có thể khác thứ tự mã. Ví dụ, nhóm B106–B110 ở cuối tuần 3 và B046–B065 ở tuần 7. Khi sửa hướng dẫn tuần 4 hoặc 7, đồng bộ cả `00_BAT_DAU.txt` trong ZIP.
- `assets/` chứa ảnh minh họa, biểu tượng và mô tả tạo ảnh. Hình quân cờ Cburnett trong `data/*.svg` được giữ nguyên từ tài liệu, theo [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Thư viện có mục ghi công chi tiết.

### Dựng lại trang

Chạy `npm ci`, `npm test`, rồi `npm run build` từ thư mục dự án với Node.js 24. Mở index.html hoặc chạy `npm start` và vào http://127.0.0.1:4173. Dùng `npm run build:site` để tạo bản web gọn trong `output/site/` không kèm kho tệp tải xuống.

Khi cập nhật bộ luyện tập hoặc mô tả tuần, chạy các lệnh sau để tạo lại dữ liệu.

```powershell
python -m pip install -r scripts/requirements.txt
python scripts/extract.py
npm test
npm run build
```

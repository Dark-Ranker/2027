# Chúc Mừng Năm Mới 2027 · Xuân Đinh Mùi

Trang web thiệp chúc Tết tương tác gửi đến **tất cả mọi người**. Trang kết hợp hai phong cách: thiệp đỏ – vàng truyền thống và tranh thủy mặc hoa đào.

- Không dùng ảnh: mọi hình vẽ đều làm bằng HTML, CSS, SVG và Canvas.
- Không dùng file nhạc: nhạc Xuân được tạo trực tiếp bằng Web Audio API.
- Không cần build: chỉ có HTML, CSS và JavaScript thuần, mở `index.html` là chạy.

## Các màn hình

1. **Phong thư**: chạm vào phong thư đỏ để mở.
2. **Thiệp 2027**: huy hiệu Dê Vàng Đinh Mùi, các ô chữ chúc Tết xoay vòng, đèn lồng, pháo hoa.
3. **Tranh đào**: tranh sơn thủy, cây đào mọc và nở hoa, bé dê và hai bé chibi. Chạm vào tranh để cánh đào bay và pháo hoa nở.
4. **Thư chúc Tết**: 3 lời chúc gửi mọi người, hiện chữ dần từng ký tự.

Thanh điều hướng phía dưới dùng để chuyển màn hình, mở thư, bắn pháo hoa và bật/tắt nhạc.

## Cấu trúc thư mục

```
index.html
styles/
  tokens.css          # biến màu, font, z-index
  main.css            # bố cục chung, chuyển cảnh, thanh điều hướng
  festive-stage.css   # phong thư & thiệp đỏ 2027
  ink-landscape.css   # tranh thủy mặc & nhân vật
  letter-modal.css    # hộp thư chúc Tết
js/
  state-and-wishes.js # trạng thái, lời chúc, event bus
  festive-stage.js    # phong thư, ô chữ, huy hiệu Dê Vàng
  ink-landscape.js    # canvas tranh thủy mặc, cây đào, nhân vật
  fireworks-fx.js     # pháo hoa canvas
  letter-modal.js     # thư chúc Tết hiện chữ dần
  tet-audio.js        # nhạc Xuân Web Audio
  app.js              # điều phối toàn bộ luồng tương tác
```

## Chạy thử trên máy

Mở trực tiếp file `index.html` bằng trình duyệt, hoặc chạy một server tĩnh:

```bash
python -m http.server 8000
# rồi mở http://localhost:8000
```

## Đăng lên GitHub Pages

1. Tạo repository mới trên GitHub.
2. Tải toàn bộ file trong thư mục này lên nhánh `main`. `index.html` phải nằm ở thư mục gốc của repo.
3. Vào **Settings → Pages**. Ở mục **Source**, chọn **Deploy from a branch**, chọn nhánh `main` và thư mục `/ (root)`, rồi bấm **Save**.
4. Đợi khoảng 1–2 phút, trang sẽ có ở địa chỉ `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

> Font chữ được tải từ Google Fonts. Khi không có mạng, trang sẽ dùng font dự phòng của hệ thống.

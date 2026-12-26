# InvestHepi

**Nắm nhanh những tin quan trọng, hiểu rõ chúng và thấy tác động lên thị trường.** InvestHepi gom tin từ nhiều báo thành từng câu chuyện, để AI giải thích mỗi câu chuyện cho người đọc tò mò (dù có hay không có kiến thức tài chính), và cho thấy tác động lên thị trường bằng giá thật. Một phần riêng đưa ra dự đoán mua / giữ / chờ, được chấm điểm công khai sau mỗi phiên.

**Trang web: [investhepi.vercel.app](https://investhepi.vercel.app)** · [English](README.md) · [Giới thiệu](https://investhepi.vercel.app/about?lang=vi)

<p align="center">
  <img src="docs/screenshots/mobile-dark.png" width="30%" alt="Mục Việt Nam trên điện thoại, giao diện tối" />
</p>

Ứng dụng chạy hoàn toàn trên các gói miễn phí (Vercel Hobby, Upstash Redis, Groq và Gemini) và có giao diện 8 ngôn ngữ. Người đọc Việt Nam được ưu tiên.

> Dự đoán do AI tạo từ tin tức công khai và thường xuyên sai. Không có gì ở đây là lời khuyên đầu tư.

## Có gì trên trang

| Mục | Nội dung | Ngôn ngữ viết |
|---|---|---|
| **Thế giới** | Địa chính trị, kinh tế các nước, ngân hàng trung ương, dầu, thương mại, cùng tin khoa học và sức khỏe | Tiếng Anh, dịch sẵn sang tiếng Việt |
| **Mỹ** | Fed, số liệu kinh tế, Quốc hội, Nhà Trắng, doanh nghiệp | Tiếng Anh, dịch sẵn sang tiếng Việt |
| **Việt Nam** | VN-Index, ngân hàng và cổ phiếu lớn, Ngân hàng Nhà nước, tỷ giá USD/VND, cùng tin khoa học và văn hóa | Tiếng Việt |
| **Danh mục của tôi** | Cổ phiếu và chủ đề bạn theo dõi (cần đăng nhập) | Dịch theo ngôn ngữ của bạn |

Mỗi mục có, từ trên xuống:

1. **Bức tranh chung**: ba dòng về điều quan trọng nhất hôm nay.
2. **Thẻ câu chuyện**: 5 câu chuyện quan trọng nhất và 2 câu chuyện thú vị. Mỗi thẻ cho biết chuyện gì xảy ra, vì sao quan trọng, tác động lên thị trường (biến động hôm nay theo giá thật), tác động lên thế giới, một sự kiện tương tự trong quá khứ (từ thư viện đã kiểm chứng), các thuật ngữ cần biết và mọi nguồn tin. Mỗi thẻ có trang riêng để chia sẻ, và bạn có thể hỏi AI về đúng câu chuyện đó. Nút "Nói dễ hiểu hơn" viết lại thẻ bằng lời dễ hiểu hơn, và trang của câu chuyện có thể hiện hai ngôn ngữ cạnh nhau.
3. **Thị trường**: dải giá, các mã biến động mạnh (chỉ kèm lý do khi có bài báo nêu tên công ty) và chỉ báo tâm lý thị trường.
4. **Dự đoán**: cho từng thị trường, các nhận định trước giờ mở cửa, giữa phiên và theo tuần, kèm điều kiện, lý do và rủi ro. Bật "Tôi tự dự đoán trước" để tự chọn tăng, đi ngang hay giảm trước khi xem dự đoán của AI.
5. **Tin mới**: danh sách cập nhật mỗi 15 phút, không dùng AI.

**Mỗi công ty một trang.** Chạm vào tên công ty để mở `/stock/<mã>`: công ty làm gì (một câu), giá, và ngành cùng thị trường thay đổi thế nào trong ngày đó. Mục "Vì sao giá thay đổi?" liệt kê các bài nhắc đến công ty và không bao giờ khẳng định nguyên nhân. Không có bài nào giải thích thì trang nói rõ. Công ty Việt Nam có thêm 20 phiên mua bán của khối ngoại, số cổ phiếu khối ngoại còn được mua, cổ tức và những gì công ty báo với sàn. Có thể đặt hai công ty cạnh nhau.

**Nhìn dài hạn.** `/long` cho xem một chỉ số, vàng hoặc đô la trong 1, 5, 10, 20 năm hay toàn bộ: những đợt giảm mạnh nhất, mất bao lâu để hồi lại, và nếu giữ 1, 5, 10 hoặc 20 năm thì kết thúc ra sao từ mọi tháng bắt đầu. Mục "mỗi tháng cùng một số tiền" cho biết đã góp bao nhiêu, giá trị bây giờ và lúc tệ nhất. Có thể so sánh hai thứ, theo tiền của bạn hoặc theo giá cả hôm nay. Cạnh mức tăng giảm hôm nay, ứng dụng cho biết trong một năm có bao nhiêu phiên như vậy. Tất cả tính từ giá trong quá khứ, có nguồn và ngày. Không dự đoán, không khuyên mua bán.

**Sắp tới có gì.** `/today` cho xem 24 giờ tới trên một dòng thời gian, theo giờ của bạn: từng thị trường mở và đóng cửa lúc nào, số liệu chính thức sắp công bố, quyết định lãi suất, kết quả kinh doanh của công ty lớn và ngày cổ tức ở Việt Nam. Mỗi số liệu có hai câu nói nó đo điều gì và vì sao được chú ý. Bên dưới là phiên gần nhất của thị trường bạn chọn, điều đã xảy ra khi sàn đóng cửa, và chỉ số đang ở đâu so với 52 tuần qua. Giờ giấc vẫn xem được khi không có mạng.

**Tìm mọi thứ.** Một ô tìm kiếm (nút tìm kiếm, Ctrl+K hoặc `/search`) tìm trong công ty, từ ngữ, trang hướng dẫn, lịch, từng ngày, các câu chuyện trong hai tuần qua và tin hôm nay, bằng 8 ngôn ngữ, gõ không dấu cũng được. Gõ sai một chữ vẫn tìm ra, và trang nói rõ đó chỉ là tên gần giống. Không tìm thấy thì trang cho biết đã tìm ở đâu. `/day/<ngày>` cho xem hôm đó trang nói gì, thị trường ra sao hôm đó và từ đó đến nay, các câu chuyện diễn biến thế nào, dự đoán của mô hình đúng hay sai, và những việc đã lên lịch. Mỗi ngày được giữ 45 ngày, bắt đầu từ 24/12/2026. Những gì bạn gõ không được lưu, không ghi vào nhật ký và không nằm trong địa chỉ mà máy chủ nhìn thấy.

**Chưa từng đầu tư?** `/start` có bảy bài học ngắn (chỉ số là gì, vì sao giá thay đổi, phí làm mất bao nhiêu, nên tin ai), mỗi bài có một hình và một câu hỏi. `/safe` hỏi tám câu về một lời mời, một nhóm hoặc một người, nêu các dấu hiệu cảnh báo tìm thấy, và dẫn tới danh sách và trang cảnh báo chính thức của 13 nơi. Trang không bao giờ nói "an toàn", và câu trả lời không rời khỏi máy của bạn. Cả hai trang mở được khi không có mạng sau lần xem đầu, có đủ 8 ngôn ngữ, và không khuyên mua gì.

**Điện thoại cũ, mạng yếu.** Trang đầu chỉ cần khoảng 159 kB là dùng được, và một bài kiểm tra giữ con số này dưới 160. "Tiết kiệm dữ liệu" trong Cài đặt, hoặc cài đặt sẵn của điện thoại, chỉ tải mục bạn đang đọc, cập nhật thưa hơn, bỏ hiệu ứng mờ và nền chuyển động.

**Không cần nhìn biểu đồ.** Mỗi biểu đồ kể đường giá bằng lời: bắt đầu, kết thúc, cao nhất, thấp nhất và lần thay đổi lớn nhất, do mã nguồn viết chứ không phải AI. Biểu đồ lớn còn mở được dạng bảng và nghe bằng âm thanh trong năm giây. Trang dùng được hoàn toàn bằng bàn phím. Trong Cài đặt có độ tương phản cao và ba cỡ chữ.

**Kiểm tra từng câu.** Số nhỏ sau mỗi câu trong thẻ mở bài báo mà câu đó dựa vào. Mã lệnh kiểm tra từng số: bài không thuộc câu chuyện thì bị bỏ. Khi hai báo đưa số khác nhau về cùng một việc, thẻ cho thấy ai nói gì. Khi thẻ đổi một con số hoặc rút lại một ý, thẻ nói rõ, và báo cho người đã đọc bản cũ. `/corrections` liệt kê các đính chính trong 30 ngày, `/outlets` đếm mỗi báo đưa bao nhiêu tin (không xếp hạng), và `/how` nói bằng 8 ngôn ngữ AI viết gì, mã lệnh kiểm tra gì, con người làm gì, và kết quả đến nay.

**Theo dõi một câu chuyện nhiều ngày.** Trang của mỗi câu chuyện kể lại các bước trước trong 30 ngày, từ cũ đến mới. Tin bạn theo dõi đứng đầu trang khi có gì mới, và đứng đầu email 07:00. Các bước do máy ghép, không dùng AI, và trang nói rõ là có thể sai.

**Cả tuần trên một trang.** `/week` dành cho người chỉ đọc mỗi tuần một lần: mỗi thị trường đi được bao xa và một tuần như vậy có hay gặp không, những câu chuyện kéo dài nhiều ngày, dự đoán của AI đúng bao nhiêu so với "luôn đoán tăng", năm từ đáng nhớ và các ngày đáng chú ý của tuần tới. Đọc khoảng năm phút là hết.

**Kể lại cho người khác.** Nút chia sẻ của mỗi câu chuyện có ba bản: ba dòng cho bạn bè, chữ lớn cho bố mẹ (`/tell/...`), và một tờ in cho lớp học với đáp án ở mặt sau. Các bản này do máy ghép từ thẻ, không viết thêm bằng AI.

**Từ về tiền.** `/learn` giải thích 60 thuật ngữ bằng cả 8 ngôn ngữ, mỗi từ có một câu dễ hiểu và một ví dụ có số. Các từ này được gạch chân trong câu chuyện và dự đoán: chạm vào để đọc ngay tại chỗ. Từ bạn đã mở hoặc trả lời sai sẽ quay lại trong phần kiểm tra nhanh sau 1, 3 và 7 ngày, và email 07:00 có một từ mỗi ngày.

**Ngoài ra:** `/day/vn` (hoặc `world`, `us`) gói cả ngày trong một trang để in, `/install` chỉ cách thêm ứng dụng vào từng loại điện thoại, mục "Sắp diễn ra" ghi ngày sàn nghỉ giao dịch, và thành tích dự đoán có thể chia sẻ dạng ảnh, luôn kèm số lượng dự báo.

## AI được giữ trung thực thế nào

- **Mọi con số đều lấy từ dữ liệu.** Biến động giá trên thẻ được ghi đè bằng giá thật sau khi AI trả lời. Câu nào có con số không nằm trong dữ liệu đầu vào thì bị bỏ.
- **Nguồn được kiểm tra.** Một thẻ chỉ được trích các bài thuộc chính câu chuyện đó. Cổ phiếu của một công ty chỉ xuất hiện khi có bài báo nêu tên công ty.
- **Sự kiện quá khứ lấy từ thư viện** gồm 80 mục, mỗi mục có ngày, biến động đo được và đường dẫn nguồn. Không có sự kiện tương tự thì thẻ nói rõ.
- **Dự đoán được chấm sau mỗi phiên** của chính sàn đó. Con số chính là tỷ lệ đúng, đặt cạnh tỷ lệ của cách đoán "luôn tăng" trên cùng các nhận định.
- **Thiếu dữ liệu mới thì không đoán.** Khi thiếu giá đóng cửa gần nhất hoặc giá trong phiên, lượt dự đoán được ghi là "không có dữ liệu".

## Tự chạy một bản

Xem phần [Run your own copy](README.md#run-your-own-copy) trong README tiếng Anh: khoảng 15 phút, hoàn toàn miễn phí (khóa Groq hoặc Gemini, Vercel, Upstash).

## Giới hạn

- Chỉ dùng tiêu đề và đoạn tóm tắt, không đọc toàn bài.
- Nguồn giá không chính thức, có thể chậm hoặc sai. Một số chỉ số thế giới chỉ có giá đóng cửa ngày hôm trước.
- Dự đoán chỉ chấm đúng hướng, không đo mức lãi sau chi phí.

- Khi hết hạn mức miễn phí của cơ sở dữ liệu trong tháng, trang không lưu được gì mới. Thế giới, Mỹ và Việt Nam có một bản tin AI tạm thời khoảng 6 giờ một lần, không có diễn biến trước đó và đính chính. Các phần AI khác tạm nghỉ. Các trang do máy tính ra vẫn chạy.
- [Điều khoản](https://investhepi.vercel.app/terms) và [Quyền riêng tư](https://investhepi.vercel.app/privacy).

## Giấy phép

[MIT](LICENSE). Tiêu đề và đường dẫn thuộc về các báo đăng tin.

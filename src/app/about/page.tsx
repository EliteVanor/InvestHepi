import type { Metadata } from "next";
import { LegalPage } from "@/components/legal";

type Props = { searchParams: Promise<{ lang?: string }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return (await searchParams).lang === "vi"
    ? { title: "Giới thiệu · InvestHepi", description: "InvestHepi là gì, tin tức và giá lấy từ đâu, và AI được giữ trung thực thế nào." }
    : { title: "About · InvestHepi", description: "What InvestHepi is, where its news and prices come from, and how its AI is kept honest." };
}

/** The public About page: English, or Vietnamese with `?lang=vi` (the footer link passes it for Vietnamese readers). */
export default async function About({ searchParams }: Props) {
  const vi = (await searchParams).lang === "vi";
  const other = vi ? <a href="/about">English</a> : <a href="/about?lang=vi">Tiếng Việt</a>;
  return vi ? (
    <LegalPage title="Giới thiệu InvestHepi" lang="vi">
      <p>{other}</p>
      <p>
        InvestHepi giúp bạn nắm nhanh những tin quan trọng và thú vị, hiểu rõ chúng, thấy tác động lên thị trường và thế giới, và học thêm kiến
        thức chung trên đường đi. Bạn không cần kiến thức tài chính.
      </p>
      <h2>Cách hoạt động</h2>
      <ul>
        <li>
          <b>Câu chuyện, không phải danh sách tin.</b> Các bài về cùng một sự kiện từ nhiều báo được gom thành một câu chuyện. AI viết một thẻ
          cho mỗi câu chuyện: chuyện gì xảy ra, vì sao quan trọng, tác động lên thị trường và thế giới, sự kiện tương tự trong quá khứ và các
          thuật ngữ cần biết.
        </li>
        <li>
          <b>Mỗi lượt cập nhật:</b> 5 câu chuyện quan trọng nhất và 2 câu chuyện thú vị (khoa học, sức khỏe, văn hóa) cho mỗi mục. Một câu
          chuyện lớn được nhiều báo đưa cùng lúc có thẻ trong vòng khoảng 30 phút.
        </li>
        <li>
          <b>Mục Việt Nam</b> được viết bằng tiếng Việt. Mục Thế giới và Mỹ được viết bằng tiếng Anh và dịch sẵn sang tiếng Việt.
        </li>
        <li>
          <b>Dự đoán</b> là phần phụ: hai lần mỗi ngày giao dịch cho từng thị trường, theo giờ địa phương, và được chấm đúng sai sau mỗi phiên.
          Kết quả được công khai trong mục Thành tích. Bạn có thể tự dự đoán trước khi xem dự đoán của AI.
        </li>
        <li>
          <b>Chưa từng đầu tư?</b> <a href="/start?lang=vi">Bảy bài học ngắn</a> cho người mới, và <a href="/safe?lang=vi">tám câu hỏi</a> khi có người
          mời bạn bỏ tiền. Câu trả lời không rời khỏi máy của bạn. Không bài nào khuyên mua gì.
        </li>
        <li>
          <b>Câu chuyện kéo dài nhiều ngày.</b> Khi một câu chuyện có diễn biến mới, trang của nó kể lại các bước trước, từ cũ đến mới, trong một
          tháng. Các bước do máy ghép theo từ trong tiêu đề, nên có thể thiếu hoặc sai. Bấm &quot;Theo dõi tin này&quot; để thấy diễn biến mới ở đầu
          trang, và ở đầu email 07:00 nếu bạn nhận email.
        </li>
        <li>
          <b>Từ về tiền.</b> 60 thuật ngữ được giải thích bằng lời thường, kèm ví dụ có số, trong <a href="/learn?lang=vi">mục Từ về tiền</a>. Trong câu
          chuyện và dự đoán, chạm vào từ được gạch chân để đọc tại chỗ. Bạn cũng có thể nhờ AI nói một thẻ bằng lời dễ hiểu hơn.
        </li>
        <li>
          <b>Các trang do máy tính ra, không do AI viết:</b> <a href="/today?lang=vi">sắp tới có gì</a> trong 24 giờ tới,{" "}
          <a href="/week?lang=vi">cả tuần trên một trang</a> (chỉ vài câu mở đầu là của AI), <a href="/long?lang=vi">nhìn dài hạn</a> cho chỉ số, vàng và
          đô la, và mỗi công ty một trang. <a href="/search?lang=vi">Ô tìm kiếm</a> tìm được tất cả.
        </li>
        <li>
          <b>Kể lại cho người khác.</b> Mỗi câu chuyện khi chia sẻ có bản cho bạn bè (ba dòng), cho bố mẹ (chữ lớn, ở nhà thì ảnh hưởng gì) và cho
          lớp học (tờ in, đáp án ở mặt sau). Do máy ghép từ thẻ, không viết thêm bằng AI.
        </li>
        <li>
          <b>Không cần nhìn biểu đồ.</b> Mỗi biểu đồ có thể đọc bằng lời, và biểu đồ lớn còn mở được dạng bảng hoặc nghe bằng âm thanh trong năm
          giây. Trang dùng được hoàn toàn bằng bàn phím. Trong Cài đặt có độ tương phản cao và ba cỡ chữ. Mạng yếu hoặc ít dung lượng: bật &quot;Tiết kiệm dữ liệu&quot; trong Cài đặt, trang chỉ tải mục bạn đang đọc và cập nhật thưa hơn.
        </li>
        <li>
          <b>Khi không dùng được AI</b>, mỗi mục hiển thị tiêu đề của các báo gom theo từng câu chuyện, kèm đường dẫn và giá, và ghi rõ là AI
          chưa giải thích. Khi không đọc được dữ liệu đã lưu, trang nói rõ, không để trống như thể chưa có gì.
        </li>
      </ul>
      <h2 id="honest">AI được giữ trung thực thế nào</h2>
      <ul>
        <li>Mọi con số về giá trên trang lấy từ dữ liệu giá thật, không do AI viết. Câu nào có con số không có trong dữ liệu đầu vào thì bị bỏ.</li>
        <li>Một thẻ chỉ được trích các bài thuộc chính câu chuyện đó, và mọi nguồn đều có đường dẫn. Số nhỏ sau một câu mở bài báo của câu đó.</li>
        <li>
          Khi thẻ đổi một con số hoặc rút lại một ý, thẻ nói rõ: <a href="/corrections?lang=vi">các đính chính</a>. Đọc thêm: <a href="/how?lang=vi">trang này được làm ra thế nào</a>.
        </li>
        <li>Sự kiện quá khứ lấy từ một thư viện 80 mục đã kiểm chứng (ngày, biến động đo được, nguồn), không lấy từ trí nhớ của AI.</li>
        <li>Thiếu dữ liệu mới thì không đoán: lượt dự đoán được ghi là &quot;không có dữ liệu&quot;.</li>
        <li>Mỗi thẻ ghi rõ là do AI viết và có bao nhiêu báo đưa tin. Thấy sai, hãy bấm &quot;Báo lỗi&quot; ở cuối thẻ: chúng tôi đọc mọi báo lỗi và sửa nguyên nhân.</li>
      </ul>
      <h2>Nguồn tin và giá</h2>
      <p>
        Tin từ các nguồn RSS công khai (VnExpress, CafeF, Vietstock, Tuổi Trẻ, BBC, NPR, CNBC, Al Jazeera, tagesschau.de, Google News và các báo khác). Giá từ
        các nguồn công khai, miễn phí và không chính thức, nên có thể chậm hoặc sai. Ô &quot;Hôm nay ở Việt Nam&quot; lấy số liệu từ VNDirect và
        CafeF, ô &quot;Hôm nay ở Mỹ&quot; từ Bộ Tài chính Mỹ, Cục Thống kê Lao động Mỹ và VNDirect. Ô &quot;Thị trường của bạn&quot; và trang của từng công ty ghi nguồn cạnh từng con số; hồ sơ của công ty Mỹ lấy từ SEC EDGAR. Trang &quot;Nhìn dài hạn&quot; dùng số liệu của Robert Shiller (S&amp;P 500, cổ tức, giá cả ở Mỹ), Ngân hàng Thế giới (vàng), Cục Dự trữ Liên bang Mỹ (tỷ giá), DNSE, VNDirect và CafeF. Các câu ở đó do mã lệnh ghép từ số liệu, không do AI viết. AI chạy trên gói miễn phí của Google Gemini và Groq.
      </p>
      <h2>Không phải lời khuyên đầu tư</h2>
      <p>
        Dự đoán do AI tạo tự động và thường xuyên sai. Hãy xem lịch sử dự đoán và tự nghiên cứu trước khi quyết định. Xem thêm{" "}
        <a href="/terms">Điều khoản</a> và <a href="/privacy">Quyền riêng tư</a>.
      </p>
      <h2>Mã nguồn</h2>
      <p>InvestHepi là phần mềm mã nguồn mở theo giấy phép MIT.</p>
    </LegalPage>
  ) : (
    <LegalPage title="About InvestHepi">
      <p>{other}</p>
      <p>
        InvestHepi helps you catch up on the important and interesting news, understand it, see its effect on markets and the world, and learn
        some general knowledge along the way. You don&apos;t need a finance background.
      </p>
      <h2>How it works</h2>
      <ul>
        <li>
          <b>Stories, not a list of links.</b> Reports of the same event from several outlets are grouped into one story. The AI writes one card
          per story: what happened, why it matters, the effect on markets and the world, a similar past event, and the terms worth knowing.
        </li>
        <li>
          <b>Each update</b> brings the 5 most important stories and 2 interesting ones (science, health, culture) per section. A big story that
          many outlets report at once gets a card within about 30 minutes.
        </li>
        <li>
          <b>The Vietnam section</b> is written in Vietnamese. World and US are written in English and translated for readers of the other 7
          languages.
        </li>
        <li>
          <b>Predictions</b> are a side feature: twice each trading day per market, on that market&apos;s clock, graded right or wrong at its close.
          The results are public in the track record. You can choose to make your own call before you see the AI&apos;s.
        </li>
        <li>
          <b>New to investing?</b> <a href="/start">Seven short lessons</a> for beginners, and <a href="/safe">eight questions</a> for when someone asks
          you to put money in. Your answers never leave your device. No lesson tells you what to buy.
        </li>
        <li>
          <b>Stories over days.</b> When a story goes on, its page shows the steps before, oldest first, for a month, with what we said to watch.
          Code joins the steps by the words in the headlines, so a step can be missing or wrong. &quot;Follow this story&quot; puts it first on
          the page, and in the 07:00 email if you get one, when something is new.
        </li>
        <li>
          <b>Explain it to somebody.</b> Every shared story has a version for a friend (three lines), for parents (large words, what it can mean
          at home) and for a class (a sheet to print, answers on the back). A program puts them together from the card, not a new AI text.
        </li>
        <li>
          <b>Money words.</b> 60 terms are explained in plain words, with an example in numbers, in <a href="/learn">the glossary</a>. In stories and
          calls, tap an underlined word to read it on the spot. You can also ask for a card in simpler words.
        </li>
        <li>
          <b>Pages made by code, not by AI:</b> <a href="/today">what comes next</a> in the next 24 hours, <a href="/week">the week on one page</a>{" "}
          (only its opening lines are AI), <a href="/long">the long view</a> of indexes, gold and the dollar, and a page per company.{" "}
          <a href="/search">Search</a> finds all of them.
        </li>
        <li>
          <b>Without seeing the chart.</b> Every chart can be read in words, and a large one also opens as a table or plays as five seconds of
          sound. The whole app works from the keyboard. Settings has high contrast and three text sizes.
        </li>
        <li>
          <b>On little data.</b> With &quot;Save data&quot; in Settings, or when your phone asks for it, only the section you read loads, prices and
          news refresh less often, and the blur and the moving background are gone.
        </li>
        <li>
          <b>When no AI is available</b>, a section shows the headlines grouped by story, with links and prices, and says that AI has not
          explained them. When our database can&apos;t be read, the page says so instead of showing an empty record.
        </li>
      </ul>
      <h2 id="honest">How the AI is kept honest</h2>
      <ul>
        <li>Every price figure on the page comes from price data, not from the AI. A sentence with a number that isn&apos;t in the AI&apos;s input is dropped.</li>
        <li>A card can cite only reports from its own story, and every source is linked. A small number after a sentence opens the report it comes from.</li>
        <li>
          When a card changes a number or takes a claim back, it says so: <a href="/corrections">all corrections</a>. More: <a href="/how">how this is made</a>.
        </li>
        <li>Past events come from a checked library of 80 entries (date, measured market move, source), never from the AI&apos;s memory.</li>
        <li>No guessing without fresh data: a prediction run with missing prices is marked &quot;unavailable&quot;.</li>
        <li>Every card says it was written by AI and how many outlets reported the story. If you spot a mistake, use &quot;Report a problem&quot; at the bottom of the card: we read every report and fix the cause.</li>
      </ul>
      <h2>Where the news and prices come from</h2>
      <p>
        News comes from public RSS feeds (BBC, NPR, CNBC, Al Jazeera, VnExpress, CafeF, Vietstock, Tuổi Trẻ, tagesschau.de, Google News and other outlets).
        Prices come from free, public, unofficial sources, so they may be delayed or wrong. &quot;Today in Vietnam&quot; uses numbers from VNDirect
        and CafeF, &quot;Today in the US&quot; from the US Treasury, the US Bureau of Labor Statistics and VNDirect. &quot;Your home market&quot; and the company pages name the source next to each number; what US companies filed comes from SEC EDGAR. &quot;The long view&quot; uses data from Robert Shiller (S&amp;P 500, dividends, US prices), the World Bank (gold), the US Federal Reserve (exchange rates), DNSE, VNDirect and CafeF. &quot;What comes next&quot; uses dates that we typed in from the schedules statistics agencies and central banks publish (the Bank of Korea&apos;s from a newspaper that quotes it). Each date links to its schedule, which counts if the two differ. Company results there come from Finnhub, and dividend dates from VNDirect. Code puts those sentences
        together from the numbers, not AI. The AI runs on the free tiers of Google Gemini and
        Groq.
      </p>
      <h2>Not financial advice</h2>
      <p>
        Predictions are made automatically by AI and are wrong regularly. Check the track record and do your own research before any decision.
        See the <a href="/terms">Terms</a> and the <a href="/privacy">Privacy Policy</a>.
      </p>
      <h2>Source code</h2>
      <p>InvestHepi is open source under the MIT License.</p>
    </LegalPage>
  );
}

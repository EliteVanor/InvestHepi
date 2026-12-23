/** V_39: the words of the company page, 8 languages. Read by the server, which passes one language to the browser: nothing here is in the app's first load. */
import type { LangCode } from "../languages";
import type { FormId, ItemId, StockPart, Verdict } from "./lines";

export interface StockWords {
  back: string;
  market: string;
  fund: string;
  /** {d}: a date. */
  left: string;
  about: string;
  loading: string;
  noPrice: string;
  beside: string;
  sameDay: string;
  /** {b}: a line of business; {f}: the fund's code. */
  groupUs: string;
  groupVn: string;
  verdict: Record<Verdict, string>;
  aloneMarket: string;
  why: string;
  whySince: string;
  whyCare: string;
  whyNone: string;
  whyRead: string;
  newsDown: string;
  news: string;
  newsNone: string;
  foreign: string;
  /** {n}: days, {v}: an amount of money. */
  bought: string;
  sold: string;
  even: string;
  gap1: string;
  gaps: string;
  chart: string;
  /** {n}: shares, {p}: percent. */
  room: string;
  roomFull: string;
  dong: string;
  dates: string;
  earnings: string;
  bmo: string;
  amc: string;
  cash: string;
  cashDay: string;
  paid: string;
  shares: string;
  bonus: string;
  sharesDay: string;
  meeting: string;
  closed: string;
  early: string;
  past: string;
  calls: string;
  callsNone: string;
  /** {p}: the model's rate, {n}: days, {a}-{b}: the likely range, {u}: "always up". */
  callsRate: string;
  callsFew: string;
  callsNote: string;
  day: string;
  week: string;
  right: string;
  wrong: string;
  small: string;
  open: string;
  uncounted: string;
  notices: string;
  noticesLang: string;
  filings: string;
  form: Record<FormId, string>;
  item: Record<ItemId, string>;
  ratios: string;
  cap: string;
  capIs: string;
  pe: string;
  peIs: string;
  pb: string;
  pbIs: string;
  eps: string;
  loss: string;
  ratioNote: string;
  noEarnings: string;
  noDividends: string;
  noRatios: string;
  missing: string;
  part: Record<StockPart, string>;
  source: string;
  advice: string;
  unsure: string;
  unsureBody: string;
  gone: string;
  goneBody: string;
  full: string;
  find: string;
  share: string;
  /** Rows of the comparison. */
  today: string;
  week5: string;
  month1: string;
  /** Search engines and shared links. {n}: the company. */
  meta: string;
  compare: string;
  compareWith: string;
  compareGo: string;
  compareStop: string;
  /** {n}: days. Both lines start at 100. */
  compareChart: string;
  compareNone: string;
}

export const STOCK_WORDS: Record<LangCode, StockWords> = {
  en: {
    back: "News", market: "A market price, not one company.", fund: "A fund: one share that holds many investments.", left: "This company's shares left the exchange on {d}. They have no price there any more.", about: "What it does",
    loading: "Reading the numbers…", noPrice: "The price did not arrive. Try again in a minute.",
    beside: "What moved with it", sameDay: "All on {d}", groupUs: "{b}, large US companies (fund {f})", groupVn: "{b} on HOSE",
    verdict: { still: "The price hardly moved.", market: "The whole market moved the same way. The reason may not be about this company.", group: "Similar companies moved the same way. The whole market moved much less, or the other way. The reason may be about their business.", less: "The market or similar companies moved the same way, but much less.", alone: "The market and similar companies did not move the same way." },
    aloneMarket: "The market did not move the same way.",
    why: "Why did it move?", whySince: "Reports that name it since the market closed on {d}", whyCare: "A report that names the company does not prove that it moved the price.", whyNone: "No report we read explains this move.", whyRead: "We looked at {n} headlines.", newsDown: "The news could not be read right now. Try again in a minute.",
    news: "Other news that names it", newsNone: "No other news in the lists we keep.",
    foreign: "Foreign investors", bought: "In the last {n} trading days, foreigners bought {v} more than they sold.", sold: "In the last {n} trading days, foreigners sold {v} more than they bought.", even: "In the last {n} trading days, foreigners bought about as much as they sold.", gap1: "One day has no number.", gaps: "{n} days have no number.", chart: "Bought less sold, each trading day",
    room: "Foreigners may still buy {n} shares. They hold {p} of what they are allowed to hold.", roomFull: "Foreigners hold {p} of what they are allowed to hold, so they can hardly buy more.", dong: "{n} dong",
    dates: "Dates", earnings: "Next results", bmo: "before the market opens", amc: "after the market closes", cash: "Cash dividend: {v} a share", cashDay: "Buy before this day to get it.", paid: "Paid on {d}.", shares: "Dividend in shares: {n} new for every 100", bonus: "Bonus shares: {n} new for every 100", sharesDay: "Buy before this day to get them.", meeting: "Shareholder meeting", closed: "The exchange is closed", early: "The exchange closes early, at {t}", past: "past",
    calls: "What our model said about it", callsNone: "Our model has made no call on it.", callsRate: "Right on {p} of {n} days, likely between {a} and {b}. Always saying \"up\" was right on {u}.", callsFew: "That is too few days to judge.", callsNote: "A record of guesses, not advice.", day: "one day", week: "one week", right: "right", wrong: "wrong", small: "too small to count", open: "still open", uncounted: "not counted",
    notices: "What it told the exchange", noticesLang: "", filings: "What it filed with the US regulator (SEC)",
    form: { "10-K": "Yearly report: the full accounts of a year", "10-Q": "Three-month report: the accounts of a quarter", "8-K": "Notice of something investors should know now", "20-F": "Yearly report of a foreign company", "6-K": "News from a foreign company", "40-F": "Yearly report of a Canadian company", "DEF 14A": "Papers for the shareholder meeting, with the bosses' pay" },
    item: { "1.01": "an important contract", "2.01": "something large bought or sold", "2.02": "results", "5.02": "a change at the top", "5.07": "votes of shareholders" },
    ratios: "Size and price", cap: "Market value", capIs: "The price times the number of shares.", pe: "Price to profit (P/E)", peIs: "The price is {n} times one year of profit.", pb: "Price to book value (P/B)", pbIs: "The price is {n} times what the company owns less what it owes.", eps: "Profit per share in a year", loss: "The company lost money over the last year, so there is no P/E.", ratioNote: "One low or high number does not make a share cheap or expensive.",
    noEarnings: "We found no free source for the date of its next results.", noDividends: "We found no free source for its dividend dates.", noRatios: "We found no free source we could check for its P/E and other ratios.", missing: "No answer right now: {l}.",
    part: { results: "date of the next results", news: "company news", price: "price", beside: "market comparison", flow: "foreign investors", room: "foreign limit", dates: "dates", notices: "company notices", filings: "SEC filings", ratios: "size and price" }, source: "Source: {s}", advice: "This is information, not advice to buy or sell.",
    unsure: "We cannot check this symbol right now", unsureBody: "Our sources do not answer for it. Try again in a few minutes.", gone: "We know no company under this symbol", goneBody: "Check the letters. Vietnamese shares end in .VN, for example PNJ.VN.", full: "Full page", find: "Open", share: "Share this page", today: "Last session", week5: "5 days", month1: "1 month",
    meta: "{n}: the price, what moved with it, the news that names it, and the next dates. Sources shown.", compare: "Put another company next to it", compareWith: "Symbol, for example {s}", compareGo: "Compare", compareStop: "Show one company", compareChart: "The last {n} trading days. Both start at 100.", compareNone: "There is not enough price history to compare them.",
  },
  vi: {
    back: "Tin tức", market: "Đây là giá của cả một thị trường, không phải một công ty.", fund: "Quỹ: một chứng chỉ nắm giữ nhiều khoản đầu tư.", left: "Cổ phiếu này rời sàn ngày {d}. Không còn giá trên sàn nữa.", about: "Công ty làm gì",
    loading: "Đang đọc số liệu…", noPrice: "Chưa lấy được giá. Hãy thử lại sau một phút.",
    beside: "Những gì cùng tăng giảm", sameDay: "Tất cả trong ngày {d}", groupUs: "{b}: các công ty lớn của Mỹ (quỹ {f})", groupVn: "{b} trên HOSE",
    verdict: { still: "Giá hầu như không đổi.", market: "Cả thị trường đi cùng hướng. Lý do có thể không nằm ở riêng công ty này.", group: "Các công ty cùng ngành đi cùng hướng. Cả thị trường thay đổi ít hơn nhiều, hoặc đi ngược hướng. Lý do có thể nằm ở ngành này.", less: "Thị trường hoặc các công ty cùng ngành đi cùng hướng, nhưng ít hơn nhiều.", alone: "Thị trường và các công ty cùng ngành không đi cùng hướng." },
    aloneMarket: "Thị trường không đi cùng hướng.",
    why: "Vì sao giá thay đổi?", whySince: "Các bài nhắc đến công ty từ khi thị trường đóng cửa ngày {d}", whyCare: "Bài báo nhắc đến công ty không chứng minh rằng nó làm giá thay đổi.", whyNone: "Không bài nào chúng tôi đọc giải thích được thay đổi này.", whyRead: "Chúng tôi đã xem {n} tiêu đề.", newsDown: "Hiện chưa đọc được tin. Hãy thử lại sau một phút.",
    news: "Tin khác nhắc đến công ty", newsNone: "Không có tin khác trong danh sách chúng tôi giữ.",
    foreign: "Nhà đầu tư nước ngoài", bought: "Trong {n} phiên gần nhất, khối ngoại mua nhiều hơn bán {v}.", sold: "Trong {n} phiên gần nhất, khối ngoại bán nhiều hơn mua {v}.", even: "Trong {n} phiên gần nhất, khối ngoại mua và bán gần bằng nhau.", gap1: "Một phiên không có số liệu.", gaps: "{n} phiên không có số liệu.", chart: "Mua trừ bán, từng phiên",
    room: "Khối ngoại còn được mua {n} cổ phiếu. Họ đang giữ {p} mức tối đa được phép.", roomFull: "Khối ngoại đang giữ {p} mức tối đa được phép, nên hầu như không mua thêm được.", dong: "{n} đồng",
    dates: "Các ngày cần biết", earnings: "Kết quả kinh doanh tiếp theo", bmo: "trước giờ mở cửa", amc: "sau giờ đóng cửa", cash: "Cổ tức tiền mặt: {v} mỗi cổ phiếu", cashDay: "Phải mua trước ngày này mới được nhận.", paid: "Trả ngày {d}.", shares: "Cổ tức bằng cổ phiếu: 100 cổ phiếu nhận thêm {n}", bonus: "Cổ phiếu thưởng: 100 cổ phiếu nhận thêm {n}", sharesDay: "Phải mua trước ngày này mới được nhận.", meeting: "Đại hội cổ đông", closed: "Sàn nghỉ", early: "Sàn đóng cửa sớm, lúc {t}", past: "đã qua",
    calls: "Mô hình của chúng tôi từng nói gì", callsNone: "Mô hình của chúng tôi chưa dự đoán cổ phiếu này.", callsRate: "Đúng {p} trong {n} ngày, khả năng nằm giữa {a} và {b}. Nếu lúc nào cũng đoán \"tăng\" thì đúng {u}.", callsFew: "Số ngày này còn quá ít để đánh giá.", callsNote: "Đây là hồ sơ các lần đoán, không phải lời khuyên.", day: "một ngày", week: "một tuần", right: "đúng", wrong: "sai", small: "thay đổi quá nhỏ, không tính", open: "chưa có kết quả", uncounted: "không tính",
    notices: "Công ty báo gì với sàn", noticesLang: "", filings: "Hồ sơ nộp cho cơ quan quản lý Mỹ (SEC)",
    form: { "10-K": "Báo cáo năm: toàn bộ sổ sách của một năm", "10-Q": "Báo cáo quý: sổ sách của ba tháng", "8-K": "Thông báo điều nhà đầu tư cần biết ngay", "20-F": "Báo cáo năm của công ty nước ngoài", "6-K": "Tin từ công ty nước ngoài", "40-F": "Báo cáo năm của công ty Canada", "DEF 14A": "Tài liệu đại hội cổ đông, có lương của lãnh đạo" },
    item: { "1.01": "một hợp đồng quan trọng", "2.01": "mua hoặc bán một khoản lớn", "2.02": "kết quả kinh doanh", "5.02": "thay đổi lãnh đạo", "5.07": "kết quả bỏ phiếu của cổ đông" },
    ratios: "Quy mô và giá", cap: "Giá trị thị trường", capIs: "Giá nhân với số cổ phiếu.", pe: "Giá so với lợi nhuận (P/E)", peIs: "Giá bằng {n} lần lợi nhuận một năm.", pb: "Giá so với giá trị sổ sách (P/B)", pbIs: "Giá bằng {n} lần tài sản trừ nợ của công ty.", eps: "Lợi nhuận mỗi cổ phiếu trong một năm", loss: "Công ty lỗ trong một năm qua nên không có P/E.", ratioNote: "Một con số thấp hay cao chưa nói lên cổ phiếu rẻ hay đắt.",
    noEarnings: "Chúng tôi chưa tìm được nguồn miễn phí cho ngày công bố kết quả tiếp theo.", noDividends: "Chúng tôi chưa tìm được nguồn miễn phí cho ngày chia cổ tức.", noRatios: "Chúng tôi chưa tìm được nguồn miễn phí kiểm tra được cho P/E và các chỉ số khác.", missing: "Hiện chưa có trả lời: {l}.",
    part: { results: "ngày công bố kết quả", news: "tin về công ty", price: "giá", beside: "so với thị trường", flow: "khối ngoại", room: "giới hạn sở hữu nước ngoài", dates: "các ngày cần biết", notices: "thông báo của công ty", filings: "hồ sơ SEC", ratios: "quy mô và giá" }, source: "Nguồn: {s}", advice: "Đây là thông tin, không phải lời khuyên mua hay bán.",
    unsure: "Hiện chưa kiểm tra được mã này", unsureBody: "Các nguồn của chúng tôi chưa trả lời. Hãy thử lại sau vài phút.", gone: "Chúng tôi không biết công ty nào có mã này", goneBody: "Hãy kiểm tra lại các chữ cái. Cổ phiếu Việt Nam kết thúc bằng .VN, ví dụ PNJ.VN.", full: "Trang đầy đủ", find: "Mở", share: "Chia sẻ trang này", today: "Phiên gần nhất", week5: "5 phiên", month1: "1 tháng",
    meta: "{n}: giá, những gì cùng tăng giảm, tin nhắc đến công ty và các ngày sắp tới. Có ghi nguồn.", compare: "Đặt một công ty khác bên cạnh", compareWith: "Mã, ví dụ {s}", compareGo: "So sánh", compareStop: "Chỉ xem một công ty", compareChart: "{n} phiên gần nhất. Cả hai bắt đầu từ 100.", compareNone: "Không đủ dữ liệu giá để so sánh.",
  },
  zh: {
    back: "新闻", market: "这是一个市场的价格，不是一家公司。", fund: "基金：一份基金持有许多投资。", left: "这家公司的股票已于{d}离开交易所，那里不再有价格。", about: "公司做什么",
    loading: "正在读取数据…", noPrice: "没有取到价格。请一分钟后再试。",
    beside: "一起涨跌的有哪些", sameDay: "都是{d}的变化", groupUs: "{b}：美国大公司（基金 {f}）", groupVn: "胡志明市交易所的{b}类公司",
    verdict: { still: "价格几乎没有变化。", market: "整个市场也朝同一方向变化。原因可能不在这家公司。", group: "同类公司朝同一方向变化。整个市场的变化小得多，或方向相反。原因可能与这个行业有关。", less: "市场或同类公司朝同一方向变化，但幅度小得多。", alone: "市场和同类公司都没有朝同一方向变化。" },
    aloneMarket: "市场没有朝同一方向变化。",
    why: "为什么涨跌？", whySince: "{d}收盘以来提到它的报道", whyCare: "报道提到这家公司，不等于是它让价格变化。", whyNone: "我们读到的报道都没有解释这次变化。", whyRead: "我们查看了 {n} 条标题。", newsDown: "现在读不到新闻。请一分钟后再试。",
    news: "其他提到它的新闻", newsNone: "我们保存的列表里没有其他新闻。",
    foreign: "外国投资者", bought: "最近 {n} 个交易日，外国投资者买入比卖出多{v}。", sold: "最近 {n} 个交易日，外国投资者卖出比买入多{v}。", even: "最近 {n} 个交易日，外国投资者买入和卖出差不多。", gap1: "有一天没有数据。", gaps: "有 {n} 天没有数据。", chart: "每个交易日买入减卖出",
    room: "外国投资者还可以买 {n} 股。他们已持有允许上限的 {p}。", roomFull: "外国投资者已持有允许上限的 {p}，几乎不能再买。", dong: "{n}越南盾",
    dates: "日期", earnings: "下次业绩", bmo: "开盘前", amc: "收盘后", cash: "现金分红：每股{v}", cashDay: "要在这一天之前买入才能得到。", paid: "{d}支付。", shares: "以股票分红：每 100 股得 {n} 股", bonus: "赠送股票：每 100 股得 {n} 股", sharesDay: "要在这一天之前买入才能得到。", meeting: "股东大会", closed: "交易所休市", early: "交易所提前在 {t} 收盘", past: "已过",
    calls: "我们的模型说过什么", callsNone: "我们的模型没有预测过它。", callsRate: "{n} 天里对了 {p}，真实水平可能在 {a} 到 {b} 之间。一直说“涨”则对 {u}。", callsFew: "天数太少，还不能评判。", callsNote: "这是猜测的记录，不是建议。", day: "一天", week: "一周", right: "对", wrong: "错", small: "变化太小，不计", open: "还没有结果", uncounted: "不计",
    notices: "公司向交易所报告的内容", noticesLang: "越南语", filings: "向美国监管机构（SEC）提交的文件",
    form: { "10-K": "年报：一整年的完整账目", "10-Q": "季报：三个月的账目", "8-K": "投资者应当马上知道的事", "20-F": "外国公司的年报", "6-K": "外国公司的消息", "40-F": "加拿大公司的年报", "DEF 14A": "股东大会文件，含高管薪酬" },
    item: { "1.01": "一份重要合同", "2.01": "买入或卖出大笔资产", "2.02": "业绩", "5.02": "高层变动", "5.07": "股东投票结果" },
    ratios: "规模与价格", cap: "市值", capIs: "股价乘以股票数量。", pe: "市盈率（P/E）", peIs: "股价是一年利润的 {n} 倍。", pb: "市净率（P/B）", pbIs: "股价是公司资产减去负债的 {n} 倍。", eps: "一年的每股利润", loss: "公司过去一年亏损，所以没有市盈率。", ratioNote: "单看一个数字高低，不能说明股票便宜还是贵。",
    noEarnings: "我们没有找到免费提供下次业绩日期的来源。", noDividends: "我们没有找到免费提供分红日期的来源。", noRatios: "我们没有找到可以核对的免费市盈率等数据来源。", missing: "现在没有回应：{l}。",
    part: { results: "下次业绩日期", news: "公司新闻", price: "价格", beside: "与市场比较", flow: "外国投资者", room: "外资上限", dates: "日期", notices: "公司公告", filings: "SEC 文件", ratios: "规模与价格" }, source: "来源：{s}", advice: "这是信息，不是买卖建议。",
    unsure: "现在无法查到这个代码", unsureBody: "我们的来源没有回应。请过几分钟再试。", gone: "我们不知道这个代码是哪家公司", goneBody: "请检查字母。越南股票以 .VN 结尾，例如 PNJ.VN。", full: "完整页面", find: "打开", share: "分享这个页面", today: "最近一个交易日", week5: "5 天", month1: "1 个月",
    meta: "{n}：价格、一起涨跌的有哪些、提到它的新闻和接下来的日期。注明来源。", compare: "与另一家公司放在一起看", compareWith: "代码，例如 {s}", compareGo: "比较", compareStop: "只看一家公司", compareChart: "最近 {n} 个交易日。两条线都从 100 开始。", compareNone: "价格历史不够，无法比较。",
  },
  ja: {
    back: "ニュース", market: "1つの会社ではなく、市場全体の値段です。", fund: "ファンド：1口で多くの投資先を持ちます。", left: "この会社の株は{d}に取引所からなくなりました。今は値段がありません。", about: "何をする会社か",
    loading: "数字を読み込んでいます…", noPrice: "株価が届きませんでした。1分ほどしてからお試しください。",
    beside: "一緒に動いたもの", sameDay: "すべて{d}の動き", groupUs: "{b}：アメリカの大企業（ファンド {f}）", groupVn: "ホーチミン取引所の{b}",
    verdict: { still: "株価はほとんど動いていません。", market: "市場全体が同じ向きに動きました。理由はこの会社だけのことではないかもしれません。", group: "似た会社も同じ向きに動きました。市場全体の動きはずっと小さいか、逆向きでした。理由はこの業種にあるかもしれません。", less: "市場か似た会社も同じ向きに動きましたが、ずっと小さな動きでした。", alone: "市場も似た会社も、同じ向きには動いていません。" },
    aloneMarket: "市場は同じ向きには動いていません。",
    why: "なぜ動いたのか", whySince: "{d}の取引終了後に、この会社の名前が出た記事", whyCare: "名前が出ているだけでは、その記事が株価を動かしたとは言えません。", whyNone: "読んだ記事の中に、この動きを説明するものはありません。", whyRead: "{n}件の見出しを調べました。", newsDown: "今はニュースを読み込めません。1分ほどしてからお試しください。",
    news: "名前が出た、ほかのニュース", newsNone: "保存している一覧に、ほかのニュースはありません。",
    foreign: "外国人投資家", bought: "直近{n}取引日で、外国人投資家の買いは売りより{v}多くなりました。", sold: "直近{n}取引日で、外国人投資家の売りは買いより{v}多くなりました。", even: "直近{n}取引日で、外国人投資家の買いと売りはほぼ同じでした。", gap1: "数字のない日が1日あります。", gaps: "数字のない日が{n}日あります。", chart: "取引日ごとの買いから売りを引いた額",
    room: "外国人投資家はあと{n}株買えます。認められた上限の{p}を持っています。", roomFull: "外国人投資家は認められた上限の{p}を持っていて、ほとんど買い増せません。", dong: "{n}ドン",
    dates: "日程", earnings: "次の決算", bmo: "取引開始前", amc: "取引終了後", cash: "現金の配当：1株{v}", cashDay: "受け取るには、この日より前に買う必要があります。", paid: "{d}に支払い。", shares: "株式での配当：100株につき{n}株", bonus: "無償の株式：100株につき{n}株", sharesDay: "受け取るには、この日より前に買う必要があります。", meeting: "株主総会", closed: "取引所は休み", early: "取引所は{t}に早く終わります", past: "終了",
    calls: "AIモデルのこれまでの予想", callsNone: "AIモデルはこの銘柄を予想したことがありません。", callsRate: "{n}日のうち{p}で当たり、実力はおそらく{a}から{b}の間です。いつも「上がる」と言えば{u}当たりました。", callsFew: "日数が少なく、まだ判断できません。", callsNote: "予想の記録であり、助言ではありません。", day: "1日", week: "1週間", right: "当たり", wrong: "はずれ", small: "動きが小さく数えません", open: "結果待ち", uncounted: "数えません",
    notices: "会社が取引所に伝えたこと", noticesLang: "ベトナム語", filings: "アメリカの監督機関（SEC）に出した書類",
    form: { "10-K": "年次報告：1年分の決算", "10-Q": "四半期報告：3か月分の決算", "8-K": "投資家がすぐ知るべきことの知らせ", "20-F": "外国企業の年次報告", "6-K": "外国企業からの知らせ", "40-F": "カナダ企業の年次報告", "DEF 14A": "株主総会の資料（役員の報酬を含む）" },
    item: { "1.01": "重要な契約", "2.01": "大きな売買", "2.02": "決算", "5.02": "経営陣の交代", "5.07": "株主の投票結果" },
    ratios: "規模と株価", cap: "時価総額", capIs: "株価に株数をかけた額です。", pe: "株価収益率（PER）", peIs: "株価は1年の利益の{n}倍です。", pb: "株価純資産倍率（PBR）", pbIs: "株価は、資産から負債を引いた額の{n}倍です。", eps: "1年の1株あたり利益", loss: "この1年は赤字のため、PERはありません。", ratioNote: "1つの数字の高い低いだけでは、割安か割高かは分かりません。",
    noEarnings: "次の決算日を無料で知らせる情報源は見つかりませんでした。", noDividends: "配当の日程を無料で知らせる情報源は見つかりませんでした。", noRatios: "PERなどを確認できる無料の情報源は見つかりませんでした。", missing: "今は返事がないもの：{l}。",
    part: { results: "次の決算日", news: "会社のニュース", price: "株価", beside: "市場との比較", flow: "外国人投資家", room: "外国人の上限", dates: "日程", notices: "会社の知らせ", filings: "SECの書類", ratios: "規模と株価" }, source: "出典：{s}", advice: "これは情報であり、売買の助言ではありません。",
    unsure: "今はこの銘柄を確認できません", unsureBody: "情報源から返事がありません。数分後にお試しください。", gone: "この記号の会社は見つかりません", goneBody: "文字をお確かめください。ベトナム株は PNJ.VN のように .VN で終わります。", full: "くわしいページ", find: "開く", share: "このページを共有", today: "直近の取引日", week5: "5日", month1: "1か月",
    meta: "{n}：株価、一緒に動いたもの、名前が出たニュース、これからの日程。出典つき。", compare: "別の会社と並べて見る", compareWith: "記号（例：{s}）", compareGo: "比べる", compareStop: "1社だけ見る", compareChart: "直近{n}取引日。どちらも100から始めています。", compareNone: "比べるための株価の記録が足りません。",
  },
  ko: {
    back: "뉴스", market: "한 회사가 아니라 시장의 가격입니다.", fund: "펀드: 한 주로 여러 투자 대상을 가집니다.", left: "이 회사의 주식은 {d}에 거래소를 떠났습니다. 이제 가격이 없습니다.", about: "무엇을 하는 회사인가",
    loading: "숫자를 읽는 중…", noPrice: "가격이 도착하지 않았습니다. 1분 뒤에 다시 시도하세요.",
    beside: "함께 움직인 것", sameDay: "모두 {d} 움직임", groupUs: "{b}: 미국 대기업 (펀드 {f})", groupVn: "호찌민 거래소의 {b}",
    verdict: { still: "가격이 거의 움직이지 않았습니다.", market: "시장 전체가 같은 방향으로 움직였습니다. 이 회사만의 이유가 아닐 수 있습니다.", group: "비슷한 회사들도 같은 방향으로 움직였습니다. 시장 전체는 훨씬 적게 움직였거나 반대로 움직였습니다. 이유가 이 업종에 있을 수 있습니다.", less: "시장이나 비슷한 회사들도 같은 방향으로 움직였지만 훨씬 작았습니다.", alone: "시장도 비슷한 회사들도 같은 방향으로 움직이지 않았습니다." },
    aloneMarket: "시장은 같은 방향으로 움직이지 않았습니다.",
    why: "왜 움직였을까?", whySince: "{d} 장 마감 뒤 이 회사를 언급한 기사", whyCare: "회사를 언급했다고 해서 그 기사가 가격을 움직였다는 증거는 아닙니다.", whyNone: "우리가 읽은 기사 중 이 움직임을 설명하는 것은 없습니다.", whyRead: "제목 {n}개를 살펴봤습니다.", newsDown: "지금은 뉴스를 읽을 수 없습니다. 1분 뒤에 다시 시도하세요.",
    news: "이 회사를 언급한 다른 뉴스", newsNone: "보관 중인 목록에 다른 뉴스가 없습니다.",
    foreign: "외국인 투자자", bought: "최근 {n}거래일 동안 외국인은 판 것보다 {v} 더 샀습니다.", sold: "최근 {n}거래일 동안 외국인은 산 것보다 {v} 더 팔았습니다.", even: "최근 {n}거래일 동안 외국인이 산 금액과 판 금액이 비슷했습니다.", gap1: "하루는 숫자가 없습니다.", gaps: "{n}일은 숫자가 없습니다.", chart: "거래일별 산 금액에서 판 금액을 뺀 값",
    room: "외국인은 아직 {n}주를 더 살 수 있습니다. 허용 한도의 {p}를 가지고 있습니다.", roomFull: "외국인이 허용 한도의 {p}를 가지고 있어 더 사기 어렵습니다.", dong: "{n}동",
    dates: "일정", earnings: "다음 실적", bmo: "장 시작 전", amc: "장 마감 후", cash: "현금 배당: 주당 {v}", cashDay: "받으려면 이날 전에 사야 합니다.", paid: "{d} 지급.", shares: "주식 배당: 100주당 {n}주", bonus: "무상 주식: 100주당 {n}주", sharesDay: "받으려면 이날 전에 사야 합니다.", meeting: "주주총회", closed: "거래소 휴장", early: "거래소가 {t}에 일찍 마감", past: "지남",
    calls: "우리 모델이 했던 예측", callsNone: "우리 모델은 이 종목을 예측한 적이 없습니다.", callsRate: "{n}일 중 {p} 맞았고, 실제 실력은 {a}에서 {b} 사이일 가능성이 큽니다. 항상 \"상승\"이라고 했다면 {u} 맞았습니다.", callsFew: "판단하기에는 날이 너무 적습니다.", callsNote: "예측 기록일 뿐 조언이 아닙니다.", day: "하루", week: "일주일", right: "맞음", wrong: "틀림", small: "움직임이 작아 세지 않음", open: "결과 대기", uncounted: "세지 않음",
    notices: "회사가 거래소에 알린 내용", noticesLang: "베트남어", filings: "미국 감독기관(SEC)에 낸 서류",
    form: { "10-K": "연간 보고서: 한 해의 전체 회계", "10-Q": "분기 보고서: 석 달의 회계", "8-K": "투자자가 바로 알아야 할 일", "20-F": "외국 회사의 연간 보고서", "6-K": "외국 회사의 소식", "40-F": "캐나다 회사의 연간 보고서", "DEF 14A": "주주총회 자료 (경영진 보수 포함)" },
    item: { "1.01": "중요한 계약", "2.01": "큰 자산의 매매", "2.02": "실적", "5.02": "경영진 변화", "5.07": "주주 투표 결과" },
    ratios: "규모와 가격", cap: "시가총액", capIs: "주가에 주식 수를 곱한 값입니다.", pe: "주가수익비율(PER)", peIs: "주가는 1년 이익의 {n}배입니다.", pb: "주가순자산비율(PBR)", pbIs: "주가는 자산에서 빚을 뺀 값의 {n}배입니다.", eps: "1년 주당 이익", loss: "지난 1년 동안 손실을 내서 PER이 없습니다.", ratioNote: "숫자 하나가 낮거나 높다고 싸거나 비싼 주식은 아닙니다.",
    noEarnings: "다음 실적 날짜를 무료로 알려 주는 곳을 찾지 못했습니다.", noDividends: "배당 날짜를 무료로 알려 주는 곳을 찾지 못했습니다.", noRatios: "PER 등을 확인할 수 있는 무료 출처를 찾지 못했습니다.", missing: "지금 답이 없는 항목: {l}.",
    part: { results: "다음 실적 날짜", news: "회사 뉴스", price: "가격", beside: "시장 비교", flow: "외국인 투자자", room: "외국인 한도", dates: "일정", notices: "회사 공시", filings: "SEC 서류", ratios: "규모와 가격" }, source: "출처: {s}", advice: "정보일 뿐 사거나 팔라는 조언이 아닙니다.",
    unsure: "지금은 이 기호를 확인할 수 없습니다", unsureBody: "출처가 답하지 않습니다. 몇 분 뒤에 다시 시도하세요.", gone: "이 기호의 회사를 찾을 수 없습니다", goneBody: "글자를 확인하세요. 베트남 주식은 PNJ.VN처럼 .VN으로 끝납니다.", full: "전체 페이지", find: "열기", share: "이 페이지 공유", today: "최근 거래일", week5: "5일", month1: "1개월",
    meta: "{n}: 가격, 함께 움직인 것, 이 회사를 언급한 뉴스, 다가오는 일정. 출처 표시.", compare: "다른 회사와 나란히 보기", compareWith: "기호, 예: {s}", compareGo: "비교", compareStop: "한 회사만 보기", compareChart: "최근 {n}거래일. 둘 다 100에서 시작합니다.", compareNone: "비교할 가격 기록이 부족합니다.",
  },
  es: {
    back: "Noticias", market: "Es el precio de un mercado, no de una empresa.", fund: "Un fondo: una participación que reúne muchas inversiones.", left: "Las acciones de esta empresa salieron de la bolsa el {d}. Ya no tienen precio allí.", about: "Qué hace",
    loading: "Leyendo los datos…", noPrice: "No llegó el precio. Inténtalo en un minuto.",
    beside: "Qué se movió con ella", sameDay: "Todo del {d}", groupUs: "{b}, grandes empresas de EE. UU. (fondo {f})", groupVn: "{b} en HOSE",
    verdict: { still: "El precio casi no se movió.", market: "Todo el mercado se movió igual. Puede que la razón no sea esta empresa.", group: "Las empresas parecidas se movieron igual. Todo el mercado se movió mucho menos, o al revés. La razón puede estar en su sector.", less: "El mercado o las empresas parecidas se movieron igual, pero mucho menos.", alone: "Ni el mercado ni las empresas parecidas se movieron igual." },
    aloneMarket: "El mercado no se movió igual.",
    why: "¿Por qué se movió?", whySince: "Noticias que la nombran desde el cierre del {d}", whyCare: "Que una noticia nombre a la empresa no prueba que moviera el precio.", whyNone: "Ninguna noticia que leímos explica este movimiento.", whyRead: "Miramos {n} titulares.", newsDown: "Ahora no se pueden leer las noticias. Inténtalo en un minuto.",
    news: "Otras noticias que la nombran", newsNone: "No hay otras noticias en las listas que guardamos.",
    foreign: "Inversores extranjeros", bought: "En los últimos {n} días de bolsa, los extranjeros compraron {v} más de lo que vendieron.", sold: "En los últimos {n} días de bolsa, los extranjeros vendieron {v} más de lo que compraron.", even: "En los últimos {n} días de bolsa, los extranjeros compraron casi lo mismo que vendieron.", gap1: "Un día no tiene dato.", gaps: "{n} días no tienen dato.", chart: "Comprado menos vendido, cada día de bolsa",
    room: "Los extranjeros aún pueden comprar {n} acciones. Tienen el {p} de lo que se les permite.", roomFull: "Los extranjeros tienen el {p} de lo que se les permite, así que casi no pueden comprar más.", dong: "{n} dongs",
    dates: "Fechas", earnings: "Próximos resultados", bmo: "antes de abrir la bolsa", amc: "tras el cierre de la bolsa", cash: "Dividendo en dinero: {v} por acción", cashDay: "Para cobrarlo hay que comprar antes de este día.", paid: "Se paga el {d}.", shares: "Dividendo en acciones: {n} nuevas por cada 100", bonus: "Acciones gratis: {n} nuevas por cada 100", sharesDay: "Para recibirlas hay que comprar antes de este día.", meeting: "Junta de accionistas", closed: "La bolsa cierra", early: "La bolsa cierra antes, a las {t}", past: "pasado",
    calls: "Qué dijo nuestro modelo", callsNone: "Nuestro modelo no ha hecho ninguna predicción sobre ella.", callsRate: "Acertó el {p} de {n} días, probablemente entre el {a} y el {b}. Decir siempre \"sube\" acertó el {u}.", callsFew: "Son muy pocos días para juzgar.", callsNote: "Un registro de predicciones, no un consejo.", day: "un día", week: "una semana", right: "acierto", wrong: "fallo", small: "muy pequeño para contar", open: "sin resultado aún", uncounted: "no cuenta",
    notices: "Qué comunicó a la bolsa", noticesLang: "en vietnamita", filings: "Qué presentó al regulador de EE. UU. (SEC)",
    form: { "10-K": "Informe anual: las cuentas de todo un año", "10-Q": "Informe trimestral: las cuentas de tres meses", "8-K": "Aviso de algo que los inversores deben saber ya", "20-F": "Informe anual de una empresa extranjera", "6-K": "Noticia de una empresa extranjera", "40-F": "Informe anual de una empresa canadiense", "DEF 14A": "Documentos de la junta, con el sueldo de los directivos" },
    item: { "1.01": "un contrato importante", "2.01": "una gran compra o venta", "2.02": "resultados", "5.02": "un cambio en la dirección", "5.07": "votos de los accionistas" },
    ratios: "Tamaño y precio", cap: "Valor en bolsa", capIs: "El precio por el número de acciones.", pe: "Precio y beneficio (PER)", peIs: "El precio es {n} veces el beneficio de un año.", pb: "Precio y valor contable (P/B)", pbIs: "El precio es {n} veces lo que tiene la empresa menos lo que debe.", eps: "Beneficio por acción en un año", loss: "La empresa perdió dinero en el último año, así que no hay PER.", ratioNote: "Un solo número bajo o alto no hace barata o cara una acción.",
    noEarnings: "No encontramos una fuente gratuita con la fecha de sus próximos resultados.", noDividends: "No encontramos una fuente gratuita con las fechas de sus dividendos.", noRatios: "No encontramos una fuente gratuita que podamos comprobar para su PER y otros datos.", missing: "Sin respuesta ahora: {l}.",
    part: { results: "fecha de los próximos resultados", news: "noticias de la empresa", price: "precio", beside: "comparación con el mercado", flow: "inversores extranjeros", room: "límite extranjero", dates: "fechas", notices: "avisos de la empresa", filings: "documentos de la SEC", ratios: "tamaño y precio" }, source: "Fuente: {s}", advice: "Es información, no un consejo para comprar o vender.",
    unsure: "Ahora no podemos comprobar este símbolo", unsureBody: "Nuestras fuentes no responden. Inténtalo en unos minutos.", gone: "No conocemos ninguna empresa con este símbolo", goneBody: "Revisa las letras. Las acciones vietnamitas acaban en .VN, por ejemplo PNJ.VN.", full: "Página completa", find: "Abrir", share: "Compartir esta página", today: "Última sesión", week5: "5 días", month1: "1 mes",
    meta: "{n}: el precio, qué se movió con ella, las noticias que la nombran y las próximas fechas. Con fuentes.", compare: "Pon otra empresa al lado", compareWith: "Símbolo, por ejemplo {s}", compareGo: "Comparar", compareStop: "Ver solo una empresa", compareChart: "Los últimos {n} días de bolsa. Ambas empiezan en 100.", compareNone: "No hay bastantes precios para compararlas.",
  },
  fr: {
    back: "Actualités", market: "C'est le prix d'un marché, pas d'une entreprise.", fund: "Un fonds : une part qui réunit de nombreux placements.", left: "Les actions de cette entreprise ont quitté la bourse le {d}. Elles n'y ont plus de prix.", about: "Ce qu'elle fait",
    loading: "Lecture des chiffres…", noPrice: "Le prix n'est pas arrivé. Réessayez dans une minute.",
    beside: "Ce qui a bougé avec elle", sameDay: "Tout date du {d}", groupUs: "{b}, grandes entreprises américaines (fonds {f})", groupVn: "{b} sur HOSE",
    verdict: { still: "Le prix n'a presque pas bougé.", market: "Tout le marché a bougé dans le même sens. La raison n'est peut-être pas propre à cette entreprise.", group: "Les entreprises semblables ont bougé dans le même sens. Tout le marché a bougé beaucoup moins, ou dans l'autre sens. La raison tient peut-être à leur activité.", less: "Le marché ou les entreprises semblables ont bougé dans le même sens, mais beaucoup moins.", alone: "Ni le marché ni les entreprises semblables n'ont bougé dans le même sens." },
    aloneMarket: "Le marché n'a pas bougé dans le même sens.",
    why: "Pourquoi a-t-elle bougé ?", whySince: "Articles qui la citent depuis la clôture du {d}", whyCare: "Un article qui cite l'entreprise ne prouve pas qu'il a fait bouger le prix.", whyNone: "Aucun article que nous avons lu n'explique ce mouvement.", whyRead: "Nous avons regardé {n} titres.", newsDown: "Les actualités sont illisibles pour le moment. Réessayez dans une minute.",
    news: "Autres actualités qui la citent", newsNone: "Aucune autre actualité dans les listes que nous gardons.",
    foreign: "Investisseurs étrangers", bought: "Sur les {n} derniers jours de bourse, les étrangers ont acheté {v} de plus qu'ils n'ont vendu.", sold: "Sur les {n} derniers jours de bourse, les étrangers ont vendu {v} de plus qu'ils n'ont acheté.", even: "Sur les {n} derniers jours de bourse, les étrangers ont acheté à peu près autant qu'ils ont vendu.", gap1: "Un jour n'a pas de chiffre.", gaps: "{n} jours n'ont pas de chiffre.", chart: "Achats moins ventes, par jour de bourse",
    room: "Les étrangers peuvent encore acheter {n} actions. Ils détiennent {p} de ce qui leur est permis.", roomFull: "Les étrangers détiennent {p} de ce qui leur est permis, ils ne peuvent presque plus acheter.", dong: "{n} dongs",
    dates: "Dates", earnings: "Prochains résultats", bmo: "avant l'ouverture de la bourse", amc: "après la clôture de la bourse", cash: "Dividende en argent : {v} par action", cashDay: "Pour le toucher, il faut acheter avant ce jour.", paid: "Payé le {d}.", shares: "Dividende en actions : {n} nouvelles pour 100", bonus: "Actions gratuites : {n} nouvelles pour 100", sharesDay: "Pour les recevoir, il faut acheter avant ce jour.", meeting: "Assemblée des actionnaires", closed: "La bourse est fermée", early: "La bourse ferme plus tôt, à {t}", past: "passé",
    calls: "Ce que notre modèle en a dit", callsNone: "Notre modèle n'a fait aucune prévision sur elle.", callsRate: "Juste {p} de {n} jours, sans doute entre {a} et {b}. Dire toujours « hausse » était juste {u} du temps.", callsFew: "C'est trop peu de jours pour juger.", callsNote: "Un relevé de prévisions, pas un conseil.", day: "un jour", week: "une semaine", right: "juste", wrong: "faux", small: "trop petit pour compter", open: "pas encore de résultat", uncounted: "non compté",
    notices: "Ce qu'elle a annoncé à la bourse", noticesLang: "en vietnamien", filings: "Ce qu'elle a déposé auprès du régulateur américain (SEC)",
    form: { "10-K": "Rapport annuel : les comptes d'une année entière", "10-Q": "Rapport trimestriel : les comptes de trois mois", "8-K": "Avis sur un fait que les investisseurs doivent connaître vite", "20-F": "Rapport annuel d'une entreprise étrangère", "6-K": "Nouvelle d'une entreprise étrangère", "40-F": "Rapport annuel d'une entreprise canadienne", "DEF 14A": "Documents de l'assemblée, avec la paie des dirigeants" },
    item: { "1.01": "un contrat important", "2.01": "un gros achat ou une grosse vente", "2.02": "des résultats", "5.02": "un changement à la direction", "5.07": "des votes d'actionnaires" },
    ratios: "Taille et prix", cap: "Valeur en bourse", capIs: "Le prix multiplié par le nombre d'actions.", pe: "Prix et bénéfice (PER)", peIs: "Le prix vaut {n} fois le bénéfice d'une année.", pb: "Prix et valeur comptable (P/B)", pbIs: "Le prix vaut {n} fois ce que l'entreprise possède, moins ses dettes.", eps: "Bénéfice par action sur un an", loss: "L'entreprise a perdu de l'argent sur un an, il n'y a donc pas de PER.", ratioNote: "Un seul chiffre bas ou haut ne rend pas une action bon marché ou chère.",
    noEarnings: "Nous n'avons trouvé aucune source gratuite pour la date de ses prochains résultats.", noDividends: "Nous n'avons trouvé aucune source gratuite pour les dates de ses dividendes.", noRatios: "Nous n'avons trouvé aucune source gratuite vérifiable pour son PER et les autres ratios.", missing: "Pas de réponse pour le moment : {l}.",
    part: { results: "date des prochains résultats", news: "actualités de l'entreprise", price: "prix", beside: "comparaison avec le marché", flow: "investisseurs étrangers", room: "limite étrangère", dates: "dates", notices: "annonces de l'entreprise", filings: "documents SEC", ratios: "taille et prix" }, source: "Source : {s}", advice: "Ceci est une information, pas un conseil d'achat ou de vente.",
    unsure: "Impossible de vérifier ce symbole pour le moment", unsureBody: "Nos sources ne répondent pas. Réessayez dans quelques minutes.", gone: "Nous ne connaissons aucune entreprise sous ce symbole", goneBody: "Vérifiez les lettres. Les actions vietnamiennes finissent par .VN, par exemple PNJ.VN.", full: "Page complète", find: "Ouvrir", share: "Partager cette page", today: "Dernière séance", week5: "5 jours", month1: "1 mois",
    meta: "{n} : le prix, ce qui a bougé avec, les actualités qui la citent et les prochaines dates. Sources indiquées.", compare: "Mettre une autre entreprise à côté", compareWith: "Symbole, par exemple {s}", compareGo: "Comparer", compareStop: "Voir une seule entreprise", compareChart: "Les {n} derniers jours de bourse. Les deux partent de 100.", compareNone: "Il n'y a pas assez de prix passés pour les comparer.",
  },
  de: {
    back: "Nachrichten", market: "Das ist der Preis eines Marktes, nicht einer Firma.", fund: "Ein Fonds: ein Anteil, der viele Anlagen enthält.", left: "Die Aktien dieser Firma haben die Börse am {d} verlassen. Dort gibt es keinen Kurs mehr.", about: "Was sie macht",
    loading: "Zahlen werden gelesen…", noPrice: "Der Kurs ist nicht angekommen. Versuch es in einer Minute noch einmal.",
    beside: "Was sich mitbewegt hat", sameDay: "Alles vom {d}", groupUs: "{b}, große US-Firmen (Fonds {f})", groupVn: "{b} an der HOSE",
    verdict: { still: "Der Kurs hat sich kaum bewegt.", market: "Der ganze Markt ging in dieselbe Richtung. Der Grund liegt vielleicht nicht bei dieser Firma.", group: "Ähnliche Firmen gingen in dieselbe Richtung. Der ganze Markt bewegte sich viel weniger oder andersherum. Der Grund liegt vielleicht in ihrer Branche.", less: "Der Markt oder ähnliche Firmen gingen in dieselbe Richtung, aber viel weniger.", alone: "Weder der Markt noch ähnliche Firmen gingen in dieselbe Richtung." },
    aloneMarket: "Der Markt ging nicht in dieselbe Richtung.",
    why: "Warum hat sie sich bewegt?", whySince: "Berichte, die sie nennen, seit Börsenschluss am {d}", whyCare: "Dass ein Bericht die Firma nennt, beweist nicht, dass er den Kurs bewegt hat.", whyNone: "Kein Bericht, den wir gelesen haben, erklärt diese Bewegung.", whyRead: "Wir haben {n} Schlagzeilen angesehen.", newsDown: "Die Nachrichten sind gerade nicht lesbar. Versuch es in einer Minute noch einmal.",
    news: "Andere Nachrichten, die sie nennen", newsNone: "Keine anderen Nachrichten in den Listen, die wir aufheben.",
    foreign: "Ausländische Anleger", bought: "In den letzten {n} Börsentagen kauften Ausländer für {v} mehr, als sie verkauften.", sold: "In den letzten {n} Börsentagen verkauften Ausländer für {v} mehr, als sie kauften.", even: "In den letzten {n} Börsentagen kauften Ausländer etwa so viel, wie sie verkauften.", gap1: "Für einen Tag fehlt die Zahl.", gaps: "Für {n} Tage fehlt die Zahl.", chart: "Gekauft minus verkauft, je Börsentag",
    room: "Ausländer dürfen noch {n} Aktien kaufen. Sie halten {p} der erlaubten Menge.", roomFull: "Ausländer halten {p} der erlaubten Menge und können kaum noch kaufen.", dong: "{n} Dong",
    dates: "Termine", earnings: "Nächste Geschäftszahlen", bmo: "vor Börsenbeginn", amc: "nach Börsenschluss", cash: "Dividende in Geld: {v} je Aktie", cashDay: "Wer sie will, muss vor diesem Tag kaufen.", paid: "Auszahlung am {d}.", shares: "Dividende in Aktien: {n} neue für je 100", bonus: "Gratisaktien: {n} neue für je 100", sharesDay: "Wer sie will, muss vor diesem Tag kaufen.", meeting: "Hauptversammlung", closed: "Die Börse ist geschlossen", early: "Die Börse schließt früher, um {t}", past: "vorbei",
    calls: "Was unser Modell dazu gesagt hat", callsNone: "Unser Modell hat dazu keine Prognose gemacht.", callsRate: "An {p} von {n} Tagen richtig, wahrscheinlich zwischen {a} und {b}. Immer \"steigt\" zu sagen war an {u} richtig.", callsFew: "Das sind zu wenige Tage für ein Urteil.", callsNote: "Eine Liste von Prognosen, kein Rat.", day: "ein Tag", week: "eine Woche", right: "richtig", wrong: "falsch", small: "zu klein zum Zählen", open: "noch offen", uncounted: "nicht gezählt",
    notices: "Was sie der Börse gemeldet hat", noticesLang: "auf Vietnamesisch", filings: "Was sie bei der US-Aufsicht (SEC) eingereicht hat",
    form: { "10-K": "Jahresbericht: die Zahlen eines ganzen Jahres", "10-Q": "Quartalsbericht: die Zahlen von drei Monaten", "8-K": "Meldung, die Anleger sofort kennen sollten", "20-F": "Jahresbericht einer ausländischen Firma", "6-K": "Meldung einer ausländischen Firma", "40-F": "Jahresbericht einer kanadischen Firma", "DEF 14A": "Unterlagen zur Hauptversammlung, mit den Gehältern der Chefs" },
    item: { "1.01": "ein wichtiger Vertrag", "2.01": "ein großer Kauf oder Verkauf", "2.02": "Geschäftszahlen", "5.02": "ein Wechsel an der Spitze", "5.07": "Abstimmungen der Aktionäre" },
    ratios: "Größe und Preis", cap: "Börsenwert", capIs: "Der Kurs mal die Zahl der Aktien.", pe: "Kurs und Gewinn (KGV)", peIs: "Der Kurs ist {n}-mal so hoch wie der Gewinn eines Jahres.", pb: "Kurs und Buchwert (KBV)", pbIs: "Der Kurs ist {n}-mal so hoch wie der Besitz der Firma ohne ihre Schulden.", eps: "Gewinn je Aktie in einem Jahr", loss: "Die Firma hat im letzten Jahr Verlust gemacht, darum gibt es kein KGV.", ratioNote: "Eine einzelne niedrige oder hohe Zahl macht eine Aktie nicht billig oder teuer.",
    noEarnings: "Wir haben keine freie Quelle für den Termin der nächsten Zahlen gefunden.", noDividends: "Wir haben keine freie Quelle für ihre Dividendentermine gefunden.", noRatios: "Wir haben keine freie, prüfbare Quelle für ihr KGV und andere Kennzahlen gefunden.", missing: "Gerade keine Antwort: {l}.",
    part: { results: "Termin der nächsten Zahlen", news: "Nachrichten zur Firma", price: "Kurs", beside: "Vergleich mit dem Markt", flow: "ausländische Anleger", room: "Grenze für Ausländer", dates: "Termine", notices: "Meldungen der Firma", filings: "SEC-Unterlagen", ratios: "Größe und Preis" }, source: "Quelle: {s}", advice: "Das ist Information, kein Rat zum Kaufen oder Verkaufen.",
    unsure: "Wir können dieses Kürzel gerade nicht prüfen", unsureBody: "Unsere Quellen antworten nicht. Versuch es in ein paar Minuten noch einmal.", gone: "Wir kennen keine Firma mit diesem Kürzel", goneBody: "Prüf die Buchstaben. Vietnamesische Aktien enden auf .VN, zum Beispiel PNJ.VN.", full: "Ganze Seite", find: "Öffnen", share: "Seite teilen", today: "Letzter Börsentag", week5: "5 Tage", month1: "1 Monat",
    meta: "{n}: der Kurs, was sich mitbewegt hat, die Nachrichten dazu und die nächsten Termine. Mit Quellen.", compare: "Eine andere Firma daneben stellen", compareWith: "Kürzel, zum Beispiel {s}", compareGo: "Vergleichen", compareStop: "Nur eine Firma zeigen", compareChart: "Die letzten {n} Börsentage. Beide beginnen bei 100.", compareNone: "Es gibt zu wenige alte Kurse für einen Vergleich.",
  },
};

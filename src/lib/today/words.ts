/** V_42: the words of "What comes next", 8 languages. Read by the server, which passes one language to the browser. {l}: a list of names, {t}: a time, {d}: a day, {m}: a market, {p}: percent, {v}: a level. */
import type { LangCode } from "../languages";

/** What a row is about, in two sentences: what it measures or does, and why people watch it. */
export type AboutId = "bank" | "cpi" | "jobs" | "gdp" | "pce" | "ppi" | "jolts" | "vn30f" | "ftse" | "results" | "dividend";
export interface TodayWords {
  title: string;
  intro: string;
  market: string;
  show: string;
  mine: string;
  all: string;
  big: string;
  now: string;
  open: string;
  none: string;
  opens: string;
  closes: string;
  opensLate: string;
  closesEarly: string;
  hourEarlier: string;
  hourLater: string;
  expected: string;
  there: string;
  shut: string;
  again: string;
  anytime: string;
  /** A day on the clock of the place where it happens. */
  dayThere: string;
  after: string;
  nothing: string;
  before: string;
  afterwards: string;
  onDay: string;
  dividend: string;
  about: Record<AboutId, string>;
  read: string;
  source: string;
  last: string;
  soFar: string;
  since: string;
  night: string;
  closedAt: string;
  still: string;
  noMoves: string;
  news: string;
  noNews: string;
  levels: string;
  close: string;
  top: string;
  below: string;
  bottom: string;
  above: string;
  over50: string;
  under50: string;
  at50: string;
  over200: string;
  under200: string;
  at200: string;
  facts: string;
  noLevels: string;
  missing: string;
  parts: Record<"indexes" | "levels" | "results" | "dividends", string>;
  ends: string;
  saved: string;
  failed: string;
  loading: string;
  advice: string;
}

export const TODAY_WORDS: Record<LangCode, TodayWords> = {
  en: {
    title: "What comes next", intro: "The next 24 hours on the stock markets, on your clock.",
    market: "Your market", show: "Show", mine: "{m} and New York", all: "All 11 markets", big: "Only the most important",
    now: "Now", open: "Trading now: {l}.", none: "None of these exchanges is trading now.",
    opens: "Opens: {l}", closes: "Closes: {l}", opensLate: "Opens later than usual: {l}", closesEarly: "Closes earlier than usual: {l}",
    hourEarlier: "One hour earlier for you than last time, because the clocks were changed.", hourLater: "One hour later for you than last time, because the clocks were changed.",
    expected: "The exchange has not confirmed this yet.", there: "{t} there", shut: "Not trading in these 24 hours", again: "{m}: opens again {t}",
    anytime: "On these days, with no hour given", dayThere: "{d} there", after: "After that", nothing: "Nothing is on the calendar for these 24 hours.",
    before: "Company results before New York opens: {l}", afterwards: "Company results after New York closes: {l}", onDay: "Company results: {l}", dividend: "First day without the right to a dividend",
    about: {
      bank: "The central bank decides how much borrowing costs in its currency. Loans, savings, the currency and share prices can all move after it.",
      cpi: "It measures how much prices in shops, rents and bills have risen for US households. If prices rise faster than expected, the central bank may keep loans expensive for longer.",
      jobs: "It counts how many jobs US companies added in a month and how many people look for work. It shows how strong the economy is, and it influences the central bank.",
      gdp: "It measures the value of everything the US produced in three months. It shows if the economy is growing or shrinking.",
      pce: "It measures how much prices have risen for what people in the US really buy. The US central bank uses it for its own target of 2% a year.",
      ppi: "It measures the prices that US companies get for their goods and services. Higher prices there can reach the shops later.",
      jolts: "It counts the open jobs in the US and how many people quit. Many open jobs mean that companies want to grow and that wages may rise.",
      vn30f: "On this day the monthly contracts on Vietnam's 30 largest shares end. Large orders near the close can move prices for a short time.",
      ftse: "Funds that follow this index buy more Vietnamese shares on this day. That can bring unusually large orders at the close.",
      results: "Companies say how much they sold and earned in the last three months. Their shares often move more than usual on that day.",
      dividend: "Whoever buys from this day on does not get the coming dividend. The price usually starts lower by about that amount, and that is not a loss of value.",
    },
    read: "More: {t}", source: "Official schedule",
    last: "The last session", soFar: "Today's session so far", since: "Since then, while it was shut", night: "While it was shut, before today's opening",
    closedAt: "closed {t}", still: "still trading", noMoves: "We have no prices of other markets from that time.", news: "Headlines from that time", noNews: "We have no headlines from that time for this market.",
    levels: "Where the index stands", close: "Last close, {d}: {v}.",
    top: "That is its highest close in 52 weeks.", below: "That is {p} below its highest close in 52 weeks ({v}, {d}).", bottom: "That is its lowest close in 52 weeks.", above: "That is {p} above its lowest close in 52 weeks ({v}, {d}).",
    over50: "It is {p} above the average of the last 50 closes ({v}).", under50: "It is {p} below the average of the last 50 closes ({v}).", at50: "It is at the average of the last 50 closes ({v}).",
    over200: "It is {p} above the average of the last 200 closes ({v}).", under200: "It is {p} below the average of the last 200 closes ({v}).", at200: "It is at the average of the last 200 closes ({v}).",
    facts: "These numbers describe the past. They do not say what to do.", noLevels: "We have no daily closes for this index right now.",
    missing: "No answer right now for: {l}.", parts: { indexes: "other markets", levels: "index levels", results: "company results", dividends: "dividend days" },
    ends: "We do not know the next dates of these yet: {l}.", saved: "No network. The hours are still right. The numbers are from {t}.", failed: "The numbers did not load. The hours below are right without them.", loading: "Loading the numbers.",
    advice: "This page shows what is planned and what has happened. It is not advice.",
  },
  vi: {
    title: "Sắp tới có gì", intro: "24 giờ tới trên các thị trường chứng khoán, theo giờ của bạn.",
    market: "Thị trường của bạn", show: "Hiển thị", mine: "{m} và New York", all: "Cả 11 thị trường", big: "Chỉ những điều quan trọng nhất",
    now: "Bây giờ", open: "Đang giao dịch: {l}.", none: "Hiện không sàn nào trong số này đang giao dịch.",
    opens: "Mở cửa: {l}", closes: "Đóng cửa: {l}", opensLate: "Mở cửa muộn hơn thường lệ: {l}", closesEarly: "Đóng cửa sớm hơn thường lệ: {l}",
    hourEarlier: "Sớm hơn lần trước một giờ theo giờ của bạn, vì đồng hồ đã đổi giờ.", hourLater: "Muộn hơn lần trước một giờ theo giờ của bạn, vì đồng hồ đã đổi giờ.",
    expected: "Sàn chưa xác nhận điều này.", there: "{t} tại đó", shut: "Không giao dịch trong 24 giờ này", again: "{m}: mở cửa lại {t}",
    anytime: "Trong những ngày này, chưa rõ giờ", dayThere: "{d} tại đó", after: "Sau đó", nothing: "Lịch không có gì trong 24 giờ này.",
    before: "Kết quả kinh doanh trước khi New York mở cửa: {l}", afterwards: "Kết quả kinh doanh sau khi New York đóng cửa: {l}", onDay: "Kết quả kinh doanh: {l}", dividend: "Ngày đầu tiên không còn quyền nhận cổ tức",
    about: {
      bank: "Ngân hàng trung ương quyết định vay tiền bằng đồng tiền của họ tốn bao nhiêu. Khoản vay, tiền tiết kiệm, tỷ giá và giá cổ phiếu đều có thể thay đổi sau đó.",
      cpi: "Số này đo giá hàng hóa, tiền thuê nhà và hóa đơn của các gia đình Mỹ đã tăng bao nhiêu. Nếu giá tăng nhanh hơn dự kiến, ngân hàng trung ương có thể giữ lãi vay cao lâu hơn.",
      jobs: "Số này đếm số việc làm mới ở Mỹ trong một tháng và số người đang tìm việc. Nó cho thấy kinh tế mạnh hay yếu và có ảnh hưởng đến ngân hàng trung ương.",
      gdp: "Số này đo giá trị của mọi thứ nước Mỹ làm ra trong ba tháng. Nó cho thấy nền kinh tế đang lớn lên hay nhỏ đi.",
      pce: "Số này đo giá của những thứ người Mỹ thật sự mua đã tăng bao nhiêu. Ngân hàng trung ương Mỹ dùng nó cho mục tiêu 2% mỗi năm của mình.",
      ppi: "Số này đo giá mà các công ty Mỹ bán được hàng hóa và dịch vụ. Giá ở đó tăng thì sau này giá ở cửa hàng có thể tăng theo.",
      jolts: "Số này đếm số việc làm còn trống ở Mỹ và số người tự nghỉ việc. Nhiều việc trống nghĩa là công ty muốn mở rộng và lương có thể tăng.",
      vn30f: "Ngày này các hợp đồng theo tháng của 30 cổ phiếu lớn nhất Việt Nam hết hạn. Lệnh lớn gần giờ đóng cửa có thể làm giá biến động trong thời gian ngắn.",
      ftse: "Các quỹ đi theo chỉ số này mua thêm cổ phiếu Việt Nam vào ngày đó. Vì vậy lệnh lúc đóng cửa có thể lớn bất thường.",
      results: "Các công ty công bố đã bán được và lãi bao nhiêu trong ba tháng qua. Cổ phiếu của họ thường biến động mạnh hơn vào ngày đó.",
      dividend: "Ai mua từ ngày này trở đi sẽ không nhận được cổ tức sắp trả. Giá thường mở cửa thấp hơn khoảng bằng số đó, và đó không phải là mất giá trị.",
    },
    read: "Đọc thêm: {t}", source: "Lịch chính thức",
    last: "Phiên gần nhất", soFar: "Phiên hôm nay đến lúc này", since: "Từ đó đến nay, khi sàn đóng cửa", night: "Khi sàn đóng cửa, trước giờ mở cửa hôm nay",
    closedAt: "đóng cửa {t}", still: "vẫn đang giao dịch", noMoves: "Chúng tôi không có giá của các thị trường khác trong thời gian đó.", news: "Tin trong thời gian đó", noNews: "Chúng tôi không có tin nào trong thời gian đó cho thị trường này.",
    levels: "Chỉ số đang ở đâu", close: "Giá đóng cửa gần nhất, {d}: {v}.",
    top: "Đó là mức đóng cửa cao nhất trong 52 tuần.", below: "Thấp hơn {p} so với mức đóng cửa cao nhất trong 52 tuần ({v}, {d}).", bottom: "Đó là mức đóng cửa thấp nhất trong 52 tuần.", above: "Cao hơn {p} so với mức đóng cửa thấp nhất trong 52 tuần ({v}, {d}).",
    over50: "Cao hơn {p} so với trung bình 50 phiên gần nhất ({v}).", under50: "Thấp hơn {p} so với trung bình 50 phiên gần nhất ({v}).", at50: "Bằng trung bình 50 phiên gần nhất ({v}).",
    over200: "Cao hơn {p} so với trung bình 200 phiên gần nhất ({v}).", under200: "Thấp hơn {p} so với trung bình 200 phiên gần nhất ({v}).", at200: "Bằng trung bình 200 phiên gần nhất ({v}).",
    facts: "Những con số này nói về quá khứ. Chúng không nói bạn nên làm gì.", noLevels: "Hiện chúng tôi không có giá đóng cửa hằng ngày của chỉ số này.",
    missing: "Hiện chưa có câu trả lời cho: {l}.", parts: { indexes: "các thị trường khác", levels: "mức chỉ số", results: "kết quả kinh doanh", dividends: "ngày cổ tức" },
    ends: "Chúng tôi chưa biết ngày tiếp theo của: {l}.", saved: "Không có mạng. Giờ giấc vẫn đúng. Các con số là của {t}.", failed: "Không tải được các con số. Giờ giấc bên dưới vẫn đúng.", loading: "Đang tải các con số.",
    advice: "Trang này cho thấy điều đã lên lịch và điều đã xảy ra. Đây không phải lời khuyên.",
  },
  zh: {
    title: "接下来有什么", intro: "未来 24 小时的股市安排，按你的时间显示。",
    market: "你的市场", show: "显示", mine: "{m}和纽约", all: "全部 11 个市场", big: "只看最重要的",
    now: "现在", open: "正在交易：{l}。", none: "这些交易所现在都不在交易。",
    opens: "开盘：{l}", closes: "收盘：{l}", opensLate: "比平时晚开盘：{l}", closesEarly: "比平时早收盘：{l}",
    hourEarlier: "因为时钟调整，按你的时间比上次早一小时。", hourLater: "因为时钟调整，按你的时间比上次晚一小时。",
    expected: "交易所尚未确认。", there: "当地 {t}", shut: "这 24 小时内不交易", again: "{m}：{t}重新开盘",
    anytime: "这几天内，没有给出时间", dayThere: "当地 {d}", after: "之后", nothing: "这 24 小时内日历上没有安排。",
    before: "纽约开盘前公布业绩的公司：{l}", afterwards: "纽约收盘后公布业绩的公司：{l}", onDay: "公布业绩的公司：{l}", dividend: "从这一天起买入不再有权领取分红",
    about: {
      bank: "央行决定用本国货币借钱要付多少利息。之后贷款、存款、汇率和股价都可能变动。",
      cpi: "它衡量美国家庭的购物、房租和账单价格涨了多少。如果涨得比预期快，央行可能让贷款在更长时间内保持昂贵。",
      jobs: "它统计美国一个月新增了多少工作，以及有多少人在找工作。它反映经济的强弱，也会影响央行。",
      gdp: "它衡量美国三个月内生产的一切的价值。它显示经济是在增长还是在收缩。",
      pce: "它衡量美国人实际购买的东西涨价多少。美国央行用它来对照自己每年 2% 的目标。",
      ppi: "它衡量美国公司出售商品和服务所得的价格。那里的价格上涨，之后可能传到商店。",
      jolts: "它统计美国有多少空缺职位，以及多少人主动辞职。空缺多说明公司想扩大，工资也可能上涨。",
      vn30f: "这一天，越南 30 只最大股票的月度合约到期。临近收盘的大额订单可能让价格短时间波动。",
      ftse: "跟随这个指数的基金在这一天买入更多越南股票。收盘时可能出现异常大的订单。",
      results: "公司公布过去三个月卖了多少、赚了多少。当天它们的股价往往比平时波动更大。",
      dividend: "从这一天起买入的人拿不到即将发放的分红。股价开盘通常会低大约同样的金额，这不是价值损失。",
    },
    read: "了解更多：{t}", source: "官方日程",
    last: "最近一个交易日", soFar: "今天到目前为止", since: "收盘以后", night: "今天开盘之前，休市期间",
    closedAt: "{t}收盘", still: "仍在交易", noMoves: "这段时间我们没有其他市场的价格。", news: "这段时间的新闻标题", noNews: "这个市场在这段时间没有我们能显示的新闻。",
    levels: "指数处在什么位置", close: "最近收盘（{d}）：{v}。",
    top: "这是 52 周内的最高收盘。", below: "比 52 周内的最高收盘低 {p}（{v}，{d}）。", bottom: "这是 52 周内的最低收盘。", above: "比 52 周内的最低收盘高 {p}（{v}，{d}）。",
    over50: "比最近 50 个收盘的平均值高 {p}（{v}）。", under50: "比最近 50 个收盘的平均值低 {p}（{v}）。", at50: "与最近 50 个收盘的平均值相同（{v}）。",
    over200: "比最近 200 个收盘的平均值高 {p}（{v}）。", under200: "比最近 200 个收盘的平均值低 {p}（{v}）。", at200: "与最近 200 个收盘的平均值相同（{v}）。",
    facts: "这些数字描述过去，不说明该怎么做。", noLevels: "现在没有这个指数的每日收盘数据。",
    missing: "现在没有得到回答：{l}。", parts: { indexes: "其他市场", levels: "指数位置", results: "公司业绩", dividends: "分红日期" },
    ends: "我们还不知道以下数据的下一个日期：{l}。", saved: "没有网络。时间仍然准确。数字来自{t}。", failed: "数字没有加载出来。下面的时间仍然准确。", loading: "正在加载数字。",
    advice: "本页展示计划中的事和已经发生的事，不是投资建议。",
  },
  ja: {
    title: "これからの予定", intro: "これから24時間の株式市場の予定を、あなたの時刻で表示します。",
    market: "あなたの市場", show: "表示", mine: "{m}とニューヨーク", all: "11の市場すべて", big: "特に重要なものだけ",
    now: "今", open: "取引中：{l}。", none: "今、取引中の取引所はありません。",
    opens: "取引開始：{l}", closes: "取引終了：{l}", opensLate: "いつもより遅く開始：{l}", closesEarly: "いつもより早く終了：{l}",
    hourEarlier: "時計が変わったため、あなたの時刻では前回より1時間早くなります。", hourLater: "時計が変わったため、あなたの時刻では前回より1時間遅くなります。",
    expected: "取引所はまだ確定していません。", there: "現地 {t}", shut: "この24時間は取引なし", again: "{m}：{t}に再開",
    anytime: "この数日のうち、時刻の発表なし", dayThere: "現地 {d}", after: "その後", nothing: "この24時間に予定はありません。",
    before: "ニューヨークの取引開始前に決算を発表：{l}", afterwards: "ニューヨークの取引終了後に決算を発表：{l}", onDay: "決算を発表：{l}", dividend: "この日から買っても配当を受け取れない日",
    about: {
      bank: "中央銀行が、その国のお金を借りるときの金利を決めます。その後、ローン、預金、為替、株価が動くことがあります。",
      cpi: "米国の家庭が払う買い物、家賃、公共料金などの値上がりを測ります。予想より速く上がると、中央銀行は高い金利を長く続けるかもしれません。",
      jobs: "米国で1か月に増えた仕事の数と、仕事を探している人の数を数えます。景気の強さを示し、中央銀行の判断にも影響します。",
      gdp: "米国が3か月に生み出したものすべての価値を測ります。経済が大きくなっているか、小さくなっているかが分かります。",
      pce: "米国の人が実際に買うものの値上がりを測ります。米国の中央銀行は、年2%という目標にこの数字を使います。",
      ppi: "米国の会社が商品やサービスを売るときの値段を測ります。ここが上がると、後で店の値段も上がることがあります。",
      jolts: "米国で人を募集している仕事の数と、自分から辞めた人の数を数えます。募集が多いと、会社が大きくなろうとしていて、賃金が上がる可能性があります。",
      vn30f: "ベトナムの大型株30銘柄の月ごとの契約が終わる日です。取引終了の前に大きな注文が出て、短い間だけ値段が動くことがあります。",
      ftse: "この指数に合わせて運用するファンドが、この日にベトナム株を買い増します。取引終了時にいつもより大きな注文が出ることがあります。",
      results: "会社が、この3か月の売上と利益を発表します。その日は株価がいつもより大きく動くことがよくあります。",
      dividend: "この日以降に買った人は、次の配当を受け取れません。株価はふつう配当と同じくらい低く始まりますが、価値が減ったわけではありません。",
    },
    read: "くわしく：{t}", source: "公式の日程",
    last: "直近の取引日", soFar: "今日のここまで", since: "その後、休みの間に", night: "今日の取引開始まで、休みの間に",
    closedAt: "{t}に終了", still: "取引中", noMoves: "この間のほかの市場の値段はありません。", news: "この間の見出し", noNews: "この市場について、この間の見出しはありません。",
    levels: "指数の今の位置", close: "直近の終値（{d}）：{v}。",
    top: "52週間で最も高い終値です。", below: "52週間で最も高い終値より{p}低い水準です（{v}、{d}）。", bottom: "52週間で最も低い終値です。", above: "52週間で最も低い終値より{p}高い水準です（{v}、{d}）。",
    over50: "直近50回の終値の平均より{p}高い水準です（{v}）。", under50: "直近50回の終値の平均より{p}低い水準です（{v}）。", at50: "直近50回の終値の平均と同じ水準です（{v}）。",
    over200: "直近200回の終値の平均より{p}高い水準です（{v}）。", under200: "直近200回の終値の平均より{p}低い水準です（{v}）。", at200: "直近200回の終値の平均と同じ水準です（{v}）。",
    facts: "これらの数字は過去を表します。何をすべきかを示すものではありません。", noLevels: "今、この指数の毎日の終値がありません。",
    missing: "今、答えが得られないもの：{l}。", parts: { indexes: "ほかの市場", levels: "指数の水準", results: "会社の決算", dividends: "配当の日" },
    ends: "次の日付がまだ分からないもの：{l}。", saved: "ネットワークがありません。時刻は正しいままです。数字は{t}のものです。", failed: "数字を読み込めませんでした。下の時刻は正しいままです。", loading: "数字を読み込んでいます。",
    advice: "このページは予定と過去に起きたことを示すもので、助言ではありません。",
  },
  ko: {
    title: "다음 일정", intro: "앞으로 24시간의 주식시장 일정을 내 시간으로 보여 줍니다.",
    market: "내 시장", show: "보기", mine: "{m} 및 뉴욕", all: "11개 시장 모두", big: "가장 중요한 것만",
    now: "지금", open: "거래 중: {l}.", none: "지금 거래 중인 거래소가 없습니다.",
    opens: "개장: {l}", closes: "마감: {l}", opensLate: "평소보다 늦게 개장: {l}", closesEarly: "평소보다 일찍 마감: {l}",
    hourEarlier: "시계가 바뀌어 내 시간으로는 지난번보다 한 시간 빠릅니다.", hourLater: "시계가 바뀌어 내 시간으로는 지난번보다 한 시간 늦습니다.",
    expected: "거래소가 아직 확정하지 않았습니다.", there: "현지 {t}", shut: "이 24시간 동안 거래 없음", again: "{m}: {t} 다시 개장",
    anytime: "이 며칠 중, 시각 발표 없음", dayThere: "현지 {d}", after: "그 뒤", nothing: "이 24시간 동안 예정된 일이 없습니다.",
    before: "뉴욕 개장 전 실적 발표: {l}", afterwards: "뉴욕 마감 후 실적 발표: {l}", onDay: "실적 발표: {l}", dividend: "이날부터 사면 배당을 받을 수 없는 날",
    about: {
      bank: "중앙은행이 그 나라 돈을 빌릴 때의 금리를 정합니다. 그 뒤 대출, 예금, 환율, 주가가 모두 움직일 수 있습니다.",
      cpi: "미국 가정이 내는 물건값, 집세, 요금이 얼마나 올랐는지 잽니다. 예상보다 빨리 오르면 중앙은행이 높은 금리를 더 오래 유지할 수 있습니다.",
      jobs: "미국에서 한 달 동안 늘어난 일자리와 일을 찾는 사람의 수를 셉니다. 경제가 얼마나 튼튼한지 보여 주고 중앙은행에도 영향을 줍니다.",
      gdp: "미국이 석 달 동안 만들어 낸 모든 것의 가치를 잽니다. 경제가 커지는지 작아지는지 보여 줍니다.",
      pce: "미국 사람들이 실제로 사는 것의 값이 얼마나 올랐는지 잽니다. 미국 중앙은행은 해마다 2%라는 목표에 이 숫자를 씁니다.",
      ppi: "미국 기업이 물건과 서비스를 팔고 받는 값을 잽니다. 이 값이 오르면 나중에 가게 가격도 오를 수 있습니다.",
      jolts: "미국의 빈 일자리와 스스로 그만둔 사람의 수를 셉니다. 빈 일자리가 많으면 기업이 커지려 하고 임금이 오를 수 있다는 뜻입니다.",
      vn30f: "베트남의 가장 큰 30개 주식에 대한 월별 계약이 끝나는 날입니다. 마감 무렵 큰 주문으로 가격이 잠깐 움직일 수 있습니다.",
      ftse: "이 지수를 따르는 펀드가 이날 베트남 주식을 더 삽니다. 마감 때 평소보다 큰 주문이 나올 수 있습니다.",
      results: "기업이 지난 석 달 동안 얼마나 팔고 벌었는지 발표합니다. 그날은 주가가 평소보다 크게 움직일 때가 많습니다.",
      dividend: "이날부터 산 사람은 다가오는 배당을 받지 못합니다. 주가는 보통 그 금액만큼 낮게 시작하지만 가치가 줄어든 것은 아닙니다.",
    },
    read: "더 보기: {t}", source: "공식 일정",
    last: "가장 최근 거래일", soFar: "오늘 지금까지", since: "그 뒤, 장이 닫힌 동안", night: "오늘 개장 전, 장이 닫힌 동안",
    closedAt: "{t} 마감", still: "아직 거래 중", noMoves: "그동안의 다른 시장 가격이 없습니다.", news: "그동안의 뉴스 제목", noNews: "이 시장에 대한 그동안의 뉴스 제목이 없습니다.",
    levels: "지수의 현재 위치", close: "최근 종가({d}): {v}.",
    top: "52주 동안 가장 높은 종가입니다.", below: "52주 동안 가장 높은 종가보다 {p} 낮습니다({v}, {d}).", bottom: "52주 동안 가장 낮은 종가입니다.", above: "52주 동안 가장 낮은 종가보다 {p} 높습니다({v}, {d}).",
    over50: "최근 50번 종가의 평균보다 {p} 높습니다({v}).", under50: "최근 50번 종가의 평균보다 {p} 낮습니다({v}).", at50: "최근 50번 종가의 평균과 같습니다({v}).",
    over200: "최근 200번 종가의 평균보다 {p} 높습니다({v}).", under200: "최근 200번 종가의 평균보다 {p} 낮습니다({v}).", at200: "최근 200번 종가의 평균과 같습니다({v}).",
    facts: "이 숫자는 지난 일을 설명합니다. 무엇을 해야 하는지는 말하지 않습니다.", noLevels: "지금 이 지수의 일별 종가가 없습니다.",
    missing: "지금 답을 받지 못한 것: {l}.", parts: { indexes: "다른 시장", levels: "지수 위치", results: "기업 실적", dividends: "배당 날짜" },
    ends: "다음 날짜를 아직 모르는 것: {l}.", saved: "네트워크가 없습니다. 시각은 그대로 맞습니다. 숫자는 {t} 기준입니다.", failed: "숫자를 불러오지 못했습니다. 아래 시각은 그대로 맞습니다.", loading: "숫자를 불러오는 중입니다.",
    advice: "이 페이지는 예정된 일과 있었던 일을 보여 줍니다. 조언이 아닙니다.",
  },
  es: {
    title: "Lo que viene", intro: "Las próximas 24 horas en las bolsas, en tu hora.",
    market: "Tu mercado", show: "Mostrar", mine: "{m} y Nueva York", all: "Los 11 mercados", big: "Solo lo más importante",
    now: "Ahora", open: "Abiertas ahora: {l}.", none: "Ninguna de estas bolsas está abierta ahora.",
    opens: "Abre: {l}", closes: "Cierra: {l}", opensLate: "Abre más tarde de lo normal: {l}", closesEarly: "Cierra antes de lo normal: {l}",
    hourEarlier: "Una hora antes que la última vez en tu reloj, por el cambio de hora.", hourLater: "Una hora después que la última vez en tu reloj, por el cambio de hora.",
    expected: "La bolsa todavía no lo ha confirmado.", there: "allí {t}", shut: "Sin actividad en estas 24 horas", again: "{m}: vuelve a abrir {t}",
    anytime: "En estos días, sin hora publicada", dayThere: "{d}, fecha de allí", after: "Después", nothing: "No hay nada en el calendario para estas 24 horas.",
    before: "Resultados de empresas antes de que abra Nueva York: {l}", afterwards: "Resultados de empresas después del cierre de Nueva York: {l}", onDay: "Resultados de empresas: {l}", dividend: "Primer día sin derecho al dividendo",
    about: {
      bank: "El banco central decide cuánto cuesta pedir dinero prestado en su moneda. Después pueden moverse los préstamos, el ahorro, la moneda y las acciones.",
      cpi: "Mide cuánto han subido las compras, los alquileres y las facturas de los hogares de EE. UU. Si suben más de lo esperado, el banco central puede mantener caros los préstamos más tiempo.",
      jobs: "Cuenta los empleos creados en EE. UU. en un mes y las personas que buscan trabajo. Muestra la fuerza de la economía e influye en el banco central.",
      gdp: "Mide el valor de todo lo que EE. UU. produjo en tres meses. Muestra si la economía crece o se encoge.",
      pce: "Mide cuánto ha subido lo que la gente de EE. UU. compra de verdad. El banco central de EE. UU. lo usa para su objetivo del 2% al año.",
      ppi: "Mide los precios que cobran las empresas de EE. UU. por sus bienes y servicios. Si suben, más tarde pueden subir también en las tiendas.",
      jolts: "Cuenta los puestos sin cubrir en EE. UU. y cuántas personas dejan su empleo. Muchos puestos libres indican que las empresas quieren crecer y que los sueldos pueden subir.",
      vn30f: "Este día terminan los contratos mensuales sobre las 30 mayores acciones de Vietnam. Las órdenes grandes cerca del cierre pueden mover los precios un rato.",
      ftse: "Los fondos que siguen este índice compran más acciones vietnamitas este día. Puede haber órdenes muy grandes al cierre.",
      results: "Las empresas dicen cuánto vendieron y ganaron en los últimos tres meses. Ese día sus acciones suelen moverse más de lo normal.",
      dividend: "Quien compre desde este día no cobra el próximo dividendo. El precio suele empezar más bajo en una cantidad parecida, y eso no es una pérdida de valor.",
    },
    read: "Más: {t}", source: "Calendario oficial",
    last: "La última sesión", soFar: "La sesión de hoy hasta ahora", since: "Desde entonces, con la bolsa cerrada", night: "Con la bolsa cerrada, antes de la apertura de hoy",
    closedAt: "cerró {t}", still: "sigue abierta", noMoves: "No tenemos precios de otros mercados de ese tiempo.", news: "Titulares de ese tiempo", noNews: "No tenemos titulares de ese tiempo para este mercado.",
    levels: "Dónde está el índice", close: "Último cierre, {d}: {v}.",
    top: "Es su cierre más alto en 52 semanas.", below: "Está un {p} por debajo de su cierre más alto en 52 semanas ({v}, {d}).", bottom: "Es su cierre más bajo en 52 semanas.", above: "Está un {p} por encima de su cierre más bajo en 52 semanas ({v}, {d}).",
    over50: "Está un {p} por encima de la media de los últimos 50 cierres ({v}).", under50: "Está un {p} por debajo de la media de los últimos 50 cierres ({v}).", at50: "Está en la media de los últimos 50 cierres ({v}).",
    over200: "Está un {p} por encima de la media de los últimos 200 cierres ({v}).", under200: "Está un {p} por debajo de la media de los últimos 200 cierres ({v}).", at200: "Está en la media de los últimos 200 cierres ({v}).",
    facts: "Estos números describen el pasado. No dicen qué hacer.", noLevels: "Ahora no tenemos cierres diarios de este índice.",
    missing: "Sin respuesta ahora para: {l}.", parts: { indexes: "otros mercados", levels: "niveles del índice", results: "resultados de empresas", dividends: "fechas de dividendos" },
    ends: "Aún no conocemos las próximas fechas de: {l}.", saved: "Sin red. Las horas siguen siendo correctas. Los números son de {t}.", failed: "Los números no se han cargado. Las horas de abajo son correctas sin ellos.", loading: "Cargando los números.",
    advice: "Esta página muestra lo previsto y lo que ya pasó. No es un consejo.",
  },
  fr: {
    title: "Ce qui vient ensuite", intro: "Les 24 prochaines heures en Bourse, à votre heure.",
    market: "Votre marché", show: "Afficher", mine: "{m} et New York", all: "Les 11 marchés", big: "Seulement le plus important",
    now: "Maintenant", open: "Ouvertes en ce moment : {l}.", none: "Aucune de ces Bourses n'est ouverte en ce moment.",
    opens: "Ouverture : {l}", closes: "Fermeture : {l}", opensLate: "Ouverture plus tard que d'habitude : {l}", closesEarly: "Fermeture plus tôt que d'habitude : {l}",
    hourEarlier: "Une heure plus tôt que la dernière fois à votre montre, à cause du changement d'heure.", hourLater: "Une heure plus tard que la dernière fois à votre montre, à cause du changement d'heure.",
    expected: "La Bourse ne l'a pas encore confirmé.", there: "{t} là-bas", shut: "Fermées pendant ces 24 heures", again: "{m} : réouverture {t}",
    anytime: "Ces jours-ci, sans heure annoncée", dayThere: "{d}, date de là-bas", after: "Ensuite", nothing: "Rien au calendrier pour ces 24 heures.",
    before: "Résultats d'entreprises avant l'ouverture de New York : {l}", afterwards: "Résultats d'entreprises après la fermeture de New York : {l}", onDay: "Résultats d'entreprises : {l}", dividend: "Premier jour sans droit au dividende",
    about: {
      bank: "La banque centrale décide combien coûte un emprunt dans sa monnaie. Les crédits, l'épargne, la monnaie et les actions peuvent tous bouger ensuite.",
      cpi: "Il mesure la hausse des prix des courses, des loyers et des factures des ménages américains. Si les prix montent plus vite que prévu, la banque centrale peut garder les crédits chers plus longtemps.",
      jobs: "Il compte les emplois créés aux États-Unis en un mois et les personnes qui cherchent du travail. Il montre la force de l'économie et influence la banque centrale.",
      gdp: "Il mesure la valeur de tout ce que les États-Unis ont produit en trois mois. Il montre si l'économie grandit ou rétrécit.",
      pce: "Il mesure la hausse des prix de ce que les Américains achètent vraiment. La banque centrale américaine s'en sert pour son objectif de 2 % par an.",
      ppi: "Il mesure les prix que les entreprises américaines obtiennent pour leurs biens et services. S'ils montent, les prix en magasin peuvent monter plus tard.",
      jolts: "Il compte les postes libres aux États-Unis et les personnes qui quittent leur emploi. Beaucoup de postes libres indiquent que les entreprises veulent grandir et que les salaires peuvent monter.",
      vn30f: "Ce jour-là, les contrats mensuels sur les 30 plus grandes actions du Vietnam prennent fin. De gros ordres près de la fermeture peuvent faire bouger les prix un court moment.",
      ftse: "Les fonds qui suivent cet indice achètent plus d'actions vietnamiennes ce jour-là. Des ordres très importants peuvent arriver à la fermeture.",
      results: "Les entreprises disent combien elles ont vendu et gagné en trois mois. Leurs actions bougent souvent plus que d'habitude ce jour-là.",
      dividend: "Qui achète à partir de ce jour ne reçoit pas le prochain dividende. Le prix commence en général plus bas d'un montant proche, et ce n'est pas une perte de valeur.",
    },
    read: "En savoir plus : {t}", source: "Calendrier officiel",
    last: "La dernière séance", soFar: "La séance d'aujourd'hui jusqu'ici", since: "Depuis, pendant la fermeture", night: "Pendant la fermeture, avant l'ouverture d'aujourd'hui",
    closedAt: "fermé {t}", still: "encore ouvert", noMoves: "Nous n'avons pas de prix d'autres marchés pour cette période.", news: "Les titres de cette période", noNews: "Nous n'avons pas de titres de cette période pour ce marché.",
    levels: "Où se trouve l'indice", close: "Dernière clôture, {d} : {v}.",
    top: "C'est sa clôture la plus haute en 52 semaines.", below: "C'est {p} sous sa clôture la plus haute en 52 semaines ({v}, {d}).", bottom: "C'est sa clôture la plus basse en 52 semaines.", above: "C'est {p} au-dessus de sa clôture la plus basse en 52 semaines ({v}, {d}).",
    over50: "C'est {p} au-dessus de la moyenne des 50 dernières clôtures ({v}).", under50: "C'est {p} sous la moyenne des 50 dernières clôtures ({v}).", at50: "C'est au niveau de la moyenne des 50 dernières clôtures ({v}).",
    over200: "C'est {p} au-dessus de la moyenne des 200 dernières clôtures ({v}).", under200: "C'est {p} sous la moyenne des 200 dernières clôtures ({v}).", at200: "C'est au niveau de la moyenne des 200 dernières clôtures ({v}).",
    facts: "Ces chiffres décrivent le passé. Ils ne disent pas quoi faire.", noLevels: "Nous n'avons pas les clôtures quotidiennes de cet indice en ce moment.",
    missing: "Pas de réponse en ce moment pour : {l}.", parts: { indexes: "les autres marchés", levels: "les niveaux de l'indice", results: "les résultats d'entreprises", dividends: "les dates de dividende" },
    ends: "Nous ne connaissons pas encore les prochaines dates de : {l}.", saved: "Pas de réseau. Les heures restent justes. Les chiffres datent de {t}.", failed: "Les chiffres ne se sont pas chargés. Les heures ci-dessous sont justes sans eux.", loading: "Chargement des chiffres.",
    advice: "Cette page montre ce qui est prévu et ce qui s'est passé. Ce n'est pas un conseil.",
  },
  de: {
    title: "Was als Nächstes kommt", intro: "Die nächsten 24 Stunden an den Börsen, in deiner Uhrzeit.",
    market: "Dein Markt", show: "Anzeigen", mine: "{m} und New York", all: "Alle 11 Märkte", big: "Nur das Wichtigste",
    now: "Jetzt", open: "Jetzt geöffnet: {l}.", none: "Keine dieser Börsen ist gerade geöffnet.",
    opens: "Öffnet: {l}", closes: "Schließt: {l}", opensLate: "Öffnet später als sonst: {l}", closesEarly: "Schließt früher als sonst: {l}",
    hourEarlier: "Für dich eine Stunde früher als beim letzten Mal, weil die Uhren umgestellt wurden.", hourLater: "Für dich eine Stunde später als beim letzten Mal, weil die Uhren umgestellt wurden.",
    expected: "Die Börse hat das noch nicht bestätigt.", there: "dort {t}", shut: "Kein Handel in diesen 24 Stunden", again: "{m}: öffnet wieder {t}",
    anytime: "In diesen Tagen, ohne genannte Uhrzeit", dayThere: "{d}, Datum dort", after: "Danach", nothing: "Für diese 24 Stunden steht nichts im Kalender.",
    before: "Firmenzahlen, bevor New York öffnet: {l}", afterwards: "Firmenzahlen, nachdem New York schließt: {l}", onDay: "Firmenzahlen: {l}", dividend: "Erster Tag ohne Anrecht auf die Dividende",
    about: {
      bank: "Die Zentralbank entscheidet, wie viel ein Kredit in ihrer Währung kostet. Kredite, Erspartes, die Währung und Aktien können sich danach bewegen.",
      cpi: "Gemessen wird, wie stark Einkäufe, Mieten und Rechnungen für Haushalte in den USA teurer wurden. Steigen die Preise schneller als erwartet, hält die Zentralbank Kredite vielleicht länger teuer.",
      jobs: "Gezählt werden neue Stellen in den USA in einem Monat und die Menschen, die Arbeit suchen. Das zeigt, wie stark die Wirtschaft ist, und beeinflusst die Zentralbank.",
      gdp: "Gemessen wird der Wert von allem, was die USA in drei Monaten hergestellt haben. Das zeigt, ob die Wirtschaft wächst oder schrumpft.",
      pce: "Gemessen wird, wie stark das teurer wurde, was Menschen in den USA wirklich kaufen. Die US-Zentralbank nutzt die Zahl für ihr Ziel von 2 % im Jahr.",
      ppi: "Gemessen werden die Preise, die US-Firmen für Waren und Dienste bekommen. Steigen sie, kann das später auch die Läden erreichen.",
      jolts: "Gezählt werden offene Stellen in den USA und wie viele Menschen selbst kündigen. Viele offene Stellen heißen, dass Firmen wachsen wollen und Löhne steigen können.",
      vn30f: "An diesem Tag enden die Monatsverträge auf die 30 größten Aktien Vietnams. Große Aufträge kurz vor Schluss können die Preise für kurze Zeit bewegen.",
      ftse: "Fonds, die diesem Index folgen, kaufen an diesem Tag mehr vietnamesische Aktien. Zum Handelsschluss kann es ungewöhnlich große Aufträge geben.",
      results: "Firmen sagen, wie viel sie in den letzten drei Monaten verkauft und verdient haben. Ihre Aktien bewegen sich an dem Tag oft stärker als sonst.",
      dividend: "Wer ab diesem Tag kauft, bekommt die nächste Dividende nicht. Der Preis beginnt meist um etwa diesen Betrag niedriger, und das ist kein Wertverlust.",
    },
    read: "Mehr dazu: {t}", source: "Offizieller Terminplan",
    last: "Der letzte Handelstag", soFar: "Der heutige Handel bis jetzt", since: "Seitdem, während die Börse zu war", night: "Während die Börse zu war, vor der heutigen Öffnung",
    closedAt: "geschlossen {t}", still: "noch geöffnet", noMoves: "Aus dieser Zeit haben wir keine Preise anderer Märkte.", news: "Schlagzeilen aus dieser Zeit", noNews: "Für diesen Markt haben wir keine Schlagzeilen aus dieser Zeit.",
    levels: "Wo der Index steht", close: "Letzter Schlussstand, {d}: {v}.",
    top: "Das ist der höchste Schlussstand in 52 Wochen.", below: "Das ist {p} unter dem höchsten Schlussstand in 52 Wochen ({v}, {d}).", bottom: "Das ist der niedrigste Schlussstand in 52 Wochen.", above: "Das ist {p} über dem niedrigsten Schlussstand in 52 Wochen ({v}, {d}).",
    over50: "Das ist {p} über dem Durchschnitt der letzten 50 Schlussstände ({v}).", under50: "Das ist {p} unter dem Durchschnitt der letzten 50 Schlussstände ({v}).", at50: "Das entspricht dem Durchschnitt der letzten 50 Schlussstände ({v}).",
    over200: "Das ist {p} über dem Durchschnitt der letzten 200 Schlussstände ({v}).", under200: "Das ist {p} unter dem Durchschnitt der letzten 200 Schlussstände ({v}).", at200: "Das entspricht dem Durchschnitt der letzten 200 Schlussstände ({v}).",
    facts: "Diese Zahlen beschreiben die Vergangenheit. Sie sagen nicht, was zu tun ist.", noLevels: "Für diesen Index haben wir gerade keine täglichen Schlussstände.",
    missing: "Gerade keine Antwort für: {l}.", parts: { indexes: "andere Märkte", levels: "Stände des Index", results: "Firmenzahlen", dividends: "Dividendentage" },
    ends: "Die nächsten Termine kennen wir noch nicht: {l}.", saved: "Kein Netz. Die Uhrzeiten stimmen trotzdem. Die Zahlen sind von {t}.", failed: "Die Zahlen wurden nicht geladen. Die Uhrzeiten unten stimmen auch ohne sie.", loading: "Die Zahlen werden geladen.",
    advice: "Diese Seite zeigt, was geplant ist und was war. Sie ist kein Rat.",
  },
};

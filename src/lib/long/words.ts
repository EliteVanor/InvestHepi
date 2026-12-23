/** V_40: the words of "The long view", 8 languages. Read by the server, which passes one language to the browser: nothing here is in the app's first load. */
import type { LangCode } from "../languages";
import type { LongId, Period } from "./series";

export interface LongWords {
  title: string;
  /** For links from other pages: what a reader finds here. */
  link: string;
  intro: string;
  pick: string;
  beside: string;
  nothing: string;
  period: string;
  y: Record<Period, string>;
  money: string;
  dividends: string;
  name: Record<LongId, string>;
  /** What the numbers are. Every exchange without its own line reads `index`. */
  what: { index: string; vnindex: string; sp500: string; gold: string; sjc: string; dollar: string; dax: string };
  /** {d}: the first day the source has. */
  begins: string;
  loading: string;
  failed: string;
  /** {d}: when the copy on this device was read. */
  saved: string;
  /** {a}, {b}: dates; {p}: percent. */
  rose: string;
  fell: string;
  same: string;
  yearly: string;
  top: string;
  below: string;
  chart: string;
  /** The scale of a chart whose highest value is many times its lowest. */
  steps: string;
  fallsTitle: string;
  fallsNote: string;
  noFalls: string;
  fall: string;
  size: string;
  down: string;
  back: string;
  notBack: string;
  years: string;
  year: string;
  end: string;
  change: string;
  soFar: string;
  plan: string;
  amount: string;
  first: string;
  month: string;
  /** {n}: payments, {a}: money paid in, {v}: value, {d}: day. */
  result: string;
  worst: string;
  under: string;
  never: string;
  later: string;
  rate: string;
  account: string;
  planNote: string;
  planReal: string;
  /** Said while the box is on: these numbers are not all final. */
  dividendsNote: string;
  realNote: string;
  noPlan: string;
  both: string;
  worstFall: string;
  noPair: string;
  own: string;
  source: string;
  rates: string;
  real: string;
  stay: string;
  lower: string;
  stayWorst: string;
  middle: string;
  best: string;
  starts: string;
  stayNote: string;
  picture: string;
  advice: string;
  /** Share picture: {n} what 100 paid in monthly became, {d} the start. */
  hundred: string;
}

const same = { vnindex: "VN-Index", sp500: "S&P 500", nikkei: "Nikkei 225", kospi: "KOSPI", dax: "DAX", cac: "CAC 40", ftse: "FTSE 100", nifty: "Nifty 50" } as const;

export const LONG_WORDS: Record<LangCode, LongWords> = {
  en: {
    title: "The long view",
    link: "Rises and falls over many years",
    intro: "One day says little. See what many years looked like: the rises, the worst falls, and how long each one took to come back.",
    pick: "Show", beside: "Compare with", nothing: "Nothing", period: "How far back",
    y: { "1": "1 year", "5": "5 years", "10": "10 years", "20": "20 years", all: "All years" },
    money: "In", dividends: "Count dividends and buy more shares with them",
    name: { ...same, gold: "World gold", sjc: "SJC gold (Vietnam)", dollar: "US dollar in dong", shanghai: "Shanghai Composite", hangseng: "Hang Seng (Hong Kong)" },
    what: {
      index: "The value at the end of each trading day, in points. Dividends are not counted.",
      vnindex: "The value at the end of each trading day, in points. Dividends are not counted.",
      sp500: "500 large US companies. Each value is the average of a month, so a fall looks smaller than between two single days.",
      gold: "The price of one ounce (31.1 grams). Each value is the average of a month, so a fall looks smaller than between two single days.",
      sjc: "The price at which shops sell one tael (37.5 grams), in dong.",
      dollar: "What one US dollar costs, in dong.",
      dax: "The value at the end of each trading day, in points. The DAX counts dividends. Most other indexes do not, so do not compare them directly.",
    },
    begins: "First value of our source: {d}.",
    loading: "Loading the numbers…", failed: "The numbers can't be loaded right now. Please try again later.", saved: "No network. This is the copy read on {d}.",
    rose: "From {a} to {b} it rose {p}.", fell: "From {a} to {b} it fell {p}.", same: "From {a} to {b} it hardly changed.",
    yearly: "Spread evenly, that is {p} a year.", top: "It is at its highest value now.", below: "It is now {p} below its highest value, from {d}.",
    chart: "Value over time", steps: "Each line up is the same rise in percent.", fallsTitle: "The worst falls", fallsNote: "Every fall of 10% or more from a record, until that record was reached again.", noFalls: "There was no fall of 10% or more in this time.",
    fall: "From the record to the lowest value", size: "Fall", down: "Way down", back: "Way back", notBack: "not back yet",
    years: "Year by year", year: "Year", end: "At the end", change: "Change", soFar: "so far",
    plan: "The same amount every month", amount: "Each month", first: "First payment", month: "Month",
    result: "{n} payments, {a} in all. Worth {v} at the end ({d}).",
    worst: "The worst moment was {d}: {a} paid in, worth {v}.", under: "At the end of {k} of {n} months it was worth less than the money paid in.", never: "At the end of every month it was worth at least the money paid in.",
    later: "The same, started one year later: {a} paid in, worth {v}.",
    rate: "Your own savings rate, % a year", account: "The same payments in a savings account at {r} a year: {v}.",
    dividendsNote: "Dividends of the newest months are not published yet. The last known one is used for them.",
    realNote: "US prices of the newest month are not published yet. The source uses its own estimate.",
    planReal: "This is the past. It does not tell what comes next. All amounts are in today's prices. Fees and tax are left out.",
    planNote: "This is the past. It does not tell what comes next. Fees, tax and rising prices are left out.", noPlan: "There are no numbers for this start.",
    both: "Both start at 100. Values are averages of a month.", worstFall: "Worst fall", noPair: "These two have too few months in common.", own: "Each is counted in its own money: {a} in {m}, {b} in {n}.",
    real: "In today's prices (price rises in the US taken out)", stay: "Staying 1, 5, 10 or 20 years", lower: "Ended lower", stayWorst: "Worst", middle: "Middle", best: "Best", starts: "{k} of {n}", stayNote: "Counted from every start month since {d}. Middle: half of the starts ended higher, half lower. Starts close together share most of their years, so a short history proves little.",
    rates: "Exchange rates: Federal Reserve (USA).", source: "Source: {s}. Newest value: {d}.", picture: "Picture to share", advice: "This page shows what happened. It is not advice.",
    hundred: "Every 100 paid in monthly since {d} became {n}.",
  },
  vi: {
    title: "Nhìn dài hạn",
    link: "Tăng giảm qua nhiều năm",
    intro: "Một ngày nói lên rất ít. Hãy xem nhiều năm đã diễn ra thế nào: lúc tăng, những đợt giảm mạnh nhất, và mất bao lâu để hồi lại.",
    pick: "Xem", beside: "So với", nothing: "Không so", period: "Nhìn lại",
    y: { "1": "1 năm", "5": "5 năm", "10": "10 năm", "20": "20 năm", all: "Tất cả" },
    money: "Tính bằng", dividends: "Tính cả cổ tức, dùng cổ tức mua thêm",
    name: { ...same, gold: "Vàng thế giới", sjc: "Vàng SJC", dollar: "Đô la Mỹ (tính bằng đồng)", shanghai: "Thượng Hải Composite", hangseng: "Hang Seng (Hồng Kông)" },
    what: {
      index: "Giá trị cuối mỗi ngày giao dịch, tính bằng điểm. Chưa tính cổ tức.",
      vnindex: "Giá trị cuối mỗi ngày giao dịch, tính bằng điểm. Chưa tính cổ tức.",
      sp500: "500 công ty lớn của Mỹ. Mỗi giá trị là trung bình của một tháng, nên mức giảm trông nhỏ hơn so với tính giữa hai ngày.",
      gold: "Giá một ounce (31,1 gam). Mỗi giá trị là trung bình của một tháng, nên mức giảm trông nhỏ hơn so với tính giữa hai ngày.",
      sjc: "Giá cửa hàng bán ra một lượng (37,5 gam), tính bằng đồng.",
      dollar: "Giá một đô la Mỹ, tính bằng đồng.",
      dax: "Giá trị cuối mỗi ngày giao dịch, tính bằng điểm. DAX đã tính cổ tức. Phần lớn chỉ số khác thì chưa, nên đừng so trực tiếp.",
    },
    begins: "Nguồn số liệu này bắt đầu từ {d}.",
    loading: "Đang tải số liệu…", failed: "Hiện chưa tải được số liệu. Bạn thử lại sau nhé.", saved: "Không có mạng. Đây là bản đã đọc ngày {d}.",
    rose: "Từ {a} đến {b}, tăng {p}.", fell: "Từ {a} đến {b}, giảm {p}.", same: "Từ {a} đến {b}, gần như không đổi.",
    yearly: "Chia đều ra là {p} mỗi năm.", top: "Hiện đang ở mức cao nhất.", below: "Hiện thấp hơn {p} so với mức cao nhất ({d}).",
    chart: "Giá trị theo thời gian", steps: "Mỗi vạch lên cao là cùng một mức tăng tính theo phần trăm.", fallsTitle: "Những đợt giảm mạnh nhất", fallsNote: "Mọi đợt giảm từ 10% trở lên tính từ đỉnh, cho đến khi trở lại đỉnh đó.", noFalls: "Trong thời gian này không có đợt giảm nào từ 10% trở lên.",
    fall: "Từ đỉnh đến mức thấp nhất", size: "Mức giảm", down: "Thời gian giảm", back: "Thời gian hồi lại", notBack: "chưa hồi lại",
    years: "Từng năm", year: "Năm", end: "Cuối năm", change: "Thay đổi", soFar: "đến nay",
    plan: "Mỗi tháng góp một số tiền như nhau", amount: "Mỗi tháng", first: "Lần góp đầu", month: "Tháng",
    result: "{n} lần góp, tổng cộng {a}. Đến {d}, số đó trị giá {v}.",
    worst: "Lúc xấu nhất là {d}: đã góp {a}, chỉ còn {v}.", under: "Cuối {k} trong {n} tháng, giá trị thấp hơn số tiền đã góp.", never: "Cuối mọi tháng, giá trị ít nhất bằng số tiền đã góp.",
    later: "Cũng như vậy nhưng bắt đầu muộn hơn một năm: đã góp {a}, trị giá {v}.",
    rate: "Lãi suất tiết kiệm của bạn, % một năm", account: "Cũng những lần góp đó, gửi tiết kiệm {r} một năm: {v}.",
    dividendsNote: "Cổ tức của những tháng mới nhất chưa được công bố. Ở đây dùng mức gần nhất đã biết.",
    realNote: "Mức giá cả ở Mỹ của tháng mới nhất chưa được công bố. Nguồn dùng số ước tính của họ.",
    planReal: "Đây là quá khứ, không cho biết điều sắp tới. Mọi số tiền tính theo giá hôm nay. Chưa tính phí và thuế.",
    planNote: "Đây là quá khứ, không cho biết điều sắp tới. Chưa tính phí, thuế và việc giá cả tăng.", noPlan: "Không có số liệu cho thời điểm bắt đầu này.",
    both: "Cả hai bắt đầu từ 100. Mỗi giá trị là trung bình của một tháng.", worstFall: "Đợt giảm mạnh nhất", noPair: "Hai loại này có quá ít tháng chung.", own: "Mỗi loại tính bằng tiền của nó: {a} bằng {m}, {b} bằng {n}.",
    real: "Theo giá hôm nay (đã trừ mức tăng giá cả ở Mỹ)", stay: "Nếu giữ 1, 5, 10 hoặc 20 năm", lower: "Kết thúc thấp hơn", stayWorst: "Xấu nhất", middle: "Ở giữa", best: "Tốt nhất", starts: "{k} trong {n}", stayNote: "Tính từ mọi tháng bắt đầu kể từ {d}. Ở giữa: một nửa số lần cao hơn, một nửa thấp hơn. Các tháng bắt đầu gần nhau có phần lớn thời gian trùng nhau, nên lịch sử ngắn không chứng minh được nhiều.",
    rates: "Tỷ giá: Cục Dự trữ Liên bang Mỹ.", source: "Nguồn: {s}. Số mới nhất: {d}.", picture: "Ảnh để chia sẻ", advice: "Trang này cho thấy điều đã xảy ra. Đây không phải lời khuyên.",
    hundred: "Mỗi 100 góp hằng tháng từ {d} đã thành {n}.",
  },
  zh: {
    title: "长期来看",
    link: "多年来的涨与跌",
    intro: "一天说明不了什么。看看多年的样子：涨了多少，最大的几次下跌，以及每次用了多久才回来。",
    pick: "查看", beside: "对比", nothing: "不对比", period: "回看多久",
    y: { "1": "1 年", "5": "5 年", "10": "10 年", "20": "20 年", all: "全部" },
    money: "计价货币", dividends: "计入股息，并用股息继续买入",
    name: { ...same, gold: "国际黄金", sjc: "SJC 黄金（越南）", dollar: "美元兑越南盾", shanghai: "上证指数", hangseng: "恒生指数（香港）", nikkei: "日经225", kospi: "韩国KOSPI", vnindex: "越南VN指数", dax: "德国DAX", cac: "法国CAC 40", ftse: "英国富时100", nifty: "印度Nifty 50", sp500: "标普500" },
    what: {
      index: "每个交易日结束时的点数。不含股息。",
      vnindex: "每个交易日结束时的点数。不含股息。",
      sp500: "500 家美国大公司。每个数值是一个月的平均值，所以跌幅看起来比两个单日之间的小。",
      gold: "一盎司（31.1 克）的价格。每个数值是一个月的平均值，所以跌幅看起来比两个单日之间的小。",
      sjc: "商店卖出一越南两（37.5 克）的价格，以越南盾计。",
      dollar: "一美元的价格，以越南盾计。",
      dax: "每个交易日结束时的点数。DAX 已计入股息，多数其他指数没有，所以不要直接对比。",
    },
    begins: "这个数据来源从 {d} 开始。",
    loading: "正在加载数据…", failed: "现在无法加载数据，请稍后再试。", saved: "没有网络。这是 {d} 读取的版本。",
    rose: "从 {a} 到 {b}，上涨 {p}。", fell: "从 {a} 到 {b}，下跌 {p}。", same: "从 {a} 到 {b}，几乎没变。",
    yearly: "平均下来，每年 {p}。", top: "现在处于最高值。", below: "现在比最高值（{d}）低 {p}。",
    chart: "数值变化", steps: "每往上一条线，代表相同的百分比涨幅。", fallsTitle: "最大的几次下跌", fallsNote: "从最高点下跌 10% 或以上的每一次，直到重新回到那个最高点。", noFalls: "这段时间没有 10% 或以上的下跌。",
    fall: "从最高点到最低点", size: "跌幅", down: "下跌用时", back: "回升用时", notBack: "尚未回来",
    years: "逐年", year: "年份", end: "年底", change: "变化", soFar: "至今",
    plan: "每月投入同样的金额", amount: "每月", first: "第一次投入", month: "月份",
    result: "共投入 {n} 次，合计 {a}。到 {d} 价值 {v}。",
    worst: "最差的时候是 {d}：已投入 {a}，只值 {v}。", under: "在 {n} 个月中，有 {k} 个月底的价值低于已投入的钱。", never: "每个月底的价值都不低于已投入的钱。",
    later: "同样的做法，晚一年开始：投入 {a}，价值 {v}。",
    rate: "你自己的存款利率，每年 %", account: "同样的钱按每年 {r} 存在银行：{v}。",
    dividendsNote: "最近几个月的股息尚未公布，这里用最后一个已知的数值。",
    realNote: "美国最近一个月的物价尚未公布，来源使用自己的估计值。",
    planReal: "这是过去，不能说明以后。所有金额都按今天的物价计算。未计入费用和税。",
    planNote: "这是过去，不能说明以后。未计入费用、税和物价上涨。", noPlan: "这个开始时间没有数据。",
    both: "两者都从 100 开始。数值是一个月的平均值。", worstFall: "最大跌幅", noPair: "两者共有的月份太少。", own: "各按自己的货币计算：{a} 用{m}，{b} 用{n}。",
    real: "按今天的物价计算（扣除美国物价上涨）", stay: "持有 1、5、10 或 20 年", lower: "结束时更低", stayWorst: "最差", middle: "中间值", best: "最好", starts: "{n} 次中 {k} 次", stayNote: "从 {d} 以来的每个开始月份计算。中间值：一半更高，一半更低。相近的开始月份有大部分时间重叠，所以较短的历史说明不了多少。",
    rates: "汇率：美联储。", source: "来源：{s}。最新数值：{d}。", picture: "可分享的图片", advice: "本页展示已经发生的事，不是投资建议。",
    hundred: "从 {d} 起每月投入的每 100，变成了 {n}。",
  },
  ja: {
    title: "長い目で見る",
    link: "何年もの上がり下がり",
    intro: "1日だけではほとんど何もわかりません。何年もの動きを見てみましょう。どれだけ上がり、大きな下げはどれほどで、戻るまでどれくらいかかったか。",
    pick: "表示", beside: "比べる相手", nothing: "なし", period: "期間",
    y: { "1": "1年", "5": "5年", "10": "10年", "20": "20年", all: "全期間" },
    money: "通貨", dividends: "配当も数え、その分を買い足す",
    name: { ...same, nikkei: "日経平均", gold: "金（世界の価格）", sjc: "SJC金（ベトナム）", dollar: "米ドル（ドン建て）", shanghai: "上海総合", hangseng: "ハンセン（香港）", vnindex: "VN指数（ベトナム）", dax: "DAX（ドイツ）", cac: "CAC 40（フランス）", ftse: "FTSE 100（英国）", nifty: "Nifty 50（インド）", kospi: "KOSPI（韓国）" },
    what: {
      index: "各取引日の終わりの値で、単位はポイントです。配当は含みません。",
      vnindex: "各取引日の終わりの値で、単位はポイントです。配当は含みません。",
      sp500: "米国の大企業500社。値はどれも1か月の平均なので、下げは日と日で比べるより小さく見えます。",
      gold: "1オンス（31.1グラム）の価格。値はどれも1か月の平均なので、下げは日と日で比べるより小さく見えます。",
      sjc: "店が1ルオン（37.5グラム）を売る価格で、単位はドンです。",
      dollar: "1米ドルの価格で、単位はドンです。",
      dax: "各取引日の終わりの値で、単位はポイントです。DAXは配当を含みます。ほかの多くの指数は含まないので、そのまま比べないでください。",
    },
    begins: "このデータは {d} から始まります。",
    loading: "数字を読み込んでいます…", failed: "今は数字を読み込めません。しばらくしてからお試しください。", saved: "通信できません。{d} に読んだ内容です。",
    rose: "{a} から {b} までに {p} 上がりました。", fell: "{a} から {b} までに {p} 下がりました。", same: "{a} から {b} まで、ほとんど変わりませんでした。",
    yearly: "ならすと1年あたり {p} です。", top: "今が最も高い値です。", below: "最高値（{d}）より {p} 低い水準です。",
    chart: "値の動き", steps: "線が1本上がるごとに、同じ割合の上昇を表します。", fallsTitle: "大きな下げ", fallsNote: "最高値から10%以上の下げを、その最高値に戻るまで数えています。", noFalls: "この期間に10%以上の下げはありませんでした。",
    fall: "最高値から最も低い値まで", size: "下げ幅", down: "下げた期間", back: "戻るまで", notBack: "まだ戻っていません",
    years: "年ごと", year: "年", end: "年末", change: "変化", soFar: "ここまで",
    plan: "毎月同じ額を積み立てると", amount: "毎月の額", first: "最初の支払い", month: "月",
    result: "{n}回、合計 {a}。{d} の価値は {v} でした。",
    worst: "いちばん悪かったのは {d}。払った {a} が {v} になっていました。", under: "{n}か月のうち {k}か月は、月末の価値が払った額より低くなりました。", never: "どの月末も、価値は払った額以上でした。",
    later: "1年遅く始めた場合：払った額 {a}、価値 {v}。",
    rate: "ご自分の預金金利（年%）", account: "同じ額を年 {r} の預金に入れた場合：{v}。",
    dividendsNote: "最近の数か月の配当はまだ発表されていません。最後にわかっている値を使っています。",
    realNote: "最新の月の米国の物価はまだ発表されていません。出典の推定値を使っています。",
    planReal: "これは過去の話で、これからのことはわかりません。金額はすべて今の物価で表しています。手数料と税金は含みません。",
    planNote: "これは過去の話で、これからのことはわかりません。手数料、税金、物価の上昇は含みません。", noPlan: "この開始月のデータはありません。",
    both: "どちらも100から始めます。値は1か月の平均です。", worstFall: "最大の下げ", noPair: "共通する月が少なすぎます。", own: "それぞれの通貨で数えています：{a} は{m}、{b} は{n}。",
    real: "今の物価で見る（米国の物価上昇を除く）", stay: "1年、5年、10年、20年持ち続けた場合", lower: "下がって終わった", stayWorst: "最も悪い", middle: "真ん中", best: "最も良い", starts: "{n}回中{k}回", stayNote: "{d} からのすべての開始月で数えています。真ん中とは、半分がそれより高く、半分が低い値です。近い開始月は期間の大半が重なるため、短い歴史からわかることは多くありません。",
    rates: "為替レート：米連邦準備制度。", source: "出典：{s}。最新の値：{d}。", picture: "共有用の画像", advice: "このページは過去に起きたことを示すもので、助言ではありません。",
    hundred: "{d} から毎月払った 100 は、{n} になりました。",
  },
  ko: {
    title: "길게 보기",
    link: "여러 해의 오르내림",
    intro: "하루만으로는 알 수 있는 것이 적습니다. 여러 해를 보세요. 얼마나 올랐고, 가장 크게 떨어진 때는 언제였고, 돌아오는 데 얼마나 걸렸는지 보여 줍니다.",
    pick: "보기", beside: "비교", nothing: "없음", period: "기간",
    y: { "1": "1년", "5": "5년", "10": "10년", "20": "20년", all: "전체" },
    money: "통화", dividends: "배당도 넣고, 배당으로 더 사기",
    name: { ...same, kospi: "코스피", nikkei: "닛케이 225", gold: "국제 금", sjc: "SJC 금 (베트남)", dollar: "미국 달러 (동 기준)", shanghai: "상하이 종합", hangseng: "항셍 (홍콩)", vnindex: "VN 지수 (베트남)", dax: "DAX (독일)", cac: "CAC 40 (프랑스)", ftse: "FTSE 100 (영국)", nifty: "니프티 50 (인도)" },
    what: {
      index: "거래일마다 마감 때의 값이며 단위는 포인트입니다. 배당은 넣지 않았습니다.",
      vnindex: "거래일마다 마감 때의 값이며 단위는 포인트입니다. 배당은 넣지 않았습니다.",
      sp500: "미국의 큰 회사 500곳입니다. 값은 한 달 평균이라, 하루와 하루를 비교할 때보다 하락이 작아 보입니다.",
      gold: "1온스(31.1그램)의 가격입니다. 값은 한 달 평균이라, 하루와 하루를 비교할 때보다 하락이 작아 보입니다.",
      sjc: "가게가 1냥(베트남 기준 37.5그램)을 파는 가격이며 단위는 동입니다.",
      dollar: "1미국 달러의 가격이며 단위는 동입니다.",
      dax: "거래일마다 마감 때의 값이며 단위는 포인트입니다. DAX에는 배당이 들어 있습니다. 다른 지수는 대부분 그렇지 않으니 바로 비교하지 마세요.",
    },
    begins: "이 자료는 {d}부터 있습니다.",
    loading: "숫자를 불러오는 중…", failed: "지금은 숫자를 불러올 수 없습니다. 나중에 다시 시도해 주세요.", saved: "인터넷 연결이 없습니다. {d}에 읽은 내용입니다.",
    rose: "{a}부터 {b}까지 {p} 올랐습니다.", fell: "{a}부터 {b}까지 {p} 내렸습니다.", same: "{a}부터 {b}까지 거의 변하지 않았습니다.",
    yearly: "고르게 나누면 1년에 {p}입니다.", top: "지금이 가장 높은 값입니다.", below: "가장 높았던 값({d})보다 {p} 낮습니다.",
    chart: "값의 흐름", steps: "선이 하나 올라갈 때마다 같은 비율만큼 오른 것입니다.", fallsTitle: "가장 큰 하락", fallsNote: "최고값에서 10% 이상 떨어진 경우를, 그 최고값에 다시 닿을 때까지 셉니다.", noFalls: "이 기간에는 10% 이상 떨어진 적이 없습니다.",
    fall: "최고값에서 최저값까지", size: "하락", down: "내려간 기간", back: "돌아온 기간", notBack: "아직 돌아오지 않음",
    years: "해마다", year: "해", end: "연말", change: "변화", soFar: "지금까지",
    plan: "매달 같은 금액을 넣었다면", amount: "매달", first: "첫 납입", month: "월",
    result: "{n}번, 모두 {a}. {d} 기준 가치는 {v}입니다.",
    worst: "가장 나빴던 때는 {d}입니다. 넣은 돈 {a}, 가치 {v}.", under: "{n}개월 가운데 {k}개월은 월말 가치가 넣은 돈보다 적었습니다.", never: "모든 월말에 가치가 넣은 돈보다 적지 않았습니다.",
    later: "1년 늦게 시작했다면: 넣은 돈 {a}, 가치 {v}.",
    rate: "내 예금 금리, 연 %", account: "같은 돈을 연 {r} 예금에 넣었다면: {v}.",
    dividendsNote: "가장 최근 몇 달의 배당은 아직 발표되지 않아, 마지막으로 알려진 값을 씁니다.",
    realNote: "가장 최근 달의 미국 물가는 아직 발표되지 않아, 출처의 추정값을 씁니다.",
    planReal: "이것은 지난 일이며 앞으로를 알려 주지 않습니다. 모든 금액은 오늘 물가 기준입니다. 수수료와 세금은 뺐습니다.",
    planNote: "이것은 지난 일이며 앞으로를 알려 주지 않습니다. 수수료, 세금, 물가 상승은 뺐습니다.", noPlan: "이 시작 시점의 자료가 없습니다.",
    both: "둘 다 100에서 시작합니다. 값은 한 달 평균입니다.", worstFall: "가장 큰 하락", noPair: "둘이 겹치는 달이 너무 적습니다.", own: "각각 자기 통화로 셉니다: {a} {m}, {b} {n}.",
    real: "오늘 물가로 보기 (미국 물가 상승 제외)", stay: "1년, 5년, 10년, 20년 가지고 있었다면", lower: "더 낮게 끝남", stayWorst: "가장 나쁨", middle: "가운데", best: "가장 좋음", starts: "{n}번 중 {k}번", stayNote: "{d}부터 모든 시작 월을 셌습니다. 가운데: 절반은 더 높고 절반은 더 낮았습니다. 가까운 시작 월은 기간이 대부분 겹치므로, 짧은 역사로 알 수 있는 것은 많지 않습니다.",
    rates: "환율: 미국 연방준비제도.", source: "출처: {s}. 최신 값: {d}.", picture: "공유할 그림", advice: "이 페이지는 있었던 일을 보여 줍니다. 조언이 아닙니다.",
    hundred: "{d}부터 매달 넣은 100은 {n}이 되었습니다.",
  },
  es: {
    title: "A largo plazo",
    link: "Subidas y caídas de muchos años",
    intro: "Un día dice poco. Mira cómo fueron muchos años: las subidas, las peores caídas y cuánto tardó cada una en recuperarse.",
    pick: "Ver", beside: "Comparar con", nothing: "Nada", period: "Cuánto tiempo atrás",
    y: { "1": "1 año", "5": "5 años", "10": "10 años", "20": "20 años", all: "Todos los años" },
    money: "En", dividends: "Contar los dividendos y comprar más con ellos",
    name: { ...same, gold: "Oro mundial", sjc: "Oro SJC (Vietnam)", dollar: "Dólar en dongs", shanghai: "Shanghái Composite", hangseng: "Hang Seng (Hong Kong)" },
    what: {
      index: "El valor al final de cada día de bolsa, en puntos. No cuenta los dividendos.",
      vnindex: "El valor al final de cada día de bolsa, en puntos. No cuenta los dividendos.",
      sp500: "500 grandes empresas de EE. UU. Cada valor es la media de un mes, así que una caída parece menor que entre dos días sueltos.",
      gold: "El precio de una onza (31,1 gramos). Cada valor es la media de un mes, así que una caída parece menor que entre dos días sueltos.",
      sjc: "El precio al que las tiendas venden un tael (37,5 gramos), en dongs.",
      dollar: "Lo que cuesta un dólar, en dongs.",
      dax: "El valor al final de cada día de bolsa, en puntos. El DAX cuenta los dividendos. La mayoría de los demás índices no, así que no los compares directamente.",
    },
    begins: "Primer valor de nuestra fuente: {d}.",
    loading: "Cargando los números…", failed: "Ahora no se pueden cargar los números. Inténtalo más tarde.", saved: "Sin conexión. Esta es la copia leída el {d}.",
    rose: "De {a} a {b} subió un {p}.", fell: "De {a} a {b} cayó un {p}.", same: "De {a} a {b} casi no cambió.",
    yearly: "Repartido por igual, es un {p} al año.", top: "Ahora está en su valor más alto.", below: "Ahora está un {p} por debajo de su valor más alto ({d}).",
    chart: "Valor a lo largo del tiempo", steps: "Cada línea hacia arriba es la misma subida en porcentaje.", fallsTitle: "Las peores caídas", fallsNote: "Cada caída del 10 % o más desde un máximo, hasta volver a ese máximo.", noFalls: "En este tiempo no hubo ninguna caída del 10 % o más.",
    fall: "Del máximo al valor más bajo", size: "Caída", down: "Bajada", back: "Recuperación", notBack: "aún no recuperada",
    years: "Año a año", year: "Año", end: "Al final", change: "Cambio", soFar: "hasta ahora",
    plan: "La misma cantidad cada mes", amount: "Cada mes", first: "Primer pago", month: "Mes",
    result: "{n} pagos, {a} en total. Valor al final ({d}): {v}.",
    worst: "El peor momento fue {d}: {a} pagados, con un valor de {v}.", under: "Al final de {k} de {n} meses valía menos que el dinero pagado.", never: "Al final de cada mes valía al menos el dinero pagado.",
    later: "Lo mismo, empezando un año después: {a} pagados, con un valor de {v}.",
    rate: "Tu propio interés de ahorro, % al año", account: "Los mismos pagos en una cuenta al {r} al año: {v}.",
    dividendsNote: "Los dividendos de los últimos meses aún no se han publicado. Se usa el último conocido.",
    realNote: "Los precios de EE. UU. del último mes aún no se han publicado. La fuente usa su propia estimación.",
    planReal: "Esto es el pasado. No dice qué viene después. Todas las cantidades están a precios de hoy. No incluye comisiones ni impuestos.",
    planNote: "Esto es el pasado. No dice qué viene después. No incluye comisiones, impuestos ni la subida de los precios.", noPlan: "No hay números para este inicio.",
    both: "Los dos empiezan en 100. Los valores son medias de un mes.", worstFall: "Peor caída", noPair: "Tienen muy pocos meses en común.", own: "Cada uno se cuenta en su moneda: {a} en {m}, {b} en {n}.",
    real: "A precios de hoy (sin la subida de precios en EE. UU.)", stay: "Quedarse 1, 5, 10 o 20 años", lower: "Acabó más bajo", stayWorst: "Peor", middle: "Medio", best: "Mejor", starts: "{k} de {n}", stayNote: "Contado desde cada mes de inicio desde {d}. Medio: la mitad acabó más alto y la mitad más bajo. Los inicios cercanos comparten casi todos sus años, así que una historia corta demuestra poco.",
    rates: "Tipos de cambio: Reserva Federal (EE. UU.).", source: "Fuente: {s}. Valor más reciente: {d}.", picture: "Imagen para compartir", advice: "Esta página muestra lo que pasó. No es un consejo.",
    hundred: "Cada 100 pagados al mes desde {d} se convirtieron en {n}.",
  },
  fr: {
    title: "Sur le long terme",
    link: "Hausses et baisses sur de longues années",
    intro: "Un jour ne dit pas grand-chose. Voyez ce qu'ont donné de longues années : les hausses, les pires baisses et le temps qu'il a fallu pour remonter.",
    pick: "Afficher", beside: "Comparer avec", nothing: "Rien", period: "Depuis",
    y: { "1": "1 an", "5": "5 ans", "10": "10 ans", "20": "20 ans", all: "Toutes les années" },
    money: "En", dividends: "Compter les dividendes et en racheter des parts",
    name: { ...same, gold: "Or mondial", sjc: "Or SJC (Vietnam)", dollar: "Dollar en dongs", shanghai: "Shanghai Composite", hangseng: "Hang Seng (Hong Kong)" },
    what: {
      index: "La valeur à la fin de chaque jour de bourse, en points. Les dividendes ne sont pas comptés.",
      vnindex: "La valeur à la fin de chaque jour de bourse, en points. Les dividendes ne sont pas comptés.",
      sp500: "500 grandes entreprises américaines. Chaque valeur est la moyenne d'un mois : une baisse paraît donc plus petite qu'entre deux jours précis.",
      gold: "Le prix d'une once (31,1 grammes). Chaque valeur est la moyenne d'un mois : une baisse paraît donc plus petite qu'entre deux jours précis.",
      sjc: "Le prix auquel les boutiques vendent un tael (37,5 grammes), en dongs.",
      dollar: "Ce que coûte un dollar, en dongs.",
      dax: "La valeur à la fin de chaque jour de bourse, en points. Le DAX compte les dividendes. La plupart des autres indices non : ne les comparez pas directement.",
    },
    begins: "Première valeur de notre source : {d}.",
    loading: "Chargement des chiffres…", failed: "Les chiffres ne peuvent pas être chargés pour le moment. Réessayez plus tard.", saved: "Pas de réseau. Voici la copie lue le {d}.",
    rose: "De {a} à {b} : hausse de {p}.", fell: "De {a} à {b} : baisse de {p}.", same: "De {a} à {b} : presque aucun changement.",
    yearly: "Réparti également, cela fait {p} par an.", top: "C'est aujourd'hui sa valeur la plus haute.", below: "C'est {p} sous sa valeur la plus haute ({d}).",
    chart: "Valeur au fil du temps", steps: "Chaque ligne vers le haut est la même hausse en pourcentage.", fallsTitle: "Les pires baisses", fallsNote: "Chaque baisse de 10 % ou plus depuis un record, jusqu'au retour à ce record.", noFalls: "Aucune baisse de 10 % ou plus pendant cette période.",
    fall: "Du record à la valeur la plus basse", size: "Baisse", down: "Descente", back: "Remontée", notBack: "pas encore remontée",
    years: "Année par année", year: "Année", end: "À la fin", change: "Évolution", soFar: "à ce jour",
    plan: "La même somme chaque mois", amount: "Chaque mois", first: "Premier versement", month: "Mois",
    result: "{n} versements, {a} en tout. Valeur à la fin ({d}) : {v}.",
    worst: "Le pire moment : {d}, {a} versés pour une valeur de {v}.", under: "À la fin de {k} mois sur {n}, la valeur était inférieure à l'argent versé.", never: "À la fin de chaque mois, la valeur était au moins égale à l'argent versé.",
    later: "La même chose, commencée un an plus tard : {a} versés, valeur {v}.",
    rate: "Votre propre taux d'épargne, % par an", account: "Les mêmes versements sur un compte à {r} par an : {v}.",
    dividendsNote: "Les dividendes des derniers mois ne sont pas encore publiés. Le dernier connu est utilisé.",
    realNote: "Les prix américains du dernier mois ne sont pas encore publiés. La source utilise sa propre estimation.",
    planReal: "C'est le passé. Il ne dit pas ce qui vient. Tous les montants sont aux prix d'aujourd'hui. Les frais et les impôts ne sont pas comptés.",
    planNote: "C'est le passé. Il ne dit pas ce qui vient. Les frais, les impôts et la hausse des prix ne sont pas comptés.", noPlan: "Pas de chiffres pour ce début.",
    both: "Les deux partent de 100. Les valeurs sont des moyennes d'un mois.", worstFall: "Pire baisse", noPair: "Ces deux séries ont trop peu de mois en commun.", own: "Chacun est compté dans sa monnaie : {a} en {m}, {b} en {n}.",
    real: "Aux prix d'aujourd'hui (sans la hausse des prix aux États-Unis)", stay: "Rester 1, 5, 10 ou 20 ans", lower: "Fini plus bas", stayWorst: "Pire", middle: "Milieu", best: "Meilleur", starts: "{k} sur {n}", stayNote: "Compté depuis chaque mois de départ depuis {d}. Milieu : la moitié a fini plus haut, la moitié plus bas. Des départs proches partagent presque toutes leurs années : une courte histoire prouve donc peu.",
    rates: "Taux de change : Réserve fédérale (États-Unis).", source: "Source : {s}. Valeur la plus récente : {d}.", picture: "Image à partager", advice: "Cette page montre ce qui s'est passé. Ce n'est pas un conseil.",
    hundred: "Chaque 100 versés par mois depuis {d} sont devenus {n}.",
  },
  de: {
    title: "Auf lange Sicht",
    link: "Auf und Ab über viele Jahre",
    intro: "Ein Tag sagt wenig. Hier siehst du viele Jahre: die Anstiege, die schlimmsten Rückgänge und wie lange es dauerte, bis der alte Stand wieder erreicht war.",
    pick: "Anzeigen", beside: "Vergleichen mit", nothing: "Nichts", period: "Wie weit zurück",
    y: { "1": "1 Jahr", "5": "5 Jahre", "10": "10 Jahre", "20": "20 Jahre", all: "Alle Jahre" },
    money: "In", dividends: "Dividenden mitzählen und davon nachkaufen",
    name: { ...same, gold: "Gold (Weltmarkt)", sjc: "SJC-Gold (Vietnam)", dollar: "US-Dollar in Dong", shanghai: "Shanghai Composite", hangseng: "Hang Seng (Hongkong)" },
    what: {
      index: "Der Wert am Ende jedes Börsentags, in Punkten. Dividenden sind nicht mitgezählt.",
      vnindex: "Der Wert am Ende jedes Börsentags, in Punkten. Dividenden sind nicht mitgezählt.",
      sp500: "500 große US-Unternehmen. Jeder Wert ist der Durchschnitt eines Monats. Darum sieht ein Rückgang kleiner aus als zwischen zwei einzelnen Tagen.",
      gold: "Der Preis einer Unze (31,1 Gramm). Jeder Wert ist der Durchschnitt eines Monats. Darum sieht ein Rückgang kleiner aus als zwischen zwei einzelnen Tagen.",
      sjc: "Der Preis, zu dem Läden ein Tael (37,5 Gramm) verkaufen, in Dong.",
      dollar: "Was ein US-Dollar kostet, in Dong.",
      dax: "Der Wert am Ende jedes Börsentags, in Punkten. Der DAX zählt Dividenden mit. Die meisten anderen Indizes nicht, darum bitte nicht direkt vergleichen.",
    },
    begins: "Erster Wert unserer Quelle: {d}.",
    loading: "Die Zahlen werden geladen…", failed: "Die Zahlen lassen sich gerade nicht laden. Bitte später noch einmal versuchen.", saved: "Kein Netz. Das ist die Kopie vom {d}.",
    rose: "Von {a} bis {b}: {p} mehr.", fell: "Von {a} bis {b}: {p} weniger.", same: "Von {a} bis {b}: fast unverändert.",
    yearly: "Gleichmäßig verteilt sind das {p} pro Jahr.", top: "Das ist gerade der höchste Stand.", below: "Das ist gerade {p} unter dem höchsten Stand ({d}).",
    chart: "Wert im Lauf der Zeit", steps: "Jede Linie nach oben ist der gleiche Anstieg in Prozent.", fallsTitle: "Die schlimmsten Rückgänge", fallsNote: "Jeder Rückgang ab 10 % von einem Höchststand, bis dieser Stand wieder erreicht war.", noFalls: "In dieser Zeit gab es keinen Rückgang ab 10 %.",
    fall: "Vom Höchststand bis zum tiefsten Wert", size: "Rückgang", down: "Weg nach unten", back: "Weg zurück", notBack: "noch nicht zurück",
    years: "Jahr für Jahr", year: "Jahr", end: "Am Ende", change: "Änderung", soFar: "bisher",
    plan: "Jeden Monat der gleiche Betrag", amount: "Jeden Monat", first: "Erste Einzahlung", month: "Monat",
    result: "{n} Einzahlungen, zusammen {a}. Wert am Ende ({d}): {v}.",
    worst: "Der schlechteste Moment war {d}: {a} eingezahlt, Wert {v}.", under: "Am Ende von {k} der {n} Monate war es weniger wert als das eingezahlte Geld.", never: "Am Ende jedes Monats war es mindestens so viel wert wie das eingezahlte Geld.",
    later: "Das Gleiche, ein Jahr später begonnen: {a} eingezahlt, Wert {v}.",
    rate: "Dein eigener Sparzins, % pro Jahr", account: "Die gleichen Einzahlungen auf einem Konto mit {r} pro Jahr: {v}.",
    dividendsNote: "Die Dividenden der neuesten Monate sind noch nicht veröffentlicht. Dafür gilt die letzte bekannte.",
    realNote: "Die US-Preise des neuesten Monats sind noch nicht veröffentlicht. Die Quelle nimmt ihre eigene Schätzung.",
    planReal: "Das ist die Vergangenheit. Sie sagt nicht, was kommt. Alle Beträge sind in heutigen Preisen. Gebühren und Steuern sind nicht enthalten.",
    planNote: "Das ist die Vergangenheit. Sie sagt nicht, was kommt. Gebühren, Steuern und steigende Preise sind nicht enthalten.", noPlan: "Für diesen Beginn gibt es keine Zahlen.",
    both: "Beide beginnen bei 100. Die Werte sind Monatsdurchschnitte.", worstFall: "Schlimmster Rückgang", noPair: "Die beiden haben zu wenige gemeinsame Monate.", own: "Jeder Wert zählt in eigenem Geld: {a} in {m}, {b} in {n}.",
    real: "In heutigen Preisen (ohne den Preisanstieg in den USA)", stay: "1, 5, 10 oder 20 Jahre dabeibleiben", lower: "Endete tiefer", stayWorst: "Schlechteste", middle: "Mitte", best: "Beste", starts: "{k} von {n}", stayNote: "Gezählt ab jedem Startmonat seit {d}. Mitte: Die Hälfte endete höher, die Hälfte tiefer. Nahe Startmonate teilen fast alle Jahre, darum beweist eine kurze Geschichte wenig.",
    rates: "Wechselkurse: Federal Reserve (USA).", source: "Quelle: {s}. Neuester Wert: {d}.", picture: "Bild zum Teilen", advice: "Diese Seite zeigt, was war. Sie ist kein Rat.",
    hundred: "Aus je 100, monatlich eingezahlt seit {d}, wurden {n}.",
  },
};

export { fillIn as fill } from "../one-stop";

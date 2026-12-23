/**
 * V_39: what kind of headline it is, for a company's page: a stock tip (left out) or one about the price (first). Pure and small, the
 * browser loads it.
 */
/**
 * Stock tips: "5 Best AI Stocks to Buy", "Is Nvidia Stock A Buy Right Now?". Not news about a company, and this app sends nobody to
 * them. On Dec 23 2026 they stood above the reports of the day under "Why did it move?".
 */
const TIP =
  /\bstocks? (to|worth|you) (buy|watch|own|sell|hold|buying|consider|can|should|need)\b|\b(better|best|top|great|smart|strong|screaming|no-brainer) (\S+ ){0,4}(stocks?|buys?)\b|\bstocks? (that|which) (beat|could|will|may)\b|\b(a|time to|should (you|i|investors)) (buy|sell)\b.*(\?|right now|\bnow\b)|\bcould (be|make|keep|turn|soar|double|triple)\b.*\b(winner|rich|soaring|millionaire|soar)\b|\b(winner|stock) could (keep )?(soar|double|triple)|\bnext (\S+ )?stock\b|\b(total return|if you('d| had)? invested|millionaire)\b/i;
export const isTip = (title: string) => TIP.test(title);

/** The headline speaks of a price that moved, in English or Vietnamese: those come first under "Why did it move?". */
const PRICE_MOVE =
  /\b(slides?|slid|falls?|fell|drops?|dropped|tanks?|tumbles?|tumbled|sinks?|sank|plunges?|plunged|slumps?|slumped|sell-?off|lower|retreats?|jumps?|jumped|rises?|rose|rall(y|ies|ied)|surges?|surged|soars?|soared|gains?|gained|climbs?|climbed|higher|rebounds?|rebounded)\b|(?<!\p{L})(giảm|tăng|lao dốc|bứt phá|nằm sàn|giá sàn|giá trần|tăng trần|bán tháo|mất giá|đỏ lửa|hồi phục)(?!\p{L})/iu;
export const speaksOfMove = (title: string) => PRICE_MOVE.test(title);

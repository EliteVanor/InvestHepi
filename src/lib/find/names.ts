/** V_44: what readers in Japan, Korea and China call large companies and markets whose names we hold in English. For the search only; pages keep the names they show. */
const LIST = `
NVDA|エヌビディア|엔비디아|英伟达
AAPL|アップル|애플|苹果
MSFT|マイクロソフト|마이크로소프트|微软
GOOGL|グーグル,アルファベット|구글,알파벳|谷歌
AMZN|アマゾン|아마존|亚马逊
META|メタ,フェイスブック|메타,페이스북|脸书
TSLA|テスラ|테슬라|特斯拉
NFLX|ネットフリックス|넷플릭스|奈飞
AVGO|ブロードコム|브로드컴|博通
INTC|インテル|인텔|英特尔
MU|マイクロン|마이크론|美光
QCOM|クアルコム|퀄컴|高通
TSM|台湾積体電路製造|대만 반도체|台积电
ORCL|オラクル|오라클|甲骨文
PLTR|パランティア|팔란티어|帕兰提尔
KO|コカ・コーラ|코카콜라|可口可乐
PEP|ペプシコ|펩시코|百事
DIS|ディズニー|디즈니|迪士尼
WMT|ウォルマート|월마트|沃尔玛
COST|コストコ|코스트코|开市客
MCD|マクドナルド|맥도날드|麦当劳
SBUX|スターバックス|스타벅스|星巴克
NKE|ナイキ|나이키|耐克
JPM|JPモルガン|JP모건|摩根大通
V|ビザ|비자|维萨
PFE|ファイザー|화이자|辉瑞
BA|ボーイング|보잉|波音
TM|トヨタ,トヨタ自動車|도요타,토요타|丰田
SONY|ソニー|소니|索尼
^GSPC|S&P500種|에스앤피 500|标普500,标准普尔500
^DJI|ダウ,ダウ平均,NYダウ|다우,다우존스|道琼斯,道指
^IXIC|ナスダック|나스닥|纳斯达克,纳指
^N225|日経平均,日経平均株価,日経|닛케이,니케이|日经,日经指数
^KS11|韓国総合株価指数|코스피|韩国综合指数
^HSI|ハンセン,ハンセン指数|항셍,항셍지수|恒生指数,恒指
000001.SS|上海総合指数|상하이종합지수|上证指数,上证
^VNINDEX.VN|VN指数|VN지수,베트남 지수|越南指数
BTC-USD|ビットコイン|비트코인|比特币
GC=F|金,ゴールド|금|黄金
CL=F|原油|석유,유가,원유|原油,石油
^VIX|恐怖指数|공포지수|恐慌指数
`;
/** Symbol → every name in the three languages: somebody reading in English may still type "삼성". */
export const FAR_NAMES: ReadonlyMap<string, string[]> = new Map(
  LIST.trim().split("\n").map((l) => {
    const [symbol, ...names] = l.split("|");
    return [symbol, names.flatMap((n) => n.split(","))];
  }),
);

/**
 * Is a headline about money, companies or the economy? For feeds that carry all of a country's news (BBC's Japanese, Korean,
 * Chinese and India pages): the first Korean headline on Dec 22 2026 was a case of animal cruelty, under a market's name.
 * One plain list per language. A miss costs a headline, a false hit shows an odd one: words that mean too much are left out ("AI", 社, 市).
 */
const WORDS: Record<string, RegExp> = {
  en: /\b(econom(y|ic|ies|ists?)|inflation|prices?|rupees?|pounds?|dollars?|banks?|banking|RBI|rates?|markets?|shares?|stocks?|Sensex|Nifty|IPO|invest(ors?|ment|ments|s)?|trade|tariffs?|exports?|imports?|tax(es)?|budget|GDP|jobs|wages?|unemployment|industry|factory|factories|manufactur\w+|compan(y|ies)|firms?|business(es)?|billion(aires?)?|oil|gas|fuel|energy|power (plant|project)s?|chips?|chipmakers?|semiconductors?|airlines?|startups?|Tata|Reliance|Adani|Infosys)\b/i,
  ja: /経済|景気|物価|インフレ|株価|株式|日経平均|円安|円高|為替|ドル|金利|利上げ|利下げ|日銀|中銀|中央銀行|銀行|金融|投資|市場|関税|貿易|輸出|輸入|予算|減税|増税|税制|国債|財政|賃金|雇用|失業|企業|買収|合併|上場|決算|売上|値上げ|値下げ|半導体|エヌビディア|自動車|トヨタ|ソニー|任天堂|原油|石油|天然ガス|エネルギー|電力|電気料金|工場|生産|消費|小売/,
  ko: /경제|경기 (침체|둔화|회복|부양)|물가|인플레|주가|증시|주식|코스피|코스닥|환율|원화|달러|금리|한국은행|중앙은행|은행|금융|투자|시장|관세|무역|수출|수입|예산|감세|증세|세금|국채|재정|임금|최저임금|고용|실업|일자리|기업|인수|합병|상장|실적|매출|반도체|엔비디아|삼성|하이닉스|현대차|자동차|배터리|원유|석유|유가|천연가스|에너지|전력|전기요금|공장|생산|소비|부동산|집값|현금/,
  zh: /经济|經濟|通胀|通脹|物价|物價|股市|股价|股價|股票|汇率|匯率|人民币|人民幣|港元|港币|港幣|美元|利率|加息|减息|減息|降息|央行|银行|銀行|金融|投资|投資|市场|市場|楼市|樓市|房地产|房地產|房价|房價|关税|關稅|贸易|貿易|出口|进口|進口|预算|預算|税|稅|国债|國債|债务|債務|财政|財政|工资|工資|就业|就業|失业|失業|企业|企業|公司|收购|收購|上市|业绩|業績|芯片|晶片|半导体|半導體|英伟达|英偉達|辉达|輝達|台积电|台積電|华为|華為|比亚迪|比亞迪|电动车|電動車|石油|原油|油价|油價|天然气|天然氣|能源|电力|電力|工厂|工廠|制造业|製造業|消费|消費|赚钱|賺錢/,
};

export const isMoneyNews = (title: string, lang: string): boolean => WORDS[lang.split("-")[0]]?.test(title) ?? true;

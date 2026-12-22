/**
 * V_36: does a story tell of a scam aimed at people's money? Then its card links to "Is this a scam?" (/safe).
 * Words of the 8 languages in one browser-safe pattern. Narrow on purpose: tax, election or accounting fraud is
 * another story, so a bare "fraud" is not enough, nor the bare Korean 사기 (it is also "buying" and "morale").
 */
const WORDS = [
  // en
  "\\b(?:scam(?:s|med|mers?|ming)?|ponzi|phishing|swindl(?:e[ds]?|ers?|ing)|fraudsters?|pyramid schemes?|pig[- ]butchering|deepfakes? ads?|(?:investment|investor|crypto|online|card|romance|internet) frauds?)\\b",
  // vi
  "lừa đảo|chiếm đoạt tài sản|mạo danh|giả danh|đa cấp trái phép",
  // zh, ja, ko
  "诈骗|詐騙|骗局|騙局|庞氏|网络钓鱼|詐欺|フィッシング|사기(?:범|꾼)|(?:투자|금융|코인|전화)\\s?사기|사기\\s?(?:피해|혐의|사건|조직)|보이스피싱|스미싱|피싱\\s?(?:사이트|문자|메일)|불법\\s?리딩방",
  // es, fr, de
  "\\b(?:estafas?|estafador(?:es|as?)?|arnaques?|arnaqueurs?|escroqueries?|escrocs?|hameçonnage|anlagebetrug\\w*|betrugsmasche\\w*|onlinebetrug|betrüger\\w*|abzocke\\w*)(?![a-zà-ÿ])",
].join("|");
const RE = new RegExp(WORDS, "i");

export const isFraud = (...texts: (string | undefined)[]): boolean => RE.test(texts.filter(Boolean).join("\n").normalize("NFC"));

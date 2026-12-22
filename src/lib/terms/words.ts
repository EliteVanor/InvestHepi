/** V_34: the words of the glossary pages (/learn), apart from the app's dictionary: only the server needs them. */
import type { LangCode } from "../languages";
import type { Theme } from "./ids";

interface Words {
  title: string;
  /** Under the title and in search results. */
  intro: string;
  search: string;
  none: string;
  /** Live count for a screen reader. */
  found: string;
  /** AI concept cards' own group, and the line under them. */
  ai: string;
  aiNote: string;
  back: string;
  share: string;
  gone: string;
  goneBody: string;
  down: string;
  downBody: string;
  madeUp: string;
  themes: Record<Theme, string>;
}

export const LEARN: Record<LangCode, Words> = {
  en: {
    title: "Money words, explained",
    intro: "Short, plain explanations of the words you meet in the news, each with an example.",
    search: "Search a word",
    none: "No word matches. Try a shorter one.",
    found: "{n} words",
    ai: "More words from the news",
    aiNote: "Written by AI for words that came up in stories. They can contain mistakes.",
    back: "All words",
    share: "Share this word",
    gone: "This word is not here",
    goneBody: "The link may have a mistake in it. All explained words are in the list.",
    down: "This word can't be opened right now",
    downBody: "The site can't reach its saved words. Try again later. The words in the main list still work.",
    madeUp: "Examples use simple, made-up numbers unless they say otherwise.",
    themes: { basics: "The basics", moves: "When markets move", company: "About companies", economy: "The economy", rates: "Interest, money and debt", vietnam: "Vietnam's market", saving: "Saving and investing" },
  },
  vi: {
    title: "Từ tài chính, giải thích dễ hiểu",
    intro: "Giải thích ngắn gọn những từ bạn gặp trong tin tức, mỗi từ có một ví dụ.",
    search: "Tìm một từ",
    none: "Không có từ nào khớp. Hãy thử từ ngắn hơn.",
    found: "{n} từ",
    ai: "Từ khác trong tin tức",
    aiNote: "Do AI viết cho những từ xuất hiện trong tin. Có thể có sai sót.",
    back: "Tất cả các từ",
    share: "Chia sẻ từ này",
    gone: "Không có từ này",
    goneBody: "Có thể liên kết bị gõ sai. Mọi từ đã được giải thích đều có trong danh sách.",
    down: "Chưa mở được từ này",
    downBody: "Trang web chưa đọc được các từ đã lưu. Hãy thử lại sau. Các từ trong danh sách chính vẫn xem được.",
    madeUp: "Ví dụ dùng số đơn giản do chúng tôi đặt ra, trừ khi có ghi khác.",
    themes: { basics: "Khái niệm cơ bản", moves: "Khi thị trường lên xuống", company: "Về các công ty", economy: "Nền kinh tế", rates: "Lãi suất, tiền tệ và nợ", vietnam: "Thị trường Việt Nam", saving: "Tiết kiệm và đầu tư" },
  },
  zh: {
    title: "财经词语，简单解释",
    intro: "用简短易懂的话解释新闻里的词语，每个词都有例子。",
    search: "搜索词语",
    none: "没有匹配的词语。请试试更短的词。",
    found: "{n} 个词语",
    ai: "新闻中的更多词语",
    aiNote: "由 AI 为新闻中出现的词语撰写，可能有错误。",
    back: "全部词语",
    share: "分享这个词语",
    gone: "这里没有这个词语",
    goneBody: "链接可能有误。所有已解释的词语都在列表中。",
    down: "暂时无法打开这个词语",
    downBody: "网站暂时读不到已保存的词语。请稍后再试。主列表中的词语仍可查看。",
    madeUp: "除非另有说明，例子中的数字都是为了简单而设的。",
    themes: { basics: "基础", moves: "市场涨跌", company: "关于公司", economy: "经济", rates: "利率、货币与债务", vietnam: "越南市场", saving: "储蓄与投资" },
  },
  ja: {
    title: "お金の言葉、やさしい解説",
    intro: "ニュースに出てくる言葉を短くやさしく説明します。どの言葉にも例があります。",
    search: "言葉を探す",
    none: "見つかりませんでした。短い言葉で試してください。",
    found: "{n}語",
    ai: "ニュースに出てきたほかの言葉",
    aiNote: "ニュースに出てきた言葉をAIが説明したものです。間違いがあるかもしれません。",
    back: "すべての言葉",
    share: "この言葉を共有",
    gone: "この言葉はありません",
    goneBody: "リンクが間違っている可能性があります。説明のある言葉はすべて一覧にあります。",
    down: "この言葉は今開けません",
    downBody: "保存済みの言葉を読み込めません。後でもう一度お試しください。一覧の主な言葉は見られます。",
    madeUp: "例の数字は、特に書いていない限り、分かりやすくするために作ったものです。",
    themes: { basics: "基本", moves: "相場が動くとき", company: "会社について", economy: "経済", rates: "金利、お金、借金", vietnam: "ベトナムの市場", saving: "貯蓄と投資" },
  },
  ko: {
    title: "쉬운 경제 용어",
    intro: "뉴스에 나오는 말을 짧고 쉽게 설명합니다. 말마다 예가 있습니다.",
    search: "단어 검색",
    none: "맞는 단어가 없습니다. 더 짧은 말로 찾아보세요.",
    found: "{n}개 단어",
    ai: "뉴스에 나온 다른 단어",
    aiNote: "뉴스에 나온 단어를 AI가 설명한 것입니다. 틀린 내용이 있을 수 있습니다.",
    back: "모든 단어",
    share: "이 단어 공유",
    gone: "이 단어는 없습니다",
    goneBody: "링크가 잘못되었을 수 있습니다. 설명이 있는 단어는 모두 목록에 있습니다.",
    down: "지금은 이 단어를 열 수 없습니다",
    downBody: "저장된 단어를 불러올 수 없습니다. 나중에 다시 시도해 주세요. 기본 목록의 단어는 볼 수 있습니다.",
    madeUp: "따로 적지 않았다면 예의 숫자는 쉽게 설명하려고 만든 것입니다.",
    themes: { basics: "기본", moves: "시장이 움직일 때", company: "회사 이야기", economy: "경제", rates: "금리, 돈, 빚", vietnam: "베트남 시장", saving: "저축과 투자" },
  },
  es: {
    title: "Palabras de dinero, explicadas",
    intro: "Explicaciones breves y claras de las palabras que aparecen en las noticias, cada una con un ejemplo.",
    search: "Buscar una palabra",
    none: "No hay ninguna coincidencia. Prueba con una palabra más corta.",
    found: "{n} palabras",
    ai: "Más palabras de las noticias",
    aiNote: "Escritas por IA para palabras que aparecieron en las noticias. Pueden contener errores.",
    back: "Todas las palabras",
    share: "Compartir esta palabra",
    gone: "Esta palabra no está aquí",
    goneBody: "Puede que el enlace tenga un error. Todas las palabras explicadas están en la lista.",
    down: "Ahora no se puede abrir esta palabra",
    downBody: "El sitio no puede leer sus palabras guardadas. Inténtalo más tarde. Las de la lista principal sí funcionan.",
    madeUp: "Los ejemplos usan números sencillos e inventados, salvo que se diga otra cosa.",
    themes: { basics: "Lo básico", moves: "Cuando el mercado se mueve", company: "Sobre las empresas", economy: "La economía", rates: "Intereses, dinero y deuda", vietnam: "El mercado de Vietnam", saving: "Ahorrar e invertir" },
  },
  fr: {
    title: "Les mots de l'argent, expliqués",
    intro: "Des explications courtes et simples des mots que vous croisez dans l'actualité, chacune avec un exemple.",
    search: "Chercher un mot",
    none: "Aucun mot ne correspond. Essayez un mot plus court.",
    found: "{n} mots",
    ai: "D'autres mots de l'actualité",
    aiNote: "Écrits par IA pour des mots apparus dans l'actualité. Ils peuvent contenir des erreurs.",
    back: "Tous les mots",
    share: "Partager ce mot",
    gone: "Ce mot n'est pas ici",
    goneBody: "Le lien contient peut-être une erreur. Tous les mots expliqués sont dans la liste.",
    down: "Ce mot ne peut pas être ouvert pour le moment",
    downBody: "Le site ne peut pas lire ses mots enregistrés. Réessayez plus tard. Ceux de la liste principale restent accessibles.",
    madeUp: "Les exemples utilisent des nombres simples et inventés, sauf mention contraire.",
    themes: { basics: "Les bases", moves: "Quand les marchés bougent", company: "Les entreprises", economy: "L'économie", rates: "Taux, monnaie et dette", vietnam: "Le marché vietnamien", saving: "Épargner et investir" },
  },
  de: {
    title: "Finanzbegriffe, einfach erklärt",
    intro: "Kurze, einfache Erklärungen der Wörter aus den Nachrichten, jede mit einem Beispiel.",
    search: "Wort suchen",
    none: "Kein Wort passt. Versuche ein kürzeres.",
    found: "{n} Wörter",
    ai: "Weitere Wörter aus den Nachrichten",
    aiNote: "Von KI geschrieben für Wörter, die in Nachrichten vorkamen. Sie können Fehler enthalten.",
    back: "Alle Wörter",
    share: "Dieses Wort teilen",
    gone: "Dieses Wort gibt es hier nicht",
    goneBody: "Der Link enthält vielleicht einen Fehler. Alle erklärten Wörter stehen in der Liste.",
    down: "Dieses Wort lässt sich gerade nicht öffnen",
    downBody: "Die Seite kann ihre gespeicherten Wörter nicht lesen. Versuche es später erneut. Die Wörter der Hauptliste funktionieren.",
    madeUp: "Die Beispiele nutzen einfache, erfundene Zahlen, wenn nichts anderes dabeisteht.",
    themes: { basics: "Grundlagen", moves: "Wenn sich Märkte bewegen", company: "Über Unternehmen", economy: "Die Wirtschaft", rates: "Zinsen, Geld und Schulden", vietnam: "Vietnams Markt", saving: "Sparen und anlegen" },
  },
};

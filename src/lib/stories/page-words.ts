/** Words only the story and day pages say (V_34): the server has them, the app's first load doesn't. */
import type { LangCode } from "../languages";

interface Words {
  pair: string;
  one: string;
  show: string;
  /** {lang}: the second language. */
  noPair: string;
  /** The whole day on one page (/day/<section>). */
  day: string;
  dayNote: string;
  empty: string;
  emptyBody: string;
  /** V_47, the story so far. {n}: steps that are folded away. */
  more: string;
  expected: string;
  asWritten: string;
  wentOn: string;
  /** The story's card is deleted, its steps are not. */
  short: string;
  newest: string;
  thatDay: string;
  /** Who joined the steps, and that it can be wrong. */
  joined: string;
  /** On a company's page. */
  overDays: string;
}

export const PAGE_WORDS: Record<LangCode, Words> = {
  en: { pair: "Read next to another language", one: "One language", show: "Show", noPair: "This story has no {lang} version yet. Open the news in that language once, then come back.", day: "The day on one page", dayNote: "No menus, no charts. Print it, save it or read it slowly.", empty: "No briefing to show right now", emptyBody: "The site can't reach today's stories, or none have been written yet. The front page still has the latest headlines.", more: "Show {n} steps in between", expected: "What we said to watch:", asWritten: "Steps without a version in your language are shown as they were written.", wentOn: "This story went on", short: "The full text of a story is kept for three days. This is its short version, kept for a month.", newest: "Read the newest step", thatDay: "What the news said that day", joined: "Code joins these steps by the words in the headlines, not a person. A step can be missing or wrong.", overDays: "Stories that went on for days" },
  vi: { pair: "Đọc song song với ngôn ngữ khác", one: "Một ngôn ngữ", show: "Hiện", noPair: "Tin này chưa có bản {lang}. Hãy mở trang tin bằng ngôn ngữ đó một lần rồi quay lại.", day: "Cả ngày trên một trang", dayNote: "Không menu, không biểu đồ. Bạn có thể in, lưu lại hoặc đọc chậm rãi.", empty: "Hiện chưa có bản tin", emptyBody: "Trang web chưa đọc được tin hôm nay, hoặc chưa có tin nào được viết. Trang chủ vẫn có các tiêu đề mới nhất.", more: "Xem {n} diễn biến ở giữa", expected: "Điều chúng tôi dặn theo dõi:", asWritten: "Diễn biến nào chưa có bản tiếng Việt thì được giữ nguyên như khi viết.", wentOn: "Câu chuyện này đã có diễn biến mới", short: "Bài đầy đủ được giữ ba ngày. Đây là bản ngắn, được giữ một tháng.", newest: "Đọc diễn biến mới nhất", thatDay: "Tin tức của ngày hôm đó", joined: "Các bước này do máy ghép theo từ trong tiêu đề, không phải do người. Có thể thiếu hoặc sai một bước.", overDays: "Những câu chuyện kéo dài nhiều ngày" },
  zh: { pair: "与另一种语言对照阅读", one: "只看一种语言", show: "显示", noPair: "这条新闻还没有{lang}版本。请先用该语言打开一次新闻，再回来查看。", day: "一页看完今天", dayNote: "没有菜单，没有图表。可以打印、保存，或慢慢阅读。", empty: "暂时没有简报", emptyBody: "网站读不到今天的新闻，或者还没有写好。首页仍有最新标题。", more: "显示中间的 {n} 个进展", expected: "我们当时说要留意：", asWritten: "没有中文版本的进展按原文显示。", wentOn: "这条新闻有了新进展", short: "新闻全文保留三天。这里是短版，保留一个月。", newest: "阅读最新进展", thatDay: "当天的新闻", joined: "这些步骤由程序根据标题用词自动连接，不是人工整理。可能有遗漏或错误。", overDays: "持续多日的新闻" },
  ja: { pair: "別の言語と並べて読む", one: "1つの言語だけ", show: "表示", noPair: "このニュースにはまだ{lang}版がありません。その言語で一度ニュースを開いてから、もう一度お試しください。", day: "1ページで読む今日のニュース", dayNote: "メニューもグラフもありません。印刷、保存、ゆっくり読むのに向いています。", empty: "今は表示できるニュースがありません", emptyBody: "今日のニュースを読み込めないか、まだ書かれていません。トップページでは最新の見出しを見られます。", more: "間の{n}件の動きを表示", expected: "注目点として挙げていたこと：", asWritten: "日本語版がない動きは、書かれた言語のまま表示しています。", wentOn: "このニュースには続きがあります", short: "ニュースの全文は3日間だけ残ります。これは1か月残る短い版です。", newest: "最新の動きを読む", thatDay: "その日のニュース", joined: "これらの経過は、見出しの言葉をもとにプログラムがつないだもので、人の手によるものではありません。抜けや誤りがある場合があります。", overDays: "数日にわたって続いたニュース" },
  ko: { pair: "다른 언어와 나란히 읽기", one: "한 언어로만", show: "보기", noPair: "이 소식은 아직 {lang} 버전이 없습니다. 그 언어로 뉴스를 한 번 연 다음 다시 와 주세요.", day: "한 페이지로 보는 오늘", dayNote: "메뉴도 차트도 없습니다. 인쇄하거나 저장하거나 천천히 읽으세요.", empty: "지금은 보여 줄 브리핑이 없습니다", emptyBody: "오늘의 소식을 불러올 수 없거나 아직 작성되지 않았습니다. 첫 화면에서 최신 제목을 볼 수 있습니다.", more: "중간 소식 {n}개 보기", expected: "지켜보자고 했던 점:", asWritten: "한국어 버전이 없는 소식은 쓰인 언어 그대로 보여 줍니다.", wentOn: "이 소식은 뒤에 더 이어졌습니다", short: "소식의 전체 글은 3일 동안 보관합니다. 이 글은 한 달 동안 보관하는 짧은 버전입니다.", newest: "최신 소식 읽기", thatDay: "그날의 뉴스", joined: "이 단계들은 사람이 아니라 프로그램이 제목의 단어로 이은 것입니다. 빠지거나 틀린 단계가 있을 수 있습니다.", overDays: "여러 날 이어진 소식" },
  es: { pair: "Leer junto a otro idioma", one: "Un solo idioma", show: "Mostrar", noPair: "Esta noticia aún no tiene versión en {lang}. Abre las noticias en ese idioma una vez y vuelve.", day: "El día en una página", dayNote: "Sin menús ni gráficos. Imprímela, guárdala o léela con calma.", empty: "Ahora no hay ningún resumen", emptyBody: "El sitio no puede leer las noticias de hoy, o aún no se han escrito. La portada sigue teniendo los últimos titulares.", more: "Mostrar {n} pasos intermedios", expected: "Lo que dijimos que había que seguir:", asWritten: "Los pasos sin versión en español se muestran como se escribieron.", wentOn: "Esta noticia siguió", short: "El texto completo de una noticia se guarda tres días. Esta es su versión corta, que se guarda un mes.", newest: "Leer el último paso", thatDay: "Las noticias de ese día", joined: "Un programa une estos pasos por las palabras de los titulares, no una persona. Puede faltar un paso o haber uno equivocado.", overDays: "Noticias que siguieron varios días" },
  fr: { pair: "Lire à côté d'une autre langue", one: "Une seule langue", show: "Afficher", noPair: "Cette actualité n'a pas encore de version en {lang}. Ouvrez les actualités dans cette langue une fois, puis revenez.", day: "La journée sur une page", dayNote: "Sans menus ni graphiques. Imprimez-la, gardez-la ou lisez-la tranquillement.", empty: "Pas de résumé à afficher pour le moment", emptyBody: "Le site ne peut pas lire les actualités du jour, ou elles ne sont pas encore écrites. La page d'accueil garde les derniers titres.", more: "Afficher {n} étapes intermédiaires", expected: "Ce que nous disions de suivre :", asWritten: "Les étapes sans version française sont affichées comme elles ont été écrites.", wentOn: "Cette actualité a eu une suite", short: "Le texte complet d'une actualité est gardé trois jours. Voici sa version courte, gardée un mois.", newest: "Lire la dernière étape", thatDay: "Les actualités de ce jour-là", joined: "Un programme relie ces étapes d'après les mots des titres, pas une personne. Une étape peut manquer ou être fausse.", overDays: "Les actualités qui ont duré plusieurs jours" },
  de: { pair: "Neben einer anderen Sprache lesen", one: "Nur eine Sprache", show: "Anzeigen", noPair: "Diese Meldung gibt es noch nicht auf {lang}. Öffne die Nachrichten einmal in dieser Sprache und komm dann zurück.", day: "Der Tag auf einer Seite", dayNote: "Keine Menüs, keine Diagramme. Zum Drucken, Speichern oder ruhigen Lesen.", empty: "Gerade gibt es keine Zusammenfassung", emptyBody: "Die Seite kann die Meldungen von heute nicht lesen, oder es gibt noch keine. Auf der Startseite stehen weiter die neuesten Schlagzeilen.", more: "{n} Schritte dazwischen anzeigen", expected: "Worauf wir achten wollten:", asWritten: "Schritte ohne deutsche Fassung stehen hier so, wie sie geschrieben wurden.", wentOn: "Diese Geschichte ging weiter", short: "Der ganze Text einer Meldung bleibt drei Tage. Das hier ist die Kurzfassung, sie bleibt einen Monat.", newest: "Den neuesten Schritt lesen", thatDay: "Die Nachrichten dieses Tages", joined: "Ein Programm verbindet diese Schritte nach den Wörtern der Schlagzeilen, kein Mensch. Ein Schritt kann fehlen oder falsch sein.", overDays: "Geschichten über mehrere Tage" },
};

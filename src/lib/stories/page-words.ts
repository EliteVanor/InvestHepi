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
}

export const PAGE_WORDS: Record<LangCode, Words> = {
  en: { pair: "Read next to another language", one: "One language", show: "Show", noPair: "This story has no {lang} version yet. Open the news in that language once, then come back.", day: "The day on one page", dayNote: "No menus, no charts. Print it, save it or read it slowly.", empty: "No briefing to show right now", emptyBody: "The site can't reach today's stories, or none have been written yet. The front page still has the latest headlines." },
  vi: { pair: "Đọc song song với ngôn ngữ khác", one: "Một ngôn ngữ", show: "Hiện", noPair: "Tin này chưa có bản {lang}. Hãy mở trang tin bằng ngôn ngữ đó một lần rồi quay lại.", day: "Cả ngày trên một trang", dayNote: "Không menu, không biểu đồ. Bạn có thể in, lưu lại hoặc đọc chậm rãi.", empty: "Hiện chưa có bản tin", emptyBody: "Trang web chưa đọc được tin hôm nay, hoặc chưa có tin nào được viết. Trang chủ vẫn có các tiêu đề mới nhất." },
  zh: { pair: "与另一种语言对照阅读", one: "只看一种语言", show: "显示", noPair: "这条新闻还没有{lang}版本。请先用该语言打开一次新闻，再回来查看。", day: "一页看完今天", dayNote: "没有菜单，没有图表。可以打印、保存，或慢慢阅读。", empty: "暂时没有简报", emptyBody: "网站读不到今天的新闻，或者还没有写好。首页仍有最新标题。" },
  ja: { pair: "別の言語と並べて読む", one: "1つの言語だけ", show: "表示", noPair: "このニュースにはまだ{lang}版がありません。その言語で一度ニュースを開いてから、もう一度お試しください。", day: "1ページで読む今日のニュース", dayNote: "メニューもグラフもありません。印刷、保存、ゆっくり読むのに向いています。", empty: "今は表示できるニュースがありません", emptyBody: "今日のニュースを読み込めないか、まだ書かれていません。トップページでは最新の見出しを見られます。" },
  ko: { pair: "다른 언어와 나란히 읽기", one: "한 언어로만", show: "보기", noPair: "이 소식은 아직 {lang} 버전이 없습니다. 그 언어로 뉴스를 한 번 연 다음 다시 와 주세요.", day: "한 페이지로 보는 오늘", dayNote: "메뉴도 차트도 없습니다. 인쇄하거나 저장하거나 천천히 읽으세요.", empty: "지금은 보여 줄 브리핑이 없습니다", emptyBody: "오늘의 소식을 불러올 수 없거나 아직 작성되지 않았습니다. 첫 화면에서 최신 제목을 볼 수 있습니다." },
  es: { pair: "Leer junto a otro idioma", one: "Un solo idioma", show: "Mostrar", noPair: "Esta noticia aún no tiene versión en {lang}. Abre las noticias en ese idioma una vez y vuelve.", day: "El día en una página", dayNote: "Sin menús ni gráficos. Imprímela, guárdala o léela con calma.", empty: "Ahora no hay ningún resumen", emptyBody: "El sitio no puede leer las noticias de hoy, o aún no se han escrito. La portada sigue teniendo los últimos titulares." },
  fr: { pair: "Lire à côté d'une autre langue", one: "Une seule langue", show: "Afficher", noPair: "Cette actualité n'a pas encore de version en {lang}. Ouvrez les actualités dans cette langue une fois, puis revenez.", day: "La journée sur une page", dayNote: "Sans menus ni graphiques. Imprimez-la, gardez-la ou lisez-la tranquillement.", empty: "Pas de résumé à afficher pour le moment", emptyBody: "Le site ne peut pas lire les actualités du jour, ou elles ne sont pas encore écrites. La page d'accueil garde les derniers titres." },
  de: { pair: "Neben einer anderen Sprache lesen", one: "Nur eine Sprache", show: "Anzeigen", noPair: "Diese Meldung gibt es noch nicht auf {lang}. Öffne die Nachrichten einmal in dieser Sprache und komm dann zurück.", day: "Der Tag auf einer Seite", dayNote: "Keine Menüs, keine Diagramme. Zum Drucken, Speichern oder ruhigen Lesen.", empty: "Gerade gibt es keine Zusammenfassung", emptyBody: "Die Seite kann die Meldungen von heute nicht lesen, oder es gibt noch keine. Auf der Startseite stehen weiter die neuesten Schlagzeilen." },
};

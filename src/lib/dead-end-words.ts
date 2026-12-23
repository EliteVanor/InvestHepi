import type { LangCode } from "./languages";

/** V_41: the two pages nobody should meet, with a way on: an address that does not exist, and a page that broke. */
export const DEAD_END: Record<LangCode, { gone: string; goneBody: string; broke: string; brokeBody: string; again: string; news: string }> = {
  en: { gone: "There is no page here", goneBody: "The address may have a mistake in it.", broke: "This page stopped working", brokeBody: "That is our mistake, not yours. Nothing you saved is lost.", again: "Try again", news: "Today's news" },
  vi: { gone: "Không có trang nào ở đây", goneBody: "Có thể địa chỉ bị gõ sai.", broke: "Trang này vừa gặp lỗi", brokeBody: "Đây là lỗi của chúng tôi, không phải của bạn. Những gì bạn đã lưu vẫn còn.", again: "Thử lại", news: "Tin hôm nay" },
  zh: { gone: "这里没有页面", goneBody: "网址可能有误。", broke: "这个页面出错了", brokeBody: "这是我们的问题，不是您的。您保存的内容都还在。", again: "重试", news: "今日新闻" },
  ja: { gone: "ページが見つかりません", goneBody: "アドレスに誤りがあるかもしれません。", broke: "このページでエラーが起きました", brokeBody: "原因はこちら側にあります。保存した内容は消えていません。", again: "もう一度試す", news: "今日のニュース" },
  ko: { gone: "여기에는 페이지가 없습니다", goneBody: "주소에 오타가 있을 수 있습니다.", broke: "이 페이지에 오류가 생겼습니다", brokeBody: "저희 쪽 문제입니다. 저장한 내용은 그대로 있습니다.", again: "다시 시도", news: "오늘의 뉴스" },
  es: { gone: "Aquí no hay ninguna página", goneBody: "Puede que la dirección tenga un error.", broke: "Esta página ha dejado de funcionar", brokeBody: "El fallo es nuestro, no tuyo. No se ha perdido nada de lo que guardaste.", again: "Reintentar", news: "Noticias de hoy" },
  fr: { gone: "Il n'y a pas de page ici", goneBody: "L'adresse contient peut-être une erreur.", broke: "Cette page a cessé de fonctionner", brokeBody: "L'erreur vient de nous, pas de vous. Rien de ce que vous avez enregistré n'est perdu.", again: "Réessayer", news: "Les nouvelles du jour" },
  de: { gone: "Hier gibt es keine Seite", goneBody: "Vielleicht ist ein Fehler in der Adresse.", broke: "Diese Seite funktioniert gerade nicht", brokeBody: "Der Fehler liegt bei uns, nicht bei dir. Nichts von dem, was du gespeichert hast, ist verloren.", again: "Noch einmal versuchen", news: "Nachrichten von heute" },
};

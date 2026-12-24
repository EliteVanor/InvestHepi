/** V_43: the language a headline is written in, so that a screen reader says it with the right voice (WCAG 3.1.2). Our section feeds are English or Vietnamese. */
const VIETNAMESE = /[ăđơưẠ-ỹ]/i;
export const newsLang = (n: { title: string; titleOrig?: string }): "vi" | "en" | undefined => (n.titleOrig ? undefined : VIETNAMESE.test(n.title) ? "vi" : "en");

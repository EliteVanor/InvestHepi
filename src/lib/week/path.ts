/** V_49: addresses of the week pages. */
export const weekPath = (lang: string, monday?: string) => `/week${monday ? `/${monday}` : ""}?lang=${lang}`;
export const weekImage = (lang: string, monday: string) => `/week/${monday}/image?lang=${lang}`;

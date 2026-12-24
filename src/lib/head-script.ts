/**
 * What runs before the first paint, written into the page's head by layout.tsx. It cannot import anything, so the keys and rules it
 * repeats are held to the app's own by scripts/v19/head-script.ts, which runs it.
 */
import { LANGUAGES } from "./languages";
import { SAVER_KEY } from "./saver";
import { SECTION_IDS } from "./types";

/**
 * The saved theme, text size, contrast, reading mode and data saving, so nothing flashes or moves; and the columns of a wide screen as
 * this reader left them (`.shell-wait`, only until the app is here).
 */
export const lookScript = `(function(){window.ihLook=1;try{var e=document.documentElement,g=function(k){return JSON.parse(localStorage.getItem(k)||'null')};var t=g('ih-theme')||'system';if(t==='light'||t==='dark'){e.setAttribute('data-theme',t)}var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#000000':'#f5f5f7');var z=g('ih-size');if(z==='large'||z==='largest')e.setAttribute('data-size',z);var c=g('ih-contrast');if(c==='more'||(c!=='standard'&&matchMedia('(prefers-contrast: more)').matches))e.setAttribute('data-contrast','more');var r=g('ih-mode');if(r==='calm'||r==='full')e.setAttribute('data-mode',r);var s=g('${SAVER_KEY}'),n=navigator.connection;if(s==='on'||(s!=='off'&&n&&n.saveData))e.setAttribute('data-saver','');if(localStorage.getItem('ih-side')==='rail')e.setAttribute('data-side','rail');if(e.hasAttribute('data-accounts')&&localStorage.getItem('ih-in')===null)e.setAttribute('data-dock','none');else if(localStorage.getItem('ih-dock')==='closed')e.setAttribute('data-dock','closed')}catch(x){}})()`;

// The page arrives with English words on the first tab; they stay hidden (`data-words`, 1-core.css) until the
// reader's language and tab are set (prefs.tsx clears it), or 5 s, so a script that fails never hides them for good.
// "late": the words show, but not the search line of a tab that this reader may not be on (V_47: it came and went, and moved the page by 0.15).
export const wordsScript = `(function(){if(location.pathname!=='/')return;var r=document.documentElement;r.setAttribute('data-words','wait');setTimeout(function(){if(r.hasAttribute('data-words'))r.setAttribute('data-words','late')},5000)})()`;

/**
 * V_46: the open section's briefing is asked for here, while the page's own files are still on their way: on slow 4G it used to
 * leave two seconds later. `api()` in prefs.tsx picks the answer up. Accounts mode only (a password app must send its password), and
 * only a section everyone may read: the rules are those of `landingTab` and `startLang`. A link to one story opens another section, so not then.
 */
export const firstScript = `(function(){try{if(location.pathname!=='/'||location.search||!window.fetch)return;var L=${JSON.stringify(LANGUAGES.map((l) => l.code))},l=null;try{l=JSON.parse(localStorage.getItem('ih-lang'))}catch(x){}if(L.indexOf(l)<0){l=(navigator.language||'').slice(0,2).toLowerCase();if(L.indexOf(l)<0)l='en'}var t=localStorage.getItem('ih-tab');if(${JSON.stringify(SECTION_IDS.filter((s) => s !== "interests"))}.indexOf(t)<0){if(localStorage.getItem('ih-in')!==null)return;t=l==='vi'?'vn':'world'}var u='/api/digest?section='+t+'&lang='+l,p=fetch(u);p.catch(function(){});window.ihFirst={u:u,p:p}}catch(x){}})()`;

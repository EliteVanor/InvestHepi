/** V_34: how to put the app on a home screen, per kind of phone (/install). Menu names as the phones write them in each language. */
import type { LangCode } from "./languages";

export const DEVICES = ["iphone", "android", "inapp", "computer"] as const;
export type Device = (typeof DEVICES)[number];

interface Words {
  title: string;
  intro: string;
  names: Record<Device, string>;
  steps: Record<Device, string[]>;
  note: string;
}

export const INSTALL: Record<LangCode, Words> = {
  en: {
    title: "Put InvestHepi on your home screen",
    intro: "It opens like an app, full screen, and shows the last briefing you read when there is no network. Nothing to download, no account needed.",
    names: { iphone: "iPhone or iPad", android: "Android phone", inapp: "You opened a link inside Zalo, Messenger or Facebook", computer: "Computer" },
    steps: {
      iphone: ["Open this site in Safari.", "Tap the Share button (a square with an arrow up).", "Scroll down and tap “Add to Home Screen”.", "Tap “Add”."],
      android: ["Open this site in Chrome.", "Tap the menu (three dots, top right).", "Tap “Add to Home screen” or “Install app”.", "Confirm."],
      inapp: ["Installing doesn't work inside these apps.", "Tap the menu (three dots) and choose “Open in browser”.", "Then follow the steps for your phone above."],
      computer: ["In Chrome or Edge, click the install icon at the right end of the address bar.", "In Safari on a Mac, open the File menu and choose “Add to Dock”."],
    },
    note: "Menu names can differ a little between versions. To remove it later, delete it like any other app.",
  },
  vi: {
    title: "Đưa InvestHepi ra màn hình chính",
    intro: "Trang sẽ mở như một ứng dụng, toàn màn hình, và vẫn hiện bản tin bạn đọc gần nhất khi không có mạng. Không cần tải gì, không cần tài khoản.",
    names: { iphone: "iPhone hoặc iPad", android: "Điện thoại Android", inapp: "Bạn mở liên kết ngay trong Zalo, Messenger hoặc Facebook", computer: "Máy tính" },
    steps: {
      iphone: ["Mở trang này bằng Safari.", "Bấm nút Chia sẻ (hình vuông có mũi tên lên).", "Kéo xuống và bấm “Thêm vào MH chính”.", "Bấm “Thêm”."],
      android: ["Mở trang này bằng Chrome.", "Bấm trình đơn (ba dấu chấm, góc trên bên phải).", "Bấm “Thêm vào màn hình chính” hoặc “Cài đặt ứng dụng”.", "Xác nhận."],
      inapp: ["Không cài được ngay bên trong các ứng dụng này.", "Bấm trình đơn (ba dấu chấm) rồi chọn mở bằng trình duyệt.", "Sau đó làm theo các bước cho điện thoại của bạn ở trên."],
      computer: ["Trong Chrome hoặc Edge, bấm biểu tượng cài đặt ở cuối thanh địa chỉ.", "Trong Safari trên máy Mac, mở trình đơn Tệp và chọn “Thêm vào Dock”."],
    },
    note: "Tên trình đơn có thể hơi khác tùy phiên bản. Khi không cần nữa, bạn xóa như mọi ứng dụng khác.",
  },
  zh: {
    title: "把 InvestHepi 放到主屏幕",
    intro: "它会像应用一样全屏打开，没有网络时也能显示你上次读的简报。无需下载，也不用注册账户。",
    names: { iphone: "iPhone 或 iPad", android: "安卓手机", inapp: "你在 Zalo、Messenger、Facebook 或微信里打开了链接", computer: "电脑" },
    steps: {
      iphone: ["用 Safari 打开本网站。", "点按“共享”按钮（带向上箭头的方框）。", "向下滑动，点按“添加到主屏幕”。", "点按“添加”。"],
      android: ["用 Chrome 打开本网站。", "点按右上角的菜单（三个点）。", "点按“添加到主屏幕”或“安装应用”。", "确认。"],
      inapp: ["在这些应用里无法安装。", "点按菜单（三个点），选择在浏览器中打开。", "然后按上面适合你手机的步骤操作。"],
      computer: ["在 Chrome 或 Edge 中，点击地址栏右端的安装图标。", "在 Mac 的 Safari 中，打开“文件”菜单，选择“添加到程序坞”。"],
    },
    note: "不同版本的菜单名称可能略有不同。以后不需要时，像删除其他应用一样删除即可。",
  },
  ja: {
    title: "InvestHepiをホーム画面に置く",
    intro: "アプリのように全画面で開き、ネットにつながらないときも最後に読んだニュースを表示します。ダウンロードもアカウントも不要です。",
    names: { iphone: "iPhone・iPad", android: "Androidスマホ", inapp: "LINE、Messenger、Facebookなどの中でリンクを開いた場合", computer: "パソコン" },
    steps: {
      iphone: ["Safariでこのサイトを開きます。", "共有ボタン（四角から上向きの矢印）をタップします。", "下にスクロールして「ホーム画面に追加」をタップします。", "「追加」をタップします。"],
      android: ["Chromeでこのサイトを開きます。", "右上のメニュー（点3つ）をタップします。", "「ホーム画面に追加」または「アプリをインストール」をタップします。", "確認します。"],
      inapp: ["これらのアプリの中では追加できません。", "メニュー（点3つ）から、ブラウザで開く項目を選びます。", "その後、上のスマホ別の手順に進みます。"],
      computer: ["ChromeかEdgeでは、アドレスバーの右端にあるインストールのアイコンをクリックします。", "MacのSafariでは、「ファイル」メニューから「Dockに追加」を選びます。"],
    },
    note: "メニューの名前はバージョンによって少し違うことがあります。不要になったら、ほかのアプリと同じように削除できます。",
  },
  ko: {
    title: "InvestHepi를 홈 화면에 추가하기",
    intro: "앱처럼 전체 화면으로 열리고, 인터넷이 없을 때도 마지막으로 읽은 브리핑을 보여 줍니다. 다운로드도 계정도 필요 없습니다.",
    names: { iphone: "iPhone 또는 iPad", android: "안드로이드 폰", inapp: "카카오톡, 메신저, 페이스북 안에서 링크를 연 경우", computer: "컴퓨터" },
    steps: {
      iphone: ["Safari에서 이 사이트를 엽니다.", "공유 버튼(위쪽 화살표가 있는 네모)을 누릅니다.", "아래로 내려 ‘홈 화면에 추가’를 누릅니다.", "‘추가’를 누릅니다."],
      android: ["Chrome에서 이 사이트를 엽니다.", "오른쪽 위 메뉴(점 세 개)를 누릅니다.", "‘홈 화면에 추가’ 또는 ‘앱 설치’를 누릅니다.", "확인합니다."],
      inapp: ["이 앱들 안에서는 설치할 수 없습니다.", "메뉴(점 세 개)에서 다른 브라우저로 열기를 고릅니다.", "그다음 위에서 내 휴대폰에 맞는 순서를 따릅니다."],
      computer: ["Chrome이나 Edge에서는 주소창 오른쪽 끝의 설치 아이콘을 클릭합니다.", "Mac의 Safari에서는 파일 메뉴에서 ‘Dock에 추가’를 고릅니다."],
    },
    note: "메뉴 이름은 버전에 따라 조금 다를 수 있습니다. 필요 없으면 다른 앱처럼 지우면 됩니다.",
  },
  es: {
    title: "Pon InvestHepi en tu pantalla de inicio",
    intro: "Se abre como una app, a pantalla completa, y muestra el último resumen que leíste cuando no hay red. No hay que descargar nada ni tener cuenta.",
    names: { iphone: "iPhone o iPad", android: "Teléfono Android", inapp: "Abriste un enlace dentro de WhatsApp, Messenger o Facebook", computer: "Ordenador" },
    steps: {
      iphone: ["Abre este sitio en Safari.", "Toca el botón Compartir (un cuadrado con una flecha hacia arriba).", "Baja y toca «Añadir a pantalla de inicio».", "Toca «Añadir»."],
      android: ["Abre este sitio en Chrome.", "Toca el menú (tres puntos, arriba a la derecha).", "Toca «Añadir a pantalla de inicio» o «Instalar aplicación».", "Confirma."],
      inapp: ["Dentro de estas apps no se puede instalar.", "Toca el menú (tres puntos) y elige abrir en el navegador.", "Después sigue los pasos de tu teléfono, más arriba."],
      computer: ["En Chrome o Edge, haz clic en el icono de instalar, al final de la barra de direcciones.", "En Safari en un Mac, abre el menú Archivo y elige «Añadir al Dock»."],
    },
    note: "Los nombres de los menús pueden cambiar un poco según la versión. Para quitarla, bórrala como cualquier otra app.",
  },
  fr: {
    title: "Mettre InvestHepi sur votre écran d'accueil",
    intro: "Le site s'ouvre comme une application, en plein écran, et affiche le dernier résumé lu quand il n'y a pas de réseau. Rien à télécharger, pas de compte.",
    names: { iphone: "iPhone ou iPad", android: "Téléphone Android", inapp: "Vous avez ouvert un lien dans WhatsApp, Messenger ou Facebook", computer: "Ordinateur" },
    steps: {
      iphone: ["Ouvrez ce site dans Safari.", "Touchez le bouton Partager (un carré avec une flèche vers le haut).", "Descendez et touchez « Sur l'écran d'accueil ».", "Touchez « Ajouter »."],
      android: ["Ouvrez ce site dans Chrome.", "Touchez le menu (trois points, en haut à droite).", "Touchez « Ajouter à l'écran d'accueil » ou « Installer l'application ».", "Confirmez."],
      inapp: ["L'installation ne marche pas dans ces applications.", "Touchez le menu (trois points) et choisissez d'ouvrir dans le navigateur.", "Suivez ensuite les étapes de votre téléphone, plus haut."],
      computer: ["Dans Chrome ou Edge, cliquez sur l'icône d'installation au bout de la barre d'adresse.", "Dans Safari sur Mac, ouvrez le menu Fichier et choisissez « Ajouter au Dock »."],
    },
    note: "Les noms des menus peuvent changer un peu selon la version. Pour l'enlever, supprimez-la comme toute autre application.",
  },
  de: {
    title: "InvestHepi auf deinen Startbildschirm legen",
    intro: "Die Seite öffnet sich wie eine App, im Vollbild, und zeigt ohne Netz die letzte Zusammenfassung, die du gelesen hast. Kein Download, kein Konto.",
    names: { iphone: "iPhone oder iPad", android: "Android-Handy", inapp: "Du hast einen Link in WhatsApp, Messenger oder Facebook geöffnet", computer: "Computer" },
    steps: {
      iphone: ["Öffne diese Seite in Safari.", "Tippe auf Teilen (ein Quadrat mit Pfeil nach oben).", "Scrolle nach unten und tippe auf „Zum Home-Bildschirm“.", "Tippe auf „Hinzufügen“."],
      android: ["Öffne diese Seite in Chrome.", "Tippe auf das Menü (drei Punkte, oben rechts).", "Tippe auf „Zum Startbildschirm hinzufügen“ oder „App installieren“.", "Bestätige."],
      inapp: ["In diesen Apps lässt sich nichts installieren.", "Tippe auf das Menü (drei Punkte) und wähle „Im Browser öffnen“.", "Folge dann oben den Schritten für dein Handy."],
      computer: ["Klicke in Chrome oder Edge auf das Installationssymbol am Ende der Adresszeile.", "Öffne in Safari auf dem Mac das Menü „Ablage“ und wähle „Zum Dock hinzufügen“."],
    },
    note: "Die Menünamen können je nach Version etwas anders sein. Zum Entfernen löschst du sie wie jede andere App.",
  },
};

/** Which steps to open first, from the browser's own description of itself. In-app browsers come first: they can't install. */
export function deviceOf(ua: string): Device {
  if (/Zalo|FBAN|FBAV|FB_IAB|Instagram|Line\/|KAKAOTALK|MicroMessenger|WhatsApp/i.test(ua)) return "inapp";
  if (/iPhone|iPad|iPod/.test(ua)) return "iphone";
  if (/Android/.test(ua)) return "android";
  return "computer";
}

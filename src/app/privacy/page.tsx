import type { Metadata } from "next";
import { LegalPage, contact } from "@/components/legal";

export const metadata: Metadata = { title: "Privacy Policy · InvestHepi" };

export default function Privacy() {
  return (
    <LegalPage title="Privacy Policy">
      <p>
        InvestHepi is a free market-news app that summarizes public headlines with AI. This page explains what we store, why, and how to have it
        deleted. We don&apos;t sell your data, show ads, or use it for anything other than running the app.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Google sign-in:</b> your email address and name (and your profile picture, which is only kept in your browser&apos;s sign-in cookie). We
          use them to identify your account. We never see your Google password and request no other Google data.
        </li>
        <li>
          <b>What you enter:</b> the interests and tickers you follow, your settings (language, alert preferences, how much of the day you want to read, your home market, and the stories you follow, at most 20), holdings you choose to add
          (shares and cost), alert settings, and your Ask AI conversations (the last 30, kept so you can come back to them; you can delete
          any of them in Ask AI). Alert emails, the Sunday email about the week, the 07:00 My Interests email and the section emails you subscribe to (World, US,
          Vietnam) go only to the address of the Google account you signed in with.
        </li>
        <li>
          <b>Basic usage:</b> when you last visited (used to decide which briefings to keep up to date), your time zone and language settings
          (and your device&apos;s time zone, so the 07:00 emails arrive at 07:00 where you are),
          and anonymous page-view statistics from Vercel Web Analytics, which uses no cookies and doesn&apos;t identify you.
        </li>
        <li>
          <b>Your network address:</b> to stop one visitor from using up the free AI and database allowance, requests are counted per IP address (for
          IPv6, only its network prefix). The counts expire within a day.
        </li>
        <li>
          <b>Problem reports:</b> if you use &quot;Report a problem&quot; on a story, we keep the story, what you said was wrong, your note and your
          language for 30 days. Reports aren&apos;t linked to your account; don&apos;t put personal details in the note.
        </li>
        <li>
          <b>In your browser only:</b> theme, language, which headlines you&apos;ve read and saved, which stories you&apos;ve seen (for the New
          and Updated marks), your text size, high contrast and whether single keys work as shortcuts, your own up, flat or down picks, which money words you opened or missed (so the quick check can
          bring them back), and the last World, US and Vietnam briefings, glossary pages, day pages and the search page (without your words) so they open offline, which
          lessons you finished, whether you closed the &quot;New to investing?&quot; line, whether you read in Calm, Quick or Full, whether the app saves data, your home market, that somebody is signed in here (so the next visit opens on the right section), the stories you saved (their text and
          links, at most 50), the stories you follow while you are signed out, your listening speed, and how you left the page (the section, the chart range, which side panels are folded, the last chat). These stay on your device.
        </li>
        <li>
          <b>What you send to others:</b> a link carries the story and the language of its text, nothing about you. The small frame that a blog
          or a school page can show has no script and sets no cookie.
        </li>
        <li>
          <b>Search:</b> what you type is sent to our server to be compared, and is not stored or logged with anything about you. A company&apos;s
          name also goes to the stock searches of Yahoo and Nasdaq, without who asked; their answer to a name may stay in our server&apos;s memory for a
          few hours. The address of a search keeps your words after a &quot;#&quot;, a part that browsers do not send. A link that somebody
          wrote as &quot;/search?q=&quot; does carry the words to our server when you open it.
        </li>
        <li>
          <b>&quot;Is this a scam?&quot;:</b> your answers are not sent or stored. They are gone when you close the page.
        </li>
        <li>
          <b>Listen:</b> texts are read by your browser&apos;s own voices. Some browsers use an online voice for this and send the text (a lesson, a
          word, a story or the day) to their maker.
        </li>
      </ul>

      <h2>Who processes it</h2>
      <ul>
        <li><b>Vercel</b> hosts the app. <b>Upstash</b> stores account data (interests, settings, holdings, alert settings and alerts waiting for the daily email, Ask AI conversations).</li>
        <li>
          <b>AI providers</b> (Groq, Google Gemini, and Anthropic when enabled) receive public headlines, market data, and your followed tickers to write
          briefings, and the text being translated. &quot;Simpler words&quot; sends only the story card, nothing about you. For Ask AI they also receive your question and, if you added holdings, position weights and gain percentages. Share counts and
          money amounts are never sent.
        </li>
        <li><b>Email providers</b> (Resend or an SMTP service) receive your alert email address and the alert text, only if you turn alerts on.</li>
        <li><b>Google</b> handles sign-in.</li>
      </ul>

      <h2>Cookies</h2>
      <p>One sign-in cookie keeps you logged in for up to 90 days. It is removed when you sign out. There are no advertising or tracking cookies.</p>

      <h2>Keeping and deleting data</h2>
      <p>
        Your data is kept while your account is in use. To delete your account and everything stored for it, email {contact()} from the address you
        signed in with, and it will be deleted within 30 days. You can also remove your holdings and alert email yourself at any time in Settings.
        Briefings are shared between people who follow the same interests and contain no personal data.
      </p>

      <h2>Children</h2>
      <p>InvestHepi is not meant for anyone under 18.</p>

      <h2>Changes and contact</h2>
      <p>If this policy changes, the date above changes with it. Questions: {contact()}.</p>

      <hr />
      <h2 lang="vi">Tóm tắt bằng tiếng Việt</h2>
      <p lang="vi">
        InvestHepi chỉ lưu email và tên từ tài khoản Google của bạn, cùng những gì bạn nhập (danh mục theo dõi, cài đặt, danh mục đầu tư nếu có, email
        nhận cảnh báo, các cuộc trò chuyện với AI, tối đa 30). Báo lỗi bạn gửi trên một câu chuyện (lỗi gì, ghi chú, ngôn ngữ) được giữ 30 ngày và không gắn với tài khoản. Câu trả lời của bạn ở trang “Đây có phải lừa đảo không?” không được gửi đi hay lưu lại. Dữ liệu được lưu trên Vercel và Upstash. Tin tức công khai, mã cổ phiếu bạn theo dõi và tỷ trọng danh mục (không
        bao giờ là số tiền hay số lượng cổ phiếu) được gửi tới nhà cung cấp AI để tạo bản tin. Chúng tôi không bán dữ liệu và không chạy quảng cáo. Muốn
        xóa tài khoản, hãy gửi email tới {contact()} từ địa chỉ bạn dùng để đăng nhập; dữ liệu sẽ được xóa trong vòng 30 ngày.
      </p>
    </LegalPage>
  );
}

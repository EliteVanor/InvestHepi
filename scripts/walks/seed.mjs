/**
 * Stand-in story cards for the walks and other browser checks (made up, not news). Start the app once with its own
 * STORE_DIR so the store has a digest per section, then: node scripts/walks/seed.mjs <STORE_DIR> [1|2]
 * (2 = an update later the same day: one card changed, one new). Never point it at a store people use.
 * Before every full run: seed first, then start the server. Some lists are read once in 5 minutes (corrections, threads), and the
 * walks themselves write a report and a correction, so a second run on old data fails without a fault in the app.
 */
import fs from 'node:fs';
const D=process.argv[2]; const ver=process.argv[3]||'1';
// The walks send reports, and an address may send five a day.
for(const f of fs.readdirSync(D))if(/^(rl_ip_report_|reports_)/.test(f))fs.rmSync(`${D}/${f}`);
const rd=k=>JSON.parse(fs.readFileSync(`${D}/${k}.json`)); const wr=(k,v)=>fs.writeFileSync(`${D}/${k}.json`,JSON.stringify(v));
const PE=fs.readFileSync(new URL('../../src/lib/stories/past-events.ts',import.meta.url),'utf8');const PAST=PE.match(/"?id"?: ?"([^"]+)"/)[1];
const raw=rd('digest_world_en'); const env=raw.v!==undefined&&!raw.section?'v':null; const un=x=>env?x[env]:x; const re=(o,x)=>env?{...o,[env]:x}:x;
const now=Date.now(); const iso=m=>new Date(now-m*60000).toISOString();
const EN=[
 ['oil','Oil jumps after OPEC+ agrees a surprise output cut','OPEC+ agreed to cut output from January, more than traders expected. Crude rose within minutes of the statement.','Fuel and shipping cost more when oil stays high, and that feeds into the price of food and travel within a few months.',[['CL=F','up',3.9,'Less supply with the same demand lifts the price of crude.'],['^GSPC','down',-0.4,'Higher energy costs squeeze company profits.']],['OPEC+','supply shock']],
 ['fed','Fed officials split on a January rate cut','Minutes showed officials divided over cutting rates again next month. Several want to see one more inflation report first.','Borrowers wait longer for cheaper loans, and savers keep earning more on deposits.',[['^TNX','up',0.8,'Fewer expected cuts push bond yields higher.']],['bond yield','rate cut']],
 ['chips','US weighs new export controls on AI chips','Washington is drafting rules that would limit sales of advanced chips to more countries.','Chipmakers could lose a large group of buyers, and AI projects abroad may slow down.',[['^NDX','down',-1.1,'Chip companies carry a large weight in the index.']],['export control']],
 ['japan','Japan raises wages at the fastest pace in decades','Large firms agreed to the biggest pay rise in more than thirty years, unions said.','Higher pay lets households spend more, and gives the central bank a reason to raise rates.',[['^N225','up',0.6,'Household spending supports company sales at home.']],['wage-price spiral']],
 ['whale','Scientists record a new blue whale song in the Indian Ocean','Researchers found a song that does not match any known group of blue whales.','A hidden population could change how shipping lanes are planned to protect whales.',[],[]],
];
const VI=[
 ['oil','Giá dầu tăng mạnh sau khi OPEC+ bất ngờ đồng ý cắt giảm sản lượng','OPEC+ đồng ý cắt giảm sản lượng từ tháng 1, nhiều hơn dự đoán của giới giao dịch. Giá dầu tăng ngay trong vài phút sau thông báo.','Khi giá dầu ở mức cao, chi phí xăng dầu và vận chuyển tăng, kéo theo giá thực phẩm và đi lại sau vài tháng.'],
 ['fed','Quan chức Fed chia rẽ về việc giảm lãi suất trong tháng 1','Biên bản họp cho thấy các quan chức chưa thống nhất về việc giảm lãi suất tháng tới. Một số người muốn chờ thêm một báo cáo lạm phát.','Người vay phải chờ lâu hơn để có lãi suất thấp, còn người gửi tiết kiệm vẫn được lãi cao.'],
 ['chips','Mỹ cân nhắc siết xuất khẩu chip AI','Washington đang soạn quy định hạn chế bán chip tiên tiến sang nhiều nước hơn.','Các hãng chip có thể mất một nhóm khách hàng lớn, và nhiều dự án AI ở nước ngoài có thể chậm lại.'],
 ['japan','Lương ở Nhật tăng nhanh nhất trong nhiều thập kỷ','Các công ty lớn đồng ý mức tăng lương cao nhất trong hơn ba mươi năm, theo các công đoàn.','Lương cao hơn giúp các gia đình chi tiêu nhiều hơn và tạo lý do để ngân hàng trung ương tăng lãi suất.'],
 ['whale','Phát hiện tiếng hát mới của cá voi xanh ở Ấn Độ Dương','Các nhà khoa học ghi lại một bài hát không giống nhóm cá voi xanh nào đã biết.','Một quần thể chưa ai biết có thể làm thay đổi cách vạch tuyến tàu biển để bảo vệ cá voi.'],
];
// Vietnam only: a story about one company, the way to its page (V_39).
const PNJ={en:['pnj','PNJ sells less gold as buyers wait','PNJ said it sold less gold jewelry in November than a year earlier. The company blamed high gold prices.','Shops that sell gold earn less when buyers wait for prices to fall.'],vi:['pnj','PNJ bán ít vàng hơn vì người mua chờ giá','PNJ cho biết doanh số trang sức vàng tháng 11 thấp hơn cùng kỳ. Công ty nói nguyên nhân là giá vàng cao.','Cửa hàng vàng thu ít hơn khi người mua chờ giá giảm.']};
const PNJ_MOVE=[['PNJ.VN','down',-1.2,'Lower sales mean lower profit.']];
const outs=['Reuters','AP','BBC','CNBC','NPR','VnExpress'];
const cards=(sec,lang)=>(sec==='vn'?[...EN,[...PNJ.en,PNJ_MOVE,[]]]:EN).map((e,i)=>{const v=e[0]==='pnj'?PNJ[lang]:lang==='vi'?VI[i]:e; const upd=ver==='2'&&e[0]==='fed'; const nw=ver==='2'&&e[0]==='japan';
 return {id:(nw?'japan2':e[0]),scope:sec,kind:e[0]==='whale'?'interesting':'important',lang,explainedAt:ver==='2'&&(upd||nw)?iso(20):iso(400),outletsAtExplain:3,title:v[1],outlets:outs.slice(0,2+i%4),what:v[2],why:v[3],
 markets:e[4].map(([symbol,direction,changePct,text])=>({symbol,direction,changePct,text})),world:lang==='vi'?'Người dân ở nhiều nước có thể thấy giá cả thay đổi.':'People in many countries may notice prices change.',past:i===2?{id:PAST,different:lang==='vi'?'Lần này quy định rộng hơn.':'This time the rules are wider.'}:null,watch:lang==='vi'?'Cuộc họp tiếp theo.':'The next meeting.',concepts:e[5],memberIds:[],importance:5-i>0?5-i:1,
 ...(i===1?{earlier:[...(upd?[{at:iso(400),what:'Minutes due today should show how divided officials are.'}]:[]),{at:iso(700),what:lang==='vi'?'Trước đó, thị trường cho rằng Fed gần như chắc chắn sẽ giảm lãi suất.':'Earlier, markets saw a cut as almost certain.'}]}:{})}});

const big={en:['Oil and rates set the tone: a surprise OPEC+ cut and a divided Fed.','Chip rules under discussion weigh on technology shares.','Japan’s pay rise is the bright spot for household spending.'],vi:['Dầu và lãi suất dẫn dắt thị trường: OPEC+ bất ngờ cắt giảm, còn Fed chia rẽ.','Quy định mới về chip đang được bàn thảo gây áp lực lên cổ phiếu công nghệ.','Lương tăng ở Nhật là điểm sáng cho chi tiêu gia đình.']};
for(const sec of ['world','us','vn']){const o=rd(`digest_${sec}_en`);const d=un(o);const lang=sec==='vn'?'vi':'en';
 d.generatedAt=iso(ver==='2'?20:400);d.provider='gemini:gemini-3.5-flash-lite';d.language=lang;d.stories=cards(sec,lang);d.bigPicture=big[lang];d.analysis.headline=big[lang][0];d.analysis.summary=big[lang].slice(1);d.analysis.events=[];delete d.providerNote;
 wr(`digest_${sec}_en`,re(o,d));
 const other=lang==='vi'?'en':'vi';const t=structuredClone(d);t.language=other;t.stories=cards(sec,other).map(c=>({...c,explainedAt:d.stories.find(x=>x.id===c.id).explainedAt,lang:other}));t.bigPicture=big[other];t.analysis.headline=big[other][0];t.analysis.summary=big[other].slice(1);t.translatedFrom=lang;
 wr(`tr_digest_${sec}_en_${other}`,re(o,t));}
for(const [slug,term,plain,vt,vp] of [['opec','OPEC+','OPEC+ is a group of oil-producing countries that agree how much oil to pump. When OPEC+ pumps less, prices tend to rise.','OPEC+','OPEC+ là nhóm các nước sản xuất dầu cùng thống nhất lượng dầu khai thác. Khi nhóm này khai thác ít hơn, giá thường tăng.'],['supply-shock','supply shock','A sudden change in how much of something is available. A supply shock can raise prices quickly.','cú sốc nguồn cung','Lượng hàng có sẵn thay đổi đột ngột. Giá có thể tăng nhanh.'],['bond-yield','bond yield','What a bond pays you each year, as a share of its price. When the price falls, the bond yield rises.','lợi suất trái phiếu','Số tiền trái phiếu trả mỗi năm so với giá của nó. Khi giá giảm, lợi suất trái phiếu tăng.'],['rate-cut','rate cut','A central bank lowers its key interest rate, so loans get cheaper.','giảm lãi suất','Ngân hàng trung ương hạ lãi suất chính, nên vay tiền rẻ hơn.'],['export-control','export control','A rule that limits what can be sold to other countries.','kiểm soát xuất khẩu','Quy định giới hạn hàng được bán ra nước ngoài.']]){
 wr(`concept_${slug}`,re(raw,{slug,term,plain,example:'Example.',lang:'en',writtenAt:iso(9)}));wr(`concept_${slug}_vi`,re(raw,{slug,term:vt,plain:vp,lang:'vi',writtenAt:iso(9)}));}
// V_44: what each section said on the last eight days (said.ts), in the section's language, Vietnamese and Korean. The oil story goes on for a day.
const KO={oil:['OPEC+가 깜짝 감산에 합의하자 유가 급등','OPEC+가 1월부터 예상보다 많이 생산을 줄이기로 했습니다. 발표 직후 유가가 올랐습니다.'],fed:['연준 위원들, 1월 금리 인하를 두고 의견 갈려','회의록에 따르면 다음 달 금리를 또 내릴지 의견이 갈렸습니다.'],chips:['미국, AI 칩 수출 규제 강화 검토','미국 정부가 첨단 칩 판매를 더 많은 나라로 제한하는 규칙을 만들고 있습니다.'],japan:['일본 임금, 수십 년 만에 가장 빠르게 상승','대기업들이 30여 년 만에 가장 큰 임금 인상에 합의했다고 노조가 밝혔습니다.'],whale:['인도양에서 새로운 대왕고래 노래 발견','연구진이 알려진 어떤 대왕고래 무리와도 다른 노래를 발견했습니다.'],pnj:['구매자들이 기다리면서 PNJ의 금 판매 감소','PNJ는 11월 금 장신구 판매가 1년 전보다 줄었다고 밝혔습니다.']};
const ZONE={world:'UTC',us:'America/New_York',vn:'Asia/Ho_Chi_Minh'};
if(ver==='1')for(const sec of ['world','us','vn'])for(let back=0;back<8;back++){const at=new Date(now-back*864e5);const date=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE[sec]}).format(at);
 const own=sec==='vn'?'vi':'en';
 for(const lang of new Set([own,'vi','ko'])){const list=cards(sec,lang==='ko'?'en':lang).filter((c,i)=>c.id==='oil'||c.id==='pnj'||(i+back)%2===0);
  const say=c=>{const k=lang==='ko'?KO[c.id]:[c.title,c.what];return {id:c.id==='oil'?`oil${Math.floor(back/2)}`:`${c.id}${back}`,title:k[0],what:c.id==='oil'&&back%2===0?(lang==='ko'?'하루 뒤 유가는 오른 값을 거의 지켰습니다.':lang==='vi'?'Một ngày sau, giá dầu giữ được gần hết mức tăng.':'A day later oil kept most of its gain.'):k[1],why:lang==='ko'?undefined:c.why,outlets:c.outlets,symbols:c.markets.map(m=>m.symbol),at:at.toISOString()}};
  wr(`said_${sec}_${date}${lang===own?'':`_${lang}`}`,re(raw,{lang,at:at.toISOString(),big:lang==='ko'?undefined:big[lang],headline:lang==='ko'?undefined:big[lang][0],stories:list.map(say)}));}}
// V_47: stories over days. The oil story began nine days ago and has five steps; its older cards are deleted. PNJ has three in Vietnam.
const sgn=t=>({lang:'en',n:[],w:t.toLowerCase().split(' ').slice(0,6)});
const PAST_OIL=[[9,'oil-a','OPEC+ ministers call an early meeting on output','OPEC+ ministers called a meeting two weeks earlier than planned.','Whether all members accept a cut.'],[7,'oil-b','Two OPEC+ members say they want a cut','Two members said that they want to pump less from January.','The size of the cut.'],[6,'oil-c','Saudi Arabia backs an output cut','Saudi Arabia said that it backs a cut for three months.','What Russia says.'],[5,'oil-d','Russia joins the talks on a cut','Russia said that it takes part in the talks.','The meeting on Thursday.'],[1,'oil-e','OPEC+ meeting runs into a second day','Ministers did not agree on the first day and meet again.','A statement in the afternoon.']];
const PAST_PNJ=[[12,'pnj-a','PNJ mở thêm 12 cửa hàng trước Tết','PNJ mở thêm 12 cửa hàng ở miền Trung.','Doanh số tháng 11.'],[4,'pnj-b','PNJ công bố doanh số tháng 11','PNJ cho biết doanh số tháng 11 giảm so với tháng trước.','Giá vàng tuần tới.']];
const stepOf=([d,id,title,line,watch],sym)=>({id,at:new Date(now-d*864e5).toISOString(),title,line,watch,sym,sign:sgn(title)});
for(const sec of ['world','us','vn']){const o=rd(`digest_${sec}_en`),d=un(o),own=sec==='vn'?'vi':'en';const threads=[];
 for(const [id,past,sym] of [['oil',PAST_OIL,['CL=F']],...(sec==='vn'?[['pnj',PAST_PNJ,['PNJ.VN']]]:[])]){const c=d.stories.find(x=>x.id===id);const steps=past.map(p=>stepOf(p,sym));
  const mark={id:steps[0].id,n:steps.length,since:steps[0].at};
  for(const k of [`digest_${sec}_en`,`tr_digest_${sec}_en_${own==='vi'?'en':'vi'}`]){const oo=rd(k),dd=un(oo);dd.stories=dd.stories.map(x=>x.id===id?{...x,thread:mark}:x);wr(k,re(oo,dd));}
  threads.push({id:steps[0].id,steps:[...steps,{id,at:c.explainedAt,title:c.title,line:c.what.split('. ')[0]+'.',watch:c.watch,sym,sign:sgn(c.title)}]});}
 wr(`threads_${sec}`,re(raw,{at:iso(400),lang:own,threads}));}
// V_48: the oil card has sources after its sentences, two reports with different figures and a number that changed; the owner corrected the chips card. The other cards are as before.
const REF=n=>({id:`r${n}`,source:['Reuters','AP','BBC'][n-1],link:`https://example.com/oil-${n}`});
const fixed=[];
for(const sec of ['world','us','vn']){const own=sec==='vn'?'vi':'en';
 for(const [k,lang] of [[`digest_${sec}_en`,own],[`tr_digest_${sec}_en_${own==='vi'?'en':'vi'}`,own==='vi'?'en':'vi']]){const o=rd(k),d=un(o);
  d.stories=d.stories.map(c=>c.id!=='oil'?c:{...c,cites:{refs:[REF(1),REF(2)],what:[[0],[0,1]],why:[[]]},
   differ:[{source:'BBC',link:'https://example.com/oil-3',at:iso(420),words:'cut of 1.5 million barrels',lang:'en'},{source:'AP',link:'https://example.com/oil-2',at:iso(500),words:'cut of 1.2 million barrels',lang:'en'}],
   fixes:[{at:iso(400),by:'code',was:lang==='vi'?'cắt 1,2 triệu thùng':'cut 1.2 million barrels',now:lang==='vi'?'cắt 1,5 triệu thùng':'cut 1.5 million barrels'}]});
  wr(k,re(o,d));if(lang===own){const c=d.stories.find(x=>x.id==='oil');fixed.push({...c.fixes[0],section:sec,id:'oil',title:c.title,lang:own});}}}
fixed.push({at:iso(60),by:'person',section:'world',id:'chips',title:EN[2][1],text:'The first version said that the rules were already in force. They are a draft.',lang:'en'});
wr('corrections',re(raw,fixed.sort((a,b)=>b.at.localeCompare(a.at))));
console.log('seeded v'+ver,'wrapped:',env);
// V_49: the opening lines of the last finished week, written by nobody's AI. English and Vietnamese only, so the others show how a missing translation looks.
if(ver==='1'){const day=new Date(now).getUTCDay();const sat=day===6?0:day+1;const mon=new Date(now-(sat+5)*864e5).toISOString().slice(0,10);const L={en:['Oil set the tone: OPEC+ talked for days about pumping less.','Fed officials did not agree on a rate cut in January.','It is still open which countries will accept the output cut.'],vi:['Dầu dẫn dắt thị trường: OPEC+ bàn nhiều ngày về việc khai thác ít hơn.','Các quan chức Fed chưa thống nhất về việc giảm lãi suất trong tháng 1.','Vẫn chưa rõ những nước nào sẽ chấp nhận cắt giảm sản lượng.']};
 wr(`week_${mon}`,re(raw,{monday:mon,at:iso(400),sections:Object.fromEntries(['world','us','vn'].map(s=>[s,{lang:s==='vn'?'vi':'en',by:L}])),tried:{}}));}

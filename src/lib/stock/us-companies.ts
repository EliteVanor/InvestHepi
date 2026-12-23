/**
 * V_39: large companies whose shares trade in the US, made from the SEC's public records (data.sec.gov, read on Dec 23 2026): the
 * largest filers by the value of their public shares, and well-known foreign ones. ticker|SEC number|name|line of business|exchange.
 * Names are shortened, and the line of business follows the SIC code each company reports, corrected by hand where that code is
 * dated (Alibaba files as "business services"). Server only: with Yahoo and Nasdaq refusing cloud servers, this list is also how
 * search finds them.
 */
import { INDUSTRIES, type Industry } from "./industries";

export interface UsCompany {
  symbol: string;
  cik?: number;
  name: string;
  industry: Industry;
  floor?: string;
}

const LIST = `
AAPL|320193|Apple|devices|Nasdaq
ABBV|1551152|AbbVie|drugs|NYSE
ABNB|1559720|Airbnb|online|Nasdaq
ABT|1800|Abbott|drugs|NYSE
ACGL|947484|Arch Capital|insurance|Nasdaq
ACM|868857|AECOM|industrial|NYSE
ACN|1467373|Accenture|software|NYSE
ADBE|796343|Adobe|software|Nasdaq
ADI|6281|Analog Devices|chips|Nasdaq
ADM|7084|Archer-Daniels-Midland|food|NYSE
ADP|8670|Automatic Data Processing|software|Nasdaq
ADSK|769397|Autodesk|software|Nasdaq
AEE|1002910|Ameren|utilities|NYSE
AEP|4904|American Electric Power|utilities|Nasdaq
AFG|1042046|American Financial|insurance|NYSE
AFL|4977|Aflac|insurance|NYSE
AFRM|1820953|Affirm|finance|Nasdaq
AGNC|1423689|AGNC Investment|finance|Nasdaq
AIG|5272|AIG|insurance|NYSE
AIT|109563|Applied Industrial Technologies|industrial|NYSE
AIZ|1267238|Assurant|insurance|NYSE
AJG|354190|Arthur J. Gallagher|insurance|NYSE
AKAM|1086222|Akamai Technologies|software|Nasdaq
ALAB|1736297|Astera Labs|chips|Nasdaq
ALGN|1097149|Align Technology|medical|Nasdaq
ALLE|1579241|Allegion|industrial|NYSE
ALLY|40729|Ally Financial|banks|NYSE
ALL|899051|Allstate|insurance|NYSE
ALNY|1178670|Alnylam Pharmaceuticals|drugs|Nasdaq
ALSN|1411207|Allison Transmission|cars|NYSE
ALV|1034670|Autoliv|cars|NYSE
AMAT|6951|Applied Materials|chips|Nasdaq
AMCR|1748790|Amcor|industrial|NYSE
AME|1037868|AMETEK|industrial|NYSE
AMGN|318154|Amgen|drugs|Nasdaq
AMH|1562401|American Homes 4 Rent|realestate|NYSE
AMP|820027|Ameriprise Financial|finance|NYSE
AMRZ|2035989|Amrize|building|NYSE
AMT|1053507|American Tower|realestate|NYSE
AMZN|1018724|Amazon|online|Nasdaq
ANET|1596532|Arista Networks|devices|NYSE
AON|315293|Aon|insurance|NYSE
APD|2969|Air Products & Chemicals|chemicals|NYSE
APG|1796209|APi Group|industrial|NYSE
APH|820313|Amphenol|devices|NYSE
APO|1858681|Apollo Global Management|finance|NYSE
APPF|1433195|AppFolio|software|Nasdaq
APP|1751008|AppLovin|software|Nasdaq
APTV|1521332|Aptiv|cars|NYSE
ARCC|1287750|Ares Capital|finance|Nasdaq
ARE|1035443|Alexandria Real Estate Equities|realestate|NYSE
ARMK|1584509|Aramark|restaurants|NYSE
ARM|1973239|Arm Holdings|chips|Nasdaq
AR|1433270|Antero Resources|oil|NYSE
ASML|937966|ASML|chips|Nasdaq
ASTS|1780312|AST SpaceMobile|telecom|Nasdaq
ATI|1018963|ATI|metals|NYSE
ATO|731802|Atmos Energy|utilities|NYSE
ATR|896622|AptarGroup|industrial|NYSE
AVAV|1368622|AeroVironment|aerospace|Nasdaq
AVGO|1730168|Broadcom|chips|Nasdaq
AVTR|1722482|Avantor|medical|NYSE
AVY|8818|Avery Dennison|industrial|NYSE
AWK|1410636|American Water Works|utilities|NYSE
AXON|1069183|Axon|industrial|Nasdaq
AXP|4962|American Express|finance|NYSE
AXS|1214816|Axis Capital|insurance|NYSE
AYI|1144215|Acuity|industrial|NYSE
AZN|901832|AstraZeneca|drugs|NYSE
AZO|866787|AutoZone|retail|NYSE
A|1090872|Agilent Technologies|medical|NYSE
BABA|1577552|Alibaba|online|NYSE
BAC|70858|Bank of America|banks|NYSE
BAH|1443646|Booz Allen Hamilton|software|NYSE
BALL|9389|Ball|industrial|NYSE
BAM|1937926|Brookfield Asset Management|finance|NYSE
BAX|10456|Baxter|medical|NYSE
BA|12927|Boeing|aerospace|NYSE
BBVA|842180|BBVA|banks|NYSE
BBY|764478|Best Buy|retail|NYSE
BDX|10795|Becton Dickinson|medical|NYSE
BF-A|14693|Brown-Forman|food|NYSE
BF-B|14693|Brown-Forman|food|NYSE
BG|1996862|Bunge|food|NYSE
BHP|811809|BHP|metals|NYSE
BIDU|1329099|Baidu|online|Nasdaq
BIIB|875045|Biogen|drugs|Nasdaq
BIRK|1977102|Birkenstock|household|NYSE
BJ|1531152|BJ's Wholesale Club|retail|NYSE
BKNG|1075531|Booking|travel|Nasdaq
BKR|1701605|Baker Hughes|oil|Nasdaq
BLDR|1316835|Builders FirstSource|building|NYSE
BLK|2012383|BlackRock|finance|NYSE
BMY|14272|Bristol Myers Squibb|drugs|NYSE
BNTX|1776985|BioNTech|drugs|Nasdaq
BNY|1390777|Bank of New York Mellon|banks|NYSE
BP|313807|BP|oil|NYSE
BRBR|1772016|BellRing Brands|food|NYSE
BRK-A|1067983|Berkshire Hathaway|insurance|NYSE
BRK-B|1067983|Berkshire Hathaway|insurance|NYSE
BROS|1866581|Dutch Bros|restaurants|NYSE
BRO|79282|Brown & Brown|insurance|NYSE
BRX|1581068|Brixmor Property|realestate|NYSE
BR|1383312|Broadridge Financial Solutions|finance|NYSE
BSX|885725|Boston Scientific|medical|NYSE
BURL|1579298|Burlington Stores|retail|NYSE
BWXT|1486957|BWX Technologies|industrial|NYSE
BXP|1037540|BXP|realestate|NYSE
BX|1393818|Blackstone|finance|NYSE
CACI|16058|CACI|software|NYSE
CAG|23217|Conagra Brands|food|NYSE
CAH|721371|Cardinal Health|health|NYSE
CARR|1783180|Carrier Global|industrial|NYSE
CASY|726958|Casey's|retail|Nasdaq
CAT|18230|Caterpillar|industrial|NYSE
CAVA|1639438|CAVA|restaurants|NYSE
CBOE|1374310|Cboe Global Markets|finance|Cboe
CBRE|1138118|CBRE|realestate|NYSE
CBSH|22356|Commerce Bancshares|banks|Nasdaq
CB|896159|Chubb|insurance|NYSE
CCI|1051470|Crown Castle|realestate|NYSE
CCK|1219601|Crown|industrial|NYSE
CCL|815097|Carnival|travel|NYSE
CDNS|813672|Cadence Design Systems|software|Nasdaq
CDW|1402057|CDW|tech|Nasdaq
CEG|1868275|Constellation Energy|utilities|Nasdaq
CELH|1341766|Celsius|food|Nasdaq
CFG|759944|Citizens Financial|banks|NYSE
CFR|39263|Cullen/Frost Bankers|banks|TXSE
CF|1324404|CF Industries|chemicals|NYSE
CG|1527166|Carlyle|finance|Nasdaq
CHD|313927|Church & Dwight|household|NYSE
CHRW|1043277|C. H. Robinson Worldwide|transport|Nasdaq
CHTR|1091667|Charter Communications|telecom|Nasdaq
CHWY|1766502|Chewy|retail|NYSE
CHYM|1795586|Chime Financial|finance|Nasdaq
CIEN|936395|Ciena|devices|NYSE
CINF|20286|Cincinnati Financial|insurance|Nasdaq
CI|1739940|Cigna|health|NYSE
CLH|822818|Clean Harbors|industrial|NYSE
CLS|1030894|Celestica|devices|NYSE
CL|21665|Colgate-Palmolive|household|NYSE
CMCSA|1166691|Comcast|telecom|Nasdaq
CMC|22444|Commercial Metals|metals|NYSE
CME|1156375|CME|finance|Nasdaq
CMG|1058090|Chipotle|restaurants|NYSE
CMI|26172|Cummins|industrial|NYSE
CMS|811156|CMS Energy|utilities|NYSE
CNC|1071739|Centene|health|NYSE
CNH|1567094|CNH Industrial|industrial|NYSE
CNM|1856525|Core & Main|industrial|NYSE
CNP|1130310|CenterPoint Energy|utilities|NYSE
COF|927628|Capital One|banks|NYSE
COHR|820318|Coherent|chips|NYSE
COIN|1679788|Coinbase|finance|Nasdaq
COO|711404|Cooper Companies|medical|Nasdaq
COP|1163165|ConocoPhillips|oil|NYSE
COR|1140859|Cencora|health|NYSE
COST|909832|Costco Wholesale|retail|Nasdaq
CPAY|1175454|Corpay|finance|NYSE
CPNG|1834584|Coupang|retail|NYSE
CPRT|900075|Copart|industrial|Nasdaq
CPT|906345|Camden Property|realestate|NYSE
CP|16875|Canadian Pacific Kansas City|transport|NYSE
CRBG|1889539|Corebridge Financial|insurance|NYSE
CRCL|1876042|Circle Internet|finance|NYSE
CRDO|1807794|Credo Technology|chips|Nasdaq
CRH|849395|CRH|building|NYSE
CRM|1108524|Salesforce|software|NYSE
CRS|17843|Carpenter Technology|metals|NYSE
CRTO|1576427|Criteo|industrial|Nasdaq
CRWD|1535527|CrowdStrike|software|Nasdaq
CRWV|1769628|CoreWeave|software|Nasdaq
CR|1944013|Crane|industrial|NYSE
CSCO|858877|Cisco|devices|Nasdaq
CSGP|1057352|CoStar|online|Nasdaq
CSL|790051|Carlisle|building|NYSE
CSX|277948|CSX|transport|Nasdaq
CTAS|723254|Cintas|industrial|Nasdaq
CTSH|1058290|Cognizant Technology Solutions|software|Nasdaq
CTVA|1755672|Corteva|chemicals|NYSE
CUBE|1298675|CubeSmart|realestate|NYSE
CVLT|1169561|Commvault Systems|software|Nasdaq
CVNA|1690820|Carvana|retail|NYSE
CVS|64803|CVS Health|health|NYSE
CVX|93410|Chevron|oil|NYSE
CW|26324|Curtiss-Wright|industrial|NYSE
C|831001|Citigroup|banks|NYSE
DAL|27904|Delta Air Lines|travel|NYSE
DASH|1792789|DoorDash|online|Nasdaq
DB|1159508|Deutsche Bank|banks|NYSE
DCI|29644|Donaldson|industrial|NYSE
DDOG|1561550|Datadog|software|Nasdaq
DD|1666700|DuPont de Nemours|chemicals|NYSE
DECK|910521|Deckers Outdoor|household|NYSE
DELL|1571996|Dell Technologies|devices|NYSE
DEO|835403|Diageo|food|NYSE
DE|315189|John Deere|industrial|NYSE
DGX|1022079|Quest Diagnostics|health|NYSE
DG|29534|Dollar General|retail|NYSE
DHI|882184|D.R. Horton|building|NYSE
DHR|313616|Danaher|medical|NYSE
DINO|1915657|HF Sinclair|oil|NYSE
DIS|1744489|Disney|media|NYSE
DKNG|1883685|DraftKings|travel|Nasdaq
DKS|1089063|Dick's Sporting Goods|retail|NYSE
DLR|1297996|Digital Realty|realestate|NYSE
DOCS|1516513|Doximity|software|NYSE
DOCU|1261333|DocuSign|software|Nasdaq
DOC|765880|Healthpeak Properties|realestate|NYSE
DOV|29905|Dover|industrial|NYSE
DOW|1751788|Dow|chemicals|NYSE
DPZ|1286681|Domino's Pizza|restaurants|Nasdaq
DRI|940944|Darden Restaurants|restaurants|NYSE
DTE|936340|DTE Energy|utilities|NYSE
DTM|1842022|DT Midstream|oil|NYSE
DT|1773383|Dynatrace|software|NYSE
DUK|1326160|Duke Energy|utilities|NYSE
DUOL|1562088|Duolingo|software|Nasdaq
DVA|927066|DaVita|health|NYSE
DVN|1090012|Devon Energy|oil|NYSE
DXCM|1093557|DexCom|medical|Nasdaq
D|715957|Dominion Energy|utilities|NYSE
EBAY|1065088|eBay|online|Nasdaq
ECL|31462|Ecolab|chemicals|NYSE
ED|1047862|Con Edison|utilities|NYSE
EFX|33185|Equifax|finance|NYSE
EGP|49600|EastGroup Properties|realestate|NYSE
EG|1095073|Everest|insurance|NYSE
EHC|785161|Encompass Health|health|NYSE
EIX|827052|Edison International|utilities|NYSE
ELS|895417|Equity Lifestyle Properties|realestate|NYSE
ELV|1156039|Elevance Health|health|NYSE
EL|1001250|Estée Lauder|household|NYSE
EME|105634|EMCOR|industrial|NYSE
EMN|915389|Eastman Chemical|chemicals|NYSE
EMR|32604|Emerson Electric|industrial|NYSE
ENB|895728|Enbridge|oil|NYSE
ENTG|1101302|Entegris|chips|Nasdaq
EOG|821189|EOG Resources|oil|NYSE
EPAM|1352010|EPAM Systems|software|NYSE
EPD|1061219|Enterprise Products Partners|oil|NYSE
EQH|1333986|Equitable|insurance|NYSE
EQIX|1101239|Equinix|realestate|Nasdaq
EQT|33213|EQT|oil|NYSE
ERIE|922621|Erie Indemnity|insurance|Nasdaq
ESS|920522|Essex Property|realestate|NYSE
ESTC|1707753|Elastic|software|NYSE
ES|72741|Eversource Energy|utilities|NYSE
ETN|1551182|Eaton|industrial|NYSE
ETR|65984|Entergy|utilities|NYSE
ET|1276187|Energy Transfer|oil|TXSE
EVRG|1711269|Evergy|utilities|Nasdaq
EVR|1360901|Evercore|finance|NYSE
EWBC|1069157|East West Bancorp|banks|Nasdaq
EW|1099800|Edwards Lifesciences|medical|NYSE
EXC|1109357|Exelon|utilities|Nasdaq
EXEL|939767|Exelixis|drugs|Nasdaq
EXE|895126|Expand Energy|oil|Nasdaq
EXPD|746515|Expeditors International of Washington|transport|NYSE
EXPE|1324424|Expedia|travel|Nasdaq
EXP|918646|Eagle Materials|building|NYSE
EXR|1289490|Extra Space Storage|realestate|NYSE
FANG|1539838|Diamondback Energy|oil|Nasdaq
FAST|815556|Fastenal|industrial|Nasdaq
FCNCA|798941|First Citizens Bancshares|banks|Nasdaq
FCX|831259|Freeport-McMoRan|metals|NYSE
FDS|1013237|FactSet|software|NYSE
FDX|1048911|FedEx|transport|NYSE
FERG|2011641|Ferguson|industrial|NYSE
FER|1468522|Ferrovial|building|Nasdaq
FE|1031296|FirstEnergy|utilities|NYSE
FFIV|1048695|F5|devices|Nasdaq
FHN|36966|First Horizon|banks|NYSE
FICO|814547|Fair Isaac|software|NYSE
FISV|798354|Fiserv|finance|Nasdaq
FIS|1136893|FIS|finance|NYSE
FITB|35527|Fifth Third Bancorp|banks|NYSE
FIX|1035983|Comfort Systems USA|industrial|NYSE
FLEX|866374|Flex|devices|Nasdaq
FLR|1124198|Fluor|building|NYSE
FLUT|1635327|Flutter Entertainment|travel|NYSE
FMS|1333141|Fresenius Medical Care|health|NYSE
FND|1507079|Floor & Decor|building|NYSE
FNF|1331875|Fidelity National Financial|insurance|NYSE
FN|1408710|Fabrinet|devices|NYSE
FRT|34903|Federal Realty Investment|realestate|NYSE
FSLR|1274494|First Solar|industrial|Nasdaq
FTAI|1590364|FTAI Aviation|aerospace|Nasdaq
FTI|1681459|TechnipFMC|oil|NYSE
FTNT|1262039|Fortinet|devices|Nasdaq
FTV|1659166|Fortive|industrial|NYSE
FWONA|1560385|Formula One (Liberty Media)|media|Nasdaq
FWONK|1560385|Formula One (Liberty Media)|media|Nasdaq
F|37996|Ford|cars|NYSE
GDDY|1609711|GoDaddy|online|NYSE
GD|40533|General Dynamics|aerospace|NYSE
GEHC|1932393|GE HealthCare Technologies|medical|Nasdaq
GEN|849399|Gen Digital|software|Nasdaq
GEV|1996810|GE Vernova|industrial|NYSE
GE|40545|GE Aerospace|aerospace|NYSE
GILD|882095|Gilead Sciences|drugs|Nasdaq
GIS|40704|General Mills|food|NYSE
GLPI|1575965|Gaming & Leisure Properties|realestate|Nasdaq
GLW|24741|Corning|devices|NYSE
GL|320335|Globe Life|insurance|NYSE
GME|1326380|GameStop|retail|NYSE
GM|1467858|General Motors|cars|Nasdaq
GNRC|1474735|Generac|industrial|NYSE
GOOGL|1652044|Alphabet (Google)|online|Nasdaq
GOOG|1652044|Alphabet (Google)|online|Nasdaq
GPC|40987|Genuine Parts|cars|NYSE
GPN|1123360|Global Payments|finance|NYSE
GRAB|1855612|Grab|online|Nasdaq
GRFS|1438569|Grifols|drugs|Nasdaq
GRMN|1121788|Garmin|devices|NYSE
GSK|1131399|GSK|drugs|NYSE
GS|886982|Goldman Sachs|finance|NYSE
GWW|277135|W.W. Grainger|industrial|NYSE
G|1398659|Genpact|software|NYSE
HAL|45012|Halliburton|oil|NYSE
HAS|46080|Hasbro|household|Nasdaq
HBAN|49196|Huntington Bancshares|banks|Nasdaq
HCA|860730|HCA Healthcare|health|NYSE
HDB|1144967|HDFC Bank|banks|NYSE
HD|354950|Home Depot|retail|NYSE
HEI-A|46619|HEICO|aerospace|NYSE
HEI|46619|HEICO|aerospace|NYSE
HIG|874766|Hartford Insurance|insurance|NYSE
HII|1501585|Huntington Ingalls Industries|aerospace|NYSE
HIMS|1773751|Hims & Hers Health|health|NYSE
HLI|1302215|Houlihan Lokey|finance|NYSE
HLT|1585689|Hilton Worldwide|travel|Nasdaq
HMC|715153|Honda|cars|NYSE
HON|773840|Honeywell|industrial|Nasdaq
HOOD|1783879|Robinhood|finance|Nasdaq
HPE|1645590|Hewlett Packard Enterprise|devices|NYSE
HPQ|47217|HP|devices|NYSE
HRL|48465|Hormel Foods|food|NYSE
HSBC|1089113|HSBC|banks|NYSE
HSIC|1000228|Henry Schein|health|Nasdaq
HST|1070750|Host Hotels & Resorts|realestate|Nasdaq
HSY|47111|Hershey|food|NYSE
HUBB|48898|Hubbell|industrial|NYSE
HUBS|1404655|HubSpot|software|NYSE
HUM|49071|Humana|health|NYSE
HWM|4281|Howmet Aerospace|metals|NYSE
IBKR|1381197|Interactive Brokers|finance|Nasdaq
IBM|51143|IBM|software|NYSE
IBN|1103838|ICICI Bank|banks|NYSE
ICE|1571949|Intercontinental Exchange|finance|NYSE
IDXX|874716|IDEXX|medical|Nasdaq
IEX|832101|IDEX|industrial|NYSE
IFF|51253|International Flavors & Fragrances|chemicals|NYSE
ILMN|1110803|Illumina|medical|Nasdaq
INCY|879169|Incyte|drugs|Nasdaq
INFY|1067491|Infosys|software|NYSE
INGR|1046257|Ingredion|food|NYSE
INSM|1104506|Insmed|drugs|Nasdaq
INTC|50863|Intel|chips|Nasdaq
INTU|896878|Intuit|software|Nasdaq
INVH|1687229|Invitation Homes|realestate|NYSE
IONQ|1824920|IonQ|software|NYSE
IOT|1642896|Samsara|software|NYSE
IP|51434|International Paper|industrial|NYSE
IQV|1478242|IQVIA|health|NYSE
IRM|1020569|Iron Mountain|realestate|NYSE
IR|1699150|Ingersoll Rand|industrial|NYSE
ISRG|1035267|Intuitive Surgical|medical|Nasdaq
ITT|216228|ITT|industrial|NYSE
ITW|49826|Illinois Tool Works|industrial|NYSE
IT|749251|Gartner|software|NYSE
JBHT|728535|J.B. Hunt|transport|Nasdaq
JBL|898293|Jabil|devices|NYSE
JCI|833444|Johnson Controls|industrial|NYSE
JD|1549802|JD.com|online|Nasdaq
JEF|96223|Jefferies Financial|finance|NYSE
JHX|1159152|James Hardie Industries|building|NYSE
JKHY|779152|Jack Henry & Associates|software|Nasdaq
JLL|1037976|Jones Lang LaSalle|realestate|NYSE
JNJ|200406|Johnson & Johnson|drugs|NYSE
JPM|19617|JPMorgan Chase|banks|NYSE
J|52988|Jacobs Solutions|building|NYSE
KB|1445930|KB Financial|banks|NYSE
KDP|1418135|Keurig Dr Pepper|food|Nasdaq
KEP|887225|Korea Electric Power|utilities|NYSE
KEYS|1601046|Keysight Technologies|industrial|NYSE
KEY|91576|KeyCorp|banks|NYSE
KHC|1637459|Kraft Heinz|food|NYSE
KIM|879101|Kimco Realty|realestate|NYSE
KKR|1404912|KKR|finance|NYSE
KLAC|319201|KLA|chips|Nasdaq
KMB|55785|Kimberly Clark|household|Nasdaq
KMI|1506307|Kinder Morgan|oil|NYSE
KMX|1170010|CarMax|retail|NYSE
KNSL|1669162|Kinsale Capital|insurance|NYSE
KO|21344|Coca-Cola|food|NYSE
KR|56873|Kroger|food|NYSE
KT|892450|KT|telecom|NYSE
KVUE|1944048|Kenvue|household|NYSE
LAD|1023128|Lithia Motors|retail|NYSE
LAMR|1090425|Lamar Advertising|industrial|Nasdaq
LDOS|1336920|Leidos|software|NYSE
LECO|59527|Lincoln Electric|industrial|Nasdaq
LEN-B|920760|Lennar|building|NYSE
LEN|920760|Lennar|building|NYSE
LHX|202058|L3Harris|aerospace|NYSE
LH|920148|Labcorp|health|NYSE
LII|1069202|Lennox|industrial|NYSE
LIN|1707925|Linde|chemicals|Nasdaq
LITE|1633978|Lumentum|devices|Nasdaq
LI|1791706|Li Auto|cars|Nasdaq
LKQ|1065696|LKQ|cars|Nasdaq
LLY|59478|Eli Lilly|drugs|NYSE
LMT|936468|Lockheed Martin|aerospace|NYSE
LNG|3570|Cheniere Energy|oil|NYSE
LNT|352541|Alliant Energy|utilities|Nasdaq
LOAR|2000178|Loar|aerospace|NYSE
LOGI|1032975|Logitech|devices|Nasdaq
LOW|60667|Lowe's|retail|NYSE
LPLA|1397911|LPL Financial|finance|Nasdaq
LPL|1290109|LG Display|devices|NYSE
LRCX|707549|Lam Research|chips|Nasdaq
LULU|1397187|Lululemon|household|Nasdaq
LUV|92380|Southwest Airlines|travel|NYSE
LVS|1300514|Las Vegas Sands|travel|NYSE
LW|1679273|Lamb Weston|food|NYSE
LYB|1489393|LyondellBasell Industries|chemicals|NYSE
LYV|1335258|Live Nation Entertainment|travel|NYSE
L|60086|Loews|insurance|NYSE
MAA|912595|Mid-America Apartment Communities|realestate|NYSE
MANH|1056696|Manhattan Associates|software|Nasdaq
MAR|1048286|Marriott|travel|Nasdaq
MAS|62996|Masco|building|NYSE
MA|1141391|Mastercard|finance|NYSE
MCD|63908|McDonald's|restaurants|NYSE
MCHP|827054|Microchip Technology|chips|Nasdaq
MCK|927653|McKesson|health|NYSE
MCO|1059556|Moody's|finance|NYSE
MDB|1441816|MongoDB|software|Nasdaq
MDLN|2046386|Medline|medical|Nasdaq
MDLZ|1103982|Mondelez|food|Nasdaq
MDT|1613103|Medtronic|medical|NYSE
MELI|1099590|MercadoLibre|online|Nasdaq
META|1326801|Meta (Facebook, Instagram)|online|Nasdaq
MET|1099219|MetLife|insurance|NYSE
MFG|1335730|Mizuho|banks|NYSE
MKL|1096343|Markel|insurance|NYSE
MLI|89439|Mueller Industries|metals|NYSE
MLM|916076|Martin Marietta Materials|building|NYSE
MMM|66740|3M|industrial|NYSE
MNST|865752|Monster Beverage|food|Nasdaq
MOG-A|67887|Moog|industrial|NYSE
MOG-B|67887|Moog|industrial|NYSE
MOH|1179929|Molina Healthcare|health|NYSE
MORN|1289419|Morningstar|finance|Nasdaq
MOS|1285785|Mosaic|chemicals|NYSE
MO|764180|Altria|household|NYSE
MPC|1510295|Marathon Petroleum|oil|NYSE
MPLX|1552000|MPLX|oil|NYSE
MPWR|1280452|Monolithic Power Systems|chips|Nasdaq
MRK|310158|Merck|drugs|NYSE
MRNA|1682852|Moderna|drugs|Nasdaq
MRSH|62709|Marsh McLennan|insurance|NYSE
MRVL|1835632|Marvell|chips|Nasdaq
MSCI|1408198|MSCI|finance|NYSE
MSFT|789019|Microsoft|software|Nasdaq
MSI|68505|Motorola Solutions|devices|NYSE
MSTR|1050446|Strategy (MicroStrategy)|software|Nasdaq
MS|895421|Morgan Stanley|finance|NYSE
MTB|36270|M&T Bank|banks|NYSE
MTD|1037646|Mettler-Toledo|medical|NYSE
MTSI|1493594|Macom Technology Solutions|chips|Nasdaq
MTZ|15615|MasTec|building|NYSE
MUFG|67088|MUFG|banks|NYSE
MUSA|1573516|Murphy USA|retail|NYSE
MU|723125|Micron Technology|chips|Nasdaq
NBIX|914475|Neurocrine Biosciences|drugs|Nasdaq
NCLH|1513761|Norwegian Cruise Line|travel|NYSE
NDAQ|1120193|Nasdaq|finance|Nasdaq
NDSN|72331|Nordson|industrial|Nasdaq
NEE|753308|NextEra Energy|utilities|NYSE
NEM|1164727|Newmont|metals|NYSE
NET|1477333|Cloudflare|software|NYSE
NFG|70145|National Fuel Gas|utilities|NYSE
NFLX|1065280|Netflix|media|Nasdaq
NIO|1736541|NIO|cars|NYSE
NI|1111711|NiSource|utilities|NYSE
NKE|320187|Nike|household|NYSE
NLY|1043219|Annaly Capital Management|finance|NYSE
NMR|1163653|Nomura|finance|NYSE
NNN|751364|NNN REIT|realestate|NYSE
NOC|1133421|Northrop Grumman|aerospace|NYSE
NOW|1373715|ServiceNow|software|NYSE
NRG|1013871|NRG Energy|utilities|NYSE
NSC|702165|Norfolk Southern|transport|NYSE
NTAP|1002047|NetApp|devices|Nasdaq
NTES|1110646|NetEase|media|Nasdaq
NTNX|1618732|Nutanix|software|Nasdaq
NTRA|1604821|Natera|medical|Nasdaq
NTRS|73124|Northern Trust|banks|Nasdaq
NUE|73309|Nucor|metals|NYSE
NVDA|1045810|Nvidia|chips|Nasdaq
NVO|353278|Novo Nordisk|drugs|NYSE
NVR|906163|NVR|building|NYSE
NVS|1114448|Novartis|drugs|NYSE
NVT|1720635|nVent Electric|industrial|NYSE
NXPI|1413447|NXP Semiconductors|chips|Nasdaq
NXT|1852131|Nextpower|industrial|Nasdaq
NYT|71691|The New York Times|media|NYSE
OC|1370946|Owens Corning|building|NYSE
ODFL|878927|Old Dominion Freight Line|transport|Nasdaq
OGE|1021635|OGE Energy|utilities|NYSE
OHI|888491|Omega Healthcare Investors|realestate|NYSE
OKE|1039684|ONEOK|oil|NYSE
OKTA|1660134|Okta|software|Nasdaq
OLED|1005284|Universal Display|chips|Nasdaq
OLLI|1639300|Ollie's Bargain Outlet|retail|Nasdaq
OMC|29989|Omnicom|industrial|NYSE
ONB|707179|Old National Bancorp|banks|Nasdaq
ONC|1651308|BeOne Medicines|drugs|Nasdaq
ONTO|704532|Onto Innovation|chips|NYSE
ON|1097864|onsemi|chips|Nasdaq
ORI|74260|Old Republic|insurance|NYSE
ORLY|898173|O'Reilly Automotive|retail|Nasdaq
OTEX|1002638|Open Text|software|Nasdaq
OTIS|1781335|Otis Worldwide|industrial|NYSE
OVV|1792580|Ovintiv|oil|NYSE
OWL|1823945|Blue Owl Capital|finance|NYSE
OXY|797468|Occidental Petroleum|oil|NYSE
O|726728|Realty Income|realestate|NYSE
PAA|1070423|Plains All American Pipeline|oil|Nasdaq
PANW|1327567|Palo Alto Networks|devices|Nasdaq
PAYC|1590955|Paycom Software|software|NYSE
PAYX|723531|Paychex|industrial|Nasdaq
PCAR|75362|PACCAR|cars|Nasdaq
PCG|1004980|PG&E|utilities|NYSE
PCOR|1611052|Procore Technologies|software|NYSE
PDD|1737806|PDD (Temu, Pinduoduo)|online|Nasdaq
PEG|788784|PSEG|utilities|NYSE
PEN|1321732|Penumbra|medical|NYSE
PEP|77476|PepsiCo|food|Nasdaq
PFE|78003|Pfizer|drugs|NYSE
PFGC|1618673|Performance Food|food|NYSE
PFG|1126328|Principal Financial|insurance|Nasdaq
PGR|80661|Progressive|insurance|NYSE
PG|80424|Procter & Gamble|household|NYSE
PHM|822416|PulteGroup|building|NYSE
PH|76334|Parker-Hannifin|industrial|NYSE
PINS|1506293|Pinterest|online|NYSE
PKG|75677|Packaging Corp of America|industrial|NYSE
PKX|889132|POSCO|metals|NYSE
PLD|1045609|Prologis|realestate|NYSE
PLNT|1637207|Planet Fitness|travel|NYSE
PLTR|1321655|Palantir|software|Nasdaq
PM|1413329|Philip Morris|household|NYSE
PNC|713676|PNC Financial Services|banks|NYSE
PNFP|2082866|Pinnacle Financial Partners|banks|NYSE
PNR|77360|Pentair|industrial|NYSE
PNW|764622|Pinnacle West Capital|utilities|NYSE
PODD|1145197|Insulet|medical|Nasdaq
POOL|945841|Pool|industrial|Nasdaq
PPG|79879|PPG Industries|chemicals|NYSE
PRI|1475922|Primerica|insurance|NYSE
PRU|1137774|Prudential Financial|insurance|NYSE
PR|1658566|Permian Resources|oil|NYSE
PSA|1393311|Public Storage|realestate|NYSE
PSN|275880|Parsons|industrial|NYSE
PSX|1534701|Phillips 66|oil|NYSE
PTC|857005|PTC|software|Nasdaq
PUK|1116578|Prudential|insurance|NYSE
PWR|1050915|Quanta Services|industrial|NYSE
PYPL|1633917|PayPal|finance|Nasdaq
P|1474432|Everpure|devices|NYSE
QCOM|804328|Qualcomm|chips|Nasdaq
QSR|1618756|Restaurant Brands|restaurants|NYSE
QXO|1236275|QXO|building|NYSE
Q|2058873|Qnity Electronics|chips|NYSE
RBA|1046102|RB Global|industrial|NYSE
RBC|1324948|RBC Bearings|industrial|NYSE
RBLX|1315098|Roblox|media|NYSE
RBRK|1943896|Rubrik|software|NYSE
RCL|884887|Royal Caribbean|travel|NYSE
RDDT|1713445|Reddit|online|NYSE
RDY|1135951|Dr. Reddy's|drugs|NYSE
REGN|872589|Regeneron|drugs|Nasdaq
REG|910606|Regency Centers|realestate|Nasdaq
REXR|1571283|Rexford Industrial Realty|realestate|NYSE
RF|1281761|Regions Financial|banks|NYSE
RGA|898174|Reinsurance Group of America|insurance|NYSE
RIO|863064|Rio Tinto|metals|NYSE
RIVN|1874178|Rivian Automotive|cars|Nasdaq
RJF|720005|Raymond James Financial|finance|NYSE
RKLB|1819994|Rocket Lab|aerospace|Nasdaq
RL|1037038|Ralph Lauren|household|NYSE
RMD|943819|ResMed|medical|NYSE
RNR|913144|RenaissanceRe|insurance|NYSE
ROIV|1635088|Roivant Sciences|drugs|Nasdaq
ROKU|1428439|Roku|media|Nasdaq
ROK|1024478|Rockwell Automation|industrial|NYSE
ROL|84839|Rollins|industrial|NYSE
ROP|882835|Roper Technologies|software|Nasdaq
ROST|745732|Ross Stores|retail|Nasdaq
RPM|110621|RPM|chemicals|NYSE
RRC|315852|Range Resources|oil|NYSE
RRX|82811|Regal Rexnord|industrial|NYSE
RSG|1060391|Republic Services|industrial|NYSE
RS|861884|Reliance Steel|metals|NYSE
RTX|101829|RTX|aerospace|NYSE
RYAN|1849253|Ryan Specialty|insurance|NYSE
SAN|891478|Santander|banks|NYSE
SAP|1000184|SAP|software|NYSE
SBAC|1034054|SBA Communications|realestate|Nasdaq
SBUX|829224|Starbucks|restaurants|Nasdaq
SCCO|1001838|Southern Copper|metals|NYSE
SCHW|316709|Charles Schwab|finance|NYSE
SCI|89089|Service Corporation|industrial|NYSE
SEIC|350894|SEI Investments|finance|Nasdaq
SE|1703399|Sea (Shopee)|online|NYSE
SFM|1575515|Sprouts Farmers Market|food|Nasdaq
SF|720672|Stifel Financial|finance|NYSE
SGI|1206264|Somnigroup|household|NYSE
SHEL|1306965|Shell|oil|NYSE
SHG|1263043|Shinhan|banks|NYSE
SHOP|1594805|Shopify|software|Nasdaq
SHW|89800|Sherwin-Williams|chemicals|NYSE
SJM|91419|J.M. Smucker|food|NYSE
SKHY||SK hynix|chips|
SKM|1015650|SK Telecom|telecom|NYSE
SKY|90896|Champion Homes|building|NYSE
SLB|87347|SLB|oil|NYSE
SMCI|1375365|Super Micro Computer|devices|Nasdaq
SMFG|1022837|SMFG|banks|NYSE
SNAP|1564408|Snapchat|online|NYSE
SNA|91440|Snap-on|industrial|NYSE
SNDK|2023554|Sandisk|devices|Nasdaq
SNOW|1640147|Snowflake|software|NYSE
SNPS|883241|Synopsys|software|Nasdaq
SNX|1177394|TD SYNNEX|tech|NYSE
SNY|1121404|Sanofi|drugs|Nasdaq
SN|1957132|SharkNinja|household|NYSE
SOFI|1818874|SoFi|finance|Nasdaq
SOLV|1964738|Solventum|medical|NYSE
SONY|313838|Sony|media|NYSE
SO|92122|Southern Company|utilities|NYSE
SPGI|64040|S&P Global|finance|NYSE
SPG|1063761|Simon Property Group|realestate|NYSE
SPOT|1639920|Spotify|media|NYSE
SPXC|88205|SPX Technologies|industrial|NYSE
SRE|1032208|Sempra|utilities|NYSE
SSB|764038|SouthState Bank|banks|NYSE
SSNC|1402436|SS&C|software|Nasdaq
STE|1757898|Steris|medical|NYSE
STLA|1605484|Stellantis|cars|NYSE
STLD|1022671|Steel Dynamics|metals|Nasdaq
STT|93751|State Street|banks|NYSE
STZ|16918|Constellation Brands|food|NYSE
SUI|912593|Sun Communities|realestate|NYSE
SWKS|4127|Skyworks Solutions|chips|Nasdaq
SWK|93556|Stanley Black & Decker|building|NYSE
SW|2005951|Smurfit Westrock|industrial|NYSE
SYF|1601712|Synchrony Financial|finance|NYSE
SYK|310764|Stryker|medical|NYSE
SYY|96021|Sysco|food|NYSE
TAP-A|24545|Molson Coors Beverage|food|NYSE
TAP|24545|Molson Coors Beverage|food|NYSE
TDG|1260221|TransDigm|aerospace|NYSE
TDY|1094285|Teledyne Technologies|aerospace|NYSE
TEAM|1650372|Atlassian|software|Nasdaq
TECH|842023|Bio-Techne|medical|Nasdaq
TEL|1385157|TE Connectivity|devices|NYSE
TEM|1717115|Tempus AI|medical|Nasdaq
TER|97210|Teradyne|chips|Nasdaq
TEVA|818686|Teva Pharmaceutical Industries|drugs|NYSE
TFC|92230|Truist Financial|banks|NYSE
TGT|27419|Target|retail|NYSE
THC|70318|Tenet Healthcare|health|NYSE
TJX|109198|TJX|retail|NYSE
TKO|1973266|TKO|travel|NYSE
TLN|1622536|Talen Energy|utilities|Nasdaq
TMO|97745|Thermo Fisher Scientific|medical|NYSE
TMUS|1283699|T-Mobile US|telecom|Nasdaq
TM|1094517|Toyota|cars|NYSE
TOL|794170|Toll Brothers|building|NYSE
TOST|1650164|Toast|software|NYSE
TPL|1811074|Texas Pacific Land|oil|NYSE
TPR|1116132|Tapestry|household|NYSE
TRGP|1389170|Targa Resources|oil|NYSE
TRMB|864749|Trimble|software|Nasdaq
TROW|1113169|T. Rowe Price|finance|Nasdaq
TRU|1552033|TransUnion|finance|NYSE
TRV|86312|Travelers|insurance|NYSE
TSCO|916365|Tractor Supply|retail|Nasdaq
TSLA|1318605|Tesla|cars|Nasdaq
TSM|1046179|TSMC|chips|NYSE
TSN|100493|Tyson Foods|food|NYSE
TTC|737758|Toro|industrial|NYSE
TTD|1671933|The Trade Desk|software|Nasdaq
TTEK|831641|Tetra Tech|industrial|Nasdaq
TTE|879764|TotalEnergies|oil|NYSE
TTMI|1116942|TTM Technologies|devices|Nasdaq
TTWO|946581|Take-Two Interactive|media|Nasdaq
TT|1466258|Trane Technologies|industrial|NYSE
TWLO|1447669|Twilio|software|NYSE
TW|1758730|Tradeweb Markets|finance|Nasdaq
TXN|97476|Texas Instruments|chips|Nasdaq
TXRH|1289460|Texas Roadhouse|restaurants|Nasdaq
TXT|217346|Textron|aerospace|NYSE
TYL|860731|Tyler Technologies|software|NYSE
T|732717|AT&T|telecom|NYSE
UAL|100517|United Airlines|travel|Nasdaq
UBER|1543151|Uber|online|NYSE
UEC|1334933|Uranium Energy|metals|NYSE
UGI|884614|UGI|utilities|NYSE
UHS|352915|Universal Health Services|health|NYSE
ULTA|1403568|Ulta Beauty|retail|Nasdaq
UL|217410|Unilever|household|NYSE
UNH|731766|UnitedHealth|health|NYSE
UNM|5513|Unum|insurance|NYSE
UNP|100885|Union Pacific|transport|NYSE
UPS|1090727|UPS|transport|NYSE
URI|1067701|United Rentals|industrial|NYSE
USB|36104|U.S. Bancorp|banks|NYSE
USFD|1665918|US Foods|food|NYSE
UTHR|1082554|United Therapeutics|drugs|Nasdaq
U|1810806|Unity Software|media|NYSE
VEEV|1393052|Veeva Systems|software|NYSE
VFS|1913510|VinFast|cars|Nasdaq
VICI|1705696|VICI Properties|realestate|NYSE
VLO|1035002|Valero Energy|oil|NYSE
VLTO|1967680|Veralto|industrial|NYSE
VMC|1396009|Vulcan Materials|building|NYSE
VMRK|906107|Vivmark Residential|realestate|NYSE
VRSK|1442145|Verisk Analytics|software|Nasdaq
VRSN|1014473|Verisign|software|Nasdaq
VRTX|875320|Vertex|drugs|Nasdaq
VRT|1674101|Vertiv|industrial|NYSE
VST|1692819|Vistra|utilities|NYSE
VTRS|1792044|Viatris|drugs|Nasdaq
VTR|740260|Ventas|realestate|NYSE
VZ|732712|Verizon|telecom|NYSE
V|1403161|Visa|finance|NYSE
WAB|943452|Wabtec|industrial|NYSE
WAL|1212545|Western Alliance|banks|NYSE
WAT|1000697|Waters|medical|NYSE
WCC|929008|WESCO|industrial|NYSE
WCN|1318220|Waste Connections|industrial|NYSE
WDAY|1327811|Workday|software|Nasdaq
WDC|106040|Western Digital|devices|Nasdaq
WEC|783325|WEC Energy|utilities|NYSE
WELL|766704|Welltower|realestate|NYSE
WES|1423902|Western Midstream Partners|oil|NYSE
WFC|72971|Wells Fargo|banks|NYSE
WING|1636222|Wingstop|restaurants|Nasdaq
WIT|1123799|Wipro|software|NYSE
WMB|107263|Williams Companies|oil|NYSE
WMS|1604028|Advanced Drainage Systems|industrial|NYSE
WMT|104169|Walmart|retail|Nasdaq
WM|823768|Waste Management|industrial|NYSE
WPC|1025378|W. P. Carey|realestate|NYSE
WRB|11544|W. R. Berkley|insurance|NYSE
WSM|719955|Williams-Sonoma|retail|NYSE
WSO|105016|Watsco|industrial|NYSE
WST|105770|West Pharmaceutical Services|medical|NYSE
WTFC|1015328|Wintrust Financial|banks|Nasdaq
WTRG|78128|Essential Utilities|utilities|NYSE
WTW|1140536|Willis Towers Watson|insurance|Nasdaq
WWD|108312|Woodward|aerospace|Nasdaq
WYNN|1174922|Wynn Resorts|travel|Nasdaq
WY|106535|Weyerhaeuser|realestate|NYSE
XEL|72903|Xcel Energy|utilities|Nasdaq
XOM||ExxonMobil|oil|NYSE
XPEV|1810997|XPeng|cars|NYSE
XPO|1166003|XPO|transport|NYSE
XYL|1524472|Xylem|industrial|NYSE
XYZ|1512673|Block (Square, Cash App)|finance|NYSE
YUMC|1673358|Yum China|restaurants|NYSE
YUM|1041061|Yum Brands|restaurants|NYSE
ZBH|1136869|Zimmer Biomet|medical|NYSE
ZBRA|877212|Zebra Technologies|industrial|Nasdaq
ZG|1617640|Zillow|online|Nasdaq
ZM|1585521|Zoom|software|Nasdaq
ZS|1713683|Zscaler|software|Nasdaq
ZTS|1555280|Zoetis|drugs|NYSE
Z|1617640|Zillow|online|Nasdaq
`;

export const US_COMPANIES: ReadonlyMap<string, UsCompany> = new Map(
  LIST.trim()
    .split("\n")
    .map((l) => {
      const [symbol, cik, name, industry, floor] = l.split("|");
      return [symbol, { symbol, name, industry: INDUSTRIES.find((i) => i === industry)!, ...(cik ? { cik: Number(cik) } : {}), ...(floor ? { floor } : {}) }] as const;
    }),
);

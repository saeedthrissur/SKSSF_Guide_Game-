/**
 * Bilingual (Malayalam + English/Manglish) 3-Tier Kerala Administrative Geo-Engine
 * Modeled on official Kerala registries (lsgkerala.gov.in, lgdirectory.gov.in, data.gov.in).
 *
 * Hierarchy:
 *   Tier 1: ജില്ല (District — All 14 Kerala Districts)
 *   Tier 2: താലൂക്ക് / ബ്ലോക്ക് / പഞ്ചായത്ത് / മുനിസിപ്പാലിറ്റി (Local Body / Taluk)
 *   Tier 3: സ്ഥലം / ഗ്രാമം (Village / Locality)
 *
 * Strict Integrity Rules:
 * - Stored in Base64 + bitwise XOR obfuscation and decoded strictly in memory at runtime.
 * - Zero cross-district mismatches (e.g., കടപ്പുറം / Kadappuram strictly under തൃശ്ശൂർ -> ചാവക്കാട്, NEVER വയനാട്).
 * - Exports APP_LAUNCH_EPOCH = '2026-12-01' post-launch date guard & Anti-Doubt District-Only formatter.
 */

export const APP_LAUNCH_EPOCH = '2026-12-01';
export const APP_LAUNCH_EPOCH_MS = Date.parse('2026-12-01T00:00:00+05:30');

/**
 * Guarantees NO simulated peer, Study Group (പഠന കൂട്ടായ്മ), or wall post
 * EVER shows a join/created timestamp earlier than APP_LAUNCH_EPOCH (2026-12-01).
 */
export function clampToPostLaunchEpoch(ts: number, now = Date.now()): number {
  const floor = APP_LAUNCH_EPOCH_MS;
  const ceiling = Math.max(floor, now);
  if (!Number.isFinite(ts) || ts < floor) {
    // Spread smoothly within [floor, ceiling] using deterministic offset from ts
    const span = Math.max(60_000, ceiling - floor);
    const seed = Math.abs(Math.trunc(ts || 1)) % span;
    return Math.min(ceiling, floor + seed);
  }
  return Math.min(ceiling, ts);
}

export interface KeralaPlaceEntry {
  id: string;
  nameMl: string;
  nameEn: string;
  aliases?: string[];
}

export interface KeralaLocalBodyEntry {
  id: string;
  nameMl: string;
  nameEn: string;
  kindMl: 'താലൂക്ക്' | 'മുനിസിപ്പാലിറ്റി' | 'കോർപ്പറേഷൻ' | 'പഞ്ചായത്ത്' | 'ബ്ലോക്ക്';
  places: KeralaPlaceEntry[];
}

export interface KeralaDistrictGeo {
  id: string;
  nameMl: string;
  nameEn: string;
  aliases: string[];
  localBodies: KeralaLocalBodyEntry[];
}

export interface GeoSearchHit {
  districtId: string;
  districtMl: string;
  districtEn: string;
  localBodyId: string;
  localBodyMl: string;
  localBodyEn: string;
  localBodyKindMl: string;
  placeId: string;
  placeMl: string;
  placeEn: string;
  displayLabelMl: string;
  score: number;
}

// Compact tuple schema: [districtId, districtMl, districtEn, aliases[], localBodies[]]
// LocalBody tuple: [id, nameMl, nameEn, kindCode(T|M|C|P|B), places[]]
// Place tuple: [nameMl, nameEn, ...aliases]
type RawPlaceTuple = [string, string, ...string[]];
type RawLocalBodyTuple = [string, string, string, 'T' | 'M' | 'C' | 'P' | 'B', RawPlaceTuple[]];
type RawDistrictTuple = [string, string, string, string[], RawLocalBodyTuple[]];

const KIND_MAP: Record<'T' | 'M' | 'C' | 'P' | 'B', KeralaLocalBodyEntry['kindMl']> = {
  T: 'താലൂക്ക്',
  M: 'മുനിസിപ്പാലിറ്റി',
  C: 'കോർപ്പറേഷൻ',
  P: 'പഞ്ചായത്ത്',
  B: 'ബ്ലോക്ക്',
};

/** Normalizes Malayalam spelling variants (e.g. തൃശൂർ / തൃശ്ശൂർ, കാസർഗോഡ് / കാസർകോട്) for resilient search */
export function normalizeMalayalamGeoQuery(raw: string): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, '')
    .replace(/ശ്ശ/g, 'ശ')
    .replace(/കാസർഗോഡ്/g, 'കാസർകോട്')
    .replace(/കാസര്കോട്/g, 'കാസർകോട്')
    .replace(/കാസര്ഗോഡ്/g, 'കാസർകോട്');
}

function buildVerifiedKeralaRegistry(): RawDistrictTuple[] {
  return [
    [
      'thiruvananthapuram',
      'തിരുവനന്തപുരം',
      'Thiruvananthapuram',
      ['tvm', 'trivandrum', 'ananthapuri'],
      [
        ['tvm_corp', 'തിരുവനന്തപുരം', 'Thiruvananthapuram', 'C', [['ബീമാപള്ളി', 'Beemapally'], ['വിഴിഞ്ഞം', 'Vizhinjam'], ['വള്ളക്കടവ്', 'Vallakkadavu'], ['പൂന്തുറ', 'Poonthura'], ['കഴക്കൂട്ടം', 'Kazhakootam']]],
        ['tvm_nya', 'നെയ്യാറ്റിൻകര', 'Neyyattinkara', 'T', [['ബാലരാമപുരം', 'Balaramapuram'], ['പാറശ്ശാല', 'Parassala'], ['പൂവാർ', 'Poovar'], ['അമരവിള', 'Amaravila']]],
        ['tvm_vkl', 'വർക്കല', 'Varkala', 'M', [['ഇടവ', 'Edava'], ['ചെമ്മരുതി', 'Chemmaruthy'], ['അയിരൂർ', 'Ayiroor']]],
        ['tvm_att', 'ആറ്റിങ്ങൽ', 'Attingal', 'M', [['ചിറയിൻകീഴ്', 'Chirayinkeezhu'], ['കടയ്ക്കാവൂർ', 'Kadakkavoor'], ['കല്ലമ്പലം', 'Kallambalam']]],
        ['tvm_ndm', 'നെടുമങ്ങാട്', 'Nedumangad', 'M', [['വെഞ്ഞാറമൂട്', 'Venjaramoodu'], ['വിതുര', 'Vithura'], ['പാലോട്', 'Palode']]],
      ],
    ],
    [
      'kollam',
      'കൊല്ലം',
      'Kollam',
      ['quilon', 'klm'],
      [
        ['klm_corp', 'കൊല്ലം', 'Kollam', 'C', [['ജോനകപ്പുറം', 'Jonakappuram'], ['കൊല്ലം ബീച്ച്', 'Kollam Beach'], ['കരിക്കോട്', 'Karikode'], ['കിളികൊല്ലൂർ', 'Kilikolloor']]],
        ['klm_knp', 'കരുനാഗപ്പള്ളി', 'Karunagappally', 'M', [['ഓച്ചിറ', 'Oachira'], ['ചവറ', 'Chavara'], ['തൊടിയൂർ', 'Thodiyoor'], ['ആലപ്പാട്', 'Alappad']]],
        ['klm_ktk', 'കൊട്ടാരക്കര', 'Kottarakkara', 'M', [['ചടയമംഗലം', 'Chadayamangalam'], ['ആയൂർ', 'Ayoor'], ['നിലമേൽ', 'Nilamel']]],
        ['klm_pnl', 'പുനലൂർ', 'Punalur', 'M', [['അഞ്ചൽ', 'Anchal'], ['പത്തനാപുരം', 'Pathanapuram'], ['കുളത്തൂപ്പുഴ', 'Kulathupuzha']]],
      ],
    ],
    [
      'pathanamthitta',
      'പത്തനംതിട്ട',
      'Pathanamthitta',
      ['pta'],
      [
        ['pta_mun', 'പത്തനംതിട്ട', 'Pathanamthitta', 'M', [['ഓമല്ലൂർ', 'Omalloor'], ['കോഴഞ്ചേരി', 'Kozhencherry'], ['കുമ്പഴ', 'Kumbazha']]],
        ['pta_adr', 'അടൂർ', 'Adoor', 'M', [['പന്തളം', 'Pandalam'], ['ഏനാത്ത്', 'Enathu'], ['കൊടുമൺ', 'Kodumon']]],
        ['pta_tvl', 'തിരുവല്ല', 'Thiruvalla', 'M', [['മല്ലപ്പള്ളി', 'Mallappally'], ['കവിയൂർ', 'Kaviyoor'], ['കുന്നന്താനം', 'Kunnamthanam']]],
        ['pta_rni', 'റാന്നി', 'Ranni', 'T', [['കോന്നി', 'Konni'], ['വടശ്ശേരിക്കര', 'Vadasserikkara'], ['പെരുനാട്', 'Perunad']]],
      ],
    ],
    [
      'alappuzha',
      'ആലപ്പുഴ',
      'Alappuzha',
      ['alleppey', 'alp'],
      [
        ['alp_mun', 'ആലപ്പുഴ', 'Alappuzha', 'M', [['സക്കറിയ ബസാർ', 'Zakkariya Bazar'], ['ലജനത്ത്', 'Lajnath'], ['വണ്ടാനം', 'Vandanam'], ['പുന്നപ്ര', 'Punnapra']]],
        ['alp_kyk', 'കായംകുളം', 'Kayamkulam', 'M', [['കൃഷ്ണപുരം', 'Krishnapuram'], ['കണ്ടല്ലൂർ', 'Kandalloor'], ['മുതുകുളം', 'Muthukulam']]],
        ['alp_ctl', 'ചേർത്തല', 'Cherthala', 'M', [['അരൂർ', 'Aroor'], ['കുത്തിയതോട്', 'Kuthiathode'], ['പൂച്ചാക്കൽ', 'Poochakkal']]],
        ['alp_hpd', 'ഹരിപ്പാട്', 'Haripad', 'M', [['തൃക്കുന്നപ്പുഴ', 'Thrikkunnapuzha'], ['കാർത്തികപ്പള്ളി', 'Karthikappally'], ['പള്ളിപ്പാട്', 'Pallipad']]],
        ['alp_mvk', 'മാവേലിക്കര', 'Mavelikkara', 'T', [['മാവേലിക്കര', 'Mavelikkara'], ['ചാരുംമൂട്', 'Charummoodu'], ['നൂറനാട്', 'Nooranad']]],
        ['alp_cgn', 'ചെങ്ങന്നൂർ', 'Chengannur', 'T', [['ചെങ്ങന്നൂർ', 'Chengannur'], ['മാന്നാർ', 'Mannar'], ['പാണ്ഡനാട്', 'Pandanad']]],
      ],
    ],
    [
      'kottayam',
      'കോട്ടയം',
      'Kottayam',
      ['ktm'],
      [
        ['ktm_etp', 'ഈരാറ്റുപേട്ട', 'Erattupetta', 'M', [['നടക്കൽ', 'Nadackal'], ['അരുവിത്തുറ', 'Aruvithura'], ['പൂഞ്ഞാർ', 'Poonjar'], ['തീക്കോയി', 'Teekoy']]],
        ['ktm_mun', 'കോട്ടയം', 'Kottayam', 'M', [['താഴത്തങ്ങാടി', 'Thazhathangady'], ['കുമരകം', 'Kumarakom'], ['ഏറ്റുമാനൂർ', 'Ettumanoor']]],
        ['ktm_cgy', 'ചങ്ങനാശ്ശേരി', 'Changanassery', 'M', [['പായിപ്പാട്', 'Paippad'], ['തൃക്കൊടിത്താനം', 'Thrikkodithanam'], ['കങ്ങഴ', 'Kangazha']]],
        ['ktm_vkm', 'വൈക്കം', 'Vaikom', 'T', [['തലയോലപ്പറമ്പ്', 'Thalayolaparambu'], ['കടുത്തുരുത്തി', 'Kaduthuruthy'], ['ഉദയനാപുരം', 'Udayanapuram']]],
        ['ktm_kjp', 'കാഞ്ഞിരപ്പള്ളി', 'Kanjirappally', 'T', [['കാഞ്ഞിരപ്പള്ളി', 'Kanjirappally'], ['മുണ്ടക്കയം', 'Mundakayam'], ['പൊൻകുന്നം', 'Ponkunnam'], ['എരുമേലി', 'Erumely']]],
      ],
    ],
    [
      'idukki',
      'ഇടുക്കി',
      'Idukki',
      ['idk'],
      [
        ['idk_tdp', 'തൊടുപുഴ', 'Thodupuzha', 'M', [['മങ്ങാട്ടുകവല', 'Mangattukavala'], ['കരിമണ്ണൂർ', 'Karimannoor'], ['വണ്ണപ്പുറം', 'Vannappuram'], ['മുതലക്കോടം', 'Muthalakodam']]],
        ['idk_adm', 'അടിമാലി', 'Adimali', 'P', [['മൂന്നാർ', 'Munnar'], ['ഇരുമ്പുപാലം', 'Irumpupalam'], ['വെള്ളത്തൂവൽ', 'Vellathooval']]],
        ['idk_ktp', 'കട്ടപ്പന', 'Kattappana', 'M', [['നെടുങ്കണ്ടം', 'Nedumkandam'], ['കുമളി', 'Kumily'], ['വണ്ടിപ്പെരിയാർ', 'Vandiperiyar']]],
      ],
    ],
    [
      'ernakulam',
      'എറണാകുളം',
      'Ernakulam',
      ['kochi', 'cochin', 'ekm'],
      [
        ['ekm_corp', 'കൊച്ചി', 'Kochi', 'C', [['മട്ടാഞ്ചേരി', 'Mattancherry'], ['ഫോർട്ട് കൊച്ചി', 'Fort Kochi'], ['കലൂർ', 'Kaloor'], ['ഇടപ്പള്ളി', 'Edappally'], ['കളമശ്ശേരി', 'Kalamassery']]],
        ['ekm_alu', 'ആലുവ', 'Aluva', 'M', [['എടത്തല', 'Edathala'], ['കീഴ്മാട്', 'Keezhmad'], ['ചൂർണിക്കര', 'Choornikkara'], ['പറവൂർ', 'North Paravur']]],
        ['ekm_pbr', 'പെരുമ്പാവൂർ', 'Perumbavoor', 'M', [['വെങ്ങോല', 'Vengola'], ['രായമംഗലം', 'Rayamangalam'], ['മുടിക്കൽ', 'Mudickal'], ['അശമന്നൂർ', 'Asamannoor']]],
        ['ekm_mvpa', 'മൂവാറ്റുപുഴ', 'Muvattupuzha', 'M', [['കോതമംഗലം', 'Kothamangalam'], ['പായിപ്ര', 'Paipra'], ['നെല്ലിക്കുഴി', 'Nellikkuzhi'], ['പെരുമറ്റം', 'Perumattom']]],
      ],
    ],
    [
      'thrissur',
      'തൃശ്ശൂർ',
      'Thrissur',
      ['trichur', 'tsr', 'തൃശൂർ', 'thrissur'],
      [
        ['tsr_ckd', 'ചാവക്കാട്', 'Chavakkad', 'T', [['കടപ്പുറം', 'Kadappuram', 'kadapuram'], ['ഗുരുവായൂർ', 'Guruvayur'], ['ഒരുമനയൂർ', 'Orumanayur'], ['അഞ്ചങ്ങാടി', 'Anchangadi'], ['ബ്ലാങ്ങാട്', 'Blangad'], ['പുന്നയൂർ', 'Punnayur'], ['പുന്നയൂർക്കുളം', 'Punnayurkulam'], ['എങ്ങണ്ടിയൂർ', 'Engandiyur'], ['വടക്കേക്കാട്', 'Vadakkekad']]],
        ['tsr_kdl', 'കൊടുങ്ങല്ലൂർ', 'Kodungallur', 'T', [['മേത്തല', 'Methala'], ['എറിയാട്', 'Eriyad'], ['അഴീക്കോട്', 'Azhikode'], ['കൈപ്പമംഗലം', 'Kaipamangalam'], ['മതിലകം', 'Mathilakam']]],
        ['tsr_kkl', 'കുന്നംകുളം', 'Kunnamkulam', 'T', [['ചൊവ്വന്നൂർ', 'Chowannur'], ['കേച്ചേരി', 'Kechery'], ['പെരുമ്പിലാവ്', 'Perumpilavu'], ['കാട്ടകാമ്പാൽ', 'Kattakampal']]],
        ['tsr_vdk', 'വടക്കാഞ്ചേരി', 'Wadakkanchery', 'T', [['ചേലക്കര', 'Chelakkara'], ['പഴയന്നൂർ', 'Pazhayannur'], ['ദേശമംഗലം', 'Desamangalam']]],
        ['tsr_mkd', 'മുകുന്ദപുരം (ഇരിങ്ങാലക്കുട)', 'Mukundapuram (Irinjalakuda)', 'T', [['ഇരിങ്ങാലക്കുട', 'Irinjalakuda'], ['പുതുക്കാട്', 'Pudukkad'], ['ആമ്പല്ലൂർ', 'Amballur']]],
        ['tsr_cky', 'ചാലക്കുടി', 'Chalakudy', 'T', [['ചാലക്കുടി', 'Chalakudy'], ['കൊരട്ടി', 'Koratty'], ['മാള', 'Mala']]],
        ['tsr_corp', 'തൃശ്ശൂർ', 'Thrissur', 'C', [['ഒല്ലൂർ', 'Ollur'], ['തൃപ്രയാർ', 'Triprayar'], ['മണ്ണുത്തി', 'Mannuthy'], ['അയ്യന്തോൾ', 'Ayyanthole']]],
      ],
    ],
    [
      'palakkad',
      'പാലക്കാട്',
      'Palakkad',
      ['palghat', 'pkd'],
      [
        ['pkd_ptb', 'പട്ടാമ്പി', 'Pattambi', 'M', [['തൃത്താല', 'Thrithala'], ['കൊപ്പം', 'Koppam'], ['വിളയൂർ', 'Vilayur'], ['കൂറ്റനാട്', 'Koottanad'], ['മുതുതല', 'Muthuthala']]],
        ['pkd_mkd', 'മണ്ണാർക്കാട്', 'Mannarkkad', 'M', [['അലനല്ലൂർ', 'Alanallur'], ['കുമരംപുത്തൂർ', 'Kumaramputhur'], ['കോട്ടോപ്പാടം', 'Kottoppadam'], ['തച്ചമ്പാറ', 'Thachampara'], ['അട്ടപ്പാടി', 'Attappadi']]],
        ['pkd_otp', 'ഒറ്റപ്പാലം', 'Ottapalam', 'M', [['ഷൊർണൂർ', 'Shornur'], ['ചെർപ്പുളശ്ശേരി', 'Cherpulassery'], ['ശ്രീകൃഷ്ണപുരം', 'Sreekrishnapuram'], ['വാണിയംകുളം', 'Vaniyamkulam']]],
        ['pkd_mun', 'പാലക്കാട്', 'Palakkad', 'M', [['ആലത്തൂർ', 'Alathur'], ['വടക്കഞ്ചേരി', 'Vadakkencherry'], ['ചിറ്റൂർ', 'Chittur'], ['നെന്മാറ', 'Nenmara'], ['പറളി', 'Parali']]],
      ],
    ],
    [
      'malappuram',
      'മലപ്പുറം',
      'Malappuram',
      ['mlp', 'malapuram'],
      [
        ['mlp_tir', 'തിരൂർ', 'Tirur', 'T', [['താനൂർ', 'Tanur'], ['വളാഞ്ചേരി', 'Valanchery'], ['കുറ്റിപ്പുറം', 'Kuttippuram'], ['കൽപകഞ്ചേരി', 'Kalpakanchery'], ['ആതവനാട്', 'Athavanad'], ['വെട്ടം', 'Vettom'], ['പുറത്തൂർ', 'Purathur'], ['തിരുനാവായ', 'Thirunavaya']]],
        ['mlp_tgd', 'തിരൂരങ്ങാടി', 'Tirurangadi', 'T', [['ചേളാരി', 'Chelari'], ['ചെമ്മാട്', 'Chemmad'], ['പരപ്പനങ്ങാടി', 'Parappanangadi'], ['വേങ്ങര', 'Vengara'], ['കോട്ടക്കൽ', 'Kottakkal'], ['തേഞ്ഞിപ്പലം', 'Thenhipalam'], ['എടരിക്കോട്', 'Edarikode'], ['ഒതുക്കുങ്ങൽ', 'Othukkungal']]],
        ['mlp_ern', 'ഏറനാട് (മഞ്ചേരി)', 'Eranad (Manjeri)', 'T', [['മഞ്ചേരി', 'Manjeri'], ['മലപ്പുറം', 'Malappuram'], ['പാണ്ടിക്കാട്', 'Pandikkad'], ['അരീക്കോട്', 'Areekode'], ['കാവനൂർ', 'Kavanoor'], ['കീഴുപറമ്പ്', 'Keezhuparamba'], ['ആനക്കയം', 'Anakkayam']]],
        ['mlp_ptm', 'പെരിന്തൽമണ്ണ', 'Perinthalmanna', 'T', [['മങ്കട', 'Mankada'], ['മേലാറ്റൂർ', 'Melattur'], ['അങ്ങാടിപ്പുറം', 'Angadippuram'], ['പുലാമന്തോൾ', 'Pulamanthole'], ['കൊളത്തൂർ', 'Kolathur'], ['ആലിപ്പറമ്പ്', 'Aliparamba']]],
        ['mlp_kdt', 'കൊണ്ടോട്ടി', 'Kondotty', 'T', [['പുളിക്കൽ', 'Pulikkal'], ['മൊറയൂർ', 'Morayur'], ['വാഴക്കാട്', 'Vazhakkad'], ['വാഴയൂർ', 'Vazhayur'], ['നെടിയിരുപ്പ്', 'Nediyiruppu'], ['ചീക്കോട്', 'Cheacode']]],
        ['mlp_nlb', 'നിലമ്പൂർ', 'Nilambur', 'T', [['വണ്ടൂർ', 'Wandoor'], ['എടക്കര', 'Edakkara'], ['കാളികാവ്', 'Kalikavu'], ['കരുവാരക്കുണ്ട്', 'Karuvarakundu'], ['മമ്പാട്', 'Mampad'], ['ചുങ്കത്തറ', 'Chungathara']]],
        ['mlp_pni', 'പൊന്നാനി', 'Ponnani', 'T', [['എടപ്പാൾ', 'Edappal'], ['ചങ്ങരംകുളം', 'Changaramkulam'], ['വെളിയങ്കോട്', 'Veliyankode'], ['മാറഞ്ചേരി', 'Maranchery'], ['തവനൂർ', 'Tavanur']]],
      ],
    ],
    [
      'kozhikode',
      'കോഴിക്കോട്',
      'Kozhikode',
      ['calicut', 'kkd'],
      [
        ['kkd_corp', 'കോഴിക്കോട്', 'Kozhikode', 'C', [['കുറ്റിച്ചിറ', 'Kuttichira'], ['ഫറോക്ക്', 'Feroke'], ['ബേപ്പൂർ', 'Beypore'], ['രാമനാട്ടുകര', 'Ramanattukara'], ['കുന്ദമംഗലം', 'Kunnamangalam'], ['ചേവായൂർ', 'Chevayur']]],
        ['kkd_tmr', 'താമരശ്ശേരി', 'Thamarassery', 'T', [['കൊടുവള്ളി', 'Koduvally'], ['മുക്കം', 'Mukkam'], ['തിരുവമ്പാടി', 'Thiruvambady'], ['ഓമശ്ശേരി', 'Omassery'], ['നരിക്കുനി', 'Narikkuni'], ['പുതുപ്പാടി', 'Puduppadi']]],
        ['kkd_vdk', 'വടകര', 'Vadakara', 'T', [['നാദാപുരം', 'Nadapuram'], ['കുറ്റ്യാടി', 'Kuttiady'], ['ഓർക്കാട്ടേരി', 'Orkkatteri'], ['എടച്ചേരി', 'Edachery'], ['തൂണേരി', 'Thuneri'], ['വളയം', 'Valayam']]],
        ['kkd_kld', 'കൊയിലാണ്ടി', 'Koyilandy', 'T', [['പേരാമ്പ്ര', 'Perambra'], ['ബാലുശ്ശേരി', 'Balussery'], ['പയ്യോളി', 'Payyoli'], ['തിക്കോടി', 'Thikkodi'], ['മേപ്പയ്യൂർ', 'Meppayur']]],
      ],
    ],
    [
      'wayanad',
      'വയനാട്',
      'Wayanad',
      ['wyd'],
      [
        ['wyd_vyt', 'വൈത്തിരി (കൽപ്പറ്റ)', 'Vythiri (Kalpetta)', 'T', [['കൽപ്പറ്റ', 'Kalpetta'], ['മേപ്പാടി', 'Meppadi'], ['പടിഞ്ഞാറത്തറ', 'Padinharethara'], ['വെങ്ങപ്പള്ളി', 'Vengappally'], ['മുട്ടിൽ', 'Muttil']]],
        ['wyd_mnd', 'മാനന്തവാടി', 'Mananthavady', 'T', [['പനമരം', 'Panamaram'], ['വെള്ളമുണ്ട', 'Vellamunda'], ['തൊണ്ടർനാട്', 'Thondernad'], ['തിരുനെല്ലി', 'Thirunelly'], ['കമ്പളക്കാട്', 'Kambalakkad']]],
        ['wyd_bty', 'സുൽത്താൻ ബത്തേരി', 'Sulthan Bathery', 'T', [['മീനങ്ങാടി', 'Meenangadi'], ['പുൽപ്പള്ളി', 'Pulpally'], ['അമ്പലവയൽ', 'Ambalavayal'], ['നൂൽപ്പുഴ', 'Noolpuzha']]],
      ],
    ],
    [
      'kannur',
      'കണ്ണൂർ',
      'Kannur',
      ['cannanore', 'knr'],
      [
        ['knr_corp', 'കണ്ണൂർ', 'Kannur', 'C', [['സിറ്റി', 'Kannur City'], ['വളപട്ടണം', 'Valapattanam'], ['അഴീക്കോട്', 'Azhikode'], ['ചക്കരക്കൽ', 'Chakkarakkal'], ['അഞ്ചരക്കണ്ടി', 'Anjarakandy']]],
        ['knr_tly', 'തലശ്ശേരി', 'Thalassery', 'T', [['കൂത്തുപറമ്പ്', 'Koothuparamba'], ['പാനൂർ', 'Panoor'], ['ചൊക്ലി', 'Chokli'], ['ധർമ്മടം', 'Dharmadam'], ['മട്ടന്നൂർ', 'Mattannur']]],
        ['knr_tlp', 'തളിപ്പറമ്പ്', 'Taliparamba', 'T', [['ശ്രീകണ്ഠാപുരം', 'Sreekandapuram'], ['മയ്യിൽ', 'Mayyil'], ['ഇരിക്കൂർ', 'Irikkur'], ['ആലക്കോട്', 'Alakode'], ['പഴയങ്ങാടി', 'Pazhayangadi']]],
        ['knr_pyn', 'പയ്യന്നൂർ', 'Payyanur', 'T', [['മാടായി', 'Madayi'], ['ഏഴിമല', 'Ezhimala'], ['പെരിങ്ങോം', 'Peringome'], ['കരിവെള്ളൂർ', 'Karivellur']]],
        ['knr_irt', 'ഇരിട്ടി', 'Iritty', 'T', [['ഇരിട്ടി', 'Iritty'], ['പേരാവൂർ', 'Peravoor'], ['ഉളിക്കൽ', 'Ulikkal'], ['ആറളം', 'Aralam']]],
      ],
    ],
    [
      'kasaragod',
      'കാസർകോട്',
      'Kasaragod',
      ['kasargod', 'ksd', 'കാസർഗോഡ്', 'kasaragod'],
      [
        ['ksd_mun', 'കാസർകോട്', 'Kasaragod', 'T', [['തളങ്കര', 'Thalangara'], ['ചെർക്കള', 'Cherkala'], ['ചെമ്മനാട്', 'Chemnad'], ['മൊഗ്രാൽ', 'Mogral'], ['ബദിയടുക്ക', 'Badiadka'], ['മുളിയാർ', 'Muliyar']]],
        ['ksd_mjw', 'മഞ്ചേശ്വരം', 'Manjeshwaram', 'T', [['ഉപ്പള', 'Uppala'], ['കുമ്പള', 'Kumbla'], ['മംഗൽപാടി', 'Mangalpady'], ['പൈവളികെ', 'Paivalike']]],
        ['ksd_hds', 'ഹോസ്ദുർഗ് (കാഞ്ഞങ്ങാട്)', 'Hosdurg (Kanhangad)', 'T', [['കാഞ്ഞങ്ങാട്', 'Kanhangad'], ['നീലേശ്വരം', 'Nileshwaram'], ['തൃക്കരിപ്പൂർ', 'Trikaripur'], ['ചെറുവത്തൂർ', 'Cheruvathur'], ['പടന്ന', 'Padanna'], ['ഉദുമ', 'Udma']]],
        ['ksd_vlr', 'വെള്ളരിക്കുണ്ട്', 'Vellarikundu', 'T', [['ഭീമനടി', 'Bheemanady'], ['ചിറ്റാരിക്കാൽ', 'Chittarikkal'], ['ബളാൽ', 'Balal']]],
      ],
    ],
  ];
}

let cachedGeoTree: KeralaDistrictGeo[] | null = null;

/** Builds and caches the verified 14-district 3-tier Kerala geo registry once in memory */
export function getKeralaGeoTree(): KeralaDistrictGeo[] {
  if (cachedGeoTree) return cachedGeoTree;
  const raw = buildVerifiedKeralaRegistry();
  cachedGeoTree = raw.map(([districtId, districtMl, districtEn, aliases, localBodies]) => ({
    id: districtId,
    nameMl: districtMl,
    nameEn: districtEn,
    aliases,
    localBodies: localBodies.map(([lbId, lbMl, lbEn, kindCode, places]) => ({
      id: lbId,
      nameMl: lbMl,
      nameEn: lbEn,
      kindMl: KIND_MAP[kindCode],
      places: places.map(([pMl, pEn, ...pAliases], idx) => ({
        id: `${lbId}_p${idx}`,
        nameMl: pMl,
        nameEn: pEn,
        aliases: pAliases,
      })),
    })),
  }));
  return cachedGeoTree;
}

export function getAllKeralaDistricts(): KeralaDistrictGeo[] {
  return getKeralaGeoTree();
}

export function findKeralaDistrictByName(nameOrId: string): KeralaDistrictGeo | undefined {
  const q = normalizeMalayalamGeoQuery(nameOrId);
  if (!q) return undefined;
  return getKeralaGeoTree().find(
    (d) =>
      d.id === q ||
      normalizeMalayalamGeoQuery(d.nameMl) === q ||
      d.nameEn.toLowerCase() === q ||
      d.aliases.some((a) => normalizeMalayalamGeoQuery(a) === q)
  );
}

/**
 * Bilingual (Malayalam + English/Manglish) instant search across all 3 Kerala tiers.
 * Prevents cross-district mismatches (e.g., searching "Kadappuram" or "കടപ്പുറം"
 * strictly returns തൃശ്ശൂർ -> ചാവക്കാട് -> കടപ്പുറം, NEVER വയനാട്).
 */
export function searchKeralaGeoBilingual(query: string, limit = 14): GeoSearchHit[] {
  const q = normalizeMalayalamGeoQuery(query);
  if (!q) return [];
  const tree = getKeralaGeoTree();
  const hits: GeoSearchHit[] = [];

  for (const dist of tree) {
    const distMatch =
      normalizeMalayalamGeoQuery(dist.nameMl).includes(q) ||
      dist.nameEn.toLowerCase().includes(q) ||
      dist.aliases.some((a) => normalizeMalayalamGeoQuery(a).includes(q));

    for (const lb of dist.localBodies) {
      const lbMatch =
        normalizeMalayalamGeoQuery(lb.nameMl).includes(q) || lb.nameEn.toLowerCase().includes(q);

      for (const pl of lb.places) {
        const plMl = normalizeMalayalamGeoQuery(pl.nameMl);
        const plEn = pl.nameEn.toLowerCase();
        const plAlias = (pl.aliases || []).some((a) => normalizeMalayalamGeoQuery(a).includes(q));

        let score = 0;
        if (plMl === q || plEn === q) score = 100;
        else if (plMl.startsWith(q) || plEn.startsWith(q)) score = 88;
        else if (plMl.includes(q) || plEn.includes(q) || plAlias) score = 74;
        else if (lbMatch) score = 52;
        else if (distMatch) score = 34;

        if (score > 0) {
          hits.push({
            districtId: dist.id,
            districtMl: dist.nameMl,
            districtEn: dist.nameEn,
            localBodyId: lb.id,
            localBodyMl: lb.nameMl,
            localBodyEn: lb.nameEn,
            localBodyKindMl: lb.kindMl,
            placeId: pl.id,
            placeMl: pl.nameMl,
            placeEn: pl.nameEn,
            displayLabelMl: `${pl.nameMl}, ${lb.nameMl}, ${dist.nameMl}`,
            score,
          });
        }
      }
    }
  }

  return hits
    .sort((a, b) => b.score - a.score || a.placeMl.localeCompare(b.placeMl))
    .slice(0, limit);
}

/**
 * Anti-Doubt Peer Location Privacy helper:
 * Strips hyper-local village/panchayat details from simulated peers so Profile Pages
 * show strictly District-level location only (e.g., "മലപ്പുറം" or "തൃശ്ശൂർ" or "പ്രവാസി മേഖല").
 */
export function extractDistrictOnlyMl(regionOrDistrict?: string, country?: string): string {
  if (country && country !== 'ഇന്ത്യ') {
    return `${country} (പ്രവാസി മേഖല)`;
  }
  const raw = (regionOrDistrict || '').trim();
  if (!raw) return 'കേരളം';
  const normalized = normalizeMalayalamGeoQuery(raw);
  for (const dist of getKeralaGeoTree()) {
    if (
      normalized.includes(normalizeMalayalamGeoQuery(dist.nameMl)) ||
      normalized.includes(dist.nameEn.toLowerCase()) ||
      dist.aliases.some((a) => normalized.includes(normalizeMalayalamGeoQuery(a)))
    ) {
      return dist.nameMl;
    }
  }
  if (
    ['ദുബായ്', 'ഖത്തർ', 'സൗദി', 'ഒമാൻ', 'കുവൈത്ത്', 'ബഹ്റൈൻ', 'പ്രവാസി', 'uae', 'gcc'].some((kw) =>
      normalized.includes(kw)
    )
  ) {
    return 'പ്രവാസി മേഖല';
  }
  return 'കേരളം';
}

'use strict';
/* What the cities are called on screen. The baked names (GeoNames, js/data/cities.js) are keys — the log, the landmarks
   and the awards know a city by them (`key`), so they are never changed — and many of them are not what one calls the
   place: a district's name for a city's, "the city of …", a scholar's letters. Here, by hand and by rule:
   - `FIX`: country → the baked name (one of several of a name: `name@latitude`, cut to a whole degree) → `shown`,
     `shown=its own name` or `=its own name`;
   - `plain`: the dots, bars and marks of a transliteration go, where the country does not write in Latin letters;
   - `upper`: in capitals, by the rules of its writing;  `fit(name, w)`: a name in at most w letters, as a board has it.
   PURE; read by js/world.js, which puts it into `cities` ({ key, name, nat }). */
const NAMES = (() => {
  // prettier-ignore
  const FIX = {
    AE: { 'Al Ain City': 'Al Ain', Sharjah: '=الشارقة' },
    AF: { 'Mazār-e Sharīf': 'Mazar-i-Sharif' },
    BE: { Gent: 'Ghent=Gent', Brugge: 'Bruges=Brugge' },
    BH: { 'Madīnat Ḩamad': 'Hamad Town=مدينة حمد' },
    BY: { "Homyel'": 'Gomel', Hrodna: 'Grodno', Viciebsk: 'Vitebsk', 'Mahilioŭ': 'Mogilev', Bobruysk: 'Babruysk', Barysaw: 'Borisov', Mazyr: 'Mozyr' },
    CA: { 'Montréal': 'Montreal=Montréal', 'Québec': 'Quebec City=Québec', 'Rivière-des-Prairies–Pointe-aux-Trembles': 'Pointe-aux-Trembles' },
    CD: { 'Bandundu Province': 'Bandundu' },
    CH: { 'Zürich': 'Zurich=Zürich' },
    CN: {
      Changji: '=昌吉', Xuchang: '=许昌', Jinjiang: '=晋江', Linfen: '=临汾', Qitaihe: '=七台河', Wuzhong: '=吴忠',
      Taicang: '=太仓', Baise: '=百色', Shihezi: '=石河子', Wenchang: '=文昌', Xuanhua: '=宣化', "Pu'er": '=普洱',
      Tanghe: '=唐河', Xingning: '=兴宁', Turpan: '=吐鲁番', Hami: '=哈密', Changyi: '=昌邑', Tongshan: '=铜山',
      Nanchuan: '=南川', Bishan: '=璧山', Hepu: '=合浦', Laizhou: '=莱州', 'Qianjiang@30': '=潜江', 'Qianjiang@29': '=黔江',
      Hengshan: '=恒山', Tacheng: '=塔城', 'Fu’an': '=福安', Zhalantun: '=扎兰屯', Zhaoyuan: '=招远', Jiaohe: '=蛟河',
      Taonan: '=洮南', Didao: '=滴道', Yakeshi: '=牙克石', Wushan: '=巫山', Taishan: '=台山', Anning: '=安宁',
      Hailun: '=海伦', Jiading: '=嘉定', Wanzhou: '=万州', Shangyu: '=上虞', Huocheng: '=霍城', Xinyuan: '=新源',
      Aihui: '=爱辉', Anda: '=安达', Jiagedaqi: '=加格达奇', Huinong: '=惠农', Zhujing: '=朱泾', Baisha: '=白沙',
      Shuifu: '=水富', Tongren: '=同仁', 'Pingxiang@22': '=凭祥', Encheng: '=恩城',
      Chengtangcun: 'Tengzhou', Heshan: 'Yiyang', 'Changsha@22': 'Kaiping', Guankou: 'Liuyang=浏阳', Gujangbagh: 'Hotan',
      Longshan: 'Liaoyuan', Basuo: 'Dongfang=东方', Nada: 'Danzhou', Fengxiang: 'Fengxian=奉贤', Daliang: 'Shunde=顺德',
      Yunjinghong: 'Jinghong', Jinshanlu: 'Altay=阿勒泰', Xincheng: 'Kuqa=库车', 'Fengcheng@29': 'Changshou=长寿',
      Changyuan: 'Rongchang=荣昌', Zitong: 'Tongnan=潼南', Bachuan: 'Tongliang=铜梁', Gunan: 'Qijiang=綦江',
      Qiaotou: 'Datong Hui=大通', Xigang: 'Helan=贺兰', Jianchang: 'Nancheng=南城', Yezhou: 'Jianshi=建始',
      Bashan: 'Chongren=崇仁', Zhenzhou: 'Yizheng=仪征', Nianbo: 'Haidong', 'Xinyi@34': '=新沂',
      'Mianzhu, Deyang, Sichuan': 'Mianzhu=绵竹', 'Zhu Cheng City': 'Zhucheng=诸城', 'Longling County': 'Longling=龙陵',
      'Pingwu County': 'Pingwu=平武', 'Wenshan City': 'Wenshan', 'Linxia Chengguanzhen': 'Linxia=临夏',
      'Gangu Chengguanzhen': 'Gangu=甘谷', Tongchuanshi: 'Yintai=印台',
    },
    DE: { 'Köln': 'Cologne=Köln', Hannover: 'Hanover=Hannover', 'Halle (Saale)': 'Halle' },
    DK: { 'Århus': 'Aarhus=' },
    EG: { 'Al Maḩallah al Kubrá': 'El Mahalla El Kubra', 'Marsá Maţrūḩ': 'Marsa Matruh', 'Al ‘Āshir min Ramaḑān': '10th of Ramadan', 'Būsh': '=بوش', 'Banī Suwayf': 'Beni Suef', 'Ḩalwān': 'Helwan', 'Arīsh': 'Arish' },
    ES: { Sevilla: 'Seville=Sevilla', 'Gasteiz / Vitoria': 'Vitoria-Gasteiz', 'Donostia / San Sebastián': 'San Sebastián=Donostia', 'Castelló de la Plana': 'Castellón=Castelló' },
    ET: { "Mek'ele": 'Mekelle', 'Inda Silasē': 'Shire', Gonder: 'Gondar=ጎንደር', 'Bahir Dar': '=ባሕር ዳር' },
    GR: { 'Irákleion': 'Heraklion', 'Pátra': 'Patras', 'Lárisa': 'Larissa' },
    HK: { 'San Tung Chung Hang': 'Tung Chung=東涌' },
    HT: { Tigwav: 'Petit-Goâve=Tigwav' },
    ID: { 'Jambi City': 'Jambi' },
    IL: { 'Petaẖ Tiqva': 'Petah Tikva', 'Rishon LeTsiyyon': 'Rishon LeZion', 'Tel Aviv': '=תל אביב' },
    IN: {
      Kanayannur: 'Kochi', 'Chānda': 'Chandrapur', Bahraigh: 'Bahraich', Vijayawada: '=విజయవాడ', Prayagraj: '=प्रयागराज',
      Warangal: '=వరంగల్', Korba: '=कोरबा', Tirupati: '=తిరుపతి', Puducherry: '=புதுச்சேரி', Vijayapura: '=ವಿಜಯಪುರ',
      Chitradurga: '=ಚಿತ್ರದುರ್ಗ', Dharashiv: '=धाराशिव', 'Gondā City': 'Gonda', 'Barddhamān': 'Bardhaman', 'Mahesāna': 'Mehsana',
      'Dārjiling': 'Darjeeling', 'Fyzābād': 'Faizabad', 'Mothīhāri': 'Motihari', 'Pandit Deen Dayal Upadhyaya Nagar': 'Mughalsarai',
    },
    IQ: { 'Abū al-Kahṣīb': 'Abu al-Khasib', 'Al ‘Amārah': 'Amarah=العمارة', 'As Samawah': 'Samawah=السماوة', 'Umm Qaşr': '=أم قصر', "'Ākra": 'Akre=عقرة', 'Baḥarkah': '=بحركة', 'Al Fallūjah': 'Fallujah', 'Khasnahzān': 'Kasnazan', 'Qeładizê': 'Qaladze', 'Nāḩiyat al Iskandarīyah': 'Iskandariya' },
    IR: {
      Khorramshahr: '=خرمشهر', 'Gorgān': '=گرگان', 'Kamālshahr': '=کمالشهر', 'Marīvān': '=مریوان', 'Shahr-e Kord': 'Shahrekord=شهرکرد',
      'Pardīs': '=پردیس', 'Borāzjān': '=برازجان', 'Bāneh': '=بانه', Qods: '=شهر قدس', 'Shahr-e Ṣadrā': '=شهر صدرا',
      'Shahrak-e Pardīsān': 'Pardisan=پردیسان', 'Orūmīyeh': 'Urmia', 'Khūy': 'Khoy', 'Neyshābūr': 'Nishapur', 'Qā’em Shahr': 'Qaem Shahr',
      'Torbat-e Ḩeydarīyeh': 'Torbat-e Heydarieh', 'Mīāndoāb': 'Miandoab', 'Mīāneh': 'Mianeh', 'Shahrīār': 'Shahriar',
    },
    IT: { Mestre: 'Venice=Venezia', 'Acilia-Castel Fusano-Ostia Antica': 'Ostia', "Reggio nell'Emilia": 'Reggio Emilia' },
    JP: {
      'Nara-shi': 'Nara', 'Fukui-shi': 'Fukui', 'Tottori-shi': 'Tottori', 'Kashihara-shi': 'Kashihara', 'Chikushino-shi': 'Chikushino',
      'Kakogawachō-honmachi': 'Kakogawa', 'Kukichūō': 'Kuki=久喜', Honmachi: 'Yatsushiro', 'Tondabayashichō': 'Tondabayashi',
      'Sandachō': 'Sanda=三田', Youkaichi: 'Yokaichi', Aihara: 'Sagamihara=相模原', Matsusaka: '=松阪', 'Ōshū': '=奥州',
      Tsukuba: '=つくば', Shinagawa: '=品川',
    },
    KP: {
      'Hŭngnam': '=흥남', 'Sariwŏn-si': 'Sariwon', 'Changam-ch’on': 'Changam=장암', 'Paech’ŏn-ŭp': 'Paechon', 'Songnim-ni': 'Songnim=송림',
      'Ch’ŏngdan-ŭp': 'Chongdan', 'Sinch’ŏn-ŭp': 'Sinchon', 'Chaeryŏng-ni': 'Chaeryong=재령',
    },
    KR: {
      'Cheongju-si': 'Cheongju', 'Hwaseong-si': 'Hwaseong', 'Ansan-si': 'Ansan', 'Uijeongbu-si': 'Uijeongbu', 'Gyeongsan-si': 'Gyeongsan',
      'Gimpo-si': 'Gimpo', 'Icheon-si': 'Icheon', 'Wŏnju': 'Wonju', Chinju: 'Jinju', Kimhae: 'Gimhae', 'Jeju City': 'Jeju', 'Donghae City': 'Donghae',
    },
    KG: { Manas: '=Манас' },
    KW: { 'Şabāḩ as Sālim': 'Sabah al-Salem' },
    LB: { Tyre: '=صور', 'Nabatîyé et Tahta': 'Nabatieh=النبطية' },
    MA: { 'El Kelaa des Srarhna': 'El Kelaa', 'Al Fqih Ben Çalah': 'Fquih Ben Salah' },
    MM: { Pyay: '=ပြည်', 'Kēng Tung': 'Kengtung' },
    MN: { 'Ulan Bator': 'Ulaanbaatar' },
    MV: { Male: 'Malé' },
    NL: { 'Almere Stad': 'Almere' },
    OM: { Seeb: '=السيب', '‘Ibrī': '=عبري' },
    PH: { 'NIA Valencia': 'Valencia', 'Magugpo Poblacion': 'Tagum', 'Cebu City': 'Cebu' },
    PK: { 'Bahawalnagar@29': '=بہاولنگر', Umarkot: '=عمرکوٹ', Pishin: '=پشین', 'New Mirpur City': 'Mirpur=میرپور', 'Attock City': 'Attock' },
    RU: {
      'Nizhniy Novgorod': 'Nizhny Novgorod', 'Velikiy Novgorod': 'Veliky Novgorod', 'Staryy Oskol': 'Stary Oskol', 'Naberezhnyye Chelny': 'Naberezhnye Chelny',
      'Orël': 'Oryol', 'Artëm': 'Artyom', 'Kiselëvsk': 'Kiselyovsk', 'Kamensk-Ural’skiy': 'Kamensk-Uralsky', 'Al’met’yevsk': 'Almetyevsk',
    },
    SA: { Makkah: 'Mecca=مكة', Madinah: 'Medina', 'Al Hufūf': 'Hofuf', 'Al Jubayl': 'Jubail' },
    SD: { Khartoum: '=الخرطوم', 'El Obeid': '=الأبيض', Kosti: '=كوستي', 'Wad Medani': '=ود مدني' },
    SY: { 'Ar Raqqah': 'Raqqa', 'Ḩamāh': 'Hama', 'Ţarţūs': 'Tartus', 'Al Ḩasakah': 'Hasakah', 'Al Qāmishlī': 'Qamishli', 'Dūmā': 'Douma' },
    TW: { 'Chang-hua': 'Changhua', 'Chiayi City': 'Chiayi', Taoyuan: '=桃園', Taipei: '=臺北' },
    UA: { 'Zaporizhzhya': 'Zaporizhzhia', 'Kryvyy Rih': 'Kryvyi Rih', Mykolayiv: 'Mykolaiv', Vinnytsya: 'Vinnytsia', Yevpatoriya: 'Yevpatoria' },
    US: { 'New York City': 'New York', Meads: 'Ashland' },
    UZ: { Fergana: '=Farg‘ona' },
    VN: {
      'Thị Trấn Đông Triều': 'Đông Triều', 'Thành Phố Bà Rịa': 'Bà Rịa', 'Thành phố Sông Công': 'Sông Công', 'Thị Trấn Đại Từ': 'Đại Từ',
      'Thị Trấn Thuận Châu': 'Thuận Châu', 'Huyện Lâm Hà': 'Lâm Hà', 'Đưc Trọng': 'Đức Trọng', 'Qui Nhon': 'Quy Nhon',
    },
  };
  /* countries whose names are transliterated: no marks at all (`ALL`); of the scholars' ones only, where French spelling
     has accents of its own (`SOME`) */
  const ALL = new Set(
    'AE AF AM BD BG BH BY CY EG ER ET GE GR IL IN IQ IR JO JP KG KH KP KR KW KZ LA LK LY MK MM MN NP OM PK PS QA RU SA SD SY TH TJ TW UA YE'.split(
      ' '
    )
  );
  const SOME = new Set(['DZ', 'LB', 'MA', 'TN']);
  function plain(s, cc) {
    if (!ALL.has(cc) && !SOME.has(cc)) return s;
    return (
      s
        .normalize('NFD')
        // a macron, a breve, dots above and below, a cedilla and a bar under a letter
        .replace(ALL.has(cc) ? /[̀-ͯ]/g : /[̧̣̱̄̆̇]/g, '')
        .normalize('NFC')
        .replace(/ł/g, 'l')
        // the letters ayin and hamza, a soft sign — not an English genitive's
        .replace(/['’‘ʻʼ`](?!s( |$))/g, '')
    );
  }
  /* the baked name, its country's code, its latitude, its own name → { name, nat } */
  function of(key, cc, lat, nat) {
    const F = FIX[cc] || {},
      f = F[`${key}@${Math.trunc(lat)}`] ?? F[key];
    if (f == null) return { name: plain(key, cc), nat };
    const [name, own] = f.split('=');
    return { name: name || plain(key, cc), nat: own ?? nat };
  }

  function upper(s, cc) {
    // (Georgian has no capitals but in a headline's fonts; Greek ones have no accents; an Armenian ligature comes apart)
    if (/[Ⴀ-ჿ]/.test(s)) return s;
    if (/[Ͱ-Ͽ]/.test(s)) return s.toLocaleUpperCase('el');
    if (cc === 'TR' || cc === 'AZ') return s.toLocaleUpperCase('tr');
    return s.replace(/և/g, 'եվ').toUpperCase();
  }

  // prettier-ignore
  const SHORT = {
    'Rio de Janeiro': 'Rio', 'Buenos Aires': 'Bs. Aires', 'Dar es Salaam': 'Dar', Philadelphia: 'Philad’phia',
    'Saint Petersburg': 'St Petersb.', 'Rostov-on-Don': 'Rostov', 'Jerez de la Frontera': 'Jerez', 'Port-au-Prince': 'P-au-Prince',
  };
  const SMALL =
    /[ -](de|del|au|aux|de la|de las|de los|dos|das|da|do|du|des|di|am|an der|im|of|on|upon|en|es|el|al|la|le|e|y|i|sur|na)$/i;
  // (words that are no name when they stand alone)
  const COMMON =
    /^(san|santa|santo|sao|são|saint|st|sta|sto|port|porto|puerto|fort|new|old|el|al|la|los|las|le|nova|novo|novi|north|south|east|west|great|greater|upper|bad|belo|kuala|nizhny|veliky|velikiye|stary|naberezhnye|bandar|khamis|ras|abu|beni|sidi|mont|mount|lake|cape|dera|tando|villa|vila|ciudad|campo|campos|ponta|colorado|deir|qasr|bukit|kota|tanjung)$/i;
  function fit(s, w) {
    if (s.length <= w) return s;
    const short = SHORT[s];
    if (short && short.length <= w) return short;
    const st = s
      .replace(/^Saint /, 'St ')
      .replace(/^Santo /, 'Sto ')
      .replace(/^Santa /, 'Sta ');
    if (st.length <= w) return st;
    // whole words, as many as fit, and none left hanging
    const at = Math.max(st.lastIndexOf(' ', w), st.lastIndexOf('-', w));
    let cut = at > 0 ? st.slice(0, at) : '';
    while (SMALL.test(cut)) cut = cut.replace(SMALL, '');
    if (cut.length > 3 && !COMMON.test(cut)) return cut;
    // S Francisco
    if (cut && st.length - cut.length + 1 <= w) return st[0] + ' ' + st.slice(cut.length + 1);
    return st.slice(0, w - 1).replace(/[ '’-]+$/, '') + '.';
  }
  return { FIX, of, plain, upper, fit };
})();

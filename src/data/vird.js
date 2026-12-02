// Namaz sonrası zikir, salavât, dua ve sureler — her vakit için ortak bölüm + vakte özel katman + kapanış.
import { localizeStep, localizedDuaNotes, localizedRizik } from './vird-i18n.js'
import { BASMALA, diyanetAyah } from './quran.js'

export const NAMAZ_IDS = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']

export const NAMAZ_META = {
  sabah:  { name: 'Sabah Namazı',  vakit: 'Sabah',  sonrasi: 'Sabah namazı sonrası' },
  ogle:   { name: 'Öğle Namazı',   vakit: 'Öğle',   sonrasi: 'Öğle namazı sonrası' },
  ikindi: { name: 'İkindi Namazı', vakit: 'İkindi', sonrasi: 'İkindi namazı sonrası' },
  aksam:  { name: 'Akşam Namazı',  vakit: 'Akşam',  sonrasi: 'Akşam namazı sonrası' },
  yatsi:  { name: 'Yatsı Namazı',  vakit: 'Yatsı',  sonrasi: 'Yatsı namazı sonrası' },
}

const AYETUL_KURSI = {
  arabic: diyanetAyah(2, 255),
  latin: 'Allâhü lâ ilâhe illâ Hüve’l-Hayyü’l-Kayyûm. Lâ te’huzühû sinetün velâ nevm. Lehû mâ fissemâvâti vemâ fil-ard. Menzellezî yeşfeu indehû illâ bi’iznih. Ya’lemü mâ beyne eydîhim vemâ halfehüm. Velâ yühîtûne bişey’im min ilmihî illâ bimâ şâe. Vesi’a kürsiyyühüssemâvâti vel-ard. Velâ yeûdühû hıfzuhümâ ve hüvel-aliyyü’l-azîm.',
  note: 'Bakara Suresi’nin 255. ayeti.',
  meaning: 'Allah — O’ndan başka ilâh yoktur; diridir, kayyûmdur. O’nu ne bir uyuklama tutar ne de uyku. Göklerde ve yerde ne varsa O’nundur. O’nun izni olmaksızın katında kim şefaat edebilir? O, önlerindekini ve arkalarındakini bilir. O’nun ilminden — dilediği kadarı hariç — hiçbir şey kavrayamazlar. Kürsüsü gökleri ve yeri kaplamıştır; onların korunması O’na ağır gelmez. O yücedir, büyüktür. (Bakara 2:255)',
}

// İmam en-Nevevî'ye nisbet edilen Hıfz (korunma) Hizbi — yalnız sabah ve akşam namazlarından sonra okunur.
// Dua metni kullanıcının sağladığı baskıdan aktarılmıştır; tam İhlâs sûresi Diyanet mushaf yazımıyla gösterilir.
const HIZB_AL_HIFZ = {
  arabic: [
    'بِسْمِ اللهِ الرَّحْمَٰنِ الرَّحِيمِ',
    '«بِسْمِ اللهِ، [اللهُ أَكْبَرُ (٣)]» أَقُولُ عَلَىٰ نَفْسِي وَعَلَىٰ دِينِي وَعَلَىٰ أَهْلِي وَعَلَىٰ أَوْلَادِي وَعَلَىٰ مَالِي وَعَلَىٰ أَصْحَابِي وَعَلَىٰ أَدْيَانِهِمْ وَعَلَىٰ أَمْوَالِهِمْ أَلْفَ «بِسْمِ اللهِ، [اللهُ أَكْبَرُ (٣)]»',
    'أَقُولُ عَلَىٰ نَفْسِي وَعَلَىٰ دِينِي وَعَلَىٰ أَهْلِي وَعَلَىٰ أَوْلَادِي وَعَلَىٰ مَالِي وَعَلَىٰ أَصْحَابِي وَعَلَىٰ أَدْيَانِهِمْ وَعَلَىٰ أَمْوَالِهِمْ أَلْفَ أَلْفَ «بِسْمِ اللهِ، [اللهُ أَكْبَرُ (٣)]»',
    'أَقُولُ عَلَىٰ نَفْسِي وَعَلَىٰ دِينِي وَعَلَىٰ أَهْلِي وَعَلَىٰ أَوْلَادِي وَعَلَىٰ مَالِي وَعَلَىٰ أَصْحَابِي وَعَلَىٰ أَدْيَانِهِمْ وَعَلَىٰ أَمْوَالِهِمْ أَلْفَ أَلْفَ لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ الْعَلِيِّ الْعَظِيمِ',
    'بِسْمِ اللهِ وَبِاللهِ وَمِنْ اللهِ وَإِلَى اللهِ وَعَلَى اللهِ وَفِي اللهِ وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ الْعَلِيِّ الْعَظِيمِ',
    'بِسْمِ اللهِ عَلَىٰ دِينِي وَعَلَىٰ نَفْسِي وَعَلَىٰ أَوْلَادِي، بِسْمِ اللهِ عَلَىٰ مَالِي وَعَلَىٰ أَهْلِي، بِسْمِ اللهِ عَلَىٰ كُلِّ شَيْءٍ أَعْطَانِيهِ رَبِّي، بِسْمِ اللهِ رَبِّ السَّمَاوَاتِ السَّبْعِ وَرَبِّ الْأَرْضِينَ السَّبْعِ وَرَبِّ الْعَرْشِ الْعَظِيمِ',
    '[بِسْمِ اللهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ (٣)]',
    'بِسْمِ اللهِ خَيْرِ الْأَسْمَاءِ فِي الْأَرْضِ وَفِي السَّمَاءِ',
    'بِسْمِ اللهِ أَفْتَتِحُ وَبِهِ أَخْتَتِمُ، اللهُ اللهُ اللهُ، اللهُ رَبِّي لَا أُشْرِكُ بِهِ شَيْئًا، اللهُ اللهُ اللهُ، اللهُ رَبِّي لَا إِلَٰهَ إِلَّا اللهُ، اللهُ أَعَزُّ وَأَجَلُّ وَأَكْبَرُ مِمَّا أَخَافُ وَأَحْذَرُ',
    'بِكَ اللَّهُمَّ أَعُوذُ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ غَيْرِي، وَمِنْ شَرِّ مَا خَلَقَ رَبِّي وَذَرَأَ وَبَرَأَ',
    'وَبِكَ اللَّهُمَّ أَحْتَرِزُ مِنْهُمْ',
    'وَبِكَ اللَّهُمَّ أَعُوذُ مِنْ شُرُورِهِمْ',
    `وَبِكَ اللَّهُمَّ أَدْرَأُ فِي نُحُورِهِمْ، وَأُقَدِّمُ بَيْنَ يَدَيَّ وَأَيْدِيهِمْ: [${BASMALA} ${[1, 2, 3, 4].map((n) => diyanetAyah(112, n)).join(' ')} (٣)]`,
    'وَمِثْلُ ذَلِكَ عَنْ يَمِينِي وَعَنْ أَيْمَانِهِمْ، وَمِثْلُ ذَلِكَ عَنْ شَمَالِي وَعَنْ شَمَائِلِهِمْ، وَمِثْلُ ذَلِكَ مِنْ أَمَامِي وَأَمَامِهِمْ، وَمِثْلُ ذَلِكَ مِنْ خَلْفِي وَمِنْ خَلْفِهِمْ، وَمِثْلُ ذَلِكَ مِنْ فَوْقِي وَمِنْ فَوْقِهِمْ، وَمِثْلُ ذَلِكَ مِنْ تَحْتِي وَمِنْ تَحْتِهِمْ، وَمِثْلُ ذَلِكَ مُحِيطٌ بِي وَبِهِمْ',
    'اللَّهُمَّ إِنِّي أَسْأَلُكَ لِي وَلَهُمْ مِنْ خَيْرِكَ بِخَيْرِكَ الَّذِي لَا يَمْلِكُهُ غَيْرُكَ',
    `اللَّهُمَّ اجْعَلْنِي وَإِيَّاهُمْ فِي عِبَادِكَ وَعِيَاذِكَ وَعِيَالِكَ وَجِوَارِكَ وَأَمْنِكَ وَحِزْبِكَ وَحِرْزِكَ وَكَنَفِكَ، مِنْ شَرِّ كُلِّ شَيْطَانٍ وَسُلْطَانٍ وَإِنْسٍ وَجَانٍّ وَبَاغٍ وَحَاسِدٍ وَسَبْعٍ وَحَيَّةٍ وَعَقْرَبٍ، وَمِنْ شَرِّ كُلِّ دَابَّةٍ أَنْتَ ﴿${diyanetAyah(11, 56).slice(diyanetAyah(11, 56).indexOf("اٰخِذٌ"))}﴾`,
    'حَسْبِيَ الرَّبُّ مِنْ الْمَرْبُوبِينَ',
    'حَسْبِيَ الْخَالِقُ مِنْ الْمَخْلُوقِينَ',
    'حَسْبِيَ الرَّازِقُ مِنْ الْمَرْزُوقِينَ',
    'حَسْبِيَ السَّاتِرُ مِنْ الْمَسْتُورِينَ',
    'حَسْبِيَ النَّاصِرُ مِنْ الْمَنْصُورِينَ',
    'حَسْبِيَ الْقَاهِرُ مِنْ الْمَقْهُورِينَ',
    'حَسْبِيَ الَّذِي هُوَ حَسْبِي',
    'حَسْبِي مَنْ لَمْ يَزَلْ حَسْبِي، حَسْبِيَ اللهُ وَنِعْمَ الْوَكِيلُ',
    `حَسْبِي اللهُ مِنْ جَمِيعِ خَلْقِهِ ﴿${diyanetAyah(7, 196)}﴾`,
    `﴿${diyanetAyah(17, 45)}﴾`,
    `${diyanetAyah(17, 46)}`,
    `[فَإِنْ تَوَلَّوْا فَقُلْ ﴿${diyanetAyah(9, 129).slice(diyanetAyah(9, 129).indexOf("حَسْبِیَ"))}﴾ (٧)]`,
    '[وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ الْعَلِيِّ الْعَظِيمِ (٣)]',
    'وَصَلَّى اللهُ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ وَعَلَىٰ آلِهِ وَصَحْبِهِ وَسَلَّمَ تَسْلِيمًا كَثِيرًا إِلَىٰ يَوْمِ الدِّينِ وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    'ثُمَّ يَنْفُثُ عَنْ يَمِينِهِ ثَلَاثًا وَعَنْ يَسَارِهِ ثَلَاثًا وَأَمَامَهُ ثَلَاثًا وَخَلْفَهُ ثَلَاثًا',
    '[خَبَّأْتُ نَفْسِي فِي خَزَائِنِ بِسْمِ اللهِ، أَقْفَالُهَا ثِقَتِي بِاللهِ، مَفَاتِيحُهَا لَا قُوَّةَ إِلَّا بِاللهِ، أُدَافِعُ بِكَ اللَّهُمَّ عَنْ نَفْسِي مَا أُطِيقُ وَمَا لَا أُطِيقُ، لَا طَاقَةَ لِمَخْلُوقٍ مَعَ قُدْرَةِ الْخَالِقِ (٣)]',
    'حَسْبِيَ اللهُ وَنِعْمَ الْوَكِيلُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ الْعَلِيِّ الْعَظِيمِ',
    'وَصَلَّى اللهُ عَلَىٰ سَيِّدِنَا مُحَمَّدٍ وَعَلَىٰ آلِهِ وَصَحْبِهِ وَسَلَّمَ وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
  ],
  latin: [
    "Bismillâhirrahmânirrahîm.",
    "Bismillâh, Allâhü ekber, Allâhü ekber, Allâhü ekber. Ekûlü alâ nefsî ve alâ dînî ve alâ ehlî ve alâ evlâdî ve alâ mâlî ve alâ ashâbî ve alâ edyânihim ve alâ emvâlihim elfe bismillâh, Allâhü ekber, Allâhü ekber, Allâhü ekber.",
    "Ekûlü alâ nefsî ve alâ dînî ve alâ ehlî ve alâ evlâdî ve alâ mâlî ve alâ ashâbî ve alâ edyânihim ve alâ emvâlihim elfe elfe bismillâh, Allâhü ekber, Allâhü ekber, Allâhü ekber.",
    "Ekûlü alâ nefsî ve alâ dînî ve alâ ehlî ve alâ evlâdî ve alâ mâlî ve alâ ashâbî ve alâ edyânihim ve alâ emvâlihim elfe elfe lâ havle ve lâ kuvvete illâ billâhil aliyyil azîm.",
    "Bismillâhi ve billâhi ve minallâhi ve ilallâhi ve alallâhi ve fillâhi ve lâ havle ve lâ kuvvete illâ billâhil aliyyil azîm.",
    "Bismillâhi alâ dînî ve alâ nefsî ve alâ evlâdî, bismillâhi alâ mâlî ve alâ ehlî, bismillâhi alâ külli şey’in a‘tânîhi rabbî, bismillâhi rabbissemâvâtisseb‘i ve rabbil aradînesseb‘i ve rabbil arşil azîm.",
    "[Bismillâhillezî lâ yedurru measmihî şey’ün fil ardı ve lâ fissemâi ve hüvessemîul alîm. (3 defa)]",
    "Bismillâhi hayril esmâi fil ardı ve fissemâ.",
    "Bismillâhi eftetihu ve bihî ahtetim. Allâh, Allâh, Allâh, Allâhü rabbî lâ üşrikü bihî şey’en. Allâh, Allâh, Allâh, Allâhü rabbî lâ ilâhe illallâh. Allâhü eazzü ve ecellü ve ekberü mimmâ ehâfü ve ahzer.",
    "Bikellâhümme eûzü min şerri nefsî ve min şerri gayrî ve min şerri mâ haleka rabbî ve zerae ve berae.",
    "Ve bikellâhümme ahterizü minhüm.",
    "Ve bikellâhümme eûzü min şurûrihim.",
    "Ve bikellâhümme edraü fî nuhûrihim ve ukaddimü beyne yedeyye ve eydîhim: [Bismillâhirrahmânirrahîm. Kul hüvallâhü ehad. Allâhüssamed. Lem yelid ve lem yûled. Ve lem yekün lehû küfüven ehad. (3 defa)]",
    "Ve mislü zâlike an yemînî ve an eymânihim, ve mislü zâlike an şimâlî ve an şemâilihim, ve mislü zâlike min emâmî ve emâmihim, ve mislü zâlike min halfî ve min halfihim, ve mislü zâlike min fevkî ve min fevkihim, ve mislü zâlike min tahtî ve min tahtihim, ve mislü zâlike muhîtun bî ve bihim.",
    "Allâhümme innî es’elüke lî ve lehüm min hayrike bi hayrikellezî lâ yemlikühû gayrük.",
    "Allâhümme’c-alnî ve iyyâhüm fî ibâdike ve iyâzike ve iyâlike ve civârike ve emnike ve hizbike ve hirzike ve kenefike, min şerri külli şeytânin ve sultânin ve insin ve cânnin ve bâgin ve hâsidin ve sebüin ve hayyetin ve akrebin, ve min şerri külli dâbbetin ente âhizün binâsiyetihâ, inne rabbî alâ sırâtın müstakîm.",
    "Hasbiyer rabbü minel merbûbîn. Hasbiyel hâliku minel mahlûkîn. Hasbiyer râziku minel merzûkîn. Hasbiyessâtiru minel mestûrîn. Hasbiyennâsıru minel mensûrîn. Hasbiyel kâhiru minel makhûrîn. Hasbiyellezî hüve hasbî. Hasbî men lem yezel hasbî, hasbiyallâhü ve ni‘mel vekîl.",
    "Hasbiyallâhü min cemîi halkıhî. İnne veliyyiyallâhüllezî nezzelel kitâbe ve hüve yetevellessâlihîn.",
    "Ve izâ kara’tel kur’âne cealnâ beyneke ve beynellezîne lâ yü’minûne bil âhirati hicâben mestûrâ.",
    "Ve cealnâ alâ kulûbihim ekinneten en yefkahûhü ve fî âzânihim vakrâ. Ve izâ zekerte rabbeke fil kur’âni vahdehû vellev alâ edbârihim nüfûrâ.",
    "[Fe in tevellev fekul hasbiyallâhü lâ ilâhe illâ hüve, aleyhi tevekkeltü ve hüve rabbül arşil azîm. (7 defa)]",
    "[Ve lâ havle ve lâ kuvvete illâ billâhil aliyyil azîm. (3 defa)]",
    "Ve sallallâhü alâ seyyidinâ Muhammedin ve alâ âlihî ve sahbihî ve selleme teslîmen kesîran ilâ yevmiddîni velhamdü lillâhi rabbil âlemîn.",
    "Sümme yenfüsü an yemînihî selâsen ve an yesârihî selâsen ve emâmehû selâsen ve halfehû selâsen.",
    "[Habbe’tü nefsî fî hazâini bismillâh, akfâlühâ sikatî billâh, mefâtîhuhâ lâ kuvvete illâ billâh. Üdâfiu bikellâhümme an nefsî mâ utîku ve mâ lâ utîk, lâ tâkate li mahlûkın mea kudretil hâlik. (3 defa)]",
    "Hasbiyallâhü ve ni‘mel vekîl, ve lâ havle ve lâ kuvvete illâ billâhil aliyyil azîm.",
    "Ve sallallâhü alâ seyyidinâ Muhammedin ve alâ âlihî ve sahbihî ve sellem, velhamdü lillâhi rabbil âlemîn.",
  ],
}

const HASR5 = {
  quran: { sura: 59, from: 20, to: 24 },
  note: 'Okumadan ÖNCE 3 defa şu istiâze çekilir: أَعُوذُ بِاللَّهِ السَّمِيعِ الْعَلِيمِ مِنَ الشَّيْطَانِ الرَّجِيمِ — E’ûzü billâhi’s-semî’ıl-‘alîmi mine’ş-şeytâni’r-racîm. Sure bitene kadar SAĞ EL BAŞA KONULUR.',
}

// 5 vakitte de aynı olan bölüm
export const COMMON_STEPS = [
  {
    id: 'istigfar', title: 'İstiğfar', type: 'counter', target: 3,
    arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ، الْحَيَّ الْقَيُّومَ، وَأَتُوبُ إِلَيْهِ',
    latin: 'Estağfirullâhel’azîm ellezî lâ ilâhe illâ Hû, el-Hayye’l-Kayyûme ve etûbü ileyh.',
    meaning: 'Kendisinden başka ilâh olmayan, Hayy ve Kayyûm olan Azîm Allah’tan af dilerim ve O’na tövbe ederim.',
  },
  {
    id: 'selam', title: 'Selâm Zikri', type: 'read',
    arabic: 'اَللّٰهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    latin: 'Allâhümme ente’s-selâmü ve minke’s-selâm, tebârekte yâ ze’l-celâli ve’l-ikrâm.',
    meaning: 'Allah’ım! Sen Selâm’sın, selâm Sendendir. Ne yücesin ey Celâl ve İkrâm sahibi!',
  },
  {
    id: 'zikr-duasi', title: 'Zikir ve Şükre Yardım Duası', type: 'read',
    arabic: 'اَللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ وَلَا تَجْعَلْنِي مِنَ الْغَافِلِينَ',
    latin: 'Allâhümme e’innî ‘alâ zikrike ve şükrike ve hüsni ‘ibâdetike ve lâ tec’alnî mine’l-ğâfilîn.',
    meaning: 'Allah’ım! Seni zikretmeme, Sana şükretmeme ve Sana en güzel şekilde kulluk etmeme bana yardım et; beni gafillerden eyleme.',
  },
  {
    id: 'euzu-besmele-kursi', title: 'Eûzü-Besmele ve Âyetü’l-Kürsî', type: 'read',
    arabic: [
      'أَعُوذُ بِاللّٰهِ مِنَ الشَّيْطَانِ الرَّجِيمِ بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيمِ',
      AYETUL_KURSI.arabic,
    ],
    latin: 'E’ûzü billâhi mine’ş-şeytâni’r-racîm. Bismillâhir-rahmânir-rahîm. ' + AYETUL_KURSI.latin,
    meaning: 'Kovulmuş şeytandan Allah’a sığınırım. Rahmân ve Rahîm olan Allah’ın adıyla. Sonra Âyetü’l-Kürsî: Allah — O’ndan başka ilâh yoktur; diridir, kayyûmdur. O’nu ne bir uyuklama tutar ne de uyku. Göklerde ve yerde ne varsa O’nundur. O’nun izni olmaksızın katında kim şefaat edebilir? O, önlerindekini ve arkalarındakini bilir. O’nun ilminden — dilediği kadarı hariç — hiçbir şey kavrayamazlar. Kürsüsü gökleri ve yeri kaplamıştır; onların korunması O’na ağır gelmez. O yücedir, büyüktür. (Bakara 2:255)',
    note: 'Bakara Suresi’nin 255. ayeti.',
  },
  {
    id: 'tesbih', title: 'Sübhânallâh', type: 'counter', target: 33,
    arabic: 'سُبْحَانَ اللهِ', latin: 'Sübhânallâh',
    meaning: 'Allah’ı her türlü eksiklik ve noksanlıktan tenzih ederim.',
  },
  {
    id: 'hamd', title: 'Elhamdülillâh', type: 'counter', target: 33,
    arabic: 'اَلْحَمْدُ لِلّٰهِ', latin: 'Elhamdülillâh',
    meaning: 'Hamd, övgü ve şükür Allah’a mahsustur.',
  },
  {
    id: 'tekbir', title: 'Allâhü Ekber', type: 'counter', target: 33,
    arabic: 'اَللّٰهُ اَكْبَرُ', latin: 'Allâhü Ekber',
    meaning: 'Allah her şeyden yücedir, en büyüktür.',
  },
  {
    id: 'tahlil', title: 'Tahlil', type: 'read',
    arabic: 'لَا إِلَهَ إِلَّا اللهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ، وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    latin: 'Lâ ilâhe illallâhü vahdehû lâ şerîke leh, lehü’l-mülkü ve lehü’l-hamdü ve hüve ‘alâ külli şey’in kadîr.',
    meaning: 'Allah’tan başka ilâh yoktur; O birdir, ortağı yoktur. Mülk O’nundur, hamd O’nadır; O her şeye hakkıyla gücü yetendir.',
  },
  {
    id: 'dua', title: 'Dua', type: 'read',
    note: 'Sonra dua edilir.',
  },
  {
    id: 'la-ilahe', title: 'Lâ ilâhe illallâh', type: 'counter', target: 20,
    arabic: 'لَا إِلَهَ إِلَّا اللّٰهُ', latin: 'Lâ ilâhe illallâh',
    note: 'En az 20 defa okunur; vakit varsa 200 defa.',
    meaning: 'Allah’tan başka ilâh yoktur.',
  },
  {
    id: 'salavat', title: 'Salâvat-ı Şerîfe', type: 'read',
    latin: [
      'Allâhümme salli ve sellim ve bârik ‘alâ seyyidinâ Muhammedin ve ‘alâ âlihî ‘adede in’âmillâhi ve ifdâlih.',
      'Allâhümme salli ve sellim ve bârik ‘alâ habîbinâ Muhammedin ve ‘alâ âlihî ‘adede in’âmillâhi ve ifdâlih.',
      'Allâhümme salli ve sellim ve bârik ‘alâ es’adinâ Muhammedin ve ‘alâ âlihî ‘adede in’âmillâhi ve ifdâlih.',
      'Allâhümme salli ve sellim ve bârik ‘alâ şefî’inâ Muhammedin ve ‘alâ âlihî ‘adede in’âmillâhi ve ifdâlih.',
    ],
    arabic: [
      'اَللّٰهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى اٰلِهِ عَدَدَ إِنْعَامِ اللّٰهِ وَإِفْضَالِهِ',
      'اَللّٰهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى حَبِيبِنَا مُحَمَّدٍ وَعَلَى اٰلِهِ عَدَدَ إِنْعَامِ اللّٰهِ وَإِفْضَالِهِ',
      'اَللّٰهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى أَسْعَدِنَا مُحَمَّدٍ وَعَلَى اٰلِهِ عَدَدَ إِنْعَامِ اللّٰهِ وَإِفْضَالِهِ',
      'اَللّٰهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى شَفِيعِنَا مُحَمَّدٍ وَعَلَى اٰلِهِ عَدَدَ إِنْعَامِ اللّٰهِ وَإِفْضَالِهِ',
    ],
    meaning: [
      'Allah’ım! Nimetlerin ve lütufların sayısınca Efendimiz Muhammed’e ve âline salât, selâm ve bereket ihsan eyle.',
      'Allah’ım! Nimetlerin ve lütufların sayısınca Sevgilimiz Muhammed’e ve âline salât, selâm ve bereket ihsan eyle.',
      'Allah’ım! Nimetlerin ve lütufların sayısınca en bahtiyarımız Muhammed’e ve âline salât, selâm ve bereket ihsan eyle.',
      'Allah’ım! Nimetlerin ve lütufların sayısınca Şefaatçimiz Muhammed’e ve âline salât, selâm ve bereket ihsan eyle.',
    ],
  },
  {
    id: 'salaten-tuncinâ', title: 'Salâten Tüncînâ', type: 'read',
    arabic: 'صَلَاةً تُنْجِينَا بِهَا مِنْ جَمِيعِ الْأَهْوَالِ وَالْاٰفَاتِ وَتَقْضِي لَنَا بِهَا جَمِيعَ الْحَاجَاتِ وَتُطَهِّرُنَا بِهَا مِنْ جَمِيعِ السَّيِّئَاتِ وَتَرْفَعُنَا بِهَا عِنْدَكَ أَعْلَى الدَّرَجَاتِ وَتُبَلِّغُنَا بِهَا أَقْصَى الْغَايَاتِ مِنْ جَمِيعِ الْخَيْرَاتِ فِي الْحَيَاةِ وَبَعْدَ الْمَمَاتِ بِرَحْمَتِكَ يَا أَرْحَمَ الرَّاحِمِينَ',
    latin: 'Salâten tüncînâ bihâ min cemî’il-ehvâli ve’l-âfât. Ve takdî lenâ bihâ cemî’al-hâcât. Ve tütahhirunâ bihâ min cemî’is-seyyiât. Ve terfe’unâ bihâ ‘ındeke a’led-deracât. Ve tübelliğunâ bihâ aksal-ğâyât, min cemî’il-hayrât fi’l-hayâti ve ba’de’l-memât. Birahmetike yâ erhamer-râhimîn.',
    meaning: 'Bize onunla her türlü korku ve âfetten kurtuluşu, bütün ihtiyaçlarımızın yerine gelmesini, her türlü günahtan temizlenmemizi, Senin katında en yüce derecelere yükselmemizi ve dünya ile âhirette tüm hayırların en son gayelerine ulaşmamızı ihsan edeceğin bir salât… Rahmetin hakkı için ey merhametlilerin en merhametlisi!',
  },
]

export const RIZIK_DUASI = {
      id: 'rizik-duasi', title: 'Rızık Duası', type: 'read',
      arabic: [
        'اللَّهُمَّ يَا مَنْ هُوَ هَكَذَا وَلَا يَزَالُ، أَسْأَلُكَ بِأَزَلِيَّتِكَ فِي دَيْمُومِيَّةِ وَحْدَانِيَّتِكَ، وَبِكُلِّ آلَائِكَ، وَبِقِدَمِ ذَاتِكَ الْكَرِيمَةِ،',
        'بِجَلَالِ الْجَلَالِ، بِكَمَالِ الْكَمَالِ، بِقَهْرِ قَهْرِ مَيْمُونِ وَحْدَانِيَّتِكَ، بِحَقِّ صَمَدَانِيَّتِكَ، يَا أَوَّلُ يَا آخِرُ،',
        'بِالْحَوْلِ وَالطَّوْلِ، وَالْهَيْبَةِ وَالْعَظَمَةِ وَالْعَرْشِ وَالْكُرْسِيِّ، وَبِجَاهِ سَيِّدِنَا مُحَمَّدٍ الْقُرَشِيِّ (صلى الله عليه وسلم)؛',
        'أَنْ تُيَسِّرَ لِي رِزْقِي بِلَا تَعَبٍ وَلَا مَنٍّ مِنْ أَحَدٍ،',
        'وَاجْعَلْهُ سَبَبًا لِعُبُودِيَّتِكَ، وَمُشَاهَدَةً لِأَحْكَامِ الرُّبُوبِيَّةِ،',
        'وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ وَلَا أَقَلَّ مِنْ ذَلِكَ أَلَا إِلَى اللهِ تَصِيرُ الْأُمُورُ',
      ],
      latin: [
        'Allâhümme yâ men hüve hâkezâ ve lâ yezâl, es’elüke bi-ezeliyyetike fî deymûmiyyeti vahdâniyyetike ve bi-külli âlâike ve bi-kıdemi zâtike’l-kerîmeti,',
        'bi-celâli’l-celâli, bi-kemâli’l-kemâli, bi-kahri kahri meymûni vahdâniyyetike bi-hakkı samedâniyyetike, yâ Evvelü yâ Âhiru,',
        'bi’l-havli ve’t-tavli ve’l-heybeti ve’l-‘azameti ve’l-‘arşi ve’l-kürsiyyi, ve bi-câhi seyyidinâ Muhammedini’l-Kuraşiyyi (sallallâhu aleyhi ve sellem);',
        'en tüyessira lî rızkî bilâ te’abin ve lâ mennin min ehadin,',
        'vec’alhü sebeben li-‘ubûdiyyetike ve müşâhedeten li-ahkâmi’r-rubûbiyyeti,',
        've lâ tekilnî ilâ nefsî tarfete ‘aynin ve lâ ekalle min zâlik. Elâ ilallâhi tesîru’l-umûr.',
      ],
      meaning: 'Allah’ım! Ezelîliğinle, birliğinin devamlılığıyla, bütün nimetlerinle; celâlinin celâli, kemâlinin kemâli hürmetine; Samedâniyetinin hakkı için; yâ Evvel, yâ Âhir; kudret, kuvvet, heybet, azamet, Arş ve Kürsî hürmetine; Efendimiz Muhammed el-Kuraşî’nin (s.a.v.) câhı hakkına: rızkımı hiçbir yorgunluk çekmeden, hiç kimsenin minneti olmaksızın kolaylaştırmanı; onu kulluğuma ve rubûbiyet hükümlerini müşahede etmeme vesile kılmanı; beni bir göz kırpması — hatta ondan daha azı — kadar bile nefsime bırakmamanı Senden dilerim. Bilesiniz ki bütün işler Allah’a döner.',
      endNote: { text: 'Dua bittikten sonra İKİ ÂYET geriden başla:', ayahs: [74, 75], tail: 'âyetlerinden itibaren Vâkıa sûresini sonuna kadar oku.' },
    }

const HASR5_STEP = (id) => ({ id, title: 'Haşr Suresi’nin Son 5 Ayeti', type: 'read', ...HASR5 })

// Namaza özel katman
const PRAYER_STEPS = {
  sabah: [
    {
      id: 'celal-21', title: 'Yâ Ze’l-Celâli ve’l-İkrâm', type: 'counter', target: 21,
      arabic: 'يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', latin: 'Yâ ze’l-celâli ve’l-ikrâm',
      note: 'Yâsîn okunmadan önce 21 defa çekilir.',
      meaning: 'Ey Celâl ve İkrâm sahibi!',
    },
    {
      id: 'yasin', title: 'Yâsîn Suresi (36)', type: 'read',
      quran: { sura: 36 },
      note: `58. ayetine gelindiğinde bu ayet 12 defa tekrar edilir: ${diyanetAyah(36, 58)} — Selâmün kavlen min rabbin rahîm.`,
    },
    HASR5_STEP('hasr-sabah'),
  ],
  ogle: [
    {
      id: 'nuh', title: 'Nuh Suresi (71)', type: 'read', optional: true,
      quran: { sura: 71 },
      note: 'Öğle namazı sonrası okunacak özel bir sure yoktur, ancak isteyen Nuh Suresi’ni okuyabilir.',
    },
  ],
  ikindi: [
    { id: 'nebe', title: 'Nebe Suresi (78)', type: 'read', quran: { sura: 78 } },
  ],
  aksam: [
    {
      id: 'vakia', title: 'Vâkıa Suresi (56)', type: 'read',
      quran: { sura: 56 },
      hotAyat: 76, hotStep: 'rizik-duasi', highlightAyat: [74, 75],
      note: `76. ayete gelindiğinde ayetin altındaki “Rızık Duasını Oku” düğmesine dokun — dua yeni pencerede açılır. Dua bittikten sonra iki ayet geriden (74. ayet: ${diyanetAyah(56, 74)}) devam et ve sûre sonuna kadar oku.`,
    },
    {
      id: 'esma-7', title: 'Esmâ-i Hüsnâ (7)', type: 'counter', target: 4,
      arabic: 'كَرِيمٌ، بَاسِطٌ، فَتَّاحٌ، رَزَّاقٌ، غَنِيٌّ، مُغْنِي، مُتَفَضِّلٌ',
      latin: 'Kerîmün, Bâsitun, Fettâhun, Rezzâkun, Ganiyyun, Muğnî, Mütefaddılun',
      meaning: 'Kerîm (Cömert), Bâsit (Genişleten/Açan), Fettâh (Fetheden), Rezzâk (Rızık veren), Ganiyy (Zengin), Muğnî (Zenginleştiren), Mütefaddıl (Lütfeden).',
    },
    HASR5_STEP('hasr-aksam'),
  ],
  yatsi: [
    { id: 'mulk', title: 'Mülk Suresi (67)', type: 'read', quran: { sura: 67 } },
    { id: 'amenerrasulu', title: 'Âmenerrasûlü (Bakara 2:285–286)', type: 'read', quran: { sura: 2, from: 285, to: 286 } },
  ],
}

export const CLOSING_STEP = {
  id: 'fatiha-ruh', title: 'Fâtiha-i Şerîfe', type: 'read',
  quran: { sura: 1 },
  // Kullanıcının paylaştığı okunuş, q/k gösterimine uyarlanmıştır; bkz. tests/QURAN_SOURCES.md.
  latin: 'Bismillâhirrahmânirrahîm. Elhamdu lillâhi rabbil âlemîn. Errahmânirrahîm. Mâliki yevmiddîn. İyyâke na’budu ve iyyâke neste’în. İhdinas sırâtal musteqîm. Sırâtallezîne en’amte aleyhim ğayril mağdûbi aleyhim ve leddâllîn.',
  note: 'Efendimiz ﷺ’in ruhuna, Ehl-i Beyt’e, Sahabe’ye, Kadiri silsilesine, Şeyh Abdülkadir Geylânî (k.s.) Hz.’nin ve tüm mümin ve müminatın ruhlarına okunur.',
}

const HIZB_MEANING = [
    "İmam Nevevî’ye nispet edilen duanın serbest Türkçe anlamıdır. Köşeli parantez içindeki sayılar ilgili bölümün tekrarını gösterir.",
    "Rahmân ve Rahîm olan Allah’ın adıyla.",
    "Allah’ın adıyla. Allah en büyüktür, Allah en büyüktür, Allah en büyüktür. Kendim, dinim, ailem, çocuklarım, malım, dostlarım, onların dinleri ve malları üzerine bin “Allah’ın adıyla” derim. Allah en büyüktür, Allah en büyüktür, Allah en büyüktür.",
    "Kendim, dinim, ailem, çocuklarım, malım, dostlarım, onların dinleri ve malları üzerine bin kere bin “Allah’ın adıyla” derim. Allah en büyüktür, Allah en büyüktür, Allah en büyüktür.",
    "Kendim, dinim, ailem, çocuklarım, malım, dostlarım, onların dinleri ve malları üzerine bin kere bin “Güç ve kuvvet ancak yüce ve büyük Allah iledir” derim.",
    "Allah’ın adıyla, Allah ile, Allah’tan, Allah’a, Allah üzerine ve Allah’ta. Güç ve kuvvet ancak yüce ve büyük Allah iledir.",
    "Allah’ın adıyla dinim, kendim ve çocuklarım üzerine; Allah’ın adıyla malım ve ailem üzerine; Allah’ın adıyla Rabbimin bana verdiği her şey üzerine. Yedi göğün, yedi yerin ve büyük Arş’ın Rabbi olan Allah’ın adıyla.",
    "[Allah’ın adıyla ki O’nun adıyla birlikte yerde ve gökte hiçbir şey zarar veremez. O, her şeyi işiten ve bilendir. (3 defa)]",
    "Yerde ve gökte isimlerin en hayırlısı olan Allah’ın adıyla.",
    "Allah’ın adıyla başlar, O’nunla bitiririm. Allah, Allah, Allah; Allah benim Rabbimdir, O’na hiçbir şeyi ortak koşmam. Allah, Allah, Allah; Allah benim Rabbimdir, Allah’tan başka ilâh yoktur. Allah, korktuğum ve sakındığım her şeyden daha aziz, daha yüce ve daha büyüktür.",
    "Allah’ım! Nefsimin şerrinden, başkasının şerrinden ve Rabbimin yarattığı, yeryüzüne yaydığı ve var ettiği şeylerin şerrinden Sana sığınırım.",
    "Allah’ım! Seninle onlardan korunurum.",
    "Allah’ım! Onların şerlerinden Sana sığınırım.",
    "Allah’ım! Seninle onları karşılar, kendimin ve onların önüne şunu koyarım: [Rahmân ve Rahîm olan Allah’ın adıyla. De ki: O Allah birdir. Allah Samed’dir (her şey O’na muhtaçtır, O hiçbir şeye muhtaç değildir). O doğurmamış ve doğurulmamıştır. Hiçbir şey O’na denk değildir. (3 defa)]",
    "Aynısı benim ve onların sağından, benim ve onların solundan, benim ve onların önünden, benim ve onların arkasından, benim ve onların üstünden, benim ve onların altından; aynısı beni ve onları kuşatır.",
    "Allah’ım! Kendim ve onlar için Senin hayrından, Senden başkasının sahip olmadığı hayrınla isterim.",
    "Allah’ım! Beni ve onları kullarının, himayenin (iyâz), ailenin (iyâl), komşuluğunun (civâr), güvenliğinin, hizbinin, korumanın (hirz) ve sığınağının (kenef) içine al. Her şeytanın, sultanın, insanın, cinnin, azgının, hasetçinin, yırtıcı hayvanın, yılanın ve akrebin şerrinden ve perçeminden tuttuğun her canlının şerrinden koru. Şüphesiz Rabbim dosdoğru bir yol üzeredir. (Hûd 11:56’dan)",
    "Rab edinilenler karşısında Rabbim bana yeter. Yaratılanlar karşısında Yaratan bana yeter. Rızık verilenler karşısında Rızık Veren bana yeter. Örtülenler karşısında Örten bana yeter. Yardım edilenler karşısında Yardım Eden bana yeter. Kahredilenler karşısında Kahreden bana yeter. Bana yeter olan bana yeter. Daima bana yeter olan bana yeter; Allah bana yeter, O ne güzel vekildir.",
    "Bütün yarattıklarına karşı Allah bana yeter. Şüphesiz benim velim, Kitab’ı indiren Allah’tır; O, salihlerin velisidir. (A‘râf 7:196)",
    "Kur’an okuduğunda seninle ahirete inanmayanlar arasına gizli bir perde koyarız. (İsrâ 17:45)",
    "Onu anlamamaları için kalplerine örtüler, kulaklarına ağırlık koyarız. Kur’an’da yalnız Rabbini andığında arkalarına dönüp kaçarlar. (İsrâ 17:46)",
    "[Eğer yüz çevirirlerse de ki: Allah bana yeter. O’ndan başka ilâh yoktur. Ben O’na tevekkül ettim; O, büyük Arş’ın Rabbidir. (Tevbe 9:129’dan; 7 defa)]",
    "[Güç ve kuvvet ancak yüce ve büyük Allah iledir. (3 defa)]",
    "Allah, Efendimiz Muhammed’e, ailesine ve ashabına din gününe kadar çokça salât ve selâm eylesin. Hamd âlemlerin Rabbi Allah’a mahsustur.",
    "Sonra sağına, soluna, önüne ve arkasına üçer defa üfler.",
    "[Kendimi “Allah’ın adıyla” hazinelerine gizledim. Onların kilitleri Allah’a güvenim, anahtarları “Kuvvet ancak Allah iledir” sözüdür. Allah’ım! Gücümün yettiğini ve yetmediğini Seninle kendimden defederim. Yaratan’ın kudreti karşısında hiçbir yaratılmışın gücü yoktur. (3 defa)]",
    "Allah bana yeter; O ne güzel vekildir. Güç ve kuvvet ancak yüce ve büyük Allah iledir.",
    "Allah, Efendimiz Muhammed’e, ailesine ve ashabına salât ve selâm eylesin. Hamd âlemlerin Rabbi Allah’a mahsustur.",
]

const DUA_NOTE_EMPTY = 'Sonra dua edilir.'
const DUA_NOTE_SABAH_AKSAM = 'Sabah ve akşam namazları sonrası: İmam Nevevî’ye nispet edilen Hıfz Hizbi. Köşeli parantezlerdeki sayılar tekrarları gösterir. “Sümme yenfüsü” kısmı dua değil, dört yöne üçer defa üfleme talimatıdır.'

function duaStepFor(prayerId, lang = 'tr') {
  const notes = localizedDuaNotes(lang)
  if (prayerId === 'sabah' || prayerId === 'aksam') {
    return localizeStep({
      id: 'dua', title: 'Dua', type: 'read',
      arabic: HIZB_AL_HIFZ.arabic,
      latin: HIZB_AL_HIFZ.latin,
      meaning: HIZB_MEANING, meaningLanguage: 'tr',
      note: notes?.sabahAksam ?? DUA_NOTE_SABAH_AKSAM,
    }, lang)
  }
  return localizeStep({ id: 'dua', title: 'Dua', type: 'read', note: notes?.empty ?? DUA_NOTE_EMPTY }, lang)
}

export function getStepsFor(prayerId, lang = 'tr') {
  const common = COMMON_STEPS.map((s) => (s.id === 'dua' ? duaStepFor(prayerId, lang) : localizeStep(s, lang)))
  return [...common, ...(PRAYER_STEPS[prayerId] ?? []).map((s) => localizeStep(s, lang)), localizeStep(CLOSING_STEP, lang)]
}

export function getRizikDuasi(lang = 'tr') {
  return localizedRizik(RIZIK_DUASI, lang)
}

export const TOTAL_COMMON = COMMON_STEPS.length

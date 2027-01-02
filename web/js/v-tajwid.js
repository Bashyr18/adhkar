/* Tajwīd on a verse, on a page of its own, and in questions drawn from real verses. What is marked comes from tajwid.js.
   The wording of every rule follows al-Tajwīd al-Muyassar (King Fahd Complex, 4th ed., 1442); `p` is its page. */
(function () {
  'use strict';
  const A = window.A,
    S = A.S,
    K = A.quran,
    U = K && K.ui,
    Q = window.QURAN,
    $ = A.$,
    $$ = A.$$,
    esc = A.esc,
    ic = A.icon;
  if (!U || !A.tajwid) return;
  const N = (n) => A.fmtN(n);
  const L = (en, ar) => (A.ar() ? ar : en);
  /* Arabic words within an English line keep their own direction, so that their brackets never turn round */
  const own = (t) => String(t).replace(/\uFD3F[^\uFD3E]+\uFD3E/g, '\u2067$&\u2069');
  const pick2 = (x) => (A.ar() ? x[1] : own(x[0]));
  /* Tajwīd-only language override (persisted in S.learn.tjLang so it survives restart without touching S.prefs.lang) */
  let openSh = null;
  const getTjLang = () => {
    const v = (S.learn && S.learn.tjLang) || '';
    return v === 'ar' || v === 'en' ? v : '';
  };
  const tjAr = () => {
    const v = getTjLang();
    return v ? v === 'ar' : A.ar();
  };
  const withTj = (fn) => (A.withLang ? A.withLang(getTjLang(), fn) : fn());
  const langPill = () =>
    '<div class="seg sm tj-lang no-tr" role="group" aria-label="' +
    L('Tajwīd language', 'لغة التجويد') +
    '"><button type="button" data-a="tj-lang" data-v="en" aria-pressed="' +
    !A.ar() +
    '">EN</button><button type="button" data-a="tj-lang" data-v="ar" lang="ar" aria-pressed="' +
    A.ar() +
    '">عربي</button></div>';

  const NAMES = {
    ء: ['hamzah', 'الهمزة'],
    ا: ['alif', 'الألف'],
    ب: ['bāʾ', 'الباء'],
    ت: ['tāʾ', 'التاء'],
    ث: ['thāʾ', 'الثاء'],
    ج: ['jīm', 'الجيم'],
    ح: ['ḥāʾ', 'الحاء'],
    خ: ['khāʾ', 'الخاء'],
    د: ['dāl', 'الدال'],
    ذ: ['dhāl', 'الذال'],
    ر: ['rāʾ', 'الراء'],
    ز: ['zāy', 'الزاي'],
    س: ['sīn', 'السين'],
    ش: ['shīn', 'الشين'],
    ص: ['ṣād', 'الصاد'],
    ض: ['ḍād', 'الضاد'],
    ط: ['ṭāʾ', 'الطاء'],
    ظ: ['ẓāʾ', 'الظاء'],
    ع: ['ʿayn', 'العين'],
    غ: ['ghayn', 'الغين'],
    ف: ['fāʾ', 'الفاء'],
    ق: ['qāf', 'القاف'],
    ك: ['kāf', 'الكاف'],
    ل: ['lām', 'اللام'],
    م: ['mīm', 'الميم'],
    ن: ['nūn', 'النون'],
    ه: ['hāʾ', 'الهاء'],
    ة: ['tāʾ marbūṭah', 'التاء المربوطة'],
    و: ['wāw', 'الواو'],
    ي: ['yāʾ', 'الياء']
  };
  const nm = (c) => pick2(NAMES[c] || [c, c]);
  const up = (t) => t.replace(/^([ʿʾ]?)(.)/, (x, a, b) => a + b.toUpperCase());
  const CH = [
    ['nun', ['Nūn and tanwīn', 'النون والتنوين'], ['Nūn', 'النون']],
    ['mim', ['Mīm and ghunnah', 'الميم والغنة'], ['Mīm', 'الميم']],
    ['qalq', ['Qalqalah', 'القلقلة'], ['Qalqalah', 'القلقلة']],
    ['madd', ['Madd', 'المد'], ['Madd', 'المد']],
    ['lam', ['Lām', 'اللام'], ['Lām', 'اللام']],
    ['ra', ['Rāʾ', 'الراء'], ['Rāʾ', 'الراء']],
    ['idgham', ['Two letters merged', 'إدغام الحرفين'], ['Merged', 'الإدغام']],
    ['hafs', ['Joining, and words of their own', 'الوصل وكلمات خاصة'], ['Special', 'خاصة']]
  ];
  /* g: its chapter; n: its name; w: when it comes; h: how it is said; c: the counts; t: its letters; x: a verse that has it */
  const RULES = {
    izhar: {
      g: 'nun',
      n: ['Iẓhār Ḥalqī', 'الإظهار الحلقي'],
      w: ['Before one of the six throat letters', 'قبل أحد حروف الحلق الستة'],
      h: ['Say the nūn clearly from its place, with no added ghunnah.', 'أخرج النون من مخرجها واضحة من غير غنة زائدة.'],
      d: [
        'Why it stays clear: the tip of the tongue (nūn) is far from the throat, so no merging or hiding is needed. The six throat letters sit in three pairs: deepest (ء ه), middle (ع ح), and nearest (غ خ).',
        'سبب الإظهار بُعد مخرج النون (طرف اللسان) عن مخرج الحروف الستة (الحلق)، وهي ثلاثة أزواج: أقصاه (ء ه)، ووسطه (ع ح)، وأدناه (غ خ).'
      ],
      t: 'ءهعحغخ',
      p: 46,
      x: '1:7'
    },
    idghamGhunnah: {
      g: 'nun',
      n: ['Idghām bi-Ghunnah', 'الإدغام بغنة'],
      w: ['Before yāʾ, nūn, mīm or wāw in the next word', 'قبل الياء أو النون أو الميم أو الواو في كلمة بعدها'],
      h: ['Merge the nūn into the next letter and hold the ghunnah.', 'أدخل النون في الحرف الذي بعدها مع الغنة.'],
      m: 'يَنْمُو',
      d: [
        'With nūn and mīm the merge is complete (full shaddah); with wāw and yāʾ it is incomplete, because the letter merges while the ghunnah remains.',
        'مع النون والميم يكون الإدغام كاملًا مستكمل التشديد، ومع الواو والياء يكون ناقصًا لذهاب الحرف وبقاء صفة الغنة.'
      ],
      c: [2],
      t: 'ينمو',
      p: 47,
      x: '88:8'
    },
    idghamPlain: {
      g: 'nun',
      n: ['Idghām bi-Ghayri Ghunnah', 'الإدغام بغير غنة'],
      w: ['Before lām or rāʾ', 'قبل اللام أو الراء'],
      h: ['Merge the nūn fully into the next letter, with no ghunnah.', 'أدخل النون كلها في الحرف الذي بعدها بلا غنة.'],
      d: [
        'A complete merge: both the nūn and its ghunnah vanish into the lām or rāʾ for ease of speech, because their places and qualities are close.',
        'إدغام كامل يذهب فيه الحرف والغنة معًا مبالغةً في التخفيف، لتقارب المخرج وأكثر الصفات.'
      ],
      t: 'لر',
      p: 49,
      x: '2:5'
    },
    iqlab: {
      g: 'nun',
      n: ['Iqlāb', 'الإقلاب'],
      w: ['Before bāʾ', 'قبل الباء'],
      h: ['Turn the nūn into a hidden mīm and hold the ghunnah.', 'اقلب النون ميمًا مخفاة مع الغنة.'],
      d: [
        'Three steps at once: turning the nūn to mīm, hiding it lightly, and holding the ghunnah. Mīm is chosen because it shares the lips with bāʾ and the ghunnah with nūn.',
        'للإقلاب ثلاثة أعمال: قلب وإخفاء وغنة؛ وخصّت الميم بالقلب لمشاركتها الباء مخرجًا والنون صفةً.'
      ],
      c: [2],
      t: 'ب',
      p: 50,
      x: '2:33'
    },
    ikhfa: {
      g: 'nun',
      n: ['Ikhfāʾ Ḥaqīqī', 'الإخفاء الحقيقي'],
      w: ['Before one of the other fifteen letters', 'قبل أحد الحروف الخمسة عشر الباقية'],
      h: [
        'Between clear and merged: no shaddah, and the ghunnah is held.',
        'بين الإظهار والإدغام: بلا تشديد، مع بقاء الغنة.'
      ],
      m: 'صِفْ ذَا ثَنَا كَمْ جَادَ شَخْصٌ قَدْ سَمَا · دُمْ طَيِّبًا زِدْ فِي تُقًى ضَعْ ظَالِمَا',
      d: [
        'Each word in al-Jamzūrī’s line (Tuḥfat al-Aṭfāl) starts with one of the fifteen letters. The nūn is hidden because these letters are neither as far as the throat nor as close as idghām, so it stays between clear and merged with ghunnah.',
        'أول كل كلمة من بيت الجمزوري في التحفة حرف من حروف الإخفاء الخمسة عشر؛ وسُمّي حقيقيًّا لانعدام ذات النون وبقاء صفتها وهي الغنة، فلم يَبعُد مخرجها كبُعد حروف الإظهار ولم يقرُب كقُرب حروف الإدغام (ص ٥٠–٥٢).'
      ],
      c: [2],
      t: 'صذثكجشقسدطزفتضظ',
      p: 50,
      x: '96:16'
    },
    izharOne: {
      g: 'nun',
      n: ['Iẓhār Muṭlaq', 'الإظهار المطلق'],
      w: ['Before wāw or yāʾ inside one word', 'قبل الواو أو الياء في كلمة واحدة'],
      h: ['Say the nūn clearly. It is not merged inside a word.', 'أظهر النون، فلا تدغم في كلمة واحدة.'],
      d: [
        'Occurs in only four words in the Qurʾān: ﴿ٱلدُّنْيَا﴾, ﴿بُنْيَـٰنٌ﴾, ﴿قِنْوَانٌ﴾, and ﴿صِنْوَانٌ﴾, kept clear so they are not confused with doubled roots. ﴿يسٓ ۝ وَٱلْقُرْءَانِ﴾ and ﴿نٓ ۚ وَٱلْقَلَمِ﴾ join this ruling for Ḥafṣ via ash-Shāṭibiyyah.',
        'لا يقع في القرآن إلا في أربع كلمات: ﴿ٱلدُّنْيَا﴾ و﴿بُنْيَـٰنٌ﴾ و﴿قِنْوَانٌ﴾ و﴿صِنْوَانٌ﴾، لئلا يلتبس بالمضاعف، وتلحق بها ﴿يسٓ ۝ وَٱلْقُرْءَانِ﴾ و﴿نٓ ۚ وَٱلْقَلَمِ﴾ لحفص من طريق الشاطبية.'
      ],
      t: 'وي',
      p: 48,
      x: '2:85'
    },
    ikhfaMim: {
      g: 'mim',
      n: ['Ikhfāʾ Shafawī', 'الإخفاء الشفوي'],
      w: ['Mīm sākinah before bāʾ', 'الميم الساكنة قبل الباء'],
      h: ['Hide the mīm lightly at the lips and hold the ghunnah.', 'أخفِ الميم عند الشفتين مع الغنة.'],
      c: [2],
      t: 'ب',
      p: 53,
      x: '40:16'
    },
    idghamMim: {
      g: 'mim',
      n: ['Idghām Shafawī', 'إدغام المثلين الصغير (الميم)'],
      w: ['Mīm sākinah before another mīm', 'الميم الساكنة قبل ميم مثلها'],
      h: ['Merge the two into one mīm and hold the ghunnah.', 'أدغم الأولى في الثانية ميمًا واحدة مشددة مع الغنة.'],
      c: [2],
      t: 'م',
      p: 53,
      x: '2:29'
    },
    izharMim: {
      g: 'mim',
      n: ['Iẓhār Shafawī', 'الإظهار الشفوي'],
      w: ['Mīm sākinah before any letter but bāʾ and mīm', 'الميم الساكنة قبل بقية الحروف'],
      h: [
        'Say the mīm clearly, without ghunnah. Take most care before wāw and fāʾ.',
        'أظهر الميم من غير غنة، واحرص عليها عند الواو والفاء.'
      ],
      p: 54,
      x: '1:7',
      q: 1
    },
    ghunnah: {
      g: 'mim',
      n: ['Ghunnah', 'الغنة'],
      w: ['Nūn or mīm with a shaddah', 'النون أو الميم المشددة'],
      h: ['A sound from the nose, held at its fullest.', 'صوت يخرج من الخيشوم، وهو هنا في أكمل مراتبه.'],
      d: [
        'Five ranks from fullest to lightest (p. 42): mushaddad (shaddah) → mudgham (merged with ghunnah) → mukhfā (ikhfāʾ and iqlāb, all held two counts) → clear sākinah → vowelled (root sound only).',
        'للغنة خمس مراتب من الأكمل إلى الأخف (ص ٤٢): المشدد ← المدغم ← المخفى (بمقدار حركتين) ← الساكن المظهر ← المتحرك (أصلها فقط).'
      ],
      c: [2],
      t: 'نم',
      p: 54,
      x: '114:1'
    },
    qalqalah: {
      g: 'qalq',
      n: ['Qalqalah', 'القلقلة'],
      w: ['Qāf, ṭāʾ, bāʾ, jīm or dāl with no vowel', 'القاف أو الطاء أو الباء أو الجيم أو الدال إذا سكنت'],
      h: [
        'Let the letter bounce in its place. It is strongest on a shaddah you stop at, then on any stop, then within the verse.',
        'حرّك المخرج حتى تُسمع نبرة قوية. وأعلاها المشدد الموقوف عليه، ثم الساكن الموقوف عليه، ثم الساكن وصلًا.'
      ],
      m: 'قُطْبُ جَدٍ',
      d: [
        'Why it bounces: these five letters combine Jahr (held breath) and Shiddah (stopped sound), so releasing the place clearly needs that crisp echo. Three ranks: highest (akbar, shaddah at a stop, e.g. ﴿ٱلْحَقُّ﴾), major (kabīrah, still at a stop, e.g. ﴿خَلَقَ﴾), and still while joining (e.g. ﴿وَيَقْدِرُ﴾).',
        'سببها اجتماع الجهر (انحباس النفس) والشدة (انحباس الصوت) في حروفها الخمسة، ومراتبها ثلاث: أعلاها المشدد الموقوف عليه (أكبر، نحو ﴿ٱلْحَقُّ﴾)، ثم الساكن الموقوف عليه (كبيرة، نحو ﴿خَلَقَ﴾)، ثم الساكن وصلًا (نحو ﴿وَيَقْدِرُ﴾).'
      ],
      t: 'قطبجد',
      p: 39,
      x: '112:1'
    },
    natural: {
      g: 'madd',
      n: ['Madd Ṭabīʿī', 'المد الطبيعي'],
      w: ['A long vowel with no hamzah or sukūn after it', 'حرف مد لا همز بعده ولا سكون'],
      h: ['Two counts, joined or stopping. No more and no less.', 'حركتان وصلًا ووقفًا، بلا زيادة ولا نقص.'],
      c: [2],
      t: 'اوي',
      p: 75,
      x: '2:30',
      q: 1
    },
    badal: {
      g: 'madd',
      n: ['Madd Badal', 'مد البدل'],
      w: ['A hamzah comes before the long vowel', 'إذا تقدّم الهمز على حرف المد'],
      h: ['Two counts, joined or stopping.', 'حركتان وصلًا ووقفًا.'],
      c: [2],
      p: 77,
      x: '2:31'
    },
    muttasil: {
      g: 'madd',
      n: ['Madd Muttaṣil', 'المد المتصل'],
      w: ['A hamzah after the long vowel, in the same word', 'همز بعد حرف المد في كلمة واحدة'],
      h: ['Four or five counts. It is never shortened.', 'أربع حركات أو خمس وجوبًا، ولا يجوز قصره.'],
      d: [
        'Mandatory (wājib) because all reciters agree on lengthening it beyond natural madd, and second strongest after Madd Lāzim (p. 81). Ibn al-Jazarī noted that no authentic reading shortens it.',
        'يُمد وجوبًا أربع حركات أو خمسًا ولا يجوز قصره بحال، وهو ثاني أقوى المدود بعد اللازم (ص ٨١).'
      ],
      c: [4, 5],
      p: 76,
      x: '2:5'
    },
    munfasil: {
      g: 'madd',
      n: ['Madd Munfaṣil', 'المد المنفصل'],
      w: ['A hamzah after the long vowel, in the next word', 'همز بعد حرف المد في أول الكلمة التالية'],
      h: ['Four or five counts.', 'أربع حركات أو خمس.'],
      d: [
        'Four or five counts via ash-Shāṭibiyyah. Includes yā- and hā- written joined in script, such as ﴿يَـٰٓأَيُّهَا﴾ and ﴿هَـٰٓؤُلَآءِ﴾.',
        'يُمدّ أربعًا أو خمسًا من طريق الشاطبية، ويدخل فيه الانفصال الحكمي نحو ﴿يَـٰٓأَيُّهَا﴾ و﴿هَـٰٓؤُلَآءِ﴾.'
      ],
      hc: 1,
      c: [4, 5],
      p: 77,
      x: '2:4'
    },
    sila: {
      g: 'madd',
      n: ['Madd Ṣilah Ṣughrā', 'مد الصلة الصغرى'],
      w: ['The pronoun hāʾ between two vowels, no hamzah after', 'هاء الضمير بين متحركين، وليس بعدها همز'],
      h: ['Two counts, as the small wāw or yāʾ shows.', 'حركتان، كما تدل الواو أو الياء الصغيرة.'],
      d: [
        'Applies when joining only and drops on stopping. For Ḥafṣ, two words keep a ḍammah on hāʾ after a still yāʾ: ﴿وَمَآ أَنسَىٰنِيهُ﴾ (18:63) and ﴿عَلَيْهُ ٱللَّهَ﴾ (48:10, p. 84).',
        'تثبت وصلًا وتسقط وقفًا. وخرج لحفص كلمتان بضم الهاء بعد ياء ساكنة: ﴿وَمَآ أَنسَىٰنِيهُ﴾ [الكهف: ٦٣] و﴿عَلَيْهُ ٱللَّهَ﴾ [الفتح: ١٠] (ص ٨٤).'
      ],
      c: [2],
      p: 86,
      x: '2:168'
    },
    silaLong: {
      g: 'madd',
      n: ['Madd Ṣilah Kubrā', 'مد الصلة الكبرى'],
      w: ['The pronoun hāʾ between two vowels, then a hamzah', 'هاء الضمير بين متحركين، وبعدها همز'],
      h: ['Four or five counts, like Madd Munfaṣil.', 'أربع حركات أو خمس كالمد المنفصل.'],
      c: [4, 5],
      p: 86,
      x: '90:7'
    },
    lazim: {
      g: 'madd',
      n: ['Madd Lāzim', 'المد اللازم'],
      w: ['A fixed sukūn or a shaddah after it, in the same word', 'سكون أصلي أو تشديد بعد حرف المد في كلمة'],
      h: ['Always six counts.', 'ست حركات لزومًا.'],
      d: [
        'The strongest of all madds (p. 81): when Madd Badal and Madd Lāzim meet in one word, as in ﴿ءَآمِّينَ﴾ (5:2), Lāzim governs and takes six counts (p. 82).',
        'أقوى المدود على الإطلاق (ص ٨١)؛ فإذا اجتمع مع البدل في كلمة نحو ﴿ءَآمِّينَ﴾ [المائدة: ٢] عُمل بالأقوى ومُدَّ ست حركات (ص ٨٢).'
      ],
      c: [6],
      p: 78,
      x: '1:7'
    },
    lazimLetter: {
      g: 'madd',
      n: ['Madd Lāzim Ḥarfī', 'المد اللازم الحرفي'],
      w: [
        'Opening letters of a sūrah spelled with a long vowel and a sukūn',
        'حروف فواتح السور التي هجاؤها ثلاثة أحرف أوسطها مد'
      ],
      h: ['Six counts. ʿAyn may be four or six, and six is preferred.', 'ست حركات، وفي العين أربع أو ست، والست مقدمة.'],
      m: 'كَمْ عَسَلْ نَقَصْ',
      d: [
        'All 14 opening letters fit in صِلْهُ سُحَيْرًا مَنْ قَطَعْكَ: alif takes no madd, حَيٌّ طَهُرَ take 2 counts, and كَمْ عَسَلْ نَقَصْ take 6 counts (p. 81).',
        'تجمع الفواتح الأربع عشرة جملة «صِلْهُ سُحَيْرًا مَنْ قَطَعْكَ»: الألف لا مدّ فيها، و«حَيٌّ طَهُرَ» حركتان، و«كَمْ عَسَلْ نَقَصْ» ست حركات (ص ٨١).'
      ],
      c: [6],
      t: 'كمعسلنقص',
      p: 79,
      x: '2:1'
    },
    arid: {
      g: 'madd',
      n: ['Madd ʿĀriḍ li-s-Sukūn', 'المد العارض للسكون'],
      w: ['A long vowel, then the letter you stop on', 'حرف مد بعده الحرف الذي تقف عليه'],
      h: ['Two, four or six counts when you stop.', 'حركتان أو أربع أو ست عند الوقف.'],
      d: [
        'Arises only from the passing sukūn of stopping (2, 4, or 6 counts, with plain sukūn, rawm, or ishmām as permitted). When joining to the next verse, it returns to Madd Ṭabīʿī (2 counts).',
        'ينشأ بسبب الوقف على الحرف الأخير بسكون عارض فيُمد حركتين أو أربعًا أو ستًّا، ويوقف عليه بالسكون المحض أو الروم أو الإشمام حيث يجوزان؛ وعند الوصل يعود مدًّا طبيعيًّا.'
      ],
      hc: 1,
      c: [2, 4, 6],
      p: 80,
      x: '1:2'
    },
    lin: {
      g: 'madd',
      n: ['Madd Līn', 'مد اللين'],
      w: [
        'Wāw or yāʾ sākinah after a fatḥah, then the letter you stop on',
        'واو أو ياء ساكنة بعد فتح، بعدها الحرف الذي تقف عليه'
      ],
      h: ['Two, four or six counts when you stop.', 'حركتان أو أربع أو ست عند الوقف.'],
      hc: 1,
      c: [2, 4, 6],
      t: 'وي',
      p: 80,
      x: '106:1'
    },
    iwad: {
      g: 'madd',
      n: ['Madd ʿIwaḍ', 'مد العوض'],
      w: ['Stopping on a tanwīn with fatḥah', 'الوقف على المنوّن المنصوب'],
      h: ['Leave the tanwīn and stop on an alif.', 'قف بالألف بدلًا من التنوين.'],
      c: [2],
      p: 99,
      x: '78:6'
    },
    lamSun: {
      g: 'lam',
      n: ['Lām Shamsiyyah', 'اللام الشمسية'],
      w: ['The lām of al- before one of fourteen letters', 'لام التعريف قبل أربعة عشر حرفًا'],
      h: ['The lām is not heard. The next letter takes a shaddah.', 'لا تُنطق اللام، ويُشدَّد الحرف الذي بعدها.'],
      t: 'طثصرتضذندسظزشل',
      p: 56,
      x: '91:1'
    },
    lamMoon: {
      g: 'lam',
      n: ['Lām Qamariyyah', 'اللام القمرية'],
      w: ['The lām of al- before one of the other fourteen', 'لام التعريف قبل الأربعة عشر الباقية'],
      h: ['Say the lām clearly.', 'أظهر اللام.'],
      m: 'ابْغِ حَجَّكَ وَخَفْ عَقِيمَهُ',
      t: 'ءبغحجكوخفعقيمه',
      p: 55,
      x: '91:2',
      q: 1
    },
    lamHeavy: {
      g: 'lam',
      n: ['Tafkhīm al-Lām', 'تفخيم اللام'],
      w: ['In the name Allah, after a fatḥah or ḍammah', 'في لفظ الجلالة بعد فتح أو ضم'],
      h: ['The lām is full and heavy.', 'تُفخَّم اللام.'],
      p: 62,
      x: '3:18'
    },
    lamLight: {
      g: 'lam',
      n: ['Tarqīq al-Lām', 'ترقيق اللام'],
      w: ['In the name Allah, after a kasrah', 'في لفظ الجلالة بعد كسر'],
      h: ['The lām is light.', 'تُرقَّق اللام.'],
      p: 62,
      x: '1:1'
    },
    raHeavy: {
      g: 'ra',
      n: ['Tafkhīm ar-Rāʾ', 'تفخيم الراء'],
      w: ['With a fatḥah or ḍammah, or still after one', 'إذا كانت مفتوحة أو مضمومة، أو ساكنة بعد فتح أو ضم'],
      h: ['The mouth is filled with its sound.', 'يمتلئ الفم بصدى الحرف.'],
      d: [
        'Also heavy when sākinah after a kasrah if followed in the same word by an open heavy letter (five words in the Qurʾān): ﴿قِرْطَاسٍ﴾ (6:7), ﴿وَإِرْصَادًا﴾ (9:107), ﴿فِرْقَةٍ﴾ (9:122), ﴿مِرْصَادًا﴾ (78:21), ﴿لَبِٱلْمِرْصَادِ﴾ (89:14). Stopping on ﴿مِصْرَ﴾ allows both, heavy preferred (pp. 63, 65).',
        'وتفخّم الساكنة بعد كسر إذا وليها حرف استعلاء مفتوح في كلمتها، وذلك في خمس كلمات: ﴿قِرْطَاسٍ﴾ و﴿وَإِرْصَادًا﴾ و﴿فِرْقَةٍ﴾ و﴿مِرْصَادًا﴾ و﴿لَبِٱلْمِرْصَادِ﴾. وفي الوقف على ﴿مِصْرَ﴾ وجهان والمختار التفخيم (ص ٦٣، ٦٥).'
      ],
      p: 63,
      x: '2:127',
      q: 1
    },
    raLight: {
      g: 'ra',
      n: ['Tarqīq ar-Rāʾ', 'ترقيق الراء'],
      w: ['With a kasrah, or still after one', 'إذا كانت مكسورة، أو ساكنة بعد كسر'],
      h: ['The sound stays thin and does not fill the mouth.', 'يكون الصوت نحيلًا فلا يمتلئ الفم به.'],
      d: [
        'Four conditions for light sākinah rāʾ: preceded by a kasrah, original (not waṣl), in the same word, and not followed by an open heavy letter. Stopping on ﴿ٱلْقِطْرِ﴾, ﴿يَسْرِ﴾, ﴿فَأَسْرِ﴾, ﴿وَنُذُرِ﴾ and ﴿فِرْقٍ﴾ (26:63) allow both, light preferred (pp. 63–65).',
        'شروط ترقيق الراء الساكنة أربعة: كسر قبلها، أصلي، متصل بها، ولا يليها حرف استعلاء مفتوح. وفي ﴿فِرْقٍ﴾ ووقف ﴿ٱلْقِطْرِ﴾ و﴿يَسْرِ﴾ و﴿فَأَسْرِ﴾ و﴿وَنُذُرِ﴾ وجهان والترقيق مختار (ص ٦٣–٦٥).'
      ],
      p: 62,
      x: '7:46',
      q: 1
    },
    idghamSame: {
      g: 'idgham',
      n: ['Idghām Mutamāthilayn', 'إدغام المتماثلين'],
      w: ['A still letter, then the same letter', 'حرف ساكن بعده حرف مثله'],
      h: ['Say them as one letter with a shaddah.', 'انطقهما حرفًا واحدًا مشددًا.'],
      p: 67,
      x: '2:60'
    },
    idghamKin: {
      g: 'idgham',
      n: ['Idghām Mutajānisayn', 'إدغام المتجانسين'],
      w: ['A still letter, then one from the same place in the mouth', 'حرف ساكن بعده حرف من مخرجه'],
      h: ['The first becomes the second, with a shaddah.', 'يُقلب الأول من جنس الثاني ويُدغم فيه.'],
      d: [
        'Complete merging removes the first letter in form and quality (e.g. ﴿أَرَدتُّمْ﴾, 2:233). With ṭāʾ before tāʾ (﴿أَحَطتُ﴾, ﴿بَسَطتَ﴾), the merge is incomplete so the iṭbāq of ṭāʾ remains (p. 72).',
        'يكون كاملًا كـ﴿أَرَدتُّمْ﴾، وناقصًا في الطاء قبل التاء نحو ﴿أَحَطتُ﴾ و﴿بَسَطتَ﴾ لبقاء صفة الإطباق (ص ٧٢).'
      ],
      p: 70,
      x: '3:72'
    },
    idghamNear: {
      g: 'idgham',
      n: ['Idghām Mutaqāribayn', 'إدغام المتقاربين'],
      w: ['Lām into rāʾ, and qāf into kāf', 'اللام في الراء، والقاف في الكاف'],
      h: ['The first becomes the second, with a shaddah.', 'يُقلب الأول من جنس الثاني ويُدغم فيه.'],
      d: [
        'In ﴿أَلَمْ نَخْلُقكُّم﴾ (77:20), both complete merging (pure kāf, preferred by the majority) and incomplete merging (keeping the istiʿlāʾ of qāf) are transmitted (p. 72).',
        'في ﴿أَلَمْ نَخْلُقكُّم﴾ [المرسلات: ٢٠] وجهان: الإدغام الكامل وهو المختار عند الجمهور، والناقص ببقاء الاستعلاء (ص ٧٢).'
      ],
      t: 'لق',
      p: 69,
      x: '20:114'
    },
    wasl: {
      g: 'hafs',
      n: ['Hamzat al-Waṣl', 'همزة الوصل'],
      w: ['An extra hamzah at the start of a word', 'همزة زائدة في أول الكلمة'],
      h: ['Heard when you begin with it, silent when you join.', 'تثبت عند الابتداء بها، وتسقط في الوصل.'],
      p: 133,
      x: '1:6',
      q: 1
    },
    sakt: {
      g: 'hafs',
      n: ['Sakt', 'السكت'],
      w: ['Four places for Ḥafṣ, marked with a small sīn', 'أربعة مواضع لحفص، علامتها سين صغيرة'],
      h: [
        'Cut the sound for a moment without taking a breath, then go on.',
        'اقطع الصوت زمنًا يسيرًا من غير تنفس، ثم أكمل.'
      ],
      d: [
        'Four mandatory pauses in joining for Ḥafṣ (ash-Shāṭibiyyah): 18:1 (﴿عِوَجَا ۜ﴾), 36:52 (﴿مَّرْقَدِنَا ۜ ۗ هَـٰذَا﴾), 75:27 (﴿مَنْ ۜ رَاقٍ﴾), 83:14 (﴿بَلْ ۜ رَانَ﴾). Two optional places: 69:28–29 (﴿مَالِيَهْ ۜ ۝ هَلَكَ﴾, p. 68) and joining Sūrat al-Anfāl to at-Tawbah (p. 26).',
        'أربع سكتات واجبة وصلًا لحفص: الكهف (١)، يس (٥٢)، القيامة (٢٧)، المطففين (١٤)؛ وموضعان جائزان: ﴿مَالِيَهْ ۜ ۝ هَلَكَ﴾ [الحاقة: ٢٨–٢٩] (ص ٦٨) ووصل الأنفال بالتوبة (ص ٢٦).'
      ],
      p: 88,
      x: '75:27'
    },
    imalah: {
      g: 'hafs',
      n: ['Imālah', 'الإمالة'],
      w: ['One word in the Qurʾān for Ḥafṣ', 'كلمة واحدة في القرآن لحفص'],
      h: [
        'Bring the fatḥah towards kasrah and the alif towards yāʾ. Learn it from a teacher.',
        'قرّب الفتحة من الكسرة والألف من الياء، ويؤخذ بالتلقي.'
      ],
      p: 140,
      x: '11:41'
    },
    tashil: {
      g: 'hafs',
      n: ['Tas-hīl', 'التسهيل'],
      w: ['One word in the Qurʾān for Ḥafṣ', 'كلمة واحدة في القرآن لحفص'],
      h: [
        'The second hamzah is said between a hamzah and an alif. Learn it from a teacher.',
        'تُنطق الهمزة الثانية بين الهمزة والألف، ويؤخذ بالتلقي.'
      ],
      p: 140,
      x: '41:44'
    },
    ishmam: {
      g: 'hafs',
      n: ['Ishmām & Ikhtilās', 'الإشمام والاختلاس'],
      w: ['One word, in Sūrat Yūsuf', 'كلمة واحدة في سورة يوسف'],
      h: [
        'Round the lips as if for ḍammah while merging the nūn (ishmām), or sound two-thirds of the ḍammah without merging (ikhtilās, which is preferred). Learn both from a teacher.',
        'ضم الشفتين كمن يريد الضمة عند إدغام النون (الإشمام)، أو النطق بثلثي الضمة مع فك الإدغام (الاختلاس، وهو المقدم في الأداء). ويؤخذان بالتلقي.'
      ],
      p: 73,
      x: '12:11'
    },
    sin: {
      g: 'hafs',
      n: ['Ṣād read as Sīn', 'صاد تُقرأ سينًا'],
      w: ['Two words, marked with a small sīn above', 'كلمتان، علامتهما سين صغيرة فوق الصاد'],
      h: ['Say sīn in place of the ṣād.', 'انطق السين مكان الصاد.'],
      p: 140,
      x: '2:245'
    },
    sadSin: {
      g: 'hafs',
      n: ['Ṣād or Sīn', 'بالصاد والسين'],
      w: ['One word, marked with a small sīn below', 'كلمة واحدة، علامتها سين صغيرة تحت الصاد'],
      h: ['Both are read. Ṣād is preferred.', 'تُقرأ بالوجهين، والصاد مقدمة.'],
      p: 140,
      x: '52:37'
    }
  };
  /* Foundational principles & memory keys from al-Tajwīd al-Muyassar (King Fahd Complex, 4th ed., 1442); each cites its pages. */
  const PRINCIPLES = [
    {
      id: 'lahn',
      n: ['Al-Laḥn al-Jalī & al-Khafī', 'اللحن الجلي والخفي'],
      k: ['Clear & hidden errors in recitation', 'تغيير حرف أو حركة مقابل إتقان الأداء'],
      pts: [
        [
          'Al-Laḥn al-Jalī (clear error): changing a letter or a vowel/iʿrāb ending (such as putting a ḍammah on the tāʾ of ﴿أَنْعَمْتَ﴾). Impermissible whether or not it alters the meaning.',
          'اللحن الجلي: خطأ يخلّ بمبنى اللفظ كإبدال حرف بحرف أو تغيير حركة إعراب (نحو ضم تاء ﴿أَنْعَمْتَ﴾)، ويحرم سواء أخلّ بالمعنى أم لا.'
        ],
        [
          'Al-Laḥn al-Khafī (hidden error): missing the refinement of madd, ghunnah, idghām, or tafkhīm. Noticed by people of tajwīd, and excused for one unable to avoid it.',
          'اللحن الخفي: خطأ يتعلق بكمال إتقان النطق في المد والغنة والإدغام والتفخيم، ويُعفى عنه لمن لم يستطع الاحتراز منه.'
        ],
        [
          'Itmām al-Ḥarakāt (completing vowels): round the lips fully for ḍammah, lower the jaw for kasrah, and open cleanly for fatḥah (p. 145).',
          'إتمام الحركات: لا يتمّ المضموم إلا بضم الشفتين، والمكسور بانخفاض الفك، والمفتوح بالفتح الكامل (ص ١٤٥).'
        ]
      ],
      d: [
        'Three established paces of recitation (Marātib al-Qirāʾah), all within tartīl: Taḥqīq (slow and deliberate, for learning), Tadwīr (moderate pace), and Ḥadr (fast while observing every rule).',
        'مراتب التلاوة ثلاث، وكلها داخلة في الترتيل: التحقيق (للتعليم)، والتدوير (المتوسط)، والحدر (الإسراع مع مراعاة الأحكام).'
      ],
      p: '18–21'
    },
    {
      id: 'makharij',
      n: ['Makhārij al-Ḥurūf', 'مخارج الحروف'],
      k: ['5 general areas holding 17 specific articulation points', 'سبعة عشر مخرجًا خاصًّا في خمسة عامة'],
      pts: [
        [
          'Al-Jawf (open space of mouth & throat, 1): the three madd letters (ا و ي).',
          'الجوف (مخرج واحد): أحرف المد الثلاثة (الألف والواو والياء المدية).'
        ],
        [
          'Al-Ḥalq (throat, 3): deepest (ء ه), middle (ع ح), nearest (غ خ).',
          'الحلق (ثلاثة مخارج): أقصاه (ء ه)، وسطه (ع ح)، أدناه (غ خ).'
        ],
        [
          'Al-Lisān (tongue, 10): 18 letters across back, middle, sides, and tip.',
          'اللسان (عشرة مخارج): ثمانية عشر حرفًا في أقصاه ووسطه وحافتيه وطرفه.'
        ],
        [
          'Ash-Shafatān (lips, 2): inner lower lip with upper teeth (ف); both lips (ب م و).',
          'الشفتان (مخرجان): بطن الشفة السفلى مع أطراف الثنايا العليا (ف)، والشفتان معًا (ب م و).'
        ],
        [
          'Al-Khayshūm (nasal passage, 1): the ghunnah of nūn and mīm.',
          'الخيشوم (مخرج واحد): أقصى الأنف، وتخرج منه الغنة في النون والميم.'
        ]
      ],
      d: [
        'How to find any letter’s makhraj: make it sākin (or doubled) after hamzat al-waṣl and listen; where the sound stops is its exact place (Ibn al-Jazarī’s 17 points).',
        'لمعرفة مخرج أي حرف: سكّنه أو شدّده وأدخل عليه همزة وصل، فحيث انقطع الصوت كان مخرجه المحقّق، وعليه المعوّل عند ابن الجزري (١٧ مخرجًا).'
      ],
      p: '28–31'
    },
    {
      id: 'sifat',
      n: ['Ṣifāt al-Ḥurūf', 'صفات الحروف'],
      k: ['Five paired qualities and seven single qualities', 'خمس صفات لها ضد، وسبع لا ضد لها'],
      keyAr: 'فَحَثَّهُ شَخْصٌ سَكَتْ · أَجِدْ قَطٍ بَكَتْ · لِنْ عُمَرْ · خُصَّ ضَغْطٍ قِظْ · فِرَّ مِنْ لُبٍّ',
      pts: [
        [
          'Hams (flowing breath: فَحَثَّهُ شَخْصٌ سَكَتْ) vs. Jahr (held breath: the rest).',
          'الهمس (جريان النفس: فَحَثَّهُ شَخْصٌ سَكَتْ) وضده الجهر (انحباس النفس).'
        ],
        [
          'Shiddah (stopped sound: أَجِدْ قَطٍ بَكَتْ) & Tawassuṭ (in-between: لِنْ عُمَرْ) vs. Rakhāwah (flowing sound).',
          'الشدة (انحباس الصوت: أَجِدْ قَطٍ بَكَتْ) والتوسط (لِنْ عُمَرْ) وضدهما الرخاوة.'
        ],
        [
          'Istiʿlāʾ (raised back tongue, heavy: خُصَّ ضَغْطٍ قِظْ) vs. Istifāl; Iṭbāq (ص ض ط ظ, strongest) vs. Infitāḥ.',
          'الاستعلاء (خُصَّ ضَغْطٍ قِظْ) وضده الاستفال، والإطباق (ص ض ط ظ، وهو أخص وأقوى) وضده الانفتاح.'
        ],
        [
          'Idhlāq (fluent tip/lip letters: فِرَّ مِنْ لُبٍّ) vs. Iṣmāt (the rest). Morphological qualities with no effect on recitation (p. 38).',
          'الإذلاق (فِرَّ مِنْ لُبٍّ) وضده الإصمات؛ ولا يترتب عليهما أثر في الأداء (ص ٣٨).'
        ],
        [
          'Seven single qualities: Ṣafīr (ص س ز), Qalqalah (قُطْبُ جَدٍ), Līn (و ي), Inḥirāf (ل ر), Takrīr (ر, avoid over-trilling), Tafashshī (ش), Istiṭālah (ض).',
          'السبع التي لا ضد لها: الصفير (ص س ز)، القلقلة (قُطْبُ جَدٍ)، اللين (و ي)، الانحراف (ل ر)، التكرير (ر، يُتحرّز منه)، التفشي (ش)، الاستطالة (ض).'
        ]
      ],
      d: [
        'Every letter takes five paired qualities (one from each pair) plus 0, 1, or 2 single ones. No letter has fewer than 5 qualities or more than 7.',
        'كل حرف يتّصف بخمس صفات من ذوات الأضداد، وقد تضاف له صفة أو صفتان مما لا ضد له؛ فلا ينقص حرف عن خمس ولا يزيد على سبع.'
      ],
      p: '35–42'
    },
    {
      id: 'ghunnah-ranks',
      n: ['Marātib al-Ghunnah', 'مراتب الغنة'],
      k: ['Five ranks of nasal sound, from shaddah to vowelled', 'أكملها في المشدد وأخفها في المتحرك'],
      pts: [
        ['1. Mushaddad (shaddah): ﴿إِنَّ﴾, ﴿ثُمَّ﴾ (fullest, 2 counts).', '١. المشدد: نحو ﴿إِنَّ﴾ و﴿ثُمَّ﴾ (الأكمل، حركتان).'],
        ['2. Mudgham (merged with ghunnah): ﴿مَن يَقُولُ﴾ (2 counts).', '٢. المدغم بغنة: نحو ﴿مَن يَقُولُ﴾ (حركتان).'],
        [
          '3. Mukhfā (ikhfāʾ & iqlāb): ﴿أَنۢبِئْهُم﴾, ﴿مَن كَانَ﴾ (2 counts).',
          '٣. المخفى والمنقلب: الإخفاء والإقلاب (حركتان).'
        ],
        [
          '4. Sākin muẓhar (clear sākinah): ﴿مِنْ خَيْرٍ﴾ (root sound only).',
          '٤. الساكن المظهر: نحو ﴿مِنْ خَيْرٍ﴾ (أصل الغنة فقط).'
        ],
        [
          '5. Mutaḥarrik (vowelled nūn or mīm): lightest root sound.',
          '٥. المتحرك: النون والميم المتحركتان (أصلها فقط).'
        ]
      ],
      d: [
        'Ghunnah is a built-in quality of nūn and mīm that never leaves them entirely; the top three ranks show its full two-count length, while the last two carry only its natural root.',
        'الغنة صفة مركّبة في ذات النون والميم لا تفارقهما مطلقًا؛ والظاهر منها كمالها في المراتب الثلاث الأولى بمقدار حركتين، وفي الأخيرتين أصلها فقط.'
      ],
      p: '42'
    },
    {
      id: 'tafkhim-ranks',
      n: ['Marātib at-Tafkhīm', 'مراتب التفخيم'],
      k: ['Five ranks of heaviness for خُصَّ ضَغْطٍ قِظْ', 'درجات تفخيم حروف الاستعلاء مع الحركات'],
      keyAr: 'خُصَّ ضَغْطٍ قِظْ',
      pts: [
        ['1. Fatḥah followed by an alif: ﴿طَابَ﴾, ﴿وَضَاقَ﴾.', '١. المفتوح بعده ألف: نحو ﴿طَابَ﴾ و﴿وَضَاقَ﴾.'],
        ['2. Fatḥah with no alif: ﴿طَبَعَ﴾, ﴿وَضَرَبَ﴾.', '٢. المفتوح وليس بعده ألف: نحو ﴿طَبَعَ﴾ و﴿وَضَرَبَ﴾.'],
        ['3. Ḍammah: ﴿وَطُبِعَ﴾, ﴿صُرِفَتْ﴾, ﴿قُتِلَ﴾.', '٣. المضموم: نحو ﴿وَطُبِعَ﴾ و﴿صُرِفَتْ﴾ و﴿قُتِلَ﴾.'],
        ['4. Sākinah: ﴿يَطْبَعُ﴾, ﴿أَصْبَرَهُمْ﴾.', '٤. الساكن: نحو ﴿يَطْبَعُ﴾ و﴿أَصْبَرَهُمْ﴾.'],
        [
          '5. Kasrah: ﴿طِبَاقًا﴾, ﴿ضِرَارًا﴾ (lowest rank, still never thin).',
          '٥. المكسور: نحو ﴿طِبَاقًا﴾ و﴿ضِرَارًا﴾ (أدنى المراتب مع بقاء أصل التفخيم).'
        ]
      ],
      d: [
        'All seven letters of خُصَّ ضَغْطٍ قِظْ are always heavy (with ص ض ط ظ strongest for their iṭbāq). Only three letters vary between heavy and light: the alif (follows the letter before it), the lām in Allah, and the rāʾ.',
        'حروف الاستعلاء السبعة مفخمة قولًا واحدًا (وحروف الإطباق الأربعة أقواها)، والذي يُرقَّق تارة ويُفخَّم أخرى ثلاثة فقط: الألف (تتبع ما قبلها)، ولام لفظ الجلالة، والراء.'
      ],
      p: '59–61'
    },
    {
      id: 'idgham-kinds',
      n: ['Al-Idghām al-Kāmil & an-Nāqiṣ', 'الإدغام الكامل والناقص'],
      k: ['Complete vs. partial merging of two letters', 'ذهاب الحرف ذاتًا وصفةً مقابل بقاء الصفة'],
      pts: [
        [
          'Idghām Kāmil (complete): both the letter and its quality dissolve into a full shaddah. Nūn into ل ر ن م, and dāl into tāʾ (﴿أَرَدتُّمْ﴾).',
          'الإدغام الكامل: يذهب فيه المدغم ذاتًا وصفةً مع تشديد كامل، كالنون في (ل ر ن م) و﴿أَرَدتُّمْ﴾.'
        ],
        [
          'Idghām Nāqiṣ (incomplete): the letter merges while a distinct quality remains. Ghunnah in nūn before و ي, and iṭbāq in ṭāʾ before tāʾ (﴿أَحَطتُ﴾, ﴿بَسَطتَ﴾).',
          'الإدغام الناقص: يذهب فيه المدغم ذاتًا لا صفةً، كالغنة مع الواو والياء، والإطباق في ﴿أَحَطتُ﴾ و﴿بَسَطتَ﴾.'
        ],
        [
          'Three causes (Asbāb al-Idghām): identical letters (Mutamāthilān), same makhraj (Mutajānisān), or close makhraj/qualities (Mutaqāribān).',
          'أسباب الإدغام ثلاثة: التماثل، والتجانس، والتقارب.'
        ]
      ],
      d: [
        'In complete merging no trace of the first letter remains; in incomplete merging the quality stays (such as iṭbāq in ﴿بَسَطتَ﴾). In ﴿أَلَمْ نَخْلُقكُّم﴾ (77:20), both ways are transmitted and complete merging is preferred by the majority.',
        'في الكامل لا يبقى للحرف المدغم أثر في النطق، وفي الناقص تبقى صفته كالإطباق في ﴿بَسَطتَ﴾، وفي ﴿أَلَمْ نَخْلُقكُّم﴾ [المرسلات: ٢٠] وجهان والكامل هو المختار عند الجمهور.'
      ],
      p: '48, 67–72'
    },
    {
      id: 'aqwa',
      n: ['Qāʿidat Aqwā as-Sababayn', 'قاعدة أقوى السببين'],
      k: ['Lāzim → Muttaṣil → ʿĀriḍ → Munfaṣil → Badal', 'لازم ← متصل ← عارض ← منفصل ← بدل'],
      keyAr: 'أَقْوَى الْمُدُودِ لَازِمٌ فَمَا اتَّصَلْ · فَعَارِضٌ فَذُو انْفِصَالٍ فَبَدَلْ',
      pts: [
        ['1. Madd Lāzim: 6 counts (fixed sukūn or shaddah).', '١. المد اللازم: ٦ حركات.'],
        ['2. Madd Muttaṣil: 4 or 5 counts (hamzah in the same word).', '٢. المد المتصل: ٤ أو ٥ حركات.'],
        ['3. Madd ʿĀriḍ li-s-Sukūn: 2, 4 or 6 counts (stopping sukūn).', '٣. المد العارض للسكون: ٢ أو ٤ أو ٦ حركات.'],
        ['4. Madd Munfaṣil: 4 or 5 counts (hamzah in the next word).', '٤. المد المنفصل: ٤ أو ٥ حركات.'],
        ['5. Madd Badal: 2 counts (hamzah before the long vowel).', '٥. مد البدل: حركتان.']
      ],
      d: [
        'When two madd causes meet on one long vowel, the stronger cause governs and the weaker drops. In ﴿ءَآمِّينَ﴾ (5:2), Badal and Lāzim meet, so it takes Lāzim (6 counts).',
        'إذا اجتمع سببان للمد على حرف واحد عُمل بالأقوى وأُلغي الأضعف؛ نحو ﴿ءَآمِّينَ﴾ [المائدة: ٢] اجتمع فيه البدل واللازم فيُمد ست حركات باللازم.'
      ],
      p: '81–82'
    },
    {
      id: 'fawatih',
      n: ['Ḥurūf Fawātiḥ as-Suwar', 'حروف فواتح السور'],
      k: ['The 14 opening letters: 0, 2, or 6 counts', 'ثلاثة أقسام: بلا مد، حركتان، ست حركات'],
      keyAr: 'صِلْهُ سُحَيْرًا مَنْ قَطَعْكَ',
      pts: [
        [
          'Alif (ألف): no madd, because its middle letter (lām) is not a long vowel.',
          'الألف: لا مدّ فيها لأن أوسط هجائها ليس حرف مد.'
        ],
        [
          'Five letters in حَيٌّ طَهُرَ (ح ي ط ه ر): 2 counts (Madd Ṭabīʿī, spelled with two letters: ḥā, yā, ṭā, hā, rā).',
          'خمسة أحرف في «حَيٌّ طَهُرَ»: حركتان (مد طبيعي: حا، يا، طا، ها، را).'
        ],
        [
          'Eight letters in كَمْ عَسَلْ نَقَصْ: 6 counts (Madd Lāzim); ʿayn (ع) in Maryam and ash-Shūrā allows 4 or 6, with 6 preferred.',
          'ثمانية أحرف في «كَمْ عَسَلْ نَقَصْ»: ست حركات (مد لازم)، وفي العين أربع أو ست والست مقدمة.'
        ]
      ],
      d: [
        'When joining ﴿الٓمٓ ۝ ٱللَّهُ﴾ (3:1–2), the mīm takes a fatḥah to avoid two consecutive sukūns; both 6 counts (for its original sukūn) and 2 counts (for the passing fatḥah) are read.',
        'في وصل ﴿الٓمٓ ۝ ٱللَّهُ﴾ [آل عمران: ١–٢] تُحرّك الميم بالفتح لالتقاء الساكنين، ويجوز فيها ست حركات اعتدادًا بالأصل، وحركتان نظرًا للحركة العارضة.'
      ],
      p: '80–82'
    },
    {
      id: 'waqf',
      n: ['Al-Waqf wa-l-Ibtidāʾ', 'الوقف والابتداء'],
      k: ['Four kinds of stop, governed by meaning and iʿrāb', 'أربعة أنواع للوقف يضبطها المعنى وتعلّق الإعراب'],
      pts: [
        [
          'Waqf Tāmm (complete): full meaning, independent of what follows in both iʿrāb and meaning → stop and begin after it.',
          'الوقف التام: تمّ معناه ولم يتعلّق بما بعده لفظًا (إعرابًا) ولا معنى ← يحسن الوقف عليه والابتداء بما بعده.'
        ],
        [
          'Waqf Kāfī (sufficient): complete meaning, linked in theme only (independent in iʿrāb) → stop and begin after it; the most common stop.',
          'الوقف الكافي: أدّى معنى صحيحًا وتعلّق بما بعده معنًى لا لفظًا (مستقلّ إعرابًا) ← يحسن الوقف والابتداء بما بعده، وهو أكثر الوقوف الجائزة.'
        ],
        [
          'Waqf Ḥasan (good): sound in itself, still grammatically bound (iʿrāb) to what follows → stop at verse-ends (Sunnah), otherwise step back before continuing.',
          'الوقف الحسن: تمّ في ذاته وتعلّق بما بعده لفظًا ومعنى ← يحسن الوقف عليه، ولا يُبتدأ بما بعده إلا على رأس آية.'
        ],
        [
          'Waqf Qabīḥ (faulty): incomplete or distorts the meaning (e.g. stopping on ﴿لَا تَقْرَبُوا۟ ٱلصَّلَوٰةَ﴾) → never stop intentionally; if out of breath, step back to a sound start.',
          'الوقف القبيح: لم يتمّ معناه أو أوهم فسادًا (كالوقف على ﴿لَا تَقْرَبُوا۟ ٱلصَّلَوٰةَ﴾) ← لا يجوز تعمّده، وإن اضطر لضيق نفس رجع فبدأ بما يصلح.'
        ]
      ],
      d: [
        'This is where tajwīd meets Arabic grammar (iʿrāb): knowing whether the next phrase is grammatically dependent (تعلّق لفظي, such as a predicate, adjective, or object) tells you whether you may begin from it or must step back.',
        'هنا يلتقي التجويد بعلم الإعراب: فمعرفة التعلّق اللفظي بما بعده (كالخبر والصفة والمفعول) هي التي تميّز الوقف التام والكافي من الحسن والقبيح وتضبط الابتداء الصحيح.'
      ],
      p: '89–92'
    }
  ];
  A.tajwid.RULES = RULES;
  A.tajwid.PRINCIPLES = PRINCIPLES;

  /* why it is so here, from the letters in front of the reader */
  function why(m) {
    const c = m.c && nm(m.c),
      head = m.tan ? L('Tanwīn', 'تنوين') : L('Nūn sākinah', 'نون ساكنة'),
      then = head + (m.tan ? L(' before ', ' بعده ') : L(' before ', ' بعدها ')) + c;
    switch (m.r) {
      case 'izhar':
        return then + L(', a throat letter', ' وهي من حروف الحلق');
      case 'idghamGhunnah':
      case 'idghamPlain':
        return then + L(', in the next word', ' في كلمة تالية');
      case 'iqlab':
      case 'ikhfa':
        return then;
      case 'izharOne':
        return L('Nūn sākinah and ' + c + ' in one word', 'النون الساكنة و' + c + ' في كلمة واحدة');
      case 'ikhfaMim':
      case 'izharMim':
        return L('Mīm sākinah before ' + c, 'ميم ساكنة بعدها ' + c);
      case 'idghamMim':
        return L('Mīm sākinah before another mīm', 'ميم ساكنة بعدها ميم');
      case 'ghunnah':
        return L(up(c) + ' with a shaddah', c + ' مشددة');
      case 'qalqalah':
        return m.stop
          ? m.dbl
            ? L(up(c) + ' with a shaddah, where you stop', c + ' مشددة موقوف عليها')
            : L(up(c) + ', still because you stop on it', c + ' سكنت للوقف عليها')
          : L(up(c) + ' with a sukūn', c + ' ساكنة');
      case 'natural':
        return L(up(c) + ' with no hamzah or sukūn after it', c + ' لا همز بعدها ولا سكون');
      case 'badal':
        return L('The hamzah comes before the ' + c, 'تقدّم الهمز على ' + c);
      case 'muttasil':
        return L(up(c) + ', then a hamzah in the same word', c + ' بعدها همزة في الكلمة نفسها');
      case 'munfasil':
        return m.joined
          ? L(
              'A word of its own, joined in writing to one that begins with hamzah',
              'كلمة مستقلة اتصلت كتابةً بكلمة أولها همزة'
            )
          : L(up(c) + ', and the next word begins with hamzah', c + ' وأول الكلمة التالية همزة');
      case 'sila':
        return L('The hāʾ stands between two vowels', 'الهاء بين متحركين');
      case 'silaLong':
        return L('The hāʾ stands between two vowels, and a hamzah follows', 'الهاء بين متحركين وبعدها همزة');
      case 'lazim':
        return m.dbl
          ? L(up(c) + ', then ' + nm(m.d) + ' with a shaddah', c + ' بعدها ' + nm(m.d) + ' مشددة')
          : L(up(c) + ', then a fixed sukūn', c + ' بعدها سكون أصلي');
      case 'lazimLetter':
        return m.ayn
          ? L('ʿAyn: six counts, or four', 'العين: ست حركات أو أربع')
          : m.into
            ? L('The end of ' + c + ' merges into the letter after it', 'آخر ' + c + ' مدغم في الحرف الذي بعده')
            : L(up(c) + ' is spelled with a long vowel, then a sukūn', 'هجاء ' + c + ' فيه مد بعده سكون');
      case 'arid':
        return L(up(c) + ', and one letter after it where you stop', c + ' بعدها حرف واحد تقف عليه');
      case 'lin':
        return L(
          up(c) + ' sākinah after a fatḥah, and you stop on the next letter',
          c + ' ساكنة بعد فتح، وتقف على ما بعدها'
        );
      case 'iwad':
        return L('The verse ends on a tanwīn with fatḥah', 'آخر الآية منوّن منصوب');
      case 'lamSun':
      case 'lamMoon':
        return L('The lām of al- before ' + c, 'لام التعريف قبل ' + c);
      case 'lamHeavy':
        return m.v === '\u064f'
          ? L('The name Allah after a ḍammah', 'لفظ الجلالة بعد ضم')
          : L('The name Allah after a fatḥah', 'لفظ الجلالة بعد فتح');
      case 'lamLight':
        return L('The name Allah after a kasrah', 'لفظ الجلالة بعد كسر');
      case 'idghamSame':
        return L('Two of the letter ' + c + ', the first still', c + ' ساكنة بعدها مثلها');
      case 'idghamKin':
        return (
          L(up(c) + ' and ' + nm(m.d) + ' come from one place', c + ' و' + nm(m.d) + ' من مخرج واحد') +
          (m.c === 'ط' ? L('. The ṭāʾ keeps its heaviness', '، وتبقى صفة الإطباق في الطاء') : '')
        );
      case 'idghamNear':
        return L(up(c) + ' and ' + nm(m.d) + ' come from places close by', c + ' و' + nm(m.d) + ' متقاربان في المخرج');
      case 'wasl':
        return m.start
          ? L('You begin with it here', 'تبدأ بها هنا')
          : L('Silent, as it is joined to the word before', 'تسقط لاتصالها بما قبلها');
      case 'sakt':
        return m.two
          ? L('Pausing is preferred. Merging the two hāʾs is also read', 'السكت مقدم، ويُقرأ أيضًا بإدغام الهاءين')
          : L('One of the four places', 'أحد المواضع الأربعة');
      case 'raHeavy':
      case 'raLight':
        return ra(m);
      default:
        return pick2(RULES[m.r].w);
    }
  }
  function ra(m) {
    const t = {
      fatha: ['Rāʾ with a fatḥah', 'راء مفتوحة'],
      damma: ['Rāʾ with a ḍammah', 'راء مضمومة'],
      own: ['Rāʾ with a kasrah', 'راء مكسورة'],
      afterFatha: ['Rāʾ sākinah after a fatḥah', 'راء ساكنة بعد فتح'],
      afterDamma: ['Rāʾ sākinah after a ḍammah', 'راء ساكنة بعد ضم'],
      wasl: ['Rāʾ sākinah after a joining hamzah', 'راء ساكنة بعد همزة وصل'],
      after: ['Rāʾ sākinah after a kasrah in its own word', 'راء ساكنة بعد كسر أصلي متصل بها'],
      firq: ['Both ways are read here. Light is preferred', 'فيها الوجهان، والترقيق مقدم'],
      stop: ['You stop on it, and no kasrah or yāʾ comes before', 'موقوف عليها، وليس قبلها كسر ولا ياء ساكنة'],
      kasra: ['You stop on it, after a kasrah', 'موقوف عليها بعد كسر'],
      far: ['You stop on it, with a kasrah before the still letter', 'موقوف عليها، وقبل الساكن كسر'],
      ya: ['You stop on it, after a still yāʾ', 'موقوف عليها بعد ياء ساكنة'],
      both: ['You stop on it. Both ways are read, and light is preferred', 'موقوف عليها، وفيها الوجهان، والترقيق مختار']
    };
    if (m.why === 'high')
      return L(
        'Rāʾ sākinah, then ' + nm(m.c) + ', a heavy letter, in one word',
        'راء ساكنة بعدها ' + nm(m.c) + ' وهي حرف استعلاء في الكلمة نفسها'
      );
    return pick2(t[m.why] || t.stop);
  }
  const counts = (c) =>
    c.length === 1
      ? L(c[0] + ' counts', c[0] === 2 ? 'حركتان' : N(c[0]) + ' حركات')
      : L(
          c.slice(0, -1).join(', ') + ' or ' + c[c.length - 1] + ' counts',
          c.length === 2 ? N(c[0]) + ' أو ' + N(c[1]) + ' حركات' : 'حركتان أو ' + N(4) + ' أو ' + N(6)
        );

  /* ---------- a verse with its marks ---------- */
  const textOf = (k) => (window.QURAN_TEXT && window.QURAN_TEXT[k]) || '';
  const marksCache = new Map();
  const lettersCache = new Map();
  function lettersOf(k) {
    let hit = lettersCache.get(k);
    if (hit) return hit;
    const t = textOf(k);
    hit = A.tajwid.letters(t);
    if (t) {
      if (lettersCache.size >= 512) lettersCache.delete(lettersCache.keys().next().value);
      lettersCache.set(k, hit);
    }
    return hit;
  }
  function marksOf(k) {
    let hit = marksCache.get(k);
    if (hit) return hit;
    const t = textOf(k);
    hit = A.tajwid.read(t, k);
    if (t) {
      if (marksCache.size >= 512) marksCache.delete(marksCache.keys().next().value);
      marksCache.set(k, hit);
    }
    return hit;
  }
  /* o: { show: the marks to draw, sel: the one in the light, from, to: words, tap: what a word does, quiet: no marks } */
  function verse(k, o) {
    const t = textOf(k),
      show = o.show || [],
      out = [];
    let w = -1,
      at = 0;
    t.split(' ').forEach((part) => {
      const i = at;
      at += part.length + 1;
      if (!part) return;
      const word = /[\u0621-\u064a\u0671]/.test(part);
      if (word) w++;
      if (o.from != null && (w < o.from || w > o.to)) return;
      if (!word) {
        /* a sign of stopping stays with the word it follows */
        const sign = '<span class="tj-sign" aria-hidden="true">' + esc(part) + '</span>';
        out.push(out.length ? '<span class="tj-k">' + out.pop() + '\u00a0' + sign + '</span>' : sign);
        return;
      }
      const here = show.filter((m) => m.i < i + part.length && m.j > i),
        cut = new Set([0, part.length]);
      const all =
        o.sel && !here.includes(o.sel) && o.sel.i < i + part.length && o.sel.j > i ? here.concat(o.sel) : here;
      all.forEach((m) => {
        cut.add(Math.max(0, m.i - i));
        cut.add(Math.min(part.length, m.j - i));
      });
      const at2 = [...cut].sort((a, b) => a - b);
      let inner = '';
      for (let c = 0; c < at2.length - 1; c++) {
        const a = i + at2[c],
          b = i + at2[c + 1],
          on = o.sel && o.sel.i <= a && o.sel.j >= b,
          any = on || here.some((m) => m.i <= a && m.j >= b),
          s = esc(t.slice(a, b));
        inner += any ? '<i class="' + (on ? 'on' : '') + '">' + s + '</i>' : s;
      }
      const act = o.tap && (o.tap === 'tj-find' || here.length);
      out.push(
        act
          ? '<button type="button" class="tj-w' +
              (o.cls ? o.cls(w) : '') +
              '" data-a="' +
              o.tap +
              '" data-w="' +
              w +
              '"' +
              (o.off ? ' disabled' : '') +
              (here.length && o.tap !== 'tj-find'
                ? ' aria-label="' +
                  esc(part + ': ' + [...new Set(here.map((m) => pick2(RULES[m.r].n)))].join(', ')) +
                  '"'
                : '') +
              '>' +
              inner +
              '</button>'
          : '<span class="tj-w">' + inner + '</span>'
      );
    });
    return '<p class="tj-v" dir="rtl" lang="ar">' + out.join(' ') + '</p>';
  }
  function dots(c) {
    const n = c[c.length - 1];
    return (
      '<span class="tj-c"><span aria-hidden="true">' +
      Array.from({ length: n }, (x, i) => '<i class="' + (i < c[0] ? 'on' : '') + '"></i>').join('') +
      '</span>' +
      counts(c) +
      '</span>'
    );
  }
  /* where the rule is only its length, the counts beneath say it */
  const how = (r) => (r.hc ? '' : '<p class="tj-how">' + esc(pick2(r.h)) + '</p>');
  const source = (r) =>
    '<small class="tj-src">' + L('al-Tajwīd al-Muyassar, p. ', 'التجويد الميسر، ص ') + N(RULES[r].p) + '</small>';
  const listen = (k, cls) =>
    '<button type="button" class="' +
    (cls || 'chip') +
    '" data-a="tj-hear" data-k="' +
    k +
    '">' +
    ic('play', 's') +
    L('Listen', 'استماع') +
    '</button>';

  const give = (k, m, cls) =>
    '<button type="button" class="' +
    cls +
    '" data-a="tj-share" data-k="' +
    k +
    '" data-r="' +
    m.r +
    '" data-i="' +
    m.i +
    '" aria-label="' +
    L('Share', 'مشاركة') +
    '">' +
    ic('share', 's') +
    '</button>';
  /* a rule sent to someone: a picture of it on the very words it was read about, or the same in writing */
  A.acts['tj-share'] = (el) => {
    const k = el.dataset.k,
      m = marksOf(k).find((x) => x.r === el.dataset.r && x.i === +el.dataset.i);
    if (!m) return;
    const r = RULES[m.r],
      w = around(k, m, 2),
      t = textOf(k),
      words = [];
    let n = -1,
      at = 0;
    t.split(' ').forEach((part) => {
      const i = at;
      at += part.length + 1;
      if (!part) return;
      const word = /[\u0621-\u064a\u0671]/.test(part);
      if (word) n++;
      if (n < w.from || n > w.to) return;
      if (word) words.push({ t: part, a: Math.max(0, m.i - i), b: Math.max(0, Math.min(part.length, m.j - i)) });
      else if (words.length) words[words.length - 1].t += '\u00a0' + part;
    });
    const passage = words.map((x) => x.t.replace('\u00a0', ' ')).join(' ');
    const build = () => {
      const book = L('al-Tajwīd al-Muyassar, p. ', 'التجويد الميسر، ص ') + N(r.p),
        said = pick2(r.h) + (r.c && !/count|حرك/.test(r.h.join()) ? ' ' + counts(r.c) + '.' : '');
      return { book, said, name: pick2(r.n), when: pick2(r.w), place: placeName(k), why: why(m) };
    };
    A.openCardSheet({
      title: () => pick2(r.n),
      arabic: passage,
      hue: 'gold',
      lang: tjAr() ? 'ar' : 'en',
      draw: (fmt, size, opts) => {
        const b = build();
        return A.tajwidCard(
          { name: b.name, arabic: r.n[1], when: b.when, how: b.said, words, refs: [b.place, b.book] },
          fmt,
          size,
          opts
        );
      },
      text: () => {
        const b = build();
        return A.withAppLink(
          [
            b.name + (A.ar() ? '' : ' · ' + r.n[1]),
            b.when + '.\n' + b.said,
            passage + '\n' + b.place + '\n' + b.why,
            b.book
          ].join('\n\n')
        );
      }
    });
  };

  /* ---------- the sheet of one verse ---------- */
  let V = null; /* { k, all, g, show, i, sh } */
  const main = (m) => !RULES[m.r].q;
  function choose(g) {
    V.g = g;
    V.show = V.all.filter((m) => (g ? RULES[m.r].g === g : main(m)));
    V.i = 0;
  }
  U.tajwid = function (s, a, rule) {
    U.data('quran-text', 'QURAN_TEXT', () => {
      const k = s + ':' + a;
      if (!textOf(k)) return;
      V = { k, s, a, all: marksOf(k) };
      choose('');
      if (rule) {
        let i = V.show.findIndex((m) => m.r === rule);
        if (i < 0) {
          choose(RULES[rule].g);
          i = V.show.findIndex((m) => m.r === rule);
        }
        V.i = Math.max(0, i);
      } else if (!V.show.length) {
        const g = CH.find((c) => V.all.some((m) => RULES[m.r].g === c[0]));
        if (g) choose(g[0]);
      }
      withTj(() => {
        const sh = A.sheet(K.name(s) + ' ' + N(s) + ':' + N(a), '<div class="tj">' + body() + '</div>', {
          cls: 'tj-sheet tj-vsh no-tr',
          head: langPill(),
          onCleanup: () => {
            if (V && V.sh === sh) V = null;
            if (openSh && openSh.sh === sh) openSh = null;
            U.stopOnly();
          }
        });
        sh.el.dir = A.ar() ? 'rtl' : 'ltr';
        sh.el.lang = A.ar() ? 'ar' : 'en';
        V.sh = sh;
        openSh = { kind: 'verse', id: k, sh };
        near(sh.el);
      });
    });
  };
  function body() {
    const n = (g) => V.all.filter((m) => (g ? RULES[m.r].g === g : main(m))).length,
      m = V.show[V.i];
    return (
      '<div class="tj-tabs" role="group" aria-label="' +
      L('Rules to show', 'الأحكام المعروضة') +
      '">' +
      [['', null, ['Main', 'الأهم']]]
        .concat(CH)
        .filter((c) => n(c[0]))
        .map(
          (c) =>
            '<button type="button" class="chip' +
            (V.g === c[0] ? ' on' : '') +
            '" data-a="tj-tab" data-v="' +
            c[0] +
            '" aria-pressed="' +
            (V.g === c[0]) +
            '">' +
            pick2(c[2]) +
            '<small class="num">' +
            N(n(c[0])) +
            '</small></button>'
        )
        .join('') +
      '</div><div class="tj-page">' +
      verse(V.k, { show: V.show, sel: m, tap: 'tj-word' }) +
      '</div>' +
      (m ? card(m, V.k, V.show.length > 1) : '')
    );
  }
  function card(m, k, steps) {
    const r = RULES[m.r];
    return (
      '<section class="tj-card" aria-live="polite"><header>' +
      (steps
        ? '<button type="button" class="ib" data-a="tj-go" data-d="-1" aria-label="' +
          L('Before', 'السابق') +
          '">' +
          ic('left', 's') +
          '</button>'
        : '') +
      '<span class="grow"><b>' +
      pick2(r.n) +
      '</b>' +
      (A.ar() ? '' : '<small lang="ar" dir="rtl">' + r.n[1] + '</small>') +
      '</span>' +
      (steps
        ? '<button type="button" class="ib" data-a="tj-go" data-d="1" aria-label="' +
          L('Next', 'التالي') +
          '">' +
          ic('right', 's') +
          '</button>'
        : '') +
      '</header><p class="tj-why">' +
      esc(why(m)) +
      '</p>' +
      how(r) +
      (r.c ? dots(r.c) : '') +
      '<footer>' +
      listen(k) +
      '<button type="button" class="chip" data-a="tj-rule" data-r="' +
      m.r +
      '">' +
      ic('book', 's') +
      L('The rule', 'القاعدة') +
      '</button>' +
      give(k, m, 'chip tj-give') +
      source(m.r) +
      '</footer></section>'
    );
  }
  /* the chosen word and the chosen chapter are brought into sight, never the whole sheet moved */
  function near(el) {
    const on = $('.tj-page i.on', el),
      box = $('.tj-page', el),
      tab = $('.tj-tabs .on', el);
    if (on && box) {
      const a = on.getBoundingClientRect(),
        b = box.getBoundingClientRect();
      if (a.top < b.top + 24 || a.bottom > b.bottom - 24) box.scrollTop += a.top - b.top - b.height / 2 + a.height / 2;
    }
    if (box) {
      const more = () => box.classList.toggle('more', box.scrollHeight - box.scrollTop - box.clientHeight > 6);
      box.onscroll = more;
      more();
    }
    if (tab && tab.scrollIntoView) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  function paint() {
    if (!V || !V.sh || V.sh.closed) return;
    withTj(() => {
      const el = $('.tj', V.sh.el),
        top = ($('.tj-page', el) || {}).scrollTop || 0,
        side = ($('.tj-tabs', el) || {}).scrollLeft || 0,
        f = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset;
      el.innerHTML = body();
      $('.tj-page', el).scrollTop = top;
      $('.tj-tabs', el).scrollLeft = side;
      if (f && f.a) {
        const again = $$('[data-a="' + f.a + '"]', el).find(
          (x) => x.dataset.w === f.w && x.dataset.v === f.v && x.dataset.d === f.d
        );
        if (again) again.focus({ preventScroll: true });
      }
      near(el);
    });
  }
  function paintStep() {
    if (!V || !V.sh || V.sh.closed) return;
    withTj(() => {
      const el = $('.tj', V.sh.el),
        box = $('.tj-page', el),
        oldCard = $('.tj-card', el),
        m = V.show[V.i];
      if (!box) return paint();
      const top = box.scrollTop,
        f = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset;
      box.innerHTML = verse(V.k, { show: V.show, sel: m, tap: 'tj-word' });
      box.scrollTop = top;
      if (oldCard) {
        if (m) oldCard.outerHTML = card(m, V.k, V.show.length > 1);
        else oldCard.remove();
      } else if (m) el.insertAdjacentHTML('beforeend', card(m, V.k, V.show.length > 1));
      if (f && f.a) {
        const again = $$('[data-a="' + f.a + '"]', el).find(
          (x) => x.dataset.w === f.w && x.dataset.v === f.v && x.dataset.d === f.d
        );
        if (again) again.focus({ preventScroll: true });
      }
      near(el);
    });
  }
  A.acts['tj-open'] = (el) => {
    A.closeSheets();
    U.tajwid(+el.dataset.s, +el.dataset.n, el.dataset.r);
  };
  A.acts['tj-tab'] = (el) => {
    if (!V) return;
    choose(el.dataset.v);
    A.N.haptic('tick');
    paint();
  };
  A.acts['tj-go'] = (el) => {
    if (!V || !V.show.length) return;
    V.i = (V.i + +el.dataset.d + V.show.length) % V.show.length;
    A.N.haptic('tick');
    paintStep();
  };
  /* a word gives its first rule, and pressed again the next one it holds */
  A.acts['tj-word'] = (el) => {
    if (!V) return;
    const w = +el.dataset.w,
      here = V.show.map((m, i) => i).filter((i) => holds(V.k, V.show[i], w));
    if (!here.length) return;
    V.i = here[(here.indexOf(V.i) + 1) % here.length];
    A.N.haptic('tick');
    paintStep();
  };
  /* whether a mark touches a word: many run from the end of one into the next */
  function holds(k, m, w) {
    if (m.w === w) return true;
    if (m.w !== w - 1) return false;
    const x = lettersOf(k).find((l) => l.w === w);
    return !!x && m.j > x.i;
  }
  A.acts['tj-hear'] = (el) => {
    const [s, a] = el.dataset.k.split(':').map(Number);
    U.playOnly(s, a, a, true);
  };

  /* ---------- one rule ---------- */
  function exampleOf(r) {
    const k = RULES[r].x,
      m = marksOf(k).find((x) => x.r === r);
    return m && { k, m };
  }
  /* the words around a mark: enough to hear it, never so many that it is lost */
  function around(k, m, side) {
    const last = lettersOf(k).reduce((n, x) => Math.max(n, x.w), 0);
    let from = Math.max(0, m.w - side),
      to = Math.min(last, m.w + side + 1);
    if (last <= side * 2 + 3) {
      from = 0;
      to = last;
    }
    return { from, to };
  }
  const placeName = (k) => {
    const [s, a] = k.split(':').map(Number);
    return K.name(s) + ' ' + N(s) + ':' + N(a);
  };
  function onPage(r) {
    const p = U.at() || S.quran.at.p || 1,
      f = Q.p[p - 1],
      e = K.last(p);
    let s = f[0],
      a = f[1],
      n = 0,
      first = null;
    while (s < e[0] || (s === e[0] && a <= e[1])) {
      const c = marksOf(s + ':' + a).filter((m) => m.r === r).length;
      if (c && !first) first = [s, a];
      n += c;
      if (++a > Q.s[s - 1][3]) {
        s++;
        a = 1;
      }
    }
    return { p, n, first };
  }
  function ruleBody(r) {
    const x = RULES[r],
      ex = exampleOf(r),
      pg = onPage(r);
    if (!ex) return '';
    return (
      '<div class="tj">' +
      (A.ar() ? '' : '<p class="tj-ar-sub" dir="rtl" lang="ar">' + esc(x.n[1]) + '</p>') +
      '<p class="tj-when">' +
      esc(pick2(x.w)) +
      '</p>' +
      (x.m ? '<p class="tj-mnem" dir="rtl" lang="ar">' + esc(x.m) + '</p>' : '') +
      (x.t
        ? '<div class="tj-let" dir="rtl" lang="ar" aria-label="' +
          L('Letters', 'الحروف') +
          '">' +
          [...x.t].map((c) => '<span>' + c + '</span>').join('') +
          '</div>'
        : '') +
      '<div class="tj-page">' +
      verse(ex.k, Object.assign({ show: [ex.m], sel: ex.m }, around(ex.k, ex.m, 2))) +
      '<small class="tj-ref">' +
      esc(placeName(ex.k)) +
      '</small></div>' +
      how(x) +
      (x.c ? dots(x.c) : '') +
      (x.d
        ? '<details class="tj-deep"><summary>' +
          L('For deeper study', 'تعمّق لطالب العلم') +
          '</summary><p>' +
          esc(pick2(x.d)) +
          '</p></details>'
        : '') +
      '<div class="tj-acts">' +
      listen(ex.k, 'btn sec') +
      give(ex.k, ex.m, 'btn sec tj-give') +
      (pg.n
        ? '<button type="button" class="btn sec" data-a="tj-open" data-s="' +
          pg.first[0] +
          '" data-n="' +
          pg.first[1] +
          '" data-r="' +
          r +
          '">' +
          ic('search', 's') +
          '<span>' +
          L('Page ', 'صفحة ') +
          N(pg.p) +
          '<small class="num">' +
          N(pg.n) +
          '</small></span></button>'
        : '') +
      '</div>' +
      source(r) +
      '</div>'
    );
  }
  function rule(r) {
    U.data('quran-text', 'QURAN_TEXT', () => {
      const x = RULES[r];
      if (!x || !exampleOf(r)) return;
      withTj(() => {
        const sh = A.sheet(pick2(x.n), ruleBody(r), {
          cls: 'tj-sheet no-tr',
          head: langPill(),
          onCleanup: () => {
            if (openSh && openSh.sh === sh) openSh = null;
            U.stopOnly();
          }
        });
        sh.el.dir = A.ar() ? 'rtl' : 'ltr';
        sh.el.lang = A.ar() ? 'ar' : 'en';
        openSh = { kind: 'rule', id: r, sh };
      });
    });
  }
  A.acts['tj-rule'] = (el) => {
    const r = el.dataset.r;
    A.closeSheets();
    rule(r);
  };
  const pageCite = (p) =>
    L('al-Tajwīd al-Muyassar, pp. ', 'التجويد الميسر، ص ') + (A.ar() ? A.arDigits(String(p)) : String(p));
  function prinBody(pr) {
    return (
      '<div class="tj tj-pr">' +
      (A.ar() ? '' : '<p class="tj-ar-sub" dir="rtl" lang="ar">' + esc(pr.n[1]) + '</p>') +
      '<p class="tj-when">' +
      esc(pick2(pr.k)) +
      '</p>' +
      (pr.keyAr ? '<p class="tj-mnem" dir="rtl" lang="ar">' + esc(pr.keyAr) + '</p>' : '') +
      '<ul class="tj-pts">' +
      pr.pts.map((pt) => '<li>' + esc(pick2(pt)) + '</li>').join('') +
      '</ul>' +
      (pr.d
        ? '<div class="tj-deep-box"><b>' +
          L('For deeper study', 'فائدة لطالب العلم') +
          '</b><p>' +
          esc(pick2(pr.d)) +
          '</p></div>'
        : '') +
      '<div class="tj-acts"><button type="button" class="btn sec" data-a="tj-prin-share" data-id="' +
      pr.id +
      '">' +
      ic('share', 's') +
      L('Share', 'مشاركة') +
      '</button></div><small class="tj-src">' +
      esc(pageCite(pr.p)) +
      '</small></div>'
    );
  }
  A.acts['tj-prin'] = (el) => {
    const pr = PRINCIPLES.find((x) => x.id === el.dataset.id);
    if (!pr) return;
    withTj(() => {
      const sh = A.sheet(pick2(pr.n), prinBody(pr), {
        cls: 'tj-sheet no-tr',
        head: langPill(),
        onCleanup: () => {
          if (openSh && openSh.sh === sh) openSh = null;
        }
      });
      sh.el.dir = A.ar() ? 'rtl' : 'ltr';
      sh.el.lang = A.ar() ? 'ar' : 'en';
      openSh = { kind: 'prin', id: pr.id, sh };
    });
  };
  A.acts['tj-prin-share'] = (el) => {
    const pr = PRINCIPLES.find((x) => x.id === el.dataset.id);
    if (!pr) return;
    const build = () => {
      const book = pageCite(pr.p),
        parts = [{ title: '', body: pick2(pr.k) }];
      if (pr.keyAr) parts.push({ title: L('Memory key', 'ضابط الحفظ'), maxim: pr.keyAr });
      parts.push({
        title: L('In brief', 'الخلاصة'),
        body: pr.pts
          .slice(0, 5)
          .map((pt) => '• ' + pick2(pt))
          .join('\n')
      });
      return { book, parts, name: pick2(pr.n), kicker: L('Tajwīd principle', 'قاعدة تجويدية') };
    };
    A.openCardSheet({
      title: () => pick2(pr.n),
      arabic: pr.keyAr || pr.n[1],
      hue: 'gold',
      lang: tjAr() ? 'ar' : 'en',
      draw: (fmt, size, opts) => {
        const b = build();
        return A.guidanceCard(
          b.name,
          b.parts,
          [b.book],
          fmt,
          size,
          Object.assign({ kicker: b.kicker, arabicTitle: pr.n[1] }, opts)
        );
      },
      text: () => {
        const b = build();
        return A.withAppLink(
          [
            b.name + (A.ar() ? '' : ' · ' + pr.n[1]),
            pr.keyAr || '',
            pick2(pr.k),
            pr.pts.map((pt) => '• ' + pick2(pt)).join('\n'),
            pr.d ? pick2(pr.d) : '',
            b.book
          ]
            .filter(Boolean)
            .join('\n\n')
        );
      }
    });
  };
  function syncSheet() {
    if (!openSh || !openSh.sh || openSh.sh.closed) return;
    const sh = openSh.sh.el;
    withTj(() => {
      const ar = A.ar();
      sh.dir = ar ? 'rtl' : 'ltr';
      sh.lang = ar ? 'ar' : 'en';
      $$('[data-a="tj-lang"]', sh).forEach((b) =>
        b.setAttribute('aria-pressed', String((b.dataset.v === 'ar') === ar))
      );
      const h3 = $('.sh-h h3', sh);
      if (openSh.kind === 'verse' && V) {
        if (h3) h3.textContent = K.name(V.s) + ' ' + N(V.s) + ':' + N(V.a);
        paint();
      } else if (openSh.kind === 'rule') {
        const x = RULES[openSh.id];
        if (h3 && x) h3.textContent = pick2(x.n);
        const bEl = $('.sh-b', sh);
        if (bEl) bEl.innerHTML = ruleBody(openSh.id);
      } else if (openSh.kind === 'prin') {
        const pr = PRINCIPLES.find((x) => x.id === openSh.id);
        if (h3 && pr) h3.textContent = pick2(pr.n);
        const bEl = $('.sh-b', sh);
        if (bEl) bEl.innerHTML = prinBody(pr);
      }
    });
  }
  function relocQuiz() {
    if (!Z || !Z.q || !Z.q.opts) return;
    withTj(() => {
      const q = Z.q;
      if (q.kind === 'count') q.opts.forEach((o) => o.c && (o.t = counts(o.c)));
      else if (q.kind === 'name') q.opts.forEach((o) => o.r && (o.t = pick2(RULES[o.r].n)));
      else if (q.kind === 'why') q.opts.forEach((o) => o.m && (o.t = why(o.m)));
    });
  }
  A.acts['tj-lang'] = (el) => {
    const want = el.dataset.v === 'ar' ? 'ar' : 'en',
      next = want === S.prefs.lang ? '' : want;
    if (next === getTjLang()) return;
    S.learn = S.learn || {};
    S.learn.tjLang = next;
    A.save();
    A.N.haptic('tick');
    relocQuiz();
    syncSheet();
    if (/^#\/quran\/tajwid/.test(location.hash)) A.render({ keep: true, preserveSheets: true });
  };

  /* ---------- what is known of the rules ----------
     Each rule has a box from 0 to 5. A right answer moves it up, and it rests longer each time; a wrong one sends it back,
     and remembers what it was taken for. State: S.learn.tj = { rule: { b, at, r, w, x } }. */
  const REST = [0, 1, 3, 7, 16, 35];
  const ASK = [
    'izhar',
    'idghamGhunnah',
    'idghamPlain',
    'iqlab',
    'ikhfa',
    'ghunnah',
    'ikhfaMim',
    'idghamMim',
    'izharMim',
    'qalqalah',
    'natural',
    'muttasil',
    'munfasil',
    'arid',
    'lazim',
    'badal',
    'sila',
    'silaLong',
    'lamSun',
    'lamMoon',
    'lamHeavy',
    'lamLight',
    'raHeavy',
    'raLight',
    'idghamSame',
    'idghamKin'
  ];
  const st = () => (S.learn.tj = S.learn.tj || {});
  const box = (r) => (st()[r] ? st()[r].b || 0 : -1);
  const DAY = 86400000;
  const due = (r) => box(r) >= 0 && Date.now() - st()[r].at >= REST[box(r)] * DAY;
  const strength = (list) => list.reduce((n, r) => n + Math.max(0, box(r)), 0) / (list.length * 5 || 1);
  const inChapter = (g) => ASK.filter((r) => RULES[r].g === g);

  A.acts['tj-quiz'] = (el) => {
    begin(el.dataset.g || '');
    A.go('#/quran/tajwid/quiz');
  };
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  let Z = null;
  /* what to ask: what is due and weakest, then no more than three new rules in the order they are taught */
  function begin(g) {
    const list = g ? inChapter(g) : ASK,
      seen = list.filter((r) => box(r) >= 0),
      fresh = list.filter((r) => box(r) < 0).slice(0, 3),
      ready = seen.filter(due).sort((a, b) => box(a) - box(b)),
      rest = shuffle(seen.filter((r) => !due(r))).sort((a, b) => box(a) - box(b));
    let ask = ready.slice(0, 8 - fresh.length).concat(fresh);
    for (let i = 0; ask.length < 8 && i < 24; i++) {
      const more = rest[i] || ask[i % ask.length];
      if (more) ask.push(more);
    }
    Z = { g, ask: spread(ask.slice(0, 8)), i: 0, right: 0, mixed: {}, used: {}, m0: strength(list), pool: pool() };
  }
  /* the same rule is never asked twice running (pick from highest remaining count, ties broken at random) */
  function spread(a) {
    const cnt = {};
    for (const r of a) cnt[r] = (cnt[r] || 0) + 1;
    const out = [];
    while (out.length < a.length) {
      const prev = out[out.length - 1];
      let best = 0;
      for (const r in cnt) if (r !== prev && cnt[r] > best) best = cnt[r];
      let pick = Object.keys(cnt).filter((r) => r !== prev && cnt[r] === best);
      if (!pick.length) pick = Object.keys(cnt).filter((r) => cnt[r] > 0);
      const chosen = pick[Math.floor(Math.random() * pick.length)];
      out.push(chosen);
      if (--cnt[chosen] <= 0) delete cnt[chosen];
    }
    return out;
  }
  /* the verses the reader has by heart or is learning; then al-Fātiḥah and the last juzʾ */
  function pool() {
    const mine = [],
      put = (s, a, e) => {
        for (let i = a; i <= e; i++) mine.push(s + ':' + i);
      };
    K.canLead()
      .slice(0, 40)
      .forEach((x) => {
        const p = K.passage(x.id);
        put(p.s, p.a, p.e);
      });
    const l = K.openLesson && K.openLesson();
    if (l && l.set) l.set.forEach((x) => put(x[0], x[1], x[2]));
    const near = [];
    for (let s = 78; s <= 114; s++) for (let a = 1; a <= Q.s[s - 1][3]; a++) near.push(s + ':' + a);
    for (let a = 1; a <= 7; a++) near.push('1:' + a);
    return { mine: shuffle(mine), near: shuffle(near), all: null };
  }
  /* lazy idle rule-to-verses index: avoids scanning up to 2,500 verses synchronously on the main thread */
  let idxMap = null,
    idxKeys = null,
    idxAt = 0,
    idxIdle = 0;
  function warmIndex() {
    if (!window.QURAN_TEXT || idxIdle) return;
    if (!idxMap) {
      idxMap = {};
      idxKeys = shuffle(Object.keys(window.QURAN_TEXT)).slice(0, 1200);
      idxAt = 0;
    }
    if (idxAt >= idxKeys.length) return;
    const sched = window.requestIdleCallback || ((fn) => setTimeout(fn, 24));
    idxIdle = sched(() => {
      idxIdle = 0;
      const end = Math.min(idxKeys.length, idxAt + 80);
      for (; idxAt < end; idxAt++) {
        const k = idxKeys[idxAt],
          seen = new Set();
        for (const m of marksOf(k)) {
          if (m.r === 'lamHeavy' && m.w === 0) continue;
          if (seen.has(m.r)) continue;
          seen.add(m.r);
          const arr = idxMap[m.r] || (idxMap[m.r] = []);
          if (arr.length < 36) arr.push(k);
        }
      }
      if (idxAt < idxKeys.length) warmIndex();
    });
  }
  function findVerse(r) {
    const look = (list) => {
      if (!list) return null;
      for (const k of list) {
        if (Z.used[k]) continue;
        const ms = marksOf(k).filter((m) => m.r === r && !(m.r === 'lamHeavy' && m.w === 0));
        if (ms.length) return { k, m: ms[Math.floor(Math.random() * ms.length)] };
      }
      return null;
    };
    warmIndex();
    const indexed = idxMap && idxMap[r];
    let x = look(Z.pool.mine) || look(Z.pool.near) || look(indexed);
    if (!x) {
      Z.pool.all = Z.pool.all || shuffle(Object.keys(window.QURAN_TEXT)).slice(0, 1200);
      x = look(Z.pool.all) || ((Z.used = {}), look(indexed) || look(Z.pool.all)) || exampleOf(r);
    }
    Z.used[x.k] = 1;
    return x;
  }
  /* harder as the rule is known better: name it, count it, find it, say why */
  function question() {
    const r = Z.ask[Z.i],
      b = box(r),
      f = findVerse(r),
      kinds = b < 1 ? ['name'] : b < 2 ? ['name', 'find'] : b < 3 ? ['find', 'why'] : ['why', 'find', 'name'];
    if (RULES[r].c && b >= 1) kinds.push('count');
    const kind = kinds[Math.floor(Math.random() * kinds.length)],
      q = { r, k: f.k, m: f.m, kind };
    const over = new Set(
      marksOf(f.k)
        .filter((m) => m.i < f.m.j && m.j > f.m.i)
        .map((m) => m.r)
    );
    /* when a stronger madd overrides madd badal on the same letter (e.g. ءَآمِّينَ), never offer badal as a wrong choice */
    if (r === 'muttasil' || r === 'munfasil' || r === 'lazim' || r === 'arid') {
      const L = lettersOf(f.k),
        at = L.findIndex((x) => x.i === f.m.i);
      let b0 = at - 1;
      while (b0 >= 0 && L[b0].w === f.m.w && L[b0].quiet) b0--;
      if (b0 >= 0 && L[b0].w === f.m.w && L[b0].k === 'ء') over.add('badal');
    }
    if (kind === 'count') {
      q.opts = [[2], [4, 5], [6], [2, 4, 6]].map((c) => ({ c, t: counts(c), ok: String(c) === String(RULES[r].c) }));
    } else if (kind === 'name' || kind === 'why') {
      const kin = ASK.filter((x) => x !== r && !over.has(x)),
        mixed = st()[r] && st()[r].x,
        side = shuffle(kin.filter((x) => RULES[x].g === RULES[r].g)),
        far = shuffle(kin.filter((x) => RULES[x].g !== RULES[r].g));
      let others = side.concat(far);
      if (mixed && others.includes(mixed)) others = [mixed].concat(others.filter((x) => x !== mixed));
      if (kind === 'name')
        q.opts = [r].concat(others.slice(0, 3)).map((x) => ({ r: x, t: pick2(RULES[x].n), ok: x === r }));
      else {
        const said = new Set([why(f.m)]);
        q.opts = [{ r, m: f.m, t: why(f.m), ok: true }];
        for (const x of others) {
          if (q.opts.length === 4) break;
          const e = exampleOf(x),
            t = e && why(e.m);
          if (!t || said.has(t)) continue;
          said.add(t);
          q.opts.push({ r: x, m: e.m, t });
        }
      }
      q.opts = shuffle(q.opts);
    } else {
      const a = around(f.k, f.m, 3);
      q.from = a.from;
      q.to = a.to;
    }
    return q;
  }
  const back = () => A.back(L('Tajwīd', 'التجويد'), '#/quran/tajwid');
  function quiz() {
    if (!window.QURAN_TEXT) return wait(quiz);
    const bk = back();
    return withTj(() => {
      if (!Z) begin('');
      const dir = A.ar() ? 'rtl' : 'ltr',
        lg = A.ar() ? 'ar' : 'en';
      if (Z.i >= Z.ask.length) return { html: bk + result(dir, lg), title: L('Practise', 'تدرّب'), tab: 2 };
      const q = Z.q || (Z.q = question()),
        done = q.pick != null,
        r = RULES[q.r],
        win = q.kind === 'find' ? { from: q.from, to: q.to } : around(q.k, q.m, 2),
        title =
          q.kind === 'name'
            ? L('Which rule is this?', 'ما الحكم هنا؟')
            : q.kind === 'count'
              ? L('How long is it held?', 'كم حركة يُمدّ؟')
              : q.kind === 'why'
                ? L('Why is this ' + low(r.n[0]) + '?', 'لماذا ' + r.n[1] + ' هنا؟')
                : L('Press a word with ' + low(r.n[0]), 'اضغط كلمة فيها ' + r.n[1]);
      const all = marksOf(q.k).filter((m) => m.r === q.r);
      let h =
        bk +
        '<div class="tj-scope no-tr" dir="' +
        dir +
        '" lang="' +
        lg +
        '"><div class="tj-qtop"><div class="qz-prog" role="img" aria-label="' +
        L('Question ' + (Z.i + 1) + ' of ' + Z.ask.length, 'السؤال ' + N(Z.i + 1) + ' من ' + N(Z.ask.length)) +
        '">' +
        Z.ask.map((x, i) => '<i class="' + (i < Z.i ? 'on' : i === Z.i ? 'cur' : '') + '"></i>').join('') +
        '</div>' +
        langPill() +
        '</div><div class="card col qz-card tj tj-q"><h1 class="qz-q">' +
        esc(title) +
        '</h1><div class="tj-page">' +
        verse(
          q.k,
          Object.assign(
            q.kind === 'find'
              ? {
                  show: done ? all : [],
                  sel: done ? q.hit || q.m : null,
                  tap: 'tj-find',
                  off: done,
                  cls: (w) => (done && w === q.pick ? (q.ok ? ' yes' : ' no') : '')
                }
              : { show: [q.m], sel: q.m },
            win
          )
        ) +
        '<small class="tj-ref">' +
        esc(placeName(q.k)) +
        '</small></div>';
      if (q.opts)
        h +=
          '<div class="qz-opts' +
          (q.kind === 'why' ? '' : ' two') +
          (done && q.ok ? ' ok' : '') +
          '">' +
          q.opts
            .map(
              (o, i) =>
                '<button type="button" class="qz-opt' +
                (!done ? '' : o.ok ? ' right' : i === q.pick ? ' wrong' : ' dim') +
                '" data-a="tj-pick" data-o="' +
                i +
                '"' +
                (done ? ' disabled' : '') +
                '><span class="qz-mk">' +
                (done && o.ok ? ic('check', 'xs') : i === q.pick ? ic('close', 'xs') : '') +
                '</span><span class="grow">' +
                esc(o.t) +
                '</span></button>'
            )
            .join('') +
          '</div>';
      if (!done) h += '<div class="tj-acts">' + listen(q.k, 'btn sec') + '</div>';
      else {
        const o = q.opts && q.opts[q.pick],
          took = !q.ok && o && o.r && o.r !== q.r ? RULES[o.r] : null;
        h +=
          '<div class="qz-why ' +
          (q.ok ? 'ok' : 'no') +
          '" role="status"><b>' +
          (q.ok ? L('Correct', 'صحيح') : L('Not quite', 'ليس كذلك')) +
          '</b><p class="tj-why">' +
          esc(pick2(r.n) + ': ' + lowFirst(why(q.hit || q.m))) +
          '</p><p>' +
          esc(pick2(r.h)) +
          '</p>' +
          (took && q.kind === 'name'
            ? '<p class="faint">' + esc(pick2(took.n) + ': ' + lowFirst(pick2(took.w)) + '.') + '</p>'
            : '') +
          '<footer>' +
          listen(q.k) +
          source(q.r) +
          '</footer></div><button type="button" class="btn pri wide" data-a="tj-next">' +
          (Z.i + 1 < Z.ask.length ? L('Next', 'التالي') : L('See how you did', 'شاهد نتيجتك')) +
          ic('right', 's') +
          '</button>';
      }
      return { html: h + '</div></div>', title: L('Practise', 'تدرّب'), tab: 2 };
    });
  }
  const low = (t) => t.replace(/^(.)/, (x) => x.toLowerCase());
  const lowFirst = (t) => (A.ar() || /^(The name|ʿ)/.test(t) ? t : low(t));
  function wait(then) {
    U.data('quran-text', 'QURAN_TEXT', () => window.QURAN_TEXT && A.rerender());
    return {
      html: back() + '<div class="card col tj-load" aria-busy="true"></div>',
      title: L('Tajwīd', 'التجويد'),
      tab: 2,
      wait: then
    };
  }
  function mark(q, ok, took) {
    const r = q.r,
      wasDue = !st()[r] || due(r),
      x = st()[r] || { b: 0, r: 0, w: 0, at: 0 };
    if (ok) {
      /* up one box only when it was due or new; early practice never resets the rest clock */
      if (wasDue) {
        x.b = Math.min(5, (x.b || 0) + 1);
        x.at = Date.now();
      }
      x.r = (x.r || 0) + 1;
      if (x.x && q.opts && q.opts.some((o) => o.r === x.x)) delete x.x;
      Z.right++;
      A.N.haptic('success');
    } else {
      x.b = 0;
      x.w = (x.w || 0) + 1;
      x.at = Date.now();
      if (took) {
        x.x = took;
        Z.mixed[r] = took;
      }
      Z.miss = (Z.miss || []).concat(r);
      /* it comes back before the round ends, once */
      if (Z.ask.length < 10 && Z.ask.slice(Z.i + 1).indexOf(r) < 0) Z.ask.push(r);
      A.N.haptic('heavy');
    }
    st()[r] = x;
    A.save();
  }
  A.acts['tj-pick'] = (el) => {
    const q = Z && Z.q;
    if (!q || q.pick != null) return;
    q.pick = +el.dataset.o;
    const o = q.opts[q.pick];
    q.ok = !!o.ok;
    mark(q, q.ok, !o.ok && o.r);
    A.rerender();
    after();
  };
  A.acts['tj-find'] = (el) => {
    const q = Z && Z.q;
    if (!q || q.pick != null) return;
    q.pick = +el.dataset.w;
    q.hit = marksOf(q.k).find((m) => m.r === q.r && holds(q.k, m, q.pick)) || null;
    q.ok = !!q.hit;
    mark(q, q.ok);
    A.rerender();
    after();
  };
  function after() {
    const b = $('[data-a="tj-next"]');
    if (!b) return;
    U.settle({ el: b });
    b.focus({ preventScroll: true });
    if (b.getBoundingClientRect().bottom > innerHeight - 90)
      b.scrollIntoView({ block: 'end', behavior: A.calm && A.calm() ? 'auto' : 'smooth' });
  }
  A.acts['tj-next'] = () => {
    if (!Z) return;
    U.stopOnly();
    Z.i++;
    Z.q = null;
    A.N.haptic('tick');
    A.rerender();
    window.scrollTo(0, 0);
  };
  A.acts['tj-again'] = () => {
    begin(Z ? Z.g : '');
    A.rerender();
    window.scrollTo(0, 0);
  };
  function result(dir, lg) {
    const n = Z.ask.length,
      list = Z.g ? inChapter(Z.g) : ASK,
      m = strength(list),
      up2 = Math.round((m - Z.m0) * 100),
      miss = [...new Set(Z.miss || [])];
    return (
      '<header class="top no-tr" dir="' +
      dir +
      '" lang="' +
      lg +
      '"><div class="tt"><h1>' +
      L('Practise', 'تدرّب') +
      '</h1></div><div class="acts">' +
      langPill() +
      '</div></header><div class="tj-scope no-tr" dir="' +
      dir +
      '" lang="' +
      lg +
      '"><div class="card col qz-res"><div class="qz-score">' +
      A.ring(Z.right / n, 96, '<b>' + N(Z.right) + '<i>/' + N(n) + '</i></b>', 'var(--gold)', 6) +
      '<div class="grow"><div class="t">' +
      (Z.right === n
        ? L('Every answer right', 'كل الأجوبة صحيحة')
        : Z.right / n >= 0.7
          ? L('Well done', 'أحسنت')
          : L('Keep going', 'واصل')) +
      '</div><div class="s">' +
      L('Mastery ', 'الإتقان ') +
      N(Math.round(m * 100)) +
      L('%', '٪') +
      (up2 > 0 ? ' <b class="qz-dm">+' + N(up2) + L('%', '٪') + '</b>' : '') +
      '</div></div></div>' +
      (miss.length
        ? '<div class="eyebrow">' +
          L('To go over', 'للمراجعة') +
          '</div><div class="tj-list">' +
          miss
            .map((r) =>
              row(
                r,
                Z.mixed[r]
                  ? L('Taken for ', 'التبس بـ') + (A.ar() ? RULES[Z.mixed[r]].n[1] : low(RULES[Z.mixed[r]].n[0]))
                  : ''
              )
            )
            .join('') +
          '</div>'
        : '') +
      '<button type="button" class="btn pri wide" data-a="tj-again">' +
      ic('reset', 's') +
      L('Another round', 'جولة أخرى') +
      '</button></div></div>'
    );
  }

  /* ---------- the page ---------- */
  function row(r, note) {
    const x = RULES[r],
      b = box(r);
    return (
      '<button type="button" class="tj-row" data-a="tj-rule" data-r="' +
      r +
      '"><span class="grow"><span class="tj-hd"><b>' +
      pick2(x.n) +
      '</b>' +
      (A.ar() ? '' : '<em class="tj-ar" lang="ar" dir="rtl">' + esc(x.n[1]) + '</em>') +
      '</span><small>' +
      esc(note || pick2(x.w)) +
      '</small></span>' +
      (b >= 0
        ? '<span class="tj-lv" role="img" aria-label="' +
          L('Level ' + b + ' of 5', 'المستوى ' + N(b) + ' من ٥') +
          '">' +
          [1, 2, 3, 4, 5].map((i) => '<i class="' + (i <= b ? 'on' : '') + '"></i>').join('') +
          '</span>'
        : '') +
      ic('right', 'xs') +
      '</button>'
    );
  }
  function page() {
    if (!window.QURAN_TEXT) return wait(page);
    warmIndex();
    const bk = A.back(L('Qurʾān', 'القرآن'), '#/quran');
    return withTj(() => {
      const seen = ASK.filter((r) => box(r) >= 0),
        ready = seen.filter(due).length,
        m = strength(ASK),
        dir = A.ar() ? 'rtl' : 'ltr',
        lg = A.ar() ? 'ar' : 'en';
      return {
        html:
          bk +
          '<header class="top no-tr" dir="' +
          dir +
          '" lang="' +
          lg +
          '"><div class="tt"><h1>' +
          L('Tajwīd', 'التجويد') +
          '</h1></div><div class="acts">' +
          langPill() +
          '</div></header><div class="tj-scope no-tr" dir="' +
          dir +
          '" lang="' +
          lg +
          '"><section class="card tj-hero">' +
          A.ring(m, 76, '<b>' + N(Math.round(m * 100)) + '<i>' + L('%', '٪') + '</i></b>', 'var(--gold)', 5) +
          '<div class="grow"><b class="t">' +
          (!seen.length
            ? L('Learn the rules on real verses', 'تعلّم الأحكام على آيات القرآن')
            : ready
              ? L(A.plural(ready, 'rule') + ' to go over today', 'للمراجعة اليوم: ' + N(ready))
              : L('Nothing is due today', 'لا مراجعة اليوم')) +
          '</b><span class="s">' +
          L(seen.length + ' of ' + ASK.length + ' rules begun', 'بدأت ' + N(seen.length) + ' من ' + N(ASK.length)) +
          '</span></div><button type="button" class="btn pri wide" data-a="tj-quiz">' +
          (seen.length ? L('Practise', 'تدرّب') : L('Begin', 'ابدأ')) +
          ic('right', 's') +
          '</button></section><section class="tj-prins"><div class="sec"><h2>' +
          L('Principles to remember', 'قواعد وضوابط للحفظ') +
          '</h2><span class="aside">' +
          N(PRINCIPLES.length) +
          '</span></div><div class="card pad0 tj-plist">' +
          PRINCIPLES.map(
            (pr) =>
              '<button type="button" class="tj-p" data-a="tj-prin" data-id="' +
              pr.id +
              '"><span class="grow"><span class="tj-hd"><b>' +
              esc(pick2(pr.n)) +
              '</b>' +
              (A.ar() ? '' : '<em class="tj-ar" lang="ar" dir="rtl">' + esc(pr.n[1]) + '</em>') +
              '</span><small>' +
              esc(pick2(pr.k)) +
              '</small></span>' +
              ic('right', 'xs') +
              '</button>'
          ).join('') +
          '</div></section><div class="tj-chs">' +
          CH.map(
            (c) =>
              '<section><div class="sec"><h2>' +
              pick2(c[1]) +
              '</h2>' +
              (inChapter(c[0]).length
                ? '<button type="button" class="chip" data-a="tj-quiz" data-g="' +
                  c[0] +
                  '">' +
                  L('Practise', 'تدرّب') +
                  '</button>'
                : '') +
              '</div><div class="card pad0 tj-list">' +
              (c[0] === 'ra' ? heavy() : '') +
              Object.keys(RULES)
                .filter((r) => RULES[r].g === c[0])
                .map((r) => row(r))
                .join('') +
              '</div></section>'
          ).join('') +
          '</div></div>',
        title: L('Tajwīd', 'التجويد'),
        tab: 2
      };
    });
  }
  const heavy = () =>
    '<div class="tj-note"><b>' +
    L('Always heavy', 'حروف تُفخَّم دائمًا') +
    '</b><div class="tj-let" dir="rtl" lang="ar">' +
    [...'خصضغطقظ'].map((c) => '<span>' + c + '</span>').join('') +
    '</div></div>';
  /* a word for the tile on the Qurʾān's own page */
  U.tajwidNote = () => {
    const n = ASK.filter((r) => due(r)).length;
    return n ? L(A.plural(n, 'rule') + ' today', 'للمراجعة: ' + N(n)) : L('Rules and practice', 'الأحكام والتدريب');
  };
  /* under a verse: what it holds, and the way in */
  U.tajwidRow = (s, a) => {
    const all = marksOf(s + ':' + a),
      names = [...new Set((all.some(main) ? all.filter(main) : all).map((m) => pick2(RULES[m.r].n)))];
    return names.length
      ? '<button type="button" class="q-tj" data-a="tj-open" data-s="' +
          s +
          '" data-n="' +
          a +
          '">' +
          ic('wave', 's') +
          '<span class="grow"><b>' +
          L('Tajwīd', 'التجويد') +
          '</b><small>' +
          esc(names.join(L(', ', '، '))) +
          '</small></span>' +
          ic('right', 'xs') +
          '</button>'
      : '';
  };
  U.tajwidPage = (sub) => (sub === 'quiz' ? quiz() : page());
  A.tajwid.ui = {
    why,
    rules: RULES,
    principles: PRINCIPLES,
    ask: ASK,
    chapters: CH,
    question: () => Z && Z.q,
    state: () => Z
  };
})();

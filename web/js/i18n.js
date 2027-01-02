/* Arabic interface. English stays the source; in Arabic the page turns right-to-left, the formatters speak Arabic
   (times, dates, Hijri months, durations, counts, Arabic-Indic digits), and interface text is translated after each
   render from the dictionary below plus a few number patterns. Religious text keeps its verified source. */
(function () {
  'use strict';
  var A = window.A,
    S = A.S;
  var langOver = '';
  A.ar = function () {
    return (langOver || S.prefs.lang) === 'ar';
  };
  A.withLang = function (lang, fn) {
    var prev = langOver;
    langOver = lang || '';
    try {
      return fn();
    } finally {
      langOver = prev;
    }
  };
  var DIG = '٠١٢٣٤٥٦٧٨٩';
  var digits = function (s) {
    return String(s).replace(/[0-9]/g, function (d) {
      return DIG[+d];
    });
  };
  A.arDigits = digits;

  /* ---------- formatters ---------- */
  var MON = [
    'يناير',
    'فبراير',
    'مارس',
    'أبريل',
    'مايو',
    'يونيو',
    'يوليو',
    'أغسطس',
    'سبتمبر',
    'أكتوبر',
    'نوفمبر',
    'ديسمبر'
  ];
  var DOW = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var en = {
    fmtT: A.fmtT,
    fmtTxt: A.fmtTxt,
    fmtDur: A.fmtDur,
    fmtCountdown: A.fmtCountdown,
    fmtDate: A.fmtDate,
    hijri: A.hijri,
    hijriText: A.hijriText,
    plural: A.plural,
    fmtN: A.fmtN
  };
  A.fmtT = function (ms, opt) {
    if (!A.ar() || !isFinite(ms)) return en.fmtT(ms, opt);
    var p = A.parts(ms),
      h = p.h,
      m = String(p.min).padStart(2, '0');
    if (S.prefs.h24) return digits(String(h).padStart(2, '0') + ':' + m);
    var ap = h < 12 ? 'ص' : 'م';
    h = h % 12 || 12;
    return digits(h + ':' + m) + (opt === 'bare' ? '' : '<small class="ap"> ' + ap + '</small>');
  };
  A.fmtTxt = function (ms) {
    if (!isFinite(ms)) return '·';
    return A.ar() ? A.fmtT(ms, 'bare') + (S.prefs.h24 ? '' : A.parts(ms).h < 12 ? ' ص' : ' م') : en.fmtTxt(ms);
  };
  A.fmtDur = function (ms, long) {
    if (!A.ar()) return en.fmtDur(ms, long);
    var m = Math.max(0, Math.round(ms / 60000)),
      h = Math.floor(m / 60);
    m = m % 60;
    return digits(h ? h + ' س ' + (m ? m + ' د' : '') : m + ' د').trim();
  };
  A.fmtCountdown = function (ms) {
    if (!A.ar()) return en.fmtCountdown(ms);
    var s = Math.max(0, Math.floor(ms / 1000)),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    return digits(
      h ? h + ' س ' + String(m).padStart(2, '0') + ' د' : m ? m + ' د ' + String(ss).padStart(2, '0') + ' ث' : ss + ' ث'
    );
  };
  A.fmtDate = function (key, style) {
    if (!A.ar()) return en.fmtDate(key, style);
    var a = key.split('-').map(Number),
      dw = DOW[A.dow(key)];
    return dw + '، ' + digits(a[2]) + ' ' + MON[a[1] - 1];
  };
  A.hijri = function (key) {
    var h = en.hijri(key);
    if (A.ar()) {
      h = Object.assign({}, h);
      h.name = h.ar;
    }
    return h;
  };
  A.hijriText = function (key) {
    if (!A.ar()) return en.hijriText(key);
    var h = A.hijri(key);
    return digits(h.d) + ' ' + h.ar + ' ' + digits(h.y) + ' هـ';
  };
  A.fmtN = function (n) {
    return A.ar() ? digits(en.fmtN(n)).replace(/,/g, '٬') : en.fmtN(n);
  };
  /* Arabic counts: 1 singular, 2 dual, 3 to 10 plural, 11 to 99 singular in the accusative (given where it is written
     differently), then the singular again */
  var NOUN = {
    item: ['عنصر', 'عنصران', 'عناصر', 'عنصرًا'],
    day: ['يوم', 'يومان', 'أيام', 'يومًا'],
    prayer: ['صلاة', 'صلاتان', 'صلوات'],
    night: ['ليلة', 'ليلتان', 'ليال'],
    remembrance: ['ذكر', 'ذكران', 'أذكار', 'ذكرًا'],
    duʿāʾ: ['دعاء', 'دعاءان', 'أدعية', 'دعاءً'],
    recording: ['تسجيل', 'تسجيلان', 'تسجيلات', 'تسجيلًا'],
    khatm: ['ختمة', 'ختمتان', 'ختمات'],
    rakʿah: ['ركعة', 'ركعتان', 'ركعات'],
    note: ['ملاحظة', 'ملاحظتان', 'ملاحظات'],
    session: ['جلسة', 'جلستان', 'جلسات'],
    time: ['مرة', 'مرتان', 'مرات'],
    week: ['أسبوع', 'أسبوعان', 'أسابيع', 'أسبوعًا'],
    fast: ['صيام', 'صيامان', 'أيام صيام', 'يوم صيام'],
    deed: ['عمل', 'عملان', 'أعمال', 'عملًا']
  };
  /* the words after a number of days without a break */
  A.runWords = function (n) {
    var mod = n % 100;
    if (n === 2) return 'يومان متتاليان';
    return mod >= 3 && mod <= 10 ? 'أيام متتالية' : mod > 10 ? 'يومًا متتاليًا' : 'يوم متتالٍ';
  };
  A.plural = function (n, one, many) {
    var w = NOUN[one];
    if (!A.ar() || !w) return en.plural(n, one, many);
    if (n === 1) return w[0];
    if (n === 2) return w[1];
    var mod = Math.abs(n) % 100;
    return digits(n) + ' ' + (n === 0 || (mod >= 3 && mod <= 10) ? w[2] : mod > 10 ? w[3] || w[0] : w[0]);
  };

  /* ---------- the dictionary ---------- */
  var D = {
    // navigation and shell
    'Count on your right hand; the circle keeps the pace.': 'اعدد بيمينك، والدائرة تضبط الوتيرة.',
    'Your record begins today': 'سجلك يبدأ اليوم',
    'Your streak, sessions and prayers appear here as you go.': 'تظهر هنا سلسلتك وجلساتك وصلواتك كلما تقدمت.',
    'Begin the adhkār': 'ابدأ الأذكار',
    'Log a prayer': 'سجّل صلاة',
    'Begins today': 'تبدأ اليوم',
    'Your first count': 'عدّك الأول',
    'Finish a collection': 'أتمّ مجموعة',
    'None yet': 'لا شيء بعد',
    'Could not download. Check your connection and try again.': 'تعذّر التنزيل. تحقّق من الاتصال وحاول مجددًا.',
    Copied: 'نُسخ',
    'Progress from the previous version was imported': 'استُورد تقدّمك من الإصدار السابق',
    'Progress reset': 'أُعيد ضبط التقدّم',
    'Some remembrances are still open': 'بعض الأذكار لم تكتمل بعد',
    'Undone one count': 'أُلغي عدٌّ واحد',
    'Alḥamdulillāh. Recorded as answered.': 'الحمد لله. سُجّل أنه أُجيب.',
    'Backup downloaded': 'نُزّلت النسخة الاحتياطية',
    'Backup restored': 'استُعيدت النسخة الاحتياطية',
    'That file is not an Adhkār backup': 'هذا الملف ليس نسخة احتياطية من تطبيق أذكار',
    'Khatm complete. May Allah accept it from you.': 'تمّت الختمة. تقبّل الله منك.',
    'Reminders are on': 'التنبيهات مفعّلة',
    'Notifications are blocked. Allow them in system settings.': 'الإشعارات محظورة. اسمح بها من إعدادات النظام.',
    'Enter valid coordinates': 'أدخل إحداثيات صحيحة',
    'Session saved, counter reset': 'حُفظت الجلسة وأُعيد ضبط العدّاد',
    'Long-press your home screen → Widgets → Adhkār': 'اضغط مطوّلًا على الشاشة الرئيسية ← الأدوات ← أذكار',
    'Hijri date': 'التاريخ الهجري',
    'Match your local moon sighting · ': 'وفق رؤية الهلال عندك · ',
    Then: 'ثم',
    'Opens tomorrow at': 'يبدأ غدًا الساعة',
    Next: 'التالي',
    'your pace': 'وتيرتك',
    'Normal pace': 'الوتيرة المعتادة',
    'Counting speed': 'سرعة العدّ',
    'Save a copy every week': 'احفظ نسخة كل أسبوع',
    'Last saved': 'آخر حفظ',
    'In Downloads, Adhkar': 'في التنزيلات، مجلد Adhkar',
    'Saved in Downloads, Adhkar': 'حُفظت في التنزيلات، مجلد Adhkar',
    'Could not save the copy. Use Export backup.': 'تعذّر حفظ النسخة. استخدم تصدير نسخة احتياطية.',
    'Tahlīl, 10 or 100 times': 'لا إله إلا الله وحده، ١٠ أو ١٠٠ مرة',
    'For every dhikr': 'لكل ذكر',
    'Your counting speed?': 'سرعة عدّك؟',
    'Change it in Settings, Reading': 'غيّرها من الإعدادات، القراءة',
    'How counting works': 'كيف يعمل العدّ',
    'A short practice, under a minute': 'تدريب قصير، أقل من دقيقة',
    'How it works': 'كيف يعمل',
    'Counting on your fingers': 'العدّ على الأصابع',
    'New to counting on your fingers?': 'جديد على العدّ بالأصابع؟',
    'Count on your': 'اعدد على',
    fingers: 'أصابعك',
    'Count on your right hand': 'اعدد بيدك اليمنى',
    'The Prophet ﷺ counted tasbīḥ on the fingers of his right hand.': 'كان النبي ﷺ يعقد التسبيح بيمينه.',
    'Tap the circle to begin': 'اضغط الدائرة للبدء',
    'It fills at a natural pace, measured from real recitations. Count along on your fingers.':
      'تمتلئ بوتيرة طبيعية مقيسة من تلاوات حقيقية. اعدد معها على أصابعك.',
    'Finished one sooner? Tap': 'انتهيت أسرع؟ اضغط',
    'It moves straight on and follows your speed. Tap twice to try it.': 'تنتقل فورًا وتتبع سرعتك. اضغط مرتين لتجرّب.',
    'Hold to pause': 'اضغط مطوّلًا للإيقاف',
    'Press and hold the circle. Hold again to carry on, and the pace returns to normal.':
      'اضغط على الدائرة مطوّلًا. واضغط مطوّلًا مرة أخرى للمتابعة، فتعود الوتيرة إلى المعتاد.',
    'Paused. Hold again to carry on.': 'متوقف. اضغط مطوّلًا للمتابعة.',
    'Tap to confirm at the end': 'اضغط للتأكيد في النهاية',
    'Nothing is recorded until you say you have finished.': 'لا يُسجَّل شيء حتى تؤكد أنك انتهيت.',
    'That is all': 'هذا كل شيء',
    'Try it': 'جرّب',
    'Practise again': 'تدرّب مجددًا',
    'Start counting': 'ابدأ العدّ',
    Hold: 'الضغط المطوّل',
    'Last tap': 'الضغطة الأخيرة',
    'Finished one: move on': 'أنهيت واحدة: انتقل',
    'Pause, then carry on at the normal pace': 'إيقاف، ثم متابعة بالوتيرة المعتادة',
    'Confirm you are done': 'أكّد أنك انتهيت',
    'Add the tracker widget': 'أضف أداة العدّاد',
    'Your Sunnah numbers for today, on your home screen': 'أعداد السنة لليوم على شاشتك الرئيسية',
    'Count straight from your home screen': 'اعدد مباشرة من شاشتك الرئيسية',
    Today: 'اليوم',
    Adhkār: 'الأذكار',
    Tracker: 'العدّاد',
    Ṣalāh: 'الصلاة',
    You: 'أنت',
    Back: 'رجوع',
    Profile: 'الملف',
    Close: 'إغلاق',
    Expand: 'توسيع',
    Collapse: 'طي',
    Save: 'حفظ',
    Edit: 'تعديل',
    Share: 'مشاركة',
    Previous: 'السابق',
    Increase: 'زيادة',
    Decrease: 'إنقاص',
    Search: 'بحث',
    Settings: 'الإعدادات',
    Sections: 'الأقسام',
    Library: 'المكتبة',
    Collections: 'المجموعات',
    Begin: 'ابدأ',
    Read: 'اقرأ',
    Open: 'فتح',
    Add: 'إضافة',
    Delete: 'حذف',
    Remove: 'إزالة',
    Cancel: 'إلغاء',
    Continue: 'متابعة',
    Skip: 'تخطٍّ',
    Done: 'تم',
    Now: 'الآن',
    now: 'الآن',
    Erase: 'مسح',
    'Erase everything?': 'مسح كل شيء؟',
    'Heads-up before prayer': 'تنبيه قبل الصلاة',
    All: 'الكل',
    Off: 'إيقاف',
    On: 'تشغيل',
    Some: 'بعضها',
    Half: 'نصفها',
    Test: 'تجربة',
    'Use current': 'استخدم الحالي',
    'Not set': 'غير محدد',
    Minutes: 'دقائق',
    Home: 'المنزل',
    Tools: 'أدوات',
    Mode: 'الوضع',
    Theme: 'المظهر',
    From: 'من',
    in: 'بعد',
    am: 'ص',
    pm: 'م',
    Saved: 'المحفوظات',
    'Nothing saved yet': 'لا محفوظات بعد',
    'Tap the bookmark in the reader to keep a duʿāʾ close.': 'اضغط علامة الحفظ في القارئ لتحفظ الدعاء.',
    // greetings and Today
    'As-salāmu ʿalaykum': 'السلام عليكم',
    'Adhkār booklets and the prayer timetable': 'كتيّبات الأذكار وجدول مواقيت الصلاة',
    'Plan a fast': 'انوِ صيامًا',
    'You will be reminded at Maghrib the evening before.': 'يأتيك التذكير عند مغرب الليلة التي قبله.',
    'Remove the plan': 'إزالة الخطة',
    'Planned. A reminder comes at Maghrib the evening before': 'تمّت الخطة. يأتيك تذكير عند مغرب الليلة السابقة',
    'Planned. It shows on Today the evening before': 'تمّت الخطة. تظهر في اليوم مساء الليلة السابقة',
    Planned: 'مخطط',
    'Tomorrow you plan to fast': 'غدًا تنوي الصيام',
    'Tomorrow is Monday': 'غدًا الاثنين',
    'Tomorrow is Thursday': 'غدًا الخميس',
    'Morning, evening and sleep adhkār.': 'أذكار الصباح والمساء والنوم.',
    'Print and PDF': 'الطباعة وPDF',
    '+ 1 year': '+ سنة',
    'The morning adhkār have closed for today.': 'انتهى وقت أذكار الصباح لهذا اليوم.',
    'The evening adhkār have closed for today.': 'انتهى وقت أذكار المساء لهذا اليوم.',
    'They open again tomorrow at': 'وتعود غدًا عند',
    'The morning adhkār open at': 'يبدأ وقت أذكار الصباح عند',
    'The evening adhkār open at': 'يبدأ وقت أذكار المساء عند',
    'Reading only': 'للقراءة فقط',
    Opens: 'يبدأ',
    'Opens tomorrow': 'يبدأ غدًا',
    'Three supplications are answered: of the fasting person, the oppressed and the traveller.':
      'دعوة الصائم من الدعوات المستجابة، ومعها دعوة المظلوم ودعوة المسافر.',
    'Tap to go on when you have said it': 'اضغط للمتابعة حين تنتهي منه',
    'Tonight opens to log after ʿIshāʾ': 'يُفتح تسجيل الليلة بعد العشاء',
    'Ḍuḥā opens at': 'يبدأ وقت الضحى عند',
    'Read the words': 'اقرأ الأذكار',
    'Fajr ends': 'ينتهي الفجر',
    'Below the horizon': 'تحت الأفق',
    'The remembrance after the obligatory prayer': 'الأذكار بعد الصلاة المكتوبة',
    'Close the day with remembrance': 'اختم يومك بالذكر',
    'fasts, tarāwīḥ, khatm': 'الصيام، التراويح، الختمة',
    'For prayer times & qibla': 'لمواقيت الصلاة والقبلة',
    'Deeds are presented on Mondays and Thursdays, a Sunnah day to fast.':
      'تُعرض الأعمال يومي الاثنين والخميس، ويُسنّ صيامه.',
    'Fasting the 13th, 14th and 15th is like fasting the whole month.':
      'صيام الثالث عشر والرابع عشر والخامس عشر كصيام الشهر كله.',
    'Make your intention tonight, and eat suḥūr before Fajr.': 'انوِ الليلة، وتسحّر قبل الفجر.',
    'Today you planned to fast': 'نويت صيام اليوم',
    'May Allah accept it. Tap a day in the calendar to log it.': 'تقبّل الله. اضغط على اليوم في التقويم لتسجيله.',
    'Yawm al-Jumuʿah': 'يوم الجمعة',
    'The night of Jumuʿah': 'ليلة الجمعة',
    'good morning': 'صباح الخير',
    'good afternoon': 'طاب يومك',
    'good evening': 'مساء الخير',
    'Your profile': 'ملفك',
    Welcome: 'مرحبًا بك',
    'Welcome back': 'أهلًا بعودتك',
    'Next prayer': 'الصلاة القادمة',
    'NEXT PRAYER': 'الصلاة القادمة',
    'Fajr ends at sunrise': 'ينتهي الفجر عند الشروق',
    'Tap to log prayers': 'اضغط لتسجيل الصلوات',
    'day streak': 'أيام متتالية',
    Remembrance: 'الذكر',
    'Dhikr of the day': 'ذكر اليوم',
    'This week': 'هذا الأسبوع',
    remembrances: 'ذكرًا',
    'Morning & evening': 'الصباح والمساء',
    'Duʿāʾ is answered now': 'الدعاء مستجاب الآن',
    'Duʿāʾ times': 'أوقات الإجابة',
    'Small deeds': 'أعمال يسيرة',
    Qibla: 'القبلة',
    'Do it now': 'افعله الآن',
    'Coming up': 'قادم',
    'Shorten and combine your prayers': 'اقصر صلواتك واجمع',
    Travelling: 'مسافر',
    // prayers
    Fajr: 'الفجر',
    Sunrise: 'الشروق',
    Shurūq: 'الشروق',
    Dhuhr: 'الظهر',
    ʿAṣr: 'العصر',
    Maghrib: 'المغرب',
    ʿIshāʾ: 'العشاء',
    ʿIshā: 'العشاء',
    Ḍuḥā: 'الضحى',
    Faj: 'فجر',
    Dhu: 'ظهر',
    ʿAṣ: 'عصر',
    Mag: 'مغرب',
    Magh: 'مغرب',
    ʿIs: 'عشاء',
    Ish: 'عشاء',
    Rise: 'شروق',
    'Prayer times': 'مواقيت الصلاة',
    Prayer: 'الصلاة',
    Tasbīḥ: 'التسبيح',
    Prayed: 'صلّيت',
    'Prayers logged': 'الصلوات المسجلة',
    Timetable: 'الجدول',
    'Whole month': 'الشهر كاملًا',
    Location: 'الموقع',
    'Sunnah times': 'أوقات السنة',
    'Ḍuḥā window': 'وقت الضحى',
    'Hijri calendar': 'التقويم الهجري',
    'Make-up prayers': 'قضاء الصلوات',
    'Qaḍāʾ tracker': 'متابعة القضاء',
    Qaḍāʾ: 'القضاء',
    'My duʿāʾs': 'أدعيتي',
    'A private journal': 'دفتر خاص',
    'Turn on prayer reminders': 'فعّل تنبيهات الصلاة',
    'Gentle alerts for each prayer and your adhkār': 'تنبيهات لطيفة لكل صلاة ولأذكارك',
    '2 rakʿahs': 'ركعتان',
    'I live here now': 'أقيم هنا الآن',
    'Previous day': 'اليوم السابق',
    'Next day': 'اليوم التالي',
    'Previous month': 'الشهر السابق',
    'Next month': 'الشهر التالي',
    Iqāmah: 'الإقامة',
    // adhkār library and reader
    'Remembrance for every moment': 'ذكر لكل لحظة',
    Morning: 'الصباح',
    Evening: 'المساء',
    'Morning adhkār': 'أذكار الصباح',
    'Evening adhkār': 'أذكار المساء',
    'After Ṣalāh': 'بعد الصلاة',
    'After ṣalāh': 'بعد الصلاة',
    'Before Sleep': 'قبل النوم',
    'Before you sleep': 'قبل أن تنام',
    'The Night': 'الليل',
    'Waking Up': 'الاستيقاظ',
    'The Adhān': 'الأذان',
    Ramaḍān: 'رمضان',
    Everyday: 'كل يوم',
    'Short Dhikr': 'أذكار قصيرة',
    Sleep: 'النوم',
    Night: 'الليل',
    continue: 'تابع',
    'Complete · mā shāʾ Allāh': 'اكتمل · ما شاء الله',
    Transliteration: 'النطق',
    Meaning: 'المعنى',
    Translation: 'الترجمة',
    Sources: 'المصادر',
    Memorise: 'احفظ',
    'Known by heart': 'محفوظ',
    Download: 'تنزيل',
    'Download and play the recitation': 'تنزيل التلاوة وتشغيلها',
    Reciting: 'يتلى الآن',
    'Pause recitation': 'إيقاف التلاوة مؤقتًا',
    'Resume recitation': 'استئناف التلاوة',
    'Play recitation': 'تشغيل التلاوة',
    'Playback speed': 'سرعة التشغيل',
    'Your turn · repeat it': 'دورك · ردّده',
    Learn: 'تعلّم',
    'Mishary al-ʿAfāsī': 'مشاري العفاسي',
    'Ḥiṣn al-Muslim recording': 'تسجيل حصن المسلم',
    'Reading options': 'خيارات القراءة',
    'Share collection': 'مشاركة المجموعة',
    'Open the remembrance': 'افتح الذكر',
    'Finish and reset': 'إنهاء وإعادة',
    'Mark as done': 'تم',
    'Done · undo': 'تم · تراجع',
    'Your collection': 'مجموعتك',
    // tracker
    Phrase: 'العبارة',
    'Target 33': 'الهدف ٣٣',
    'Tracker history': 'سجل العدّاد',
    'Tracker phrases': 'عبارات العدّاد',
    'This phrase, all time': 'هذه العبارة، كل الوقت',
    'All phrases, all time': 'كل العبارات، كل الوقت',
    'Counting on the fingers of the right hand is the Sunnah. Use the tracker when that is not practical.':
      'العدّ بأنامل اليد اليمنى هو السنة، واستعمل العدّاد عند الحاجة.',
    // profile and settings
    Achievements: 'الإنجازات',
    Insights: 'الإحصاءات',
    'Your progress': 'تقدّمك',
    'Edit profile': 'تعديل الملف',
    Appearance: 'المظهر',
    Reading: 'القراءة',
    Reminders: 'التنبيهات',
    'Widgets & device': 'الأدوات والجهاز',
    'Backup & data': 'النسخ والبيانات',
    About: 'حول',
    'About, sources & contact': 'حول التطبيق والمصادر والتواصل',
    'References, privacy, feedback': 'المراجع والخصوصية والملاحظات',
    'Theme, motion, clock, Hijri date': 'المظهر والحركة والساعة والتاريخ الهجري',
    'Arabic size, transliteration, counting': 'حجم الخط والإيقاع والعدّ',
    'Home-screen widgets, shortcuts, haptics': 'أدوات الشاشة والاختصارات والاهتزاز',
    'Export, import, reset': 'تصدير واستيراد ومسح',
    'Theme and accent': 'المظهر واللون',
    Motion: 'الحركة',
    'Animations and transitions': 'الحركات والانتقالات',
    '24-hour clock': 'نظام ٢٤ ساعة',
    'Arabic size': 'حجم الخط العربي',
    'Auto-advance': 'الانتقال التلقائي',
    'Move to the next remembrance when a count is complete': 'انتقل إلى الذكر التالي عند اكتمال العدد',
    'Keep screen on': 'إبقاء الشاشة مضاءة',
    'While reading and counting': 'أثناء القراءة والعدّ',
    Haptics: 'الاهتزاز',
    'A gentle tick on every count': 'نقرة خفيفة مع كل عدّة',
    'In the reader and the tracker': 'في القارئ والعدّاد',
    Recitations: 'التلاوات',
    'Downloaded audio': 'الصوتيات المحمّلة',
    'Ḥiṣn al-Muslim recordings · Qurʾān by Mishary al-ʿAfāsī': 'تسجيلات حصن المسلم · القرآن بصوت مشاري العفاسي',
    'Choose method automatically': 'اختيار الطريقة تلقائيًا',
    'From your country': 'حسب بلدك',
    'Calculation method': 'طريقة الحساب',
    'Shadow length': 'طول الظل',
    'High latitudes': 'خطوط العرض العالية',
    'For places where twilight persists': 'للأماكن التي يستمر فيها الشفق',
    'Follow me when I travel': 'تابعني عند السفر',
    'Updates a GPS location when you are 25 km away': 'يحدّث الموقع عند ابتعادك ٢٥ كم',
    'Standard (×1)': 'الجمهور (×١)',
    'Ḥanafī (×2)': 'الحنفي (×٢)',
    Travel: 'السفر',
    'Travel reminders': 'تنبيهات السفر',
    'Shorten and combine when away': 'القصر والجمع عند السفر',
    'Distance from home': 'المسافة عن المنزل',
    'Scholars differ; many hold about 80 km': 'اختلف العلماء، وكثير منهم على نحو ٨٠ كم',
    'Iqāmah at your masjid': 'الإقامة في مسجدك',
    'Use iqāmah times': 'استخدام أوقات الإقامة',
    'Minutes after the adhān': 'دقائق بعد الأذان',
    'Fine-tune': 'ضبط دقيق',
    'Where your masjid differs, follow your masjid.': 'إن خالف مسجدك فاتبع مسجدك.',
    Prayers: 'الصلوات',
    'Heads-up before each prayer': 'تنبيه قبل كل صلاة',
    'Minutes before': 'دقائق قبل',
    'Before sleep': 'قبل النوم',
    'Skip if already done': 'تخطَّ إن أُنجز',
    'No reminder for a session you have completed': 'لا تنبيه لما أتممته',
    'Morning time begins': 'بداية وقت الصباح',
    'Evening time begins': 'بداية وقت المساء',
    'Scholars differ': 'اختلف العلماء',
    'During ṣalāh': 'أثناء الصلاة',
    'Silence my phone': 'إسكات الهاتف',
    'From the iqāmah. Alarms still ring.': 'من الإقامة، ويبقى المنبّه يعمل.',
    'Allow Do Not Disturb access': 'اسمح بالوصول إلى «عدم الإزعاج»',
    'One-time permission': 'إذن لمرة واحدة',
    For: 'لمدة',
    'Minutes from the iqāmah': 'دقائق من الإقامة',
    'On Friday at Ḍhuhr': 'ظهر الجمعة',
    'Jumuʿah: khuṭbah and prayer': 'الجمعة: الخطبة والصلاة',
    Sunnah: 'السنة',
    'Ḍuḥā window opens': 'دخول وقت الضحى',
    'Last third of the night': 'الثلث الأخير من الليل',
    Jumuʿah: 'الجمعة',
    'Al-Kahf in the morning, the hour of response before Maghrib': 'الكهف صباحًا، وساعة الإجابة قبل المغرب',
    'Reminders may arrive a few minutes late.': 'قد تتأخر التنبيهات بضع دقائق.',
    Allow: 'سماح',
    'Home screen': 'الشاشة الرئيسية',
    'Mark your prayers, with a live countdown': 'علّم صلواتك، مع عدّ تنازلي حيّ',
    'Read and count the adhkār of the hour': 'اقرأ أذكار الوقت وعُدّها',
    'Count any dhikr': 'عُدّ أي ذكر',
    'Your next page, and a tap when it is read': 'صفحتك القادمة، وضغطة عند قراءتها',
    'A passage for each rakʿah': 'مقطع لكل ركعة',
    'The moon, the month and your fasts': 'القمر والشهر وصيامك',
    'Count from your home screen': 'عُدّ من الشاشة الرئيسية',
    'Glows at the times duʿāʾ is answered': 'يتوهّج في أوقات الإجابة',
    Shortcuts: 'الاختصارات',
    'Quick settings tile': 'مربع الإعدادات السريعة',
    'Long-press the app icon for Morning, Evening, Tracker and Qibla':
      'اضغط مطوّلًا على أيقونة التطبيق للصباح والمساء والعدّاد والقبلة',
    'App shortcuts': 'اختصارات التطبيق',
    Feedback: 'الملاحظات',
    'Test haptics': 'تجربة الاهتزاز',
    'Export backup': 'تصدير نسخة',
    'Save everything to a file': 'احفظ كل شيء في ملف',
    'Import backup': 'استيراد نسخة',
    'From a backup file': 'من ملف نسخة',
    'Erase all data': 'مسح كل البيانات',
    'Remove downloaded Qurʾān pages': 'حذف صفحات القرآن المنزّلة',
    'Remove downloaded Qurʾān pages?': 'حذف صفحات القرآن المنزّلة؟',
    'They can be downloaded again at any time. Your reading record stays.':
      'يمكن تنزيلها مجددًا في أي وقت، ويبقى سجل قراءتك محفوظًا.',
    'Downloaded pages removed': 'حُذفت الصفحات المنزّلة',
    'Read your pages': 'اقرأ صفحاتك',
    Memorised: 'الحفظ',
    'Passages for prayer': 'مقاطع للصلاة',
    'Reading progress': 'تقدّم القراءة',
    'Qurʾān reading': 'قراءة القرآن',
    'Full reading progress': 'تقدّم القراءة الكامل',
    Pages: 'الصفحات',
    'Counts, logs, profile and settings': 'العدّ والسجلات والملف والإعدادات',
    Contact: 'تواصل',
    'Feedback and suggestions': 'ملاحظات واقتراحات',
    'Hadith references': 'مراجع الأحاديث',
    'Qurʾānic passages': 'المقاطع القرآنية',
    'Saʿīd al-Qaḥṭānī': 'سعيد القحطاني',
    'Ḥiṣn al-Muslim': 'حصن المسلم',
    'Please note': 'تنبيه',
    Privacy: 'الخصوصية',
    'Learn the wording from a teacher.': 'خذ اللفظ عن معلّم.',
    'No accounts, ads or tracking. Everything stays on your phone.':
      'بلا حسابات ولا إعلانات ولا تتبّع. كل شيء يبقى على هاتفك.',
    'No accounts, ads or tracking.': 'بلا حسابات ولا إعلانات ولا تتبّع.',
    'Storage is full or blocked; export a backup to keep your record safe.':
      'التخزين ممتلئ أو محجوب؛ صدّر نسخة احتياطية لحفظ سجلك.',
    'Backup merged': 'دُمجت النسخة الاحتياطية',
    'Restore pre-import copy': 'استعادة نسخة ما قبل الاستيراد',
    'Could not save a recovery copy. Free storage before replacing your record.':
      'تعذّر حفظ نسخة للاستعادة. أفرغ مساحة من التخزين قبل استبدال سجلك.',
    'Could not save the imported record. Free storage and try again.':
      'تعذّر حفظ السجل المستورد. أفرغ مساحة من التخزين وحاول مجددًا.',
    'Reminders may be delayed without exact timing.': 'قد تتأخر التذكيرات دون السماح بالتوقيت الدقيق.',
    'Keep your record here and add what is in the backup, or replace everything on this device. Before replacing, Adhkār saves a recovery copy in Backup & data.':
      'احتفظ بسجلك وأضف ما في النسخة الاحتياطية، أو استبدل كل شيء على هذا الجهاز. قبل الاستبدال، يحفظ أذكار نسخة للاستعادة في قسم النسخ الاحتياطي والبيانات.',
    'System notifications are blocked.': 'إشعارات النظام محجوبة.',
    'Blocked by system': 'محجوبة في إعدادات النظام',
    'Open settings': 'فتح الإعدادات',
    'Send a test reminder': 'إرسال تذكير تجريبي',
    'Next scheduled reminder': 'التذكير المجدول التالي',
    'Test reminder': 'تذكير تجريبي',
    'Adhkār can send reminders on this device.': 'يمكن لأذكار إرسال التذكيرات على هذا الجهاز.',
    'Could not send a test reminder. Check system notification settings.':
      'تعذّر إرسال تذكير تجريبي. تحقّق من إعدادات إشعارات النظام.',
    Change: 'تغيير',
    'Change calculation method': 'تغيير طريقة الحساب',
    'Enter coordinates': 'إدخال الإحداثيات',
    'Start after-prayer adhkār': 'ابدأ أذكار ما بعد الصلاة',
    'Download this collection': 'تنزيل هذه المجموعة',
    'Merge with this device': 'الدمج مع هذا الجهاز',
    'Replace everything': 'استبدال كل شيء',
    'Keep your record here and add what is in the backup, or replace everything on this device.':
      'أبقِ سجلك هنا وأضف ما في النسخة الاحتياطية، أو استبدل كل شيء على هذا الجهاز.',
    'This computer': 'هذا الحاسوب',
    'Widgets, shortcuts and volume-key counting come with the Android app.':
      'الودجت والاختصارات والعدّ بأزرار الصوت في تطبيق أندرويد.',
    Language: 'اللغة',
    English: 'English',
    العربية: 'العربية',
    // journal
    Journal: 'الدفتر',
    'Add a duʿāʾ': 'أضف دعاءً',
    'Edit duʿāʾ': 'تعديل الدعاء',
    'What are you asking for?': 'ماذا تسأل الله؟',
    'In your own words, in any language': 'بكلماتك، وبأي لغة',
    Asking: 'أدعو بها',
    Answered: 'استُجيب',
    Alḥamdulillāh: 'الحمد لله',
    'The last third of the night': 'الثلث الأخير من الليل',
    'The last hour of Friday': 'آخر ساعة من يوم الجمعة',
    'Between adhān and iqāmah': 'بين الأذان والإقامة',
    'With one of your duʿāʾs': 'مع أحد أدعيتك',
    'Before Maghrib on Friday': 'قبل مغرب الجمعة',
    'Write what you are asking for': 'اكتب ما تدعو به',
    'You will be reminded at the times duʿāʾ is answered.': 'سنذكّرك في أوقات الإجابة.',
    'When duʿāʾ is answered': 'متى يستجاب الدعاء',
    'The times and states from the authentic Sunnah': 'الأوقات والأحوال من السنة الصحيحة',
    'Reminders are off in Settings.': 'التنبيهات متوقفة في الإعدادات.',
    Myself: 'نفسي',
    Family: 'الأهل',
    Health: 'الصحة',
    Provision: 'الرزق',
    Guidance: 'الهداية',
    'The ummah': 'الأمة',
    'How it was answered (optional)': 'كيف استُجيب (اختياري)',
    // qaḍāʾ
    'By prayer': 'حسب الصلاة',
    'Add missed days': 'إضافة أيام فائتة',
    'Adds one of each prayer per day.': 'يضيف صلاة من كل فرض لكل يوم.',
    'None owed': 'لا قضاء',
    'Nothing recorded': 'لا شيء مسجل',
    'Clear the record': 'مسح السجل',
    'Add the prayers you missed, then log each one as you pray it.': 'أضف الصلوات الفائتة، ثم سجّل كل صلاة عند قضائها.',
    'All made up, alḥamdulillāh': 'تم القضاء كله، الحمد لله',
    'Adhkār on your devices': 'أذكار على أجهزتك',
    'Illustrated guide': 'الدليل المصوّر',
    'Learn the app, screen by screen': 'تعرّف على التطبيق شاشةً بشاشة',
    'Also available on': 'متاح أيضًا على',
    Android: 'أندرويد',
    Windows: 'ويندوز',
    'iPhone & iPad preview': 'نسخة آيفون وآيباد التجريبية',
    'iPhone & iPad (coming soon)': 'آيفون وآيباد (قريبًا)',
    'Tap to count': 'اضغط للعدّ',
    'Tap to begin': 'اضغط للبدء',
    'Everything in the app': 'كل ما في التطبيق',
    'Adhkār library': 'مكتبة الأذكار',
    'Private notebook': 'دفتري الخاص',
    'Dhikr and duʿāʾ': 'الذكر والدعاء',
    'Sunnah prayers': 'صلوات السنة',
    'Days and seasons': 'الأيام والمواسم',
    'Reminders and sound': 'التنبيهات والصوت',
    'Make it yours': 'على ما يناسبك',
    'Tap to pause': 'اضغط للإيقاف',
    'Stop Android’s own notice': 'أوقف إشعار أندرويد نفسه',
    'Turn it off once. The reminder carries on.': 'أوقفه مرة واحدة، ويبقى التذكير.',
    'Android’s own notice': 'إشعار أندرويد نفسه',
    '“Displaying over other apps”: turn it off once': '«الظهور فوق التطبيقات»: أوقفه مرة واحدة',
    'Turn it off': 'أوقفه',
    'If bleeding continues, ask a trusted scholar when to resume prayer.':
      'إن استمرّ الدم فاسألي عالمًا موثوقًا متى تستأنفين الصلاة.',
    'Swipe down twice → edit tiles → add “Tracker”': 'اسحب لأسفل مرتين ← عدّل المربّعات ← أضف «المتابعة»',
    'This day is already recorded as an excused day': 'هذا اليوم مسجّل بالفعل يوم عذر',
    'Scheduled reminders are available in the installed apps.': 'التذكيرات المجدولة متاحة في التطبيقات المثبّتة.',
    'On-screen dhikr in the web app': 'ذكر على الشاشة في تطبيق الويب',
    'Notifications are blocked. You can allow them in system settings.':
      'الإشعارات محجوبة. يمكنك السماح بها في إعدادات النظام.',
    'The sun is below the horizon. Switch to compass mode.': 'الشمس تحت الأفق. انتقل إلى وضع البوصلة.',
    // onboarding
    'Allow notifications': 'السماح بالإشعارات',
    'Prayer times and daily adhkār': 'مواقيت الصلاة والأذكار اليومية',
    'A short remembrance while the app is open': 'ذكر قصير أثناء استخدام التطبيق',
    'Updates from the official release page': 'تحديثات من صفحة الإصدارات الرسمية',
    'Learn ghusl': 'تعلّم الغسل',
    'Add the Adhkār widget': 'أضف أداة الأذكار',
    'Allow notifications in system settings': 'اسمح بالإشعارات في إعدادات النظام',
    'Home-screen widgets': 'أدوات الشاشة الرئيسية',
    'Show live information on widgets you add': 'اعرض المعلومات المحدّثة في الأدوات التي تضيفها',
    'Bismillāh, let us begin': 'بسم الله، لنبدأ',
    'Browse cities': 'تصفّح المدن',
    'Count on your right hand. The circle keeps the pace.': 'اعدد بيمينك، والدائرة تضبط الوتيرة.',
    'Search cities': 'البحث عن مدينة',
    Bismillāh: 'بسم الله',
    'No upcoming reminders': 'لا توجد تذكيرات قادمة',
    'Muted by Android': 'أوقف أندرويد إشعارات',
    'Pause 1 hour': 'إيقاف لساعة',
    'Resume now': 'استئناف الآن',
    'Paused until': 'متوقف حتى',
    'Manage reminders': 'إدارة التذكيرات',
    'On-screen dhikr paused for one hour': 'توقف الذكر على الشاشة لمدة ساعة',
    'On-screen dhikr resumed': 'استؤنف الذكر على الشاشة',
    'Test reminder requested': 'طُلب إرسال تذكير تجريبي',
    'Quick setup': 'إعداد سريع',
    'Restore a backup': 'استعادة نسخة',
    Name: 'الاسم',
    'About you': 'عنك',
    Ready: 'جاهز',
    'What should we': 'بماذا',
    'call you?': 'نناديك؟',
    'Your name': 'اسمك',
    'about you': 'عنك',
    Brother: 'أخ',
    Sister: 'أخت',
    'Prayer tracking every day': 'متابعة الصلاة كل يوم',
    'Includes excused days': 'يشمل أيام العذر',
    'Where do you': 'أين',
    'pray?': 'تصلّي؟',
    'For prayer times and the qibla.': 'لمواقيت الصلاة والقبلة.',
    'Use my current location': 'استخدم موقعي الحالي',
    'Update to my current location': 'حدّث إلى موقعي الحالي',
    'Skip for now': 'تخطَّ الآن',
    Gentle: 'تنبيهات',
    reminders: 'لطيفة',
    'A comet of light circles the edge': 'نجمٌ من نور يدور حول حافته',
    'A continuous line shows your progress': 'خط متصل يوضح تقدّمك',
    'The light breathes, the words come into focus': 'يتنفس الضوء، وتتضح الكلمات',
    'A pen of light writes the dhikr': 'قلمٌ من نور يكتب الذكر',
    'A horizon in the colour of the hour': 'أفقٌ بلون الوقت',
    'A plain Windows notification': 'إشعار ويندوز عادي',
    Nūr: 'نور',
    'Progress line': 'خط التقدّم',
    Nafas: 'نفس',
    Qalam: 'قلم',
    Ufuq: 'أفق',
    Style: 'النمط',
    Emerald: 'زمردي',
    Pearl: 'لؤلؤي',
    'Time of day': 'لون الوقت',
    'Calm: one slow pass of light': 'هادئة: مرور واحد بطيء للضوء',
    Colour: 'اللون',
    'Restore its defaults': 'أعده كما كان',
    'On-screen dhikr as it came': 'عاد الذكر على الشاشة كما كان',
    'Reset settings': 'إعادة ضبط الإعدادات',
    'Every setting as it came; your counts, logs and profile are kept':
      'كل الإعدادات كما كانت؛ وتبقى أعدادك وسجلاتك وملفك',
    'Reset all settings?': 'إعادة ضبط كل الإعدادات؟',
    'Your counts, logs, profile and location are kept.': 'يبقى عدّك وسجلّك وملفك وموقعك.',
    Reset: 'إعادة الضبط',
    'A short dhikr now and then': 'ذكر قصير بين حين وآخر',
    'Also over your work': 'وفوق عملك أيضًا',
    Size: 'الحجم',
    'Auto fits it to your screen': 'التلقائي يلائمه لشاشتك',
    Regular: 'عادي',
    Large: 'كبير',
    'A short remembrance, in the window or as a Windows notification': 'ذكر قصير، في النافذة أو إشعارًا من ويندوز',
    'Not now': 'ليس الآن',
    'All five prayers': 'الصلوات الخمس',
    'Paused automatically on excused days': 'تتوقف تلقائيًا في أيام العذر',
    'Al-Kahf and ṣalawāt': 'الكهف والصلاة على النبي ﷺ',
    'All set': 'كل شيء جاهز',
    'Enter Adhkār': 'ادخل',
    'Reminders on': 'التنبيهات مفعّلة',
    'Reminders off': 'التنبيهات متوقفة',
    'Location not set': 'لم يحدد الموقع',
    'May Allah make remembrance light on your tongue and heavy on your scale.':
      'جعل الله الذكر خفيفًا على لسانك ثقيلًا في ميزانك.',
    'Allow exact timing': 'اسمح بالتوقيت الدقيق',
    'Tracking and reminders paused.': 'المتابعة والتنبيهات متوقفة.',
    'Last 14 days': 'آخر ١٤ يومًا',
    'Remembrance per day': 'الذكر في اليوم',
    'Sessions completed': 'الجلسات المكتملة',
    'When you remember': 'متى تذكر',
    Consistency: 'الاستمرار',
    'Ṣalāh log': 'سجل الصلاة',
    Streak: 'التتابع',
    Virtues: 'الفضائل',
    'Little deeds, great rewards': 'أعمال يسيرة وأجور عظيمة',
    'Live times from the Sunnah': 'أوقات حيّة من السنة',
    'The night': 'الليل',
    Version: 'الإصدار',
    // headings split around an emphasised word
    My: 'أدعيتي',
    duʿāʾs: '',
    'A little': 'نبذة',
    // months, compass
    Jan: 'يناير',
    Feb: 'فبراير',
    Mar: 'مارس',
    Apr: 'أبريل',
    May: 'مايو',
    Jun: 'يونيو',
    Jul: 'يوليو',
    Aug: 'أغسطس',
    Sep: 'سبتمبر',
    Oct: 'أكتوبر',
    Nov: 'نوفمبر',
    Dec: 'ديسمبر',
    January: 'يناير',
    February: 'فبراير',
    March: 'مارس',
    April: 'أبريل',
    June: 'يونيو',
    July: 'يوليو',
    August: 'أغسطس',
    September: 'سبتمبر',
    October: 'أكتوبر',
    November: 'نوفمبر',
    December: 'ديسمبر',
    NE: 'شمال شرق',
    NW: 'شمال غرب',
    SE: 'جنوب شرق',
    SW: 'جنوب غرب',
    Bearing: 'الاتجاه',
    'True north': 'الشمال الحقيقي',
    Compass: 'البوصلة',
    'By the sun': 'بالشمس',
    'Sun now': 'الشمس الآن',
    'Distance to Makkah': 'المسافة إلى مكة',
    'Direction of the Kaʿbah': 'اتجاه الكعبة',
    'from north': 'من الشمال',
    'Calculation settings': 'إعدادات الحساب',
    'Angle-based': 'بحسب الزاوية',
    'Muslim World League': 'رابطة العالم الإسلامي',
    'Click sound': 'صوت النقر',
    Small: 'صغير',
    // calendar and fasting
    Fasted: 'صُمت',
    'Not fasted': 'لم أصم',
    'Streak protected': 'سلسلتكِ محفوظة',
    'Each prayer, in order': 'كل صلاة بترتيبها',
    'For the times of Jumuʿah, the hour at the minbar and the last hour': 'لمواقيت الجمعة وساعة المنبر والساعة الأخيرة',
    Purify: 'تطهّر',
    'Wuḍūʾ, step by step': 'الوضوء خطوة بخطوة',
    'Face the qibla': 'استقبل القبلة',
    'Set your location': 'حدّد موقعك',
    'For prayer times and qibla.': 'لمواقيت الصلاة والقبلة.',
    'Set location': 'حدّد الموقع',
    'Choose location': 'اختر الموقع',
    Pray: 'صلِّ',
    Remember: 'اذكر',
    'The adhkār after the prayer': 'الأذكار بعد الصلاة',
    Ghusl: 'الغسل',
    'facing qibla': 'نحو القبلة',
    'You are facing the qibla.': 'أنت متّجه إلى القبلة.',
    'turn right': 'استدر يمينًا',
    'turn left': 'استدر يسارًا',
    'sun at top': 'الشمس في الأعلى',
    'Low compass accuracy. Wave the phone in a figure-eight.': 'دقة البوصلة منخفضة. حرّك الهاتف على شكل الرقم ٨.',
    'High accuracy': 'دقة عالية',
    'Medium accuracy': 'دقة متوسطة',
    'Low accuracy, calibrate': 'دقة منخفضة، عايِر البوصلة',
    'Sun-referenced · no sensors': 'بالشمس · دون مستشعرات',
    'Times of duʿāʾ': 'أوقات الإجابة',
    'Adhkār, duʿāʾ and dhikr are still yours.': 'الأذكار والدعاء والذكر باقية لك.',
    'Adhkār, duʿāʾ and dhikr are still yours. Your streak is safe.':
      'الأذكار والدعاء والذكر باقية لك، ومواظبتك محفوظة.',
    'Reminders paused': 'التنبيهات متوقفة',
    'Learning your cycle': 'نتعرّف على عادتكِ',
    Usually: 'عادتكِ',
    Fasting: 'الصيام',
    Fasts: 'الصيام',
    'Days fasted': 'أيام الصيام',
    'Days fasted, all time': 'أيام الصيام، كل الوقت',
    'Fasted this month': 'صيام هذا الشهر',
    'Sunnah days': 'أيام السنة',
    'Tap a day for details': 'اضغط يومًا للتفاصيل',
    'White Day': 'من الأيام البيض',
    'Six of Shawwāl': 'ست من شوال',
    'Day of ʿArafah': 'يوم عرفة',
    'Days of Tashrīq': 'أيام التشريق',
    Tāsūʿāʾ: 'تاسوعاء',
    'The Day of ʿArafah': 'يوم عرفة',
    'ʿĪd al-Fiṭr': 'عيد الفطر',
    'ʿĪd al-Aḍḥā': 'عيد الأضحى',
    'First ten of Dhū al-Ḥijjah': 'عشر ذي الحجة',
    'The new month': 'الشهر الجديد',
    Mubārak: 'مبارك',
    Tonight: 'الليلة',
    Day: 'اليوم',
    'Fast three days each month': 'صيام ثلاثة أيام من كل شهر',
    // night, ḍuḥā, ramaḍān
    'The night begins': 'يبدأ الليل',
    'Middle of the night': 'منتصف الليل',
    'Half of the night has passed': 'مضى نصف الليل',
    'Last third': 'الثلث الأخير',
    'Last third in': 'الثلث الأخير بعد',
    'The night ends': 'ينتهي الليل',
    'Length of the night': 'طول الليل',
    Witr: 'الوتر',
    Qiyām: 'القيام',
    'Qiyām al-layl': 'قيام الليل',
    'Qiyām al-layl tonight': 'قيام الليل الليلة',
    'Tonight’s qiyām al-layl': 'قيام الليل الليلة',
    'Recent nights': 'الليالي الأخيرة',
    'Night prayer': 'قيام الليل',
    'Tonight’s qiyām': 'قيام الليلة',
    'Tonight’s rakʿahs': 'ركعات الليلة',
    'Rakʿahs prayed': 'الركعات المصلّاة',
    'Nights of qiyām': 'ليالي القيام',
    'Log a night prayer': 'سجّل قيام ليلة',
    'Make witr the last of your night prayer': 'اجعل آخر صلاتك بالليل وترًا',
    'Night prayer may follow ʿishāʾ': 'يبدأ قيام الليل بعد العشاء',
    'Last third, alarm and your night log': 'الثلث الأخير والمنبّه وسجل الليل',
    'Remembrance of the night': 'ذكر الليل',
    Forenoon: 'الضحى',
    'The forenoon prayer': 'صلاة الضحى',
    'Start after sunrise': 'تبدأ بعد الشروق',
    'End before Dhuhr': 'تنتهي قبل الظهر',
    'Best time · late forenoon': 'أفضل وقتها · آخر الضحى',
    'Remind me when it opens': 'ذكّرني عند دخوله',
    'Two rakʿahs of Ḍuḥā': 'ركعتا الضحى',
    Tarāwīḥ: 'التراويح',
    'Suḥūr reminder': 'تنبيه السحور',
    'Ifṭār reminder': 'تنبيه الإفطار',
    Ifṭār: 'الإفطار',
    Suḥūr: 'السحور',
    'Stop eating early': 'الإمساك المبكر',
    'Optional, in minutes. Eating is allowed until Fajr (Qurʾān 2:187).':
      'اختياري، بالدقائق. الأكل مباح حتى الفجر (البقرة ١٨٧).',
    'Ramaḍān begins in': 'يبدأ رمضان بعد',
    'Qurʾān khatm': 'ختم القرآن',
    'The last ten nights': 'العشر الأواخر',
    'Ramaḍān duʿāʾs': 'أدعية رمضان',
    'The crescent, ifṭār and the last ten': 'الهلال والإفطار والعشر الأواخر',
    'The crescent · ifṭār · the last ten': 'الهلال · الإفطار · العشر الأواخر',
    'The duʿāʾ of Laylat al-Qadr': 'دعاء ليلة القدر',
    'At Maghrib, with the duʿāʾ': 'عند المغرب مع الدعاء',
    // insights and achievements
    'Active days': 'أيام النشاط',
    'All time': 'كل الوقت',
    'By day': 'حسب اليوم',
    Period: 'المدة',
    Remembrances: 'الأذكار',
    'Adhkār counts plus the tracker': 'أذكار القارئ مع العدّاد',
    'Times through the year': 'عبر العام',
    'Completed sessions and tracker sessions by time of day': 'الجلسات المكتملة حسب وقت اليوم',
    'Counts from the Tracker appear here.': 'تظهر هنا أعداد العدّاد.',
    Afternoon: 'العصر',
    'First Light': 'أول النور',
    'Twenty Pages': 'عشرون صفحة',
    'Qurʾān progress': 'تقدّم القرآن',
    'Read 20 pages of the Qurʾān': 'اقرأ ٢٠ صفحة من القرآن',
    Khatm: 'الختمة',
    'Read the Qurʾān from beginning to end': 'اقرأ القرآن من أوله إلى آخره',
    'In the Heart': 'في الصدر',
    'Have 20 pages of the Qurʾān by heart': 'احفظ ٢٠ صفحة من القرآن',
    'Reading and counting': 'القراءة والعدّ',
    'Evening Calm': 'سكينة المساء',
    'Five Pillars': 'الخمس',
    'Night Riser': 'قائم الليل',
    'Peaceful Rest': 'نوم هانئ',
    Patient: 'صابر',
    Steadfast: 'ثابت',
    Devoted: 'مداوم',
    Unwavering: 'لا يتزعزع',
    'A Thousand': 'الألف',
    'Ten Thousand': 'عشرة آلاف',
    'A Hundred Sittings': 'مئة مجلس',
    'Ḍuḥā Keeper': 'محافظ على الضحى',
    'Complete the morning adhkār': 'أتمّ أذكار الصباح',
    'Complete the evening adhkār': 'أتمّ أذكار المساء',
    'After-ṣalāh adhkār for all five prayers in a day': 'أذكار الصلوات الخمس في يوم',
    'Sleep adhkār 7 times': 'أذكار النوم ٧ مرات',
    'Log 7 days of fasting': 'سجّل ٧ أيام صيام',
    'A 7-day streak': '٧ أيام متتالية',
    'A 30-day streak': '٣٠ يومًا متتاليًا',
    'A 100-day streak': '١٠٠ يوم متتالٍ',
    '1,000 glorifications': '١٠٠٠ تسبيحة',
    '10,000 glorifications': '١٠٠٠٠ تسبيحة',
    '100 completed sessions': '١٠٠ جلسة مكتملة',
    'Pray Ḍuḥā on 7 days': 'صلِّ الضحى ٧ أيام',
    // tracker
    'Begin with one': 'ابدأ بواحدة',
    'Your own': 'ذكرك',
    'Thirty-four': 'أربع وثلاثون',
    'The hundredth': 'تمام المئة',
    Glorification: 'التسبيح',
    Taḥmīd: 'التحميد',
    Takbīr: 'التكبير',
    Tawḥīd: 'التوحيد',
    'Completing the hundred': 'تمام المئة',
    // tags and subtitles
    Protection: 'الحفظ',
    Refuge: 'الاستعاذة',
    'Refuge from evil': 'الاستعاذة من الشر',
    'Seeking refuge': 'الاستعاذة',
    Sovereignty: 'الملك',
    Sincerity: 'الإخلاص',
    Gratitude: 'الشكر',
    Contentment: 'الرضا',
    Peace: 'السلام',
    'Well-being': 'العافية',
    Patience: 'الصبر',
    Intercession: 'الشفاعة',
    Character: 'الخلق',
    Hospitality: 'الضيافة',
    'Debt and need': 'الدين والحاجة',
    'Family and life': 'الأهل والحياة',
    'Life and return': 'الحياة والمآب',
    'Mercy in all affairs': 'الرحمة في كل شأن',
    'Heavy on the scale': 'ثقيلة في الميزان',
    'Protection by His name': 'الحفظ باسمه',
    'Protection · Qurʾān': 'الحفظ · القرآن',
    Qurʾān: 'القرآن',
    Before: 'قبل',
    'Lying down': 'عند الاضطجاع',
    'Turning in sleep': 'عند التقلّب',
    'On waking': 'عند الاستيقاظ',
    'On waking in the night': 'عند الاستيقاظ ليلًا',
    'Woke and remembered Allah': 'استيقظ وذكر الله',
    'The first words of the day': 'أول كلمات اليوم',
    'The last words': 'آخر الكلمات',
    'In prostration': 'في السجود',
    'Immediately after salām': 'بعد السلام مباشرة',
    'After the obligatory prayers': 'بعد الصلوات المكتوبة',
    'Following each obligatory prayer': 'بعد كل صلاة مكتوبة',
    'As you lie down to rest': 'عند النوم',
    'On waking · turning in sleep · after witr': 'عند الاستيقاظ · التقلّب · بعد الوتر',
    'Waking in the night · after witr': 'الاستيقاظ ليلًا · بعد الوتر',
    'After the witr': 'بعد الوتر',
    'After the shahādah': 'بعد الشهادة',
    'Answering the call to prayer': 'إجابة المؤذن',
    'At the call to prayer': 'عند الأذان',
    'During the call': 'أثناء الأذان',
    'Between the adhān and the iqāmah': 'بين الأذان والإقامة',
    'The duʿāʾ after the adhān': 'الدعاء بعد الأذان',
    'Light on the tongue, any time': 'خفيفة على اللسان',
    'Wuḍūʾ · home · masjid': 'الوضوء · المنزل · المسجد',
    Wuḍūʾ: 'الوضوء',
    Masjid: 'المسجد',
    'Blessings on the Prophet ﷺ': 'الصلاة على النبي ﷺ',
    'Send ṣalawāt on the Prophet ﷺ': 'صلِّ على النبي ﷺ',
    'The testimony after wuḍūʾ': 'الشهادة بعد الوضوء',
    'For a brother in his absence': 'لأخيك بظهر الغيب',
    'Beneficial knowledge': 'العلم النافع',
    'Beneficial knowledge and provision': 'العلم النافع والرزق',
    'The master of forgiveness': 'سيد الاستغفار',
    'Better than a servant': 'خير من خادم',
    'From the Sunnah': 'من السنة',
    'At any moment': 'في أي وقت',
    'After Fajr': 'بعد الفجر',
    'After Dhuhr': 'بعد الظهر',
    'After ʿAṣr': 'بعد العصر',
    'After Maghrib': 'بعد المغرب',
    'After ʿIshāʾ': 'بعد العشاء',
    'Fajr until Dhuhr · best before sunrise': 'من الفجر إلى الظهر · والأفضل قبل الشروق',
    'From ʿAṣr · best before Maghrib': 'من العصر · والأفضل قبل المغرب',
    'The final hour of Friday': 'آخر ساعة من الجمعة',
    'The Day of Rising': 'يوم القيامة',
    'The most virtuous time to pray and call upon Him': 'أفضل أوقات الصلاة والدعاء',
    'While you are fasting': 'وأنت صائم',
    'The oppressed, the traveller, a parent for a child': 'المظلوم والمسافر والوالد لولده',
    'Visit someone who is ill': 'عُد مريضًا',
    'Smile at your brother or sister': 'تبسّم في وجه أخيك',
    'Remove something harmful from the path': 'أمط الأذى عن الطريق',
    'Give charity, even half a date': 'تصدّق ولو بشق تمرة',
    'Never belittle a good deed': 'لا تحقرنّ من المعروف شيئًا',
    'Twelve voluntary rakʿahs a day': 'اثنتا عشرة ركعة تطوعًا كل يوم',
    'ʿIshāʾ and Fajr in congregation': 'العشاء والفجر في جماعة',
    'Recite Sūrat al-Ikhlāṣ': 'اقرأ سورة الإخلاص',
    'Two words light on the tongue': 'كلمتان خفيفتان على اللسان',
    'Āyat al-Kursī before sleep': 'آية الكرسي قبل النوم',
    'Available in the Android app': 'متاح في تطبيق أندرويد',
    'Keep your remembrance safe': 'احفظ سجل أذكارك بأمان',
    'Save a copy in case you change phones.': 'احفظ نسخة تحسبًا لتغيير هاتفك.',
    'Save backup': 'حفظ نسخة',
    'Rate on Google Play': 'قيّم التطبيق على Google Play',
    'Help others discover Adhkār': 'ساعد الآخرين في اكتشاف أذكار',
    'Daily adhkār, prayer times and qibla, offline.': 'أذكار اليوم ومواقيت الصلاة والقبلة دون إنترنت.',
    'Tick a deed when you do it.': 'ضع علامة على العمل حين تفعله.',
    'Lā ilāha illallāhu waḥdah… 100 times': 'لا إله إلا الله وحده… ١٠٠ مرة',
    'Lay the phone flat, away from metal. If it drifts, wave it in a figure-eight.':
      'ضع الهاتف مستويًا بعيدًا عن المعادن. وإن انحرف فحرّكه على شكل 8.',
    Ṣalāt: 'الصلاة',
    'al-Layl': 'الليل',
    'al-Ḍuḥā': 'الضحى',
    Excused: 'العذر',
    'Your days may begin tomorrow': 'قد تبدأ عادتكِ غدًا',
    'Your days may begin today': 'قد تبدأ عادتكِ اليوم',
    'Your days may have begun': 'لعل عادتكِ قد بدأت',
    'When they do, note it here': 'إذا بدأت فسجّليها هنا',
    'Not yet': 'ليس بعد',
    'They have begun': 'نعم، بدأت',
    'Since yesterday': 'منذ أمس',
    'From today': 'من اليوم',
    'Yes, resume': 'نعم، إنهاء العذر',
    'Praying again?': 'إنهاء العذر؟',
    'Prayer tracking pauses. Your streak is safe.': 'تتوقف متابعة الصلاة، ومواظبتك محفوظة.',
    'Look for the signs of purity': 'تحرّي علامات الطهر',
    'I am pure': 'طهرت',
    'When you see them, take ghusl and pray the prayer whose time you are in.':
      'فإذا رأيتِها فاغتسلي وصلّي الصلاة التي أنتِ في وقتها.',
    'Bleeding well past your habit may be istiḥāḍah, when prayer continues. Ask a scholar.':
      'الدم الزائد كثيرًا عن العادة قد يكون استحاضة تستمر معها الصلاة، فاسألي أهل العلم.',
    'usual days': 'أيام العادة',
    'day cycle': 'طول الدورة',
    'next expected': 'المتوقع التالي',
    'next after this': 'التالي بعد هذه',
    'Your usual days': 'أيام عادتكِ',
    'Until the app learns from two cycles': 'حتى يتعلّم التطبيق من دورتين',
    'Usually every': 'تتكرر كل',
    'From one start to the next': 'من بداية إلى التي تليها',
    'Private reminder': 'تذكير خاص',
    'A discreet note when your days may begin or end': 'تنبيه خفي عند بداية العادة أو انتهائها',
    'No ṣalāh or fasting': 'لا صلاة ولا صيام',
    'Fasts are made up, ṣalāh is not · Muslim 335': 'يُقضى الصوم لا الصلاة · مسلم ٣٣٥',
    'Dhikr and duʿāʾ continue': 'الذكر والدعاء مستمران',
    'Excused days': 'أيام العذر',
    Private: 'خاص',
    Recent: 'الأخيرة',
    'Recent cycles': 'الدورات الأخيرة',
    'Ramaḍān make-up fasts': 'قضاء صيام رمضان',
    'Excused from ṣalāh': 'العذر عن الصلاة',
    'Your remembrance continues': 'ذكركِ مستمر',
    'Welcome back. Prayer tracking has resumed.': 'أهلًا بعودتكِ، عادت متابعة الصلاة.',
    'Noted. Your remembrance continues.': 'بدأ العذر، وذكركِ مستمر.',
    'Waking in the night': 'الاستيقاظ ليلًا',
    'after witr': 'بعد الوتر',
    'turning in sleep': 'التقلّب',
    refuge: 'الاستعاذة',
    glorification: 'التسبيح',
    testimony: 'الشهادة',
    'the repentant': 'التوّابين',
    timing: 'التوقيت',
    'On-screen dhikr': 'ذكر على الشاشة',
    'A gentle reminder while the app is open': 'تذكير لطيف أثناء فتح التطبيق',
    'A short dhikr appears at the top; tap to count it': 'يظهر ذكر قصير أعلى الشاشة، اضغط لعدّه',
    Every: 'كل',
    'Show one now': 'أظهر واحدًا الآن',
    Counted: 'تم العدّ',
    'Open the Tracker': 'افتح العدّاد',
    Dismiss: 'إخفاء',
    'The last third': 'الثلث الأخير',
    'It lasts until Fajr. Choose when to wake.': 'يمتد إلى الفجر، فاختر وقت استيقاظك.',
    '30 min before': 'قبله بنصف ساعة',
    'At its start': 'عند بدايته',
    '30 min in': 'بعد بدايته بنصف ساعة',
    '1 hr in': 'بعد بدايته بساعة',
    'Also over other apps': 'وفوق التطبيقات الأخرى',
    'From Fajr until an hour after ʿIshāʾ': 'من الفجر إلى ساعة بعد العشاء',
    'Allow “Display over other apps” to start': 'اسمح بالظهور فوق التطبيقات للبدء',
    'Count for me': 'العدّ نيابةً عنك',
    'Optional pace guide · confirm before saving': 'دليل اختياري للوتيرة · أكّد قبل الحفظ',
    'Optional pace guide at the top of the screen': 'دليل اختياري للوتيرة أعلى الشاشة',
    'Guide a personal set of 33. Tap to pause and confirm at the end to save. When off, each tap counts one.':
      'جولة شخصية من ٣٣. اضغط للإيقاف المؤقت وأكّد في النهاية للحفظ. عند التعطيل تُحسب كل ضغطة.',
    'Let the dhikr reach you over other apps': 'ليصلك الذكر فوق التطبيقات الأخرى',
    'Over other apps': 'فوق التطبيقات الأخرى',
    'Only inside Adhkār until you allow it': 'داخل التطبيق فقط حتى تسمح به',
    'Tap the circle to count · swipe for the next': 'اضغط الدائرة للعدّ · اسحب للتالي',
    'Tap a prayer once you have prayed it': 'اضغط الصلاة بعد أدائها',
    'The volume keys count too': 'أزرار الصوت تعدّ أيضًا',
    'Share image': 'مشاركة صورة',
    'Share text': 'مشاركة نص',
    'Copy the Arabic': 'نسخ النص العربي',
    'Share in Arabic': 'مشاركة بالعربية',
    'Share in English': 'مشاركة بالإنجليزية',
    'The Noble Qurʾān': 'القرآن الكريم',
    Status: 'حالة',
    Post: 'منشور',
    'Share as your status': 'شارك حالتك',
    'Arabic copied': 'نُسخ النص العربي',
    Qatar: 'قطر',
    Kuwait: 'الكويت',
    Morocco: 'المغرب',
    Algeria: 'الجزائر',
    Tunisia: 'تونس',
    Jordan: 'الأردن',
    'Could not share the image': 'تعذّرت مشاركة الصورة',
    'Name or transliteration': 'الاسم',
    'Your phrases': 'عباراتك',
    'Arabic (optional)': 'النص العربي (اختياري)',
    'Meaning (optional)': 'المعنى (اختياري)',
    'Add phrase': 'أضف الذكر',
    'e.g. Yā Ḥayyu yā Qayyūm': 'مثال: يا حي يا قيوم',
    'A hundred times': 'مئة مرة',
    '1 year': 'سنة',
    Progress: 'التقدّم',
    'Sunnah fast': 'صيام سنّة',
    'Make-up (qaḍāʾ)': 'قضاء',
    'Voluntary / vow': 'تطوّع أو نذر',
    'ISNA · North America': 'الجمعية الإسلامية لأمريكا الشمالية',
    'Egyptian General Authority': 'الهيئة المصرية العامة للمساحة',
    'Umm al-Qurā · Makkah': 'أم القرى · مكة',
    'University of Karachi': 'جامعة كراتشي',
    'Dubai · UAE': 'دبي · الإمارات',
    'MUIS · Singapore': 'المجلس الإسلامي · سنغافورة',
    'JAKIM · Malaysia': 'جاكيم · ماليزيا',
    'Kemenag · Indonesia': 'وزارة الشؤون الدينية · إندونيسيا',
    'Diyanet · Türkiye': 'رئاسة الشؤون الدينية · تركيا',
    'UOIF · France': 'اتحاد المنظمات الإسلامية · فرنسا',
    'Spiritual Admin. · Russia': 'الإدارة الدينية · روسيا',
    Standard: 'الجمهور',
    'Shāfiʿī, Mālikī, Ḥanbalī: shadow equals the object': 'الشافعي والمالكي والحنبلي: ظل الشيء مثله',
    Ḥanafī: 'الحنفي',
    'Shadow twice the object': 'ظل الشيء مثلاه',
    Recommended: 'موصى به',
    'One-seventh of the night': 'سُبع الليل',
    None: 'بدون',
    Gold: 'ذهبي',
    Dawn: 'فجري',
    Dusk: 'غسقي',
    Jade: 'يشمي',
    Indigo: 'نيلي',
    Teal: 'أزرق مخضر',
    Rose: 'وردي',
    Sand: 'رملي',
    Goldh: 'ذهبي فاتح',
    'Today’s prayers': 'صلوات اليوم',
    prayed: 'صلّيت',
    today: 'اليوم',
    'Remind me': 'ذكّرني',
    Arabic: 'العربية',
    Aṣr: 'عصر',
    'Shift by a day to match your local moon sighting': 'قدّم أو أخّر يومًا ليوافق رؤية الهلال عندك',
    'Learn the prayer': 'تعلّم الصلاة',
    'Choose a prayer': 'اختر صلاة',
    'Behind an imam': 'خلف إمام',
    'Alone, or leading': 'منفردًا أو إمامًا',
    'Follow him; say only Rabbanā wa lakal-ḥamd': 'تابعه، وقل: ربنا ولك الحمد فقط',
    'Shortened for travel': 'قصر السفر',
    'In full': 'تامة',
    Illustrations: 'الرسوم',
    'Before you begin': 'قبل أن تبدأ',
    'Purity for the prayer': 'الطهارة للصلاة',
    'The time': 'الوقت',
    'After ʿIshāʾ until Fajr': 'بعد العشاء إلى الفجر',
    'The time has begun': 'دخل الوقت',
    'Not yet time': 'لم يدخل الوقت',
    'Facing the qibla': 'استقبال القبلة',
    'Set your location to find it': 'حدّد موقعك لمعرفتها',
    Covered: 'ستر العورة',
    'All but the face and hands; many scholars include the feet':
      'كل البدن إلا الوجه والكفين، وكثير من العلماء يُدخل القدمين',
    'From the navel to the knee, and the shoulders': 'من السرة إلى الركبة، مع ستر العاتقين',
    Clean: 'الطهارة من النجاسة',
    'The body, the clothes and the place': 'البدن والثوب والمكان',
    'For sisters': 'للأخوات',
    'For brothers': 'للإخوة',
    'What the labels mean': 'معاني الوسوم',
    Pillar: 'ركن',
    Obligatory: 'واجب',
    'Left out, the prayer is not complete until it is done': 'إذا تُرك لم تتم الصلاة حتى يُؤتى به',
    'Forgotten, it is made up by sujūd as-sahw': 'إذا نُسي جُبر بسجود السهو',
    'Rewarded, and the prayer is valid without it': 'يُثاب عليه، والصلاة صحيحة بدونه',
    'A mistake in prayer': 'خطأ في الصلاة',
    'Sujūd as-sahw': 'سجود السهو',
    'Practise the words': 'تدرّب على الأذكار',
    'Listen and memorise': 'استمع واحفظ',
    'Step by step': 'خطوة بخطوة',
    'As the Prophet ﷺ prayed': 'كما صلّى النبي ﷺ',
    'Within Ṣalāh': 'أذكار الصلاة',
    'Opening takbīr': 'تكبيرة الإحرام',
    Rukūʿ: 'الركوع',
    Rising: 'الرفع من الركوع',
    Sujūd: 'السجود',
    'Second sujūd': 'السجدة الثانية',
    'Between the prostrations': 'الجلسة بين السجدتين',
    'First tashahhud': 'التشهد الأول',
    'Final tashahhud': 'التشهد الأخير',
    Taslīm: 'التسليم',
    Complete: 'تمّت',
    Aloud: 'جهرًا',
    Quietly: 'سرًّا',
    'Listen to the imam': 'أنصت للإمام',
    'What you do': 'ما تفعله',
    'Another authentic wording': 'صيغة أخرى صحيحة',
    'The hadith': 'الحديث',
    'The evidence': 'الدليل',
    Finish: 'إنهاء',
    'Previous step': 'الخطوة السابقة',
    'Adhkār after the prayer': 'أذكار بعد الصلاة',
    'Go through it again': 'أعدها من جديد',
    'From the opening takbīr to the salām.': 'من تكبيرة الإحرام إلى التسليم.',
    'May Allah accept it.': 'تقبّل الله منك.',
    'Stand facing the qibla': 'قم مستقبل القبلة',
    'Say Allāhu akbar to enter the prayer': 'قل: الله أكبر للدخول في الصلاة',
    'Raise the hands to the shoulders as you say it': 'ارفع يديك حذو منكبيك عند قولها',
    'The intention is in the heart. Nothing is said for it.': 'النية محلها القلب، ولا يُتلفّظ بها.',
    'A brief sitting before you rise': 'جلسة خفيفة قبل القيام',
    'Rise saying Allāhu akbar': 'قم قائلًا: الله أكبر',
    'Raise the hands as you stand from the tashahhud': 'ارفع يديك عند القيام من التشهد',
    'Right hand over the left': 'اليد اليمنى على اليسرى',
    'Seek refuge in Allah and say the basmalah, quietly': 'استعذ بالله وبسمل سرًّا',
    'Recite al-Fātiḥah': 'اقرأ الفاتحة',
    'Say Āmīn after it': 'قل: آمين بعدها',
    'Then recite more of the Qurʾān': 'ثم اقرأ ما تيسر من القرآن',
    'Aloud only where no man outside your family can hear.': 'تجهرين حيث لا يسمعك رجل أجنبي.',
    'Listen to the imam. Scholars differ on reciting al-Fātiḥah behind him when he recites aloud; Ibn Bāz held you recite it in his pauses.':
      'أنصت للإمام. اختلف العلماء في قراءة الفاتحة خلفه في الجهرية، ورأى ابن باز أن تُقرأ في سكتاته.',
    'Go down saying Allāhu akbar': 'انزل قائلًا: الله أكبر',
    'Raise the hands before bowing': 'ارفع يديك قبل الركوع',
    'Bow with the back level, hands firm on the knees': 'اركع مستوي الظهر، ممكّنًا يديك من ركبتيك',
    'Be still before rising': 'اطمئن قبل الرفع',
    'Raise the hands as you rise': 'ارفع يديك عند الرفع',
    'Stand fully straight': 'اعتدل قائمًا',
    'Behind an imam, say only Rabbanā wa lakal-ḥamd': 'خلف الإمام قل: ربنا ولك الحمد فقط',
    'On seven bones: forehead with the nose, both hands, both knees, the toes':
      'على سبعة أعظم: الجبهة مع الأنف، واليدين، والركبتين، وأطراف القدمين',
    'Arms away from the sides, toes towards the qibla': 'جافِ عضديك عن جنبيك، وأطراف أصابع القدمين إلى القبلة',
    'Be still': 'اطمئن',
    'Allāhu akbar, then prostrate again': 'الله أكبر، ثم اسجد ثانية',
    'As the first, with stillness': 'كالأولى، مع الطمأنينة',
    'The nearest you are to your Lord. Make much duʿāʾ here.': 'أقرب ما تكون من ربك، فأكثر الدعاء.',
    'Sit on the left foot, the right foot upright': 'اجلس على رجلك اليسرى وانصب اليمنى',
    'Sit still': 'اجلس مطمئنًا',
    'Sit after the second rakʿah, saying Allāhu akbar': 'اجلس بعد الركعة الثانية قائلًا: الله أكبر',
    'Sit for the final tashahhud': 'اجلس للتشهد الأخير',
    'Left foot forward, sitting on the floor (tawarruk)': 'قدّم رجلك اليسرى واقعد على مقعدتك (التورك)',
    'Ask Allah for whatever you wish before the salām': 'سل الله ما شئت قبل السلام',
    'Turn your face to the right': 'التفت عن يمينك',
    'Then to the left': 'ثم عن يسارك',
    'The Ḥanbalīs count both as pillars; most scholars hold the second is sunnah.':
      'يعدّ الحنابلة التسليمتين ركنين، ويرى أكثر العلماء أن الثانية سنة.',
    'I added something': 'زدت شيئًا',
    'An extra rakʿah, rukūʿ or sujūd': 'ركعة أو ركوعًا أو سجودًا زائدًا',
    'I missed the first tashahhud': 'نسيت التشهد الأول',
    'And stood up for the third rakʿah': 'وقمت للركعة الثالثة',
    'Had you stood up fully?': 'هل استتممت قائمًا؟',
    Yes: 'نعم',
    No: 'لا',
    'I missed a pillar': 'تركت ركنًا',
    'Such as a rukūʿ or a sujūd': 'كالركوع أو السجود',
    'I gave salām too early': 'سلّمت قبل التمام',
    'Before the prayer was complete': 'قبل تمام الصلاة',
    'I am unsure how many I prayed': 'شككت في عدد الركعات',
    'Three or four?': 'ثلاثًا أم أربعًا؟',
    'Does one number feel more likely?': 'هل يترجّح عندك عدد؟',
    'Before the salām': 'قبل السلام',
    'After the salām': 'بعد السلام',
    'No sujūd needed': 'لا سجود',
    'Two prostrations, like those of the prayer, with Allāhu akbar going down and rising.':
      'سجدتان كسجود الصلاة، يكبّر عند الهوي والرفع.',
    'If you realise during it, return at once. Complete the prayer, give salām, then prostrate twice and give salām again.':
      'إن تذكّرت أثناءها فارجع فورًا. أتمّ صلاتك وسلّم، ثم اسجد سجدتين وسلّم.',
    'Carry on and do not sit back down. Prostrate twice before the salām.':
      'امضِ ولا ترجع للجلوس، واسجد سجدتين قبل السلام.',
    'Sit back down, recite the tashahhud and complete the prayer.': 'ارجع فاجلس، وتشهّد، وأتمّ صلاتك.',
    'If you reach the same position in the next rakʿah, that rakʿah takes its place. If not, go back and do it, and what follows it. Prostrate twice after the salām. A missed opening takbīr means the prayer never began: start again.':
      'إن بلغت موضعه من الركعة التالية قامت مقامها، وإلا فارجع فأتِ به وبما بعده، واسجد سجدتين بعد السلام. ومن ترك تكبيرة الإحرام لم تنعقد صلاته فليستأنف.',
    'If you remember soon after, stand, complete what is left and give salām. Then prostrate twice and give salām again.':
      'إن تذكّرت قريبًا فقم فأتمّ ما بقي وسلّم، ثم اسجد سجدتين وسلّم.',
    'Act on what you think most likely. Complete the prayer, give salām, then prostrate twice.':
      'اعمل بما ترجّح عندك، وأتمّ صلاتك وسلّم، ثم اسجد سجدتين.',
    'Build on the lower number, which is certain. Complete the prayer and prostrate twice before the salām.':
      'ابنِ على الأقل لأنه اليقين، وأتمّ صلاتك واسجد سجدتين قبل السلام.',
    'Behind an imam, follow him: if he prostrates for forgetfulness, prostrate with him. Doubts after the prayer has ended, or that come all the time, are set aside.':
      'خلف الإمام تابعه، فإن سجد للسهو فاسجد معه. والشك بعد الفراغ من الصلاة، أو كثرة الشكوك، لا يُلتفت إليه.',
    'Covered in ṣalāh: all but the face and hands': 'في الصلاة: يُستر كل البدن إلا الوجه والكفين',
    'Your prayer at home is better for you, and the masjid is not barred to you':
      'صلاتك في بيتك خير لك، ولا تُمنعين المسجد',
    'Behind an imam, alert him by clapping': 'خلف الإمام نبّهيه بالتصفيق',
    'In congregation, the best rows for women are the last': 'خير صفوف النساء آخرها',
    'Keep the shoulders covered': 'استر عاتقيك',
    'Behind an imam, alert him by saying Subḥānallāh': 'خلف الإمام نبّهه بقول: سبحان الله',
    'The best rows for men are the first': 'خير صفوف الرجال أولها',
    'Jumuʿah is not required of women. Prayed with the congregation, it takes the place of Dhuhr.':
      'لا تجب الجمعة على المرأة، وإن صلّتها مع الجماعة أجزأتها عن الظهر.',
    'Jumuʿah is prayed in congregation after the khuṭbah. Missed, pray Dhuhr instead.':
      'تُصلّى الجمعة جماعة بعد الخطبة، ومن فاتته صلّى ظهرًا.',
    'Learning is still rewarded, and there is nothing to make up.': 'التعلّم مأجور، ولا قضاء عليك.',
    'Adhān at prayer time': 'الأذان عند دخول الوقت',
    'Allāhu akbar, Allāhu akbar · Madinah': 'الله أكبر، الله أكبر · المدينة',
    'A soft tap': 'نقرة هادئة',
    'Hear it': 'استمع',
    Paused: 'متوقف',
    'Tap when done': 'اضغط عند الانتهاء',
    Counting: 'العدّ',
    Fingers: 'الأصابع',
    Tap: 'الضغط',
    Pace: 'الإيقاع',
    'How long each recitation takes': 'مدة كل ترديد',
    Calm: 'هادئ',
    Steady: 'معتدل',
    Brisk: 'سريع',
    'Begin counting on your fingers': 'ابدأ العدّ على أصابعك',
    'Count on the fingers of your right hand. The circle keeps the pace, then tap it to confirm.':
      'اعقد التسبيح بأصابع يمينك. الدائرة تضبط الإيقاع، ثم اضغطها للتأكيد.',
    'Recite it again?': 'أتعيده؟',
    'Its count for today goes back to zero.': 'يعود عدد اليوم إلى الصفر.',
    Again: 'أعد',
    'Remembrance through the day': 'الذكر طوال اليوم',
    'a day': 'في اليوم',
    'After each prayer': 'بعد كل صلاة',
    'No set number': 'بلا عدد محدد',
    Round: 'الجولة',
    'Count on the fingers of your right hand. The circle keeps the pace; tap it when you have finished the round.':
      'اعقد التسبيح بأصابع يمينك. الدائرة تضبط الإيقاع، فاضغطها إذا أتممت الجولة.',
    Target: 'الهدف',
    'No target': 'بلا هدف',
    'in all': 'إجمالًا',
    'This phrase today': 'هذا الذكر اليوم',
    'A hundred a day: a thousand good deeds written': 'مئة في اليوم: تُكتب ألف حسنة',
    'A hundred a day: sins wiped away': 'مئة في اليوم: تُحطّ الخطايا',
    'The Prophet ﷺ sought forgiveness a hundred times a day': 'كان النبي ﷺ يستغفر في اليوم مئة مرة',
    'Thirty-three after each prayer': 'ثلاثًا وثلاثين بعد كل صلاة',
    'Allah blesses you ten times for each': 'يصلي الله عليك بها عشرًا',
    Downloading: 'جارٍ التنزيل',
    'No separate recording of these exact words': 'لا يوجد تسجيل مستقل لهذا اللفظ بعينه',
    Āyah: 'آية',
    'Every recitation is on your phone': 'كل التلاوات على جهازك',
    'Download every recitation?': 'تنزيل كل التلاوات؟',
    'they then play offline': 'ثم تعمل دون اتصال',
    'Recitations downloaded': 'نُزّلت التلاوات',
    'Best on Wi-Fi': 'يُفضّل عبر الواي فاي',
    'Download all': 'تنزيل الكل',
    Later: 'لاحقًا',
    'Hear every dhikr': 'استمع إلى كل ذكر',
    'Download once, then listen offline.': 'نزّلها مرة، ثم استمع دون إنترنت.',
    'Could not play. Check your connection and try again.': 'تعذّر التشغيل. تحقق من الاتصال وحاول مجددًا.',
    'The morning adhkār are from Fajr until before Dhuhr. It is evening now.':
      'أذكار الصباح من الفجر إلى ما قبل الظهر، والوقت الآن مساء.',
    'Continue learning the prayer': 'تابع تعلّم الصلاة',
    'Test yourself': 'اختبر نفسك',
    'The prayer': 'الصلاة',
    Correct: 'إجابة صحيحة',
    'Not quite': 'ليس تمامًا',
    'Next question': 'السؤال التالي',
    'See how you did': 'اعرض نتيجتك',
    'Every answer right. Mā shāʾ Allāh': 'كل الإجابات صحيحة، ما شاء الله',
    'Well done': 'أحسنت',
    'Keep going': 'واصل',
    Mastery: 'الإتقان',
    'To review': 'للمراجعة',
    'Another round': 'جولة أخرى',
    'Back to the prayer': 'العودة إلى الصلاة',
    mastered: 'متقن',
    'A mixed round': 'جولة منوّعة',
    'Test yourself on sujūd as-sahw': 'اختبر نفسك في سجود السهو',
    Required: 'الواجب',
    once: 'مرة',
    times: 'مرات',
    'The Ḥanbalīs count both salāms as pillars; most scholars hold the second is sunnah.':
      'يعدّ الحنابلة التسليمتين ركنين، ويرى أكثر العلماء أن الثانية سنة.',
    'Search the whole app': 'ابحث في التطبيق كله',
    'Search the Qurʾān': 'ابحث في القرآن',
    'Show more': 'عرض المزيد',
    'See all': 'عرض الكل',
    'Fiqh answers': 'أجوبة فقهية',
    'What breaks the fast': 'مفطرات الصيام',
    'Christmas and other festivals': 'أعياد غير المسلمين',
    'Wuḍūʾ, ghusl, fasting, prayer, festivals': 'الوضوء والغسل والصيام والصلاة والأعياد',
    'Questions of fiqh': 'أسئلة الفقه',
    'Best match': 'الأقرب',
    Hadith: 'الحديث',
    'In the app': 'في التطبيق',
    Try: 'جرّب',
    'Exact phrase': 'عبارة مطابقة',
    'Leave a word out': 'استبعاد كلمة',
    'Arabic, with or without ḥarakāt': 'بالعربية، بالتشكيل أو دونه',
    'Nothing found': 'لا نتائج',
    'Try fewer words, or another spelling.': 'جرّب كلمات أقل أو تهجئة أخرى.',
    App: 'التطبيق',
    'Worry & Distress': 'الهم والكرب',
    'Grief · distress · difficulty · anger': 'الحزن · الكرب · العسر · الغضب',
    'Opening · rukūʿ · sujūd · tashahhud': 'الاستفتاح · الركوع · السجود · التشهد',
    'I am Your servant': 'اللهم إني عبدك',
    'Refuge from grief and sadness': 'الاستعاذة من الهم والحزن',
    'The Mighty, the Forbearing': 'العظيم الحليم',
    'I hope for Your mercy': 'رحمتك أرجو',
    'The supplication of Yūnus': 'دعوة ذي النون',
    'Allah, Allah is my Lord': 'الله الله ربي',
    'No ease but what You make easy': 'لا سهل إلا ما جعلته سهلًا',
    'When angry': 'عند الغضب',
    'Worry and grief': 'الهم والحزن',
    Distress: 'الكرب',
    'When something is difficult': 'إذا استصعب أمر',
    Anger: 'الغضب',
    'Subḥānaka Allāhumma': 'سبحانك اللهم',
    'Subḥāna Rabbiyal-ʿAẓīm': 'سبحان ربي العظيم',
    'Subḥānaka Allāhumma Rabbanā': 'سبحانك اللهم ربنا',
    'Subbūḥun Quddūs': 'سبوح قدوس',
    'Samiʿallāhu liman ḥamidah': 'سمع الله لمن حمده',
    'Rabbanā wa lakal-ḥamd': 'ربنا ولك الحمد',
    'Filling the heavens': 'ملء السماوات',
    'Subḥāna Rabbiyal-Aʿlā': 'سبحان ربي الأعلى',
    'Forgive me all my sins': 'اغفر لي ذنبي كله',
    'Refuge in Your pleasure': 'أعوذ برضاك',
    'Rabbighfir lī': 'رب اغفر لي',
    'Forgive me, have mercy on me': 'اغفر لي وارحمني',
    'At-Taḥiyyāt': 'التحيات',
    'Refuge from four things': 'الاستعاذة من أربع',
    'I have greatly wronged myself': 'ظلمت نفسي ظلمًا كثيرًا',
    'Help me to remember You': 'أعني على ذكرك',
    'Al-Fātiḥah': 'الفاتحة',
    Opening: 'الاستفتاح',
    'Rukūʿ · sujūd': 'الركوع · السجود',
    Standing: 'القيام',
    Tashahhud: 'التشهد',
    'Every rakʿah': 'كل ركعة',
    of: 'من',
    Explanation: 'الشرح',
    Accuracy: 'الدقة',
    Strongest: 'الأقوى',
    'Work on': 'يحتاج عملًا',
    'Start with sujūd as-sahw: the mistakes that happen to everyone.': 'ابدأ بسجود السهو: أخطاء تقع لكل أحد.',
    strong: 'متقن',
    'Review mistakes': 'راجع الأخطاء',
    'Your mistakes': 'أخطاؤك',
    'Nothing to review. Mā shāʾ Allāh': 'لا شيء للمراجعة، ما شاء الله',
    'Paused. Tap to continue': 'متوقف. اضغط للمتابعة',
    'Tap the circle as you finish each one to move ahead. Hold it to pause.':
      'اضغط الدائرة كلما أتممت مرة لتنتقل، واضغط مطولًا للإيقاف.',
    'Questions done': 'أسئلة مُجابة',
    'Your turn · tap when you have said it': 'دورك · اضغط حين تنتهي',
    Listen: 'استمع',
    round: 'الجولة',
    'Three rounds. Mā shāʾ Allāh': 'ثلاث جولات، ما شاء الله',
    'How well do you know the prayer?': 'ما مدى معرفتك بالصلاة؟',
    'questions · about 3 minutes': 'سؤالًا · نحو ٣ دقائق',
    'Start with sujūd as-sahw': 'ابدأ بسجود السهو',
    'Last round': 'آخر جولة',
    'work on this': 'يحتاج مراجعة',
    Mixed: 'منوّعة',
    'Dress & ʿawrah': 'اللباس والعورة',
    'From the Qurʾān and Sunnah': 'من القرآن والسنة',
    Sisters: 'الأخوات',
    Brothers: 'الإخوة',
    'The conditions of the jilbāb': 'شروط الجلباب',
    'As gathered by al-Albānī in Jilbāb al-Marʾah al-Muslimah.': 'كما جمعها الألباني في «جلباب المرأة المسلمة».',
    'The whole body is covered, except the face and hands': 'ستر البدن كله إلا الوجه والكفين',
    'Scholars differ on the face: al-Albānī held it may show and covering it is better; Ibn Bāz and Ibn ʿUthaymīn held it is covered too.':
      'اختلف العلماء في الوجه: فرأى الألباني جواز كشفه وأن ستره أفضل، ورأى ابن باز وابن عثيمين وجوب ستره.',
    'Not an adornment in itself': 'ألا يكون زينة في نفسه',
    'The covering itself does not draw attention.': 'لا يلفت الأنظار بذاته.',
    'Thick, not transparent': 'صفيقًا لا يشف',
    'Nothing beneath it shows through.': 'لا يظهر ما تحته.',
    'Loose, not tight': 'فضفاضًا غير ضيق',
    'It does not describe the shape of the body.': 'لا يصف شكل البدن.',
    'Not perfumed outside the home': 'غير مطيّب خارج البيت',
    'Not resembling the dress of men': 'ألا يشبه لباس الرجال',
    'Not resembling the dress particular to non-Muslims': 'ألا يشبه لباس الكافرات',
    'Not worn for fame': 'ألا يكون لباس شهرة',
    'In ṣalāh': 'في الصلاة',
    'Cover all but the face and hands': 'ستر ما عدا الوجه والكفين',
    'Many scholars include the feet.': 'وكثير من العلماء يدخلون القدمين.',
    'The ʿawrah is from the navel to the knee': 'العورة من السرة إلى الركبة',
    'The thigh is part of it.': 'والفخذ منها.',
    'The garment stays above the ankles': 'الثوب فوق الكعبين',
    'No silk and no gold': 'لا حرير ولا ذهب',
    'Not resembling the dress of women': 'ألا يشبه لباس النساء',
    'White is among the best of garments': 'البياض من خير الثياب',
    'My period': 'العادة الشهرية',
    'After childbirth': 'بعد الولادة',
    'After childbirth · day': 'بعد الولادة · اليوم',
    'Forty days have passed': 'مضت أربعون يومًا',
    'Take ghusl and pray, even if bleeding continues.': 'اغتسلي وصلّي وإن استمر الدم.',
    'Add to make-up prayers': 'أضيفيها إلى القضاء',
    Recitation: 'التلاوة',
    deeds: 'أعمال',
    answered: 'مستجاب',
    'When duʿāʾ is': 'متى يستجاب',
    /* found by walking every screen in Arabic */
    Calendar: 'التقويم',
    'Layl · dark': 'ليل · داكن',
    'Nahār · light': 'نهار · فاتح',
    'Match system': 'كالنظام',
    gold: 'ذهبي',
    emerald: 'زمردي',
    sapphire: 'ياقوتي',
    rose: 'وردي',
    pearl: 'لؤلئي',
    'khatm tracker all year': 'متابعة الختمة طوال العام',
    Sunday: 'الأحد',
    Monday: 'الاثنين',
    Tuesday: 'الثلاثاء',
    Wednesday: 'الأربعاء',
    Thursday: 'الخميس',
    Friday: 'الجمعة',
    Saturday: 'السبت',
    'Day streak': 'أيام متتالية',
    Tomorrow: 'غدًا',
    'Answered duʿāʾ': 'الدعاء المستجاب',
    ʿĪd: 'العيد',
    'Match your local moon sighting': 'طابِق رؤية الهلال في بلدك',
    'tap the circles on the Ṣalāh tab to log': 'اضغط الدوائر في تبويب الصلاة لتسجيلها',
    'Standard ʿaṣr': 'العصر القياسي',
    'Turn until the Kaʿbah reaches the gold pointer.': 'أدِر حتى تبلغ الكعبة المؤشر الذهبي.',
    /* the theme sheet */
    Auto: 'تلقائي',
    Dark: 'داكن',
    'Widget theme': 'مظهر الأدوات',
    Phone: 'الهاتف',
    Light: 'فاتح',
    Accent: 'اللون',
    Menu: 'القائمة',
    'Adhkār needs JavaScript.': 'يحتاج التطبيق إلى جافاسكربت.',
    London: 'لندن'
  };
  /* collection, item and tag titles get their Arabic from the content itself */
  var dataReady = false;
  function fromData() {
    if (dataReady || !window.DATA) return;
    dataReady = true;
    window.DATA.collections.forEach(function (c) {
      if (c.ar && !D[c.title]) D[c.title] = c.ar;
    });
    (window.DATA.tasbih || []).forEach(function (t) {
      if (t.tr && t.ar && !D[t.tr]) D[t.tr] = t.ar;
    });
    Object.keys(window.DATA.items).forEach(function (k) {
      var it = window.DATA.items[k];
      if (!it.title || D[it.title]) return;
      var words = it.ar
        .replace(/\n/g, ' ')
        .replace(/[۝][٠-٩]+/g, '')
        .trim()
        .split(/\s+/);
      D[it.title] = words.slice(0, Math.min(4, words.length)).join(' ') + (words.length > 4 ? '…' : '');
    });
    Object.assign(D, {
      'Āyat al-Kursī': 'آية الكرسي',
      'Sayyid al-Istighfār': 'سيد الاستغفار',
      'Sūrah Al-Ikhlāṣ': 'سورة الإخلاص',
      'Sūrah Al-Falaq': 'سورة الفلق',
      'Sūrah An-Nās': 'سورة الناس',
      'The three Quls, blown into the palms': 'المعوّذات والنفث في الكفين',
      'Last two verses of Al-Baqarah': 'خواتيم سورة البقرة',
      'Closing verses of Āl ʿImrān': 'خواتيم سورة آل عمران',
      'Ṣalawāt Ibrāhīmiyyah': 'الصلاة الإبراهيمية',
      'Laylat al-Qadr': 'ليلة القدر'
    });
  }
  var BOOK = [
    [/^Ṣaḥīḥ al-Bukhārī (\d+)$/, 'صحيح البخاري '],
    [/^Ṣaḥīḥ Muslim (\d+)[a-z]?$/, 'صحيح مسلم '],
    [/^Bukhārī (\d+)$/, 'البخاري '],
    [/^Muslim (\d+)[a-z]?$/, 'مسلم '],
    [/^Abū Dāwūd (\d+)$/, 'أبو داود '],
    [/^Sunan Abī Dāwūd (\d+)$/, 'سنن أبي داود '],
    [/^Sunan Ibn Mājah (\d+)$/, 'سنن ابن ماجه '],
    [/^Sunan an-Nasāʾī (\d+)$/, 'سنن النسائي '],
    [/^Tirmidhī (\d+)$/, 'الترمذي '],
    [/^Jāmiʿ at-Tirmidhī (\d+)$/, 'جامع الترمذي '],
    [/^at-Tirmidhī (\d+)$/, 'الترمذي '],
    [/^an-Nasāʾī (\d+)$/, 'النسائي '],
    [/^Ibn Mājah (\d+)$/, 'ابن ماجه '],
    [/^Hisn al-Muslim (\d+)$/, 'حصن المسلم '],
    [/^Ḥiṣn al-Muslim (\d+)$/, 'حصن المسلم '],
    [/^Ṣaḥīḥ al-Jāmiʿ (\d+)$/, 'صحيح الجامع '],
    [/^Ṣaḥīḥ at-Targhīb (\d+)$/, 'صحيح الترغيب '],
    [/^aṣ-Ṣaḥīḥah (\d+)$/, 'السلسلة الصحيحة ']
  ];
  var PAT = [
    [
      /^All ([\d٠-٩٬,]+)$/,
      function (m) {
        return 'عرض الكل (' + m[1] + ')';
      }
    ],
    [
      /^(Fajr|Dhuhr|ʿAṣr|Maghrib|ʿIshāʾ)(?: & (Fajr|Dhuhr|ʿAṣr|Maghrib|ʿIshāʾ))? only$/,
      function (m) {
        return T(m[1]) + (m[2] ? ' و' + T(m[2]) : '') + ' فقط';
      }
    ],
    [
      /^(\d+) in a day$/,
      function (m) {
        return m[1] + ' في اليوم';
      }
    ],
    [
      /^(\d+) minutes before$/,
      function (m) {
        return 'قبلها بـ' + m[1] + (+m[1] <= 10 ? ' دقائق' : ' دقيقة');
      }
    ],
    [
      /^Count to ([\d,]+)$/,
      function (m) {
        return 'العدّ إلى ' + m[1];
      }
    ],
    [
      /^Question (\d+) of (\d+)$/,
      function (m) {
        return 'السؤال ' + m[1] + ' من ' + m[2];
      }
    ],
    [
      /^A reminder when the adhān of (.+) is called$/,
      function (m) {
        return 'تذكير عند أذان ' + T(m[1]);
      }
    ],
    [
      /^Qur'an (\d+)$/,
      function (m) {
        return 'القرآن ' + m[1];
      }
    ],
    [
      /^(\d+) times$/,
      function (m) {
        return m[1] + ' مرة';
      }
    ],
    [
      /^Qur'an (\d+)\/(\d+)$/,
      function (m) {
        return 'القرآن ' + m[1] + '/' + m[2];
      }
    ],
    [
      /^āyah (\d+)$/,
      function (m) {
        return 'الآية ' + m[1];
      }
    ],
    [
      /^about (\d+) min$/,
      function (m) {
        return 'نحو ' + m[1] + ' د';
      }
    ],
    [
      /^(Fajr|Sunrise|Shurūq|Dhuhr|Jumuʿah(?: or Dhuhr)?|ʿAṣr|Maghrib|ʿIshāʾ|ʿIshā) (\d.*)$/,
      function (m) {
        return T(m[1]) + ' ' + T(m[2]);
      }
    ],
    [
      /^(Tonight is n|N)ight (\d+)(?: of Ramaḍān)?$/,
      function (m) {
        return m[1] === 'N' ? 'ليلة ' + m[2] + ' من رمضان' : 'الليلة هي الليلة ' + m[2];
      }
    ],
    [
      /^(.{1,24}\d.{0,12}) to (.{1,24}\d.{0,12})$/,
      function (m) {
        return T(m[1]) + ' إلى ' + T(m[2]);
      }
    ],
    [
      /^Ends \((\d+) min before (.+)\)$/,
      function (m) {
        return 'تنتهي (قبل ' + T(m[2]) + ' بـ' + m[1] + ' د)';
      }
    ],
    [
      /^(\d+) min after (Fajr|sunrise|ʿAṣr|Maghrib)$/,
      function (m) {
        return 'بعد ' + T(m[2]) + ' بـ' + m[1] + ' د';
      }
    ],
    [
      /^(\d+) min before (.+)$/,
      function (m) {
        return 'قبل ' + T(m[2]) + ' بـ' + m[1] + ' د';
      }
    ],
    [
      /^([\d,]+) remembrances$/,
      function (m) {
        return m[1] + ' ذكرًا';
      }
    ],
    [
      /^(\d+)° from north$/,
      function (m) {
        return m[1] + '° من الشمال';
      }
    ],
    [
      /^qibla is (\d+)° (left|right) of it$/,
      function (m) {
        return 'القبلة ' + m[1] + '° ' + (m[2] === 'left' ? 'إلى يساره' : 'إلى يمينه');
      }
    ],
    [
      /^(\d+)-hour times$/,
      function (m) {
        return 'توقيت ' + m[1] + ' ساعة';
      }
    ],
    [
      /^The waking dhikr of (.+)$/,
      function (m) {
        return 'ذكر الاستيقاظ · ' + m[1];
      }
    ],
    [
      /^Begins \(sunrise \+ (\d+) min\)$/,
      function (m) {
        return 'تبدأ (الشروق + ' + m[1] + ' د)';
      }
    ],
    [
      /^Begins in (.+)$/,
      function (m) {
        return 'يبدأ بعد ' + T(m[1]);
      }
    ],
    [
      /^Begins (.+)$/,
      function (m) {
        return 'يبدأ ' + T(m[1]);
      }
    ],
    [
      /^The best time is now, before sunrise at (.+)$/,
      function (m) {
        return 'أفضل وقتها الآن، قبل الشروق ' + m[1];
      }
    ],
    [
      /^Before sunset, (.+) left$/,
      function (m) {
        return 'قبل الغروب، بقي ' + T(m[1]);
      }
    ],
    [
      /^(\d+) min left$/,
      function (m) {
        return 'بقي ' + m[1] + ' د';
      }
    ],
    [
      /^(.+) left$/,
      function (m) {
        return 'بقي ' + T(m[1]);
      }
    ],
    [
      /^Last (\d+) weeks$/,
      function (m) {
        return 'آخر ' + m[1] + ' أسبوعًا';
      }
    ],
    [
      /^best (.+)$/,
      function (m) {
        return 'الأفضل ' + T(m[1]);
      }
    ],
    [
      /^(\d+) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/,
      function (m) {
        return m[1] + ' ' + T(m[2]);
      }
    ],
    [
      /^(\d+) remembrances$/,
      function (m) {
        return m[1] + ' ذكرًا';
      }
    ],
    [
      /^in (.+)$/,
      function (m) {
        return 'بعد ' + T(m[1]);
      }
    ],
    [
      /^Had you prayed (.+)\?$/,
      function (m) {
        return 'هل صلّيتِ ' + T(m[1]) + '؟';
      }
    ],
    [
      /^(.+) added to make-up prayers$/,
      function (m) {
        return 'أضيفت ' + T(m[1]) + ' إلى القضاء';
      }
    ],
    [
      /^until (.+)$/,
      function (m) {
        return 'حتى ' + T(m[1]);
      }
    ],
    [
      /^Open for (.+)$/,
      function (m) {
        return 'يبقى ' + T(m[1]);
      }
    ],
    [
      /^day (\d+) of (\d+)$/,
      function (m) {
        return 'اليوم ' + m[1] + ' من ' + m[2];
      }
    ],
    [
      /^After childbirth · day (\d+)$/,
      function (m) {
        return 'بعد الولادة · اليوم ' + m[1];
      }
    ],
    [
      /^Alarm (.+)$/,
      function (m) {
        return 'منبّه ' + m[1];
      }
    ],
    [
      /^(.+) begins at (.+)$/,
      function (m) {
        return 'تبدأ ' + T(m[1]) + ' في ' + m[2];
      }
    ],
    [
      /^\+([\d,]+) from your widget$/,
      function (m) {
        return '+' + m[1] + ' من الأداة';
      }
    ],
    [
      /^\+([\d,]+) from the reminder$/,
      function (m) {
        return '+' + m[1] + ' من التذكير';
      }
    ],
    [
      /^Striving since (\S+) (\d{4})(?: · (.+))?$/,
      function (m) {
        return 'نسعى منذ ' + T(m[1]) + ' ' + m[2] + (m[3] ? ' · ' + T(m[3]) : '');
      }
    ],
    [
      /^Rakʿah (\d+) of (\d+)$/,
      function (m) {
        return 'الركعة ' + m[1] + ' من ' + m[2];
      }
    ],
    [
      /^Rakʿah (\d+)$/,
      function (m) {
        return 'الركعة ' + m[1];
      }
    ],
    [
      /^Or search ([\d,]+) cities$/,
      function (m) {
        return 'أو ابحث في ' + m[1] + ' مدينة';
      }
    ],
    [
      /^Search ([\d,]+) cities or countries$/,
      function (m) {
        return 'ابحث في ' + m[1] + ' مدينة أو دولة';
      }
    ],
    [
      /^Step (\d+) of (\d+)$/,
      function (m) {
        return 'الخطوة ' + m[1] + ' من ' + m[2];
      }
    ],
    [
      /^Continue (.+)$/,
      function (m) {
        return 'تابع ' + T(m[1]);
      }
    ],
    [
      /^Begin · (.+), (.+)$/,
      function (m) {
        return 'ابدأ · ' + T(m[1]) + '، ' + T(m[2]);
      }
    ],
    [
      /^(.+) is complete$/,
      function (m) {
        return 'تمّت ' + T(m[1]);
      }
    ],
    [
      /^(.+) began at (.+)$/,
      function (m) {
        return 'دخل ' + T(m[1]) + ' الساعة ' + m[2];
      }
    ],
    [
      /^I prayed (.+)$/,
      function (m) {
        return 'صلّيت ' + T(m[1]);
      }
    ],
    [
      /^(.+) logged$/,
      function (m) {
        return 'سُجّلت ' + T(m[1]);
      }
    ],
    [
      /^(\d+) other authentic wordings$/,
      function (m) {
        return m[1] + ' صيغ أخرى صحيحة';
      }
    ],
    [
      /^(.+) with the evidence$/,
      function (m) {
        return T(m[1]) + ' مع الأدلة';
      }
    ],
    [
      /^(\d+) days?$/,
      function (m) {
        return A.plural(+m[1], 'day');
      }
    ],
    [
      /^(\d+) nights?$/,
      function (m) {
        return A.plural(+m[1], 'night');
      }
    ],
    [
      /^(.+) begins at (.+)\. These are said after the prayer\.$/,
      function (m) {
        return 'تبدأ ' + T(m[1]) + ' في ' + m[2] + '. وتُقال هذه بعد الصلاة.';
      }
    ],
    [
      /^The morning adhkār begin at Fajr, (.+)\.$/,
      function (m) {
        return 'تبدأ أذكار الصباح عند الفجر، ' + m[1] + '.';
      }
    ],
    [
      /^The morning adhkār end before Dhuhr\. The evening adhkār begin at ʿAṣr, (.+)\.$/,
      function (m) {
        return 'تنتهي أذكار الصباح قبل الظهر، وتبدأ أذكار المساء عند العصر، ' + m[1] + '.';
      }
    ],
    [
      /^The evening adhkār begin at ʿAṣr, (.+)\.$/,
      function (m) {
        return 'تبدأ أذكار المساء عند العصر، ' + m[1] + '.';
      }
    ],
    [
      /^(\d+) of (\d+) downloaded\. Try again for the rest\.$/,
      function (m) {
        return 'نُزّل ' + m[1] + ' من ' + m[2] + '. حاول مجددًا للباقي.';
      }
    ],
    [
      /^(.+): a hundred today\. Mā shāʾ Allāh$/,
      function (m) {
        return T(m[1]) + ': مئة اليوم، ما شاء الله';
      }
    ],
    [
      /^(\d+)% mastered$/,
      function (m) {
        return m[1] + '٪ متقن';
      }
    ],
    [
      /^Mastery (\d+)%$/,
      function (m) {
        return 'الإتقان ' + m[1] + '٪';
      }
    ],
    [
      /^Round (\d+)$/,
      function (m) {
        return 'الجولة ' + m[1];
      }
    ],
    [
      /^Show all (\d+)$/,
      function (m) {
        return 'عرض الكل (' + m[1] + ')';
      }
    ],
    [
      /^your usual is (\d+)$/,
      function (m) {
        return 'عادتكِ ' + m[1];
      }
    ],
    [
      /^day (\d+)$/,
      function (m) {
        return 'اليوم ' + m[1];
      }
    ],
    [
      /^After (\d+) days?\.(.*)$/,
      function (m) {
        return 'بعد ' + m[1] + ' أيام.' + (m[2] ? T(m[2].trim()) : '');
      }
    ],
    [
      /^Day (\d+)$/,
      function (m) {
        return 'اليوم ' + m[1];
      }
    ],
    [
      /^Night (\d+)$/,
      function (m) {
        return 'الليلة ' + m[1];
      }
    ],
    [
      /^Juzʾ (\d+)$/,
      function (m) {
        return 'الجزء ' + m[1];
      }
    ],
    [
      /^(\d+) adhkār$/,
      function (m) {
        return m[1] + ' ذكرًا';
      }
    ],
    [
      /^(\d+) items?$/,
      function (m) {
        return A.plural(+m[1], 'item');
      }
    ],
    [
      /^~(\d+) min$/,
      function (m) {
        return '≈ ' + m[1] + ' د';
      }
    ],
    [
      /^(\d+) min$/,
      function (m) {
        return m[1] + ' د';
      }
    ],
    [
      /^([\d,]+) km$/,
      function (m) {
        return m[1] + ' كم';
      }
    ],
    [
      /^(\d+) of (\d+) today$/,
      function (m) {
        return m[1] + ' من ' + m[2] + ' اليوم';
      }
    ],
    [
      /^(\d+) of (\d+)$/,
      function (m) {
        return m[1] + ' من ' + m[2];
      }
    ],
    [
      /^of (\d+)$/,
      function (m) {
        return 'من ' + m[1];
      }
    ],
    [
      /^OF (\d+)$/,
      function (m) {
        return 'من ' + m[1];
      }
    ],
    [
      /^(\d+)\/(\d+) done$/,
      function (m) {
        return m[1] + '/' + m[2] + ' تم';
      }
    ],
    [
      /^(.+) notification$/,
      function (m) {
        return 'تنبيه ' + T(m[1]);
      }
    ],
    [
      /^(.+) adjustment$/,
      function (m) {
        return 'تعديل ' + T(m[1]);
      }
    ],
    [
      /^Mark (.+) prayed$/,
      function (m) {
        return 'سجّل ' + T(m[1]);
      }
    ],
    [
      /^One more (.+) owed$/,
      function (m) {
        return 'زد قضاء ' + T(m[1]);
      }
    ],
    [
      /^One fewer (.+) owed$/,
      function (m) {
        return 'أنقص قضاء ' + T(m[1]);
      }
    ],
    [
      /^Show (.+) as a table$/,
      function (m) {
        return 'عرض «' + T(m[1]) + '» جدولًا';
      }
    ],
    [
      /^Mark (.+) done$/,
      function (m) {
        return 'تم: ' + T(m[1]);
      }
    ],
    [
      /^(.+), locked\. (.+)$/,
      function (m) {
        return T(m[1]) + '، مقفل. ' + T(m[2]);
      }
    ],
    [
      /^Travelling$/,
      function () {
        return 'مسافر';
      }
    ],
    [
      /^Iqāmah (.+)$/,
      function (m) {
        return 'الإقامة ' + m[1];
      }
    ],
    [
      /^Since (.+)$/,
      function (m) {
        return 'منذ ' + m[1];
      }
    ],
    [
      /^Answered (.+)$/,
      function (m) {
        return 'استجيب ' + m[1];
      }
    ],
    [
      /^Version (.+)$/,
      function (m) {
        return 'الإصدار ' + m[1];
      }
    ],
    [
      /^Evening of (.+)$/,
      function (m) {
        return 'مساء ' + m[1];
      }
    ],
    [
      /^After the adhān of (.+)$/,
      function (m) {
        return 'بعد أذان ' + T(m[1]);
      }
    ],
    [
      /^Count\. (\d+) of (\d+)$/,
      function (m) {
        return 'العدد ' + m[1] + ' من ' + m[2];
      }
    ],
    [
      /^Assalāmu ʿalaykum(, )?(.*)$/,
      function (m) {
        return 'السلام عليكم' + (m[2] ? '، ' + m[2] : '');
      }
    ],
    [
      /^Bismillāh, (.+)$/,
      function (m) {
        return 'بسم الله، ' + m[1];
      }
    ],
    [
      /^Time for Maghrib(.*)$/,
      function (m) {
        return 'حان وقت المغرب' + (m[1] ? ' في' + m[1].replace(/^ in/, '') : '');
      }
    ],
    [
      /^(.+) km from (.+)$/,
      function (m) {
        return m[1] + ' كم من ' + m[2];
      }
    ],
    [
      /^Home set to (.+)$/,
      function (m) {
        return 'تم تعيين المنزل: ' + m[1];
      }
    ],
    [
      /^Location set to (.+)$/,
      function (m) {
        return 'تم تحديد الموقع: ' + m[1];
      }
    ],
    [
      /^Qurʾān (.+)$/,
      function (m) {
        return 'القرآن ' + m[1];
      }
    ],
    [
      /^IslamQA (\d+) · (.+)$/,
      function (m) {
        return 'الإسلام سؤال وجواب ' + m[1] + ' · ' + T(m[2]);
      }
    ],
    [
      /^Travelling · ([\d٠-٩,،]+) km from (.+)$/,
      function (m) {
        return 'في سفر · ' + m[1] + ' كم من ' + m[2];
      }
    ],
    [
      /^Travelling · ([\d٠-٩,،]+) km$/,
      function (m) {
        return 'في سفر · ' + m[1] + ' كم';
      }
    ],
    [
      /^Fallback: \+([\d٠-٩]+) min$/,
      function (m) {
        return 'البديل: +' + m[1] + ' د';
      }
    ],
    [
      /^Outside prayer window, using \+([\d٠-٩]+) min$/,
      function (m) {
        return 'خارج وقت الصلاة، يُستخدم +' + m[1] + ' د';
      }
    ],
    [
      /^([\d٠-٩]+) remembrances? ready for active recall$/,
      function (m) {
        var n = parseInt(
          String(m[1]).replace(/[٠-٩]/g, function (c) {
            return String(c.charCodeAt(0) - 0x0660);
          }),
          10
        );
        return (isFinite(n) ? A.plural(n, 'remembrance') : m[1] + ' أذكار') + ' جاهزة للمراجعة النشطة';
      }
    ],
    [
      /^Achievement unlocked: (.+)$/,
      function (m) {
        return 'إنجاز جديد: ' + T(m[1]);
      }
    ],
    [
      /^Achievement: (.+)$/,
      function (m) {
        return 'إنجاز: ' + T(m[1]);
      }
    ],
    [
      /^Next: the adhkār after (.+)$/,
      function (m) {
        return 'التالي: أذكار ما بعد ' + T(m[1]);
      }
    ],
    [
      /^You are in (.+)\. Prayer times updated\.$/,
      function (m) {
        return 'أنت في ' + m[1] + '. حُدّثت مواقيت الصلاة.';
      }
    ],
    [
      /^Downloading ([\d٠-٩]+) of ([\d٠-٩]+)$/,
      function (m) {
        return 'جارٍ التنزيل ' + digits(m[1]) + ' من ' + digits(m[2]);
      }
    ],
    [
      /^Next review · (.+)$/,
      function (m) {
        return 'المراجعة القادمة · ' + T(m[1]);
      }
    ],
    [
      /^Tomorrow is a White Day \((\d+) (.+)\)$/,
      function (m) {
        return 'غدًا من الأيام البيض (' + m[1] + ' ' + T(m[2]) + ')';
      }
    ],
    [
      /^Mā shāʾ Allāh\. Next review (.+)$/,
      function (m) {
        return 'ما شاء الله. المراجعة القادمة ' + T(m[1]);
      }
    ],
    [
      /^(.+) made up\. May Allah accept it\.$/,
      function (m) {
        return T(m[1]) + ' قُضيت، تقبّل الله منك.';
      }
    ],
    [
      /^Had you prayed (.+)\?$/,
      function (m) {
        return 'هل كنتِ قد صلّيتِ ' + T(m[1]) + '؟';
      }
    ],
    [
      /^Only ([\d٠-٩]+) days since your last period\. Ask a scholar whether this is a period or istiḥāḍah\.$/,
      function (m) {
        return 'مرّت ' + digits(m[1]) + ' أيام فقط منذ دورتك السابقة. اسألي أهل العلم إن كان حيضًا أم استحاضة.';
      }
    ],
    [
      /^Its time had begun before your (bleeding|period)\. If you had not prayed it, it is made up when you are pure\.$/,
      function (m) {
        return (
          'دخل وقتها قبل بداية ' +
          (m[1] === 'bleeding' ? 'النفاس' : 'الدورة') +
          '. إن لم تكوني قد صلّيتها فتُقضى بعد الطهر.'
        );
      }
    ]
  ];
  function T(s) {
    if (!s) return s;
    fromData();
    var t0 = s.trim();
    if (!t0) return s;
    var t = t0.replace(/[\u0660-\u0669\u066c]/g, function (d) {
      return d === '\u066c' ? ',' : String(d.charCodeAt(0) - 0x660);
    });
    var hasD = function (k) {
      return Object.prototype.hasOwnProperty.call(D, k);
    };
    var out = hasD(t) ? D[t] : null;
    if (out == null) {
      for (var i = 0; i < BOOK.length && out == null; i++) {
        var b = t.match(BOOK[i][0]);
        if (b) out = BOOK[i][1] + b[1];
      }
      for (var j = 0; j < PAT.length && out == null; j++) {
        var m = t.match(PAT[j][0]);
        if (m) out = PAT[j][1](m);
      }
      if (out == null && t.indexOf(' · ') > 0) {
        /* the longest run of parts that is a phrase of its own, then the rest: "Grief · distress · anger · 8" is a
           known phrase and a count, not four unknown words */
        var parts = t.split(' · '),
          tr = [],
          changed = false;
        for (var p = 0; p < parts.length;) {
          var took = 1,
            got = T(parts[p]);
          for (var q = parts.length; q > p + 1; q--) {
            var whole = parts.slice(p, q).join(' · ');
            if (hasD(whole) && D[whole] != null) {
              took = q - p;
              got = D[whole];
              break;
            }
          }
          if (got !== parts.slice(p, p + took).join(' · ')) changed = true;
          tr.push(got);
          p += took;
        }
        if (changed) out = tr.join(' · ');
      }
      if (out == null && /^[^,]+(, [^,]+)+$/.test(t)) {
        var cp = t.split(', '),
          ct = cp.map(T);
        /* only when every part is known: half a sentence in Arabic reads worse than none */
        if (
          ct.every(function (x, k) {
            return x !== cp[k] || !/[A-Za-z]/.test(x);
          })
        )
          out = ct.join('، ');
      }
    }
    if (out == null) return s;
    return s.replace(t0, function () {
      return out;
    });
  }
  A.T = function (s) {
    return A.ar() ? digits(T(s)) : s;
  };
  /* a feature module brings its own Arabic strings; an entry already here wins */
  A.addAr = function (o) {
    for (var k in o)
      if (Object.prototype.hasOwnProperty.call(o, k) && !Object.prototype.hasOwnProperty.call(D, k)) D[k] = o[k];
  };
  A.toAr = function (s) {
    var t = T(s);
    return t !== s ? t : '';
  }; /* the Arabic name, in either language (for search) */

  /* ---------- applying it to the page ---------- */
  var SKIP =
    '.tx-t, .rd-tr, .rd-en, .en, .tr, :not(html)[lang="ar"], .ar, script, style, input, textarea, .jr-text, .jr-note, .no-tr';
  A.localize = function (root) {
    if (!A.ar() || !root || typeof document === 'undefined' || !document || !document.createTreeWalker) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentElement;
        return p && p.closest(SKIP)
          ? NodeFilter.FILTER_REJECT
          : /[A-Za-z0-9]/.test(n.nodeValue)
            ? NodeFilter.FILTER_ACCEPT
            : NodeFilter.FILTER_REJECT;
      }
    });
    var list = [];
    while (walker.nextNode()) list.push(walker.currentNode);
    list.forEach(function (n) {
      var v = digits(T(n.nodeValue));
      if (v !== n.nodeValue) n.nodeValue = v;
      if (/[A-Za-z]{3,}.*[A-Za-z]{3,}/.test(v) && v.length > 24 && n.parentElement)
        n.parentElement.setAttribute('dir', 'auto');
    });
    var withAttrs = Array.prototype.slice.call(root.querySelectorAll('[aria-label],[placeholder],[title]'));
    if (root.nodeType === 1) withAttrs.push(root);
    withAttrs.forEach(function (e) {
      ['aria-label', 'placeholder', 'title'].forEach(function (a) {
        var v = e.getAttribute(a);
        if (v && /[A-Za-z0-9]/.test(v)) e.setAttribute(a, digits(T(v)));
      });
    });
  };
  A.applyLang = function () {
    var r = document.documentElement,
      ar = A.ar();
    r.setAttribute('lang', ar ? 'ar' : 'en');
    r.setAttribute('dir', ar ? 'rtl' : 'ltr');
    if (typeof A.rev === 'number') A.rev++;
    var t = document.getElementById('toast');
    if (t) {
      t.classList.remove('on');
      delete t.dataset.hint;
    }
  };
  /* everything that appears on the page is localized as it appears: views, the reader, sheets, live countdowns */
  var pending = [],
    queued = false;
  function flush() {
    queued = false;
    var list = pending;
    pending = [];
    var roots = new Set();
    list.forEach(function (n) {
      if (n.isConnected) roots.add(n.nodeType === 3 ? n.parentElement : n);
    });
    roots.forEach(function (n) {
      if (!n || !n.isConnected) return;
      for (var p = n.parentElement; p; p = p.parentElement) if (roots.has(p)) return;
      A.localize(n);
    });
  }
  var mo =
    window.MutationObserver &&
    new MutationObserver(function (muts) {
      if (!A.ar()) return;
      muts.forEach(function (m) {
        if (m.type === 'characterData') pending.push(m.target);
        else
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.nodeType === 1 || n.nodeType === 3) pending.push(n);
          });
      });
      if (!queued && pending.length) {
        queued = true;
        Promise.resolve().then(flush);
      }
    });
  if (mo) mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  var render = A.render;
  A.render = function (o) {
    render(o);
    if (!A.ar()) return;
    var app = document.getElementById('app'),
      nav = document.getElementById('nav');
    A.localize(app.querySelector(':scope > .view') || app);
    A.localize(nav);
    /* the page and the nav are done; anything else this render added (the reader, a sheet) still goes through the observer */
    if (mo)
      mo.takeRecords().forEach(function (m) {
        var t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
        if (!t || app.contains(t) || nav.contains(t)) return;
        if (m.type === 'characterData') pending.push(m.target);
        else
          Array.prototype.forEach.call(m.addedNodes, function (n) {
            if (n.nodeType === 1 || n.nodeType === 3) pending.push(n);
          });
      });
    if (pending.length && !queued) {
      queued = true;
      Promise.resolve().then(flush);
    }
  };
  var toast = A.toast;
  A.toast = function (msg, icon, more) {
    return toast(A.ar() ? A.T(msg) : msg, icon, more);
  };
  var confirm = A.confirm;
  A.confirm = function (t, m, ok, cb, danger, no) {
    return confirm(A.T(t), A.T(m), A.T(ok), cb, danger, no && A.T(no));
  };
  A.setLang = function (lang) {
    S.prefs.lang = lang;
    /* Arabic never shows either (A.showTr, A.showEn). Earlier versions turned the translation off there, so it comes back on */
    if (lang !== 'ar') S.prefs.en = true;
    A.save(true);
    A.N.sync();
    location.reload();
  };
  A.acts.lang = function (el) {
    if (el.dataset.v === S.prefs.lang) return;
    A.N.haptic('tick');
    A.setLang(el.dataset.v);
  };
  /* first run on an Arabic phone starts in Arabic */
  if (S.prefs.lang == null) {
    S.prefs.lang = /^ar/i.test(navigator.language || '') ? 'ar' : 'en';
  }
  /* the notes beside the adhkār: instructions, and the words of a narration where the note quotes one (Muslim 807, al-Bukhārī
     1154, Abū Dāwūd 521) */
  A.addAr({
    'Then greet your household with salām.': 'ثم سلّم على أهل بيتك.',
    'After the salām of Fajr.': 'بعد السلام من صلاة الفجر.',
    'Taught for the night of Qadr. Seek it in the odd nights of the last ten. The word karīm, found in some printed copies, is not established in the authentic narrations.':
      'دعاء ليلة القدر، فالتمسها في أوتار العشر الأواخر. ولفظ «كريم» الوارد في بعض النسخ المطبوعة لم يثبت في الروايات الصحيحة.',
    'Leave with the left foot.': 'اخرج بالقدم اليسرى.',
    'Cup your hands, blow lightly into them and recite Al-Ikhlāṣ, Al-Falaq and An-Nās; then wipe over as much of your body as you can, beginning with the head, face and front. Do this three times.':
      'اجمع كفّيك وانفث فيهما واقرأ الإخلاص والفلق والناس، ثم امسح بهما ما استطعت من جسدك، تبدأ بالرأس والوجه وما أقبل من الجسد. تفعل ذلك ثلاث مرات.',
    'Send ṣalawāt on the Prophet ﷺ once the adhān ends.': 'صلِّ على النبي ﷺ إذا فرغ المؤذّن.',
    'Then make any duʿāʾ, it is answered. If you then make wuḍūʾ and pray, your prayer is accepted.':
      'ثم ادعُ بما شئت يُستجب لك، «فَإِنْ تَوَضَّأَ وَصَلَّى قُبِلَتْ صَلاَتُهُ».',
    'Said when someone insults or argues with you while you fast.': 'يقوله الصائم إذا سابّه أحد أو جادله.',
    'Whoever recites them at night, they will suffice him.': '«الآيَتَانِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ مَنْ قَرَأَهُمَا فِي لَيْلَةٍ كَفَتَاهُ».',
    'Then make duʿāʾ for yourself; between the adhān and the iqāmah it is not rejected. The ending “innaka lā tukhliful-mīʿād” is not established in the authentic narrations.':
      'ثم ادعُ لنفسك، «لاَ يُرَدُّ الدُّعَاءُ بَيْنَ الأَذَانِ وَالإِقَامَةِ». وزيادة «إنك لا تخلف الميعاد» لم تثبت في الروايات الصحيحة.',
    'Ḥiṣn al-Muslim notes the first sentence may be said three times.':
      'في حصن المسلم أن الجملة الأولى تُقال ثلاث مرات.',
    'Said with the right hand beneath the cheek.': 'يُقال واليد اليمنى تحت الخد.',
    'Enter with the right foot.': 'ادخل بالقدم اليمنى.',
    'On the third, raise and draw out the voice, adding: رَبِّ الْمَلاَئِكَةِ وَالرُّوحِ, Lord of the angels and the Spirit.':
      'وفي الثالثة يجهر بها ويمدّ بها صوته، ويزيد: رَبِّ الْمَلاَئِكَةِ وَالرُّوحِ.',
    'Make it the last thing you say, lying on your right side after wuḍūʾ.':
      'اجعله آخر ما تقول، مضطجعًا على شقّك الأيمن بعد الوضوء.',
    'Said after the muʾadhdhin’s testimony of faith.': 'يُقال عقب تشهّد المؤذّن.',
    'This prayer fell in your excused days': 'وقعت هذه الصلاة أثناء فترة العذر',
    Count: 'العدد',
    counted: 'ذِكرًا',
    'after ṣalāh': 'بعد الصلاة',
    'Return to asking': 'إعادة إلى قائمة الدعاء',
    'Install the Adhkār app for reminders.': 'ثبّت تطبيق أذكار للحصول على التذكيرات.',
    'Desktop & device': 'سطح المكتب والجهاز',
    Device: 'الجهاز',
    'Desktop settings & feedback': 'إعدادات سطح المكتب والملاحظات',
    'Haptics, keep screen on': 'الاهتزاز وإبقاء الشاشة مضاءة',
    'Screen & feedback': 'الشاشة والملاحظات',
    'Every recitation is on this computer': 'جميع التلاوات محفوظة على هذا الجهاز',
    'Confirm you have finished': 'أكّد أنك انتهيت',
    Filter: 'تصفية',
    'Large & calm mode': 'الوضع الكبير والهادئ',
    'Real weather, when switched on': 'الطقس الحقيقي عند تشغيله',
    'Real weather': 'الطقس الحقيقي',
    'Your tree': 'شجرتك',
    'Grows on Today with each day you remember Allah.': 'تنمو في صفحة اليوم مع كل يوم تذكر الله فيه.',
    'The real weather, in your sky': 'طقسك الحقيقي في سمائك',
    'Rain, snow, dust and cloud as they are outside.': 'المطر والثلج والغبار والغيم كما هي في الخارج.',
    'Turn on': 'تشغيل',
    'Showing the real weather': 'يظهر الطقس الحقيقي',
    'Showing a clear sky': 'تظهر سماء صافية',
    'White days': 'الأيام البيض',
    'In two days': 'بعد يومين',
    'Plan the fasts': 'خطّط للصيام',
    'Remind me two days before, each month': 'ذكّرني قبلها بيومين كل شهر',
    Rises: 'الطلوع',
    Sets: 'الغروب',
    lit: 'مضيء',
    'When it rains': 'عند نزول المطر',
    'by forecast': 'حسب التوقعات',
    'It is raining': 'المطر ينزل الآن',
    'What the Prophet ﷺ said when he saw the rain': 'ما كان يقوله النبي ﷺ إذا رأى المطر',
    Fog: 'ضباب',
    Drizzle: 'رذاذ',
    'Light rain': 'مطر خفيف',
    Rain: 'مطر',
    'Heavy rain': 'مطر غزير',
    Showers: 'زخات مطر',
    'Light snow': 'ثلج خفيف',
    Snow: 'ثلج',
    'Heavy snow': 'ثلج كثيف',
    Thunderstorm: 'عاصفة رعدية',
    Dust: 'غبار',
    'Dust haze': 'غبار عالق',
    'Dust storm': 'عاصفة ترابية',
    Harmattan: 'الهرمتان',
    Overcast: 'غائم كليًّا',
    Cloudy: 'غائم',
    'Partly cloudy': 'غائم جزئيًّا',
    'Clear sky': 'صحو',
    Step: 'الخطوة',
    At: 'عند',
    adhkār: 'أذكار',
    'Not praying today?': 'هل أنتِ في عذر اليوم؟',
    'Log your period. Your streak stays safe.': 'سجّلي عادتكِ، وتبقى مواظبتكِ محفوظة.',
    'Has your period begun?': 'هل بدأت عادتكِ؟',
    'Pauses prayer tracking and reminders, protects your streak': 'يُوقف تتبع الصلوات والتذكيرات مؤقتًا ويحمي سلسلتك',
    'Excused days of Ramaḍān are counted here': 'أيام رمضان في فترة العذر تُحسب هنا',
    'Log a make-up fast': 'سجّل يوم قضاء',
    'Today’s sessions': 'جلسات اليوم',
    'Prayer tracking is paused while you are excused.': 'تتبع الصلوات متوقف مؤقتًا خلال فترة العذر.',
    'Until Fajr': 'حتى الفجر',
    'Already logged': 'مسجّل بالفعل',
    'Tomorrow is the Day of ʿArafah': 'غدًا يوم عرفة',
    'Make your intention tonight to fast tomorrow: it expiates two years of sins (Muslim 1162).':
      'انوِ الصيام الليلة لغدٍ؛ فصيامه يكفّر سنتين (مسلم ١١٦٢).',
    'Tomorrow is ʿĀshūrāʾ': 'غدًا يوم عاشوراء',
    'Tomorrow is Tāsūʿāʾ': 'غدًا يوم تاسوعاء',
    'Make your intention tonight. Fasting the 10th (with the 9th) expiates the year before (Muslim 1162).':
      'انوِ الصيام الليلة؛ فصيام العاشر (مع التاسع) يكفّر السنة التي قبله (مسلم ١١٦٢).',
    'Larger Arabic and text, higher contrast, simpler screens': 'خط أكبر وتباين أعلى وشاشات أبسط',
    'Schedule type': 'نوع الجدول',
    Offset: 'بعد الأذان',
    Fixed: 'وقت ثابت',
    'Fixed clock times set by your masjid': 'أوقات ثابتة يحددها مسجدك',
    'Minutes after each adhān': 'دقائق بعد كل أذان',
    'Masjid name': 'اسم المسجد',
    'Your home masjid (optional)': 'مسجدك المعتاد (اختياري)',
    'Fixed clock time': 'وقت ثابت',
    'Sync with phone (local Wi-Fi)': 'مزامنة مع الهاتف (واي فاي محلي)',
    'Sync with computer (local Wi-Fi)': 'مزامنة مع الحاسوب (واي فاي محلي)',
    'Private direct merge on your Wi-Fi, no cloud': 'دمج مباشر خاص عبر الواي فاي دون خوادم',
    'Sync with phone': 'مزامنة مع الهاتف',
    'Sync with computer': 'مزامنة مع الحاسوب',
    'Sync now': 'زامن الآن',
    'Synced over local Wi-Fi': 'تمت المزامنة عبر الواي فاي المحلي',
    'Computer address': 'عنوان الحاسوب',
    'Hands-free': 'بدون لمس',
    'Hands-free session': 'جلسة بدون لمس',
    'Listen, then recite in the pause': 'استمع ثم ردّد في التوقف',
    'Your turn': 'دورك',
    Listening: 'استماع',
    'Listen and recite along': 'استمع وردّد معه',
    'Your turn · recite it': 'دورك · ردّدها',
    'Read it now': 'اقرأها الآن',
    'Hands-free needs the recitations': 'الوضع بدون لمس يحتاج إلى التلاوات',
    'downloaded once, then offline': 'تُنزَّل مرة واحدة ثم تعمل دون إنترنت',
    'Download and begin': 'نزّل وابدأ',
    'Downloading the recitations…': 'جارٍ تنزيل التلاوات…',
    'Hands-free · listen, then recite in the pause': 'بدون لمس · استمع ثم ردّد في التوقف',
    'Memory review': 'مراجعة الحفظ',
    'Reveal all': 'إظهار الكل',
    'Needs practice': 'تحتاج مراجعة',
    'Still solid': 'ثابتة بحمد الله',
    'Scheduled to review again tomorrow': 'جُدولت للمراجعة غدًا',
    'Daily Sunnah moments': 'أذكار المواقف اليومية',
    'Daily moments': 'أذكار المواقف',
    'Travel duʿāʾ': 'دعاء السفر',
    'Shortened ṣalāh': 'قصر الصلاة',
    'Family chart': 'جدول الأسرة',
    'Weekly family chart': 'جدول الأسرة الأسبوعي',
    'Ramaḍān is complete in your record': 'اكتمل سجل رمضان لديك',
    'Download this collection for offline hands-free playback': 'نزّل هذه المجموعة للاستماع بدون لمس دون إنترنت',
    'Could not start local Wi-Fi sync. Check your Wi-Fi connection.':
      'تعذّر بدء المزامنة المحلية. تحقق من شبكة الواي فاي.',
    'Could not reach computer on this Wi-Fi': 'تعذّر الوصول إلى الحاسوب على هذه الشبكة',
    'Enter the address and 6-digit code from your computer': 'أدخل العنوان والرمز المكوّن من ٦ أرقام من الحاسوب',
    'Encrypted local Wi-Fi sync is unavailable on this device':
      'المزامنة المشفّرة عبر الواي فاي غير متاحة على هذا الجهاز',
    'Synced privately over local Wi-Fi': 'تمت المزامنة بخصوصية عبر الواي فاي المحلي',
    'Merged on this computer · check your phone': 'تم الدمج على هذا الحاسوب · تحقق من هاتفك',
    'Could not verify or merge sync data': 'تعذّر التحقق من بيانات المزامنة أو دمجها',
    'Could not prepare encrypted sync': 'تعذّر تجهيز المزامنة المشفّرة',
    'Enter the computer address and 10-character pairing code': 'أدخل عنوان الحاسوب ورمز الاقتران المكوّن من ١٠ أحرف',
    'Pairing code': 'رمز الاقتران',
    'Syncing…': 'جارٍ المزامنة…',
    'Encrypted end to end. Closes automatically after 3 minutes.': 'مشفّرة من طرف إلى طرف. تُغلق تلقائيًا بعد ٣ دقائق.',
    'On your phone on the same Wi-Fi, open Backup & data, then Sync with computer, and enter:':
      'على هاتفك المتصل بشبكة الواي فاي نفسها، افتح النسخ الاحتياطي والبيانات ثم المزامنة مع الحاسوب وأدخل:',
    'Open Backup & data, then Sync with phone on Windows, and enter the address and pairing code shown there.':
      'افتح النسخ الاحتياطي والبيانات ثم المزامنة مع الهاتف على ويندوز، وأدخل العنوان ورمز الاقتران الظاهرين هناك.',
    Stop: 'إيقاف',
    Optional: 'اختياري',
    'e.g. Masjid al-Nūr': 'مثل: مسجد النور',
    'Recalled it': 'تذكّرته بحمد الله',
    'All reviews done': 'أتممت جميع المراجعات',
    'Next review': 'المراجعة التالية',
    'Hands-free finished': 'انتهت الجلسة بدون لمس',
    'Did you say them too?': 'هل ردّدتها أنت أيضًا؟',
    'Count what was recited in this session as said today.': 'احتساب ما تُلي في هذه الجلسة ضمن أذكارك اليوم.',
    'Recited in this session': 'ما تُلي في هذه الجلسة',
    'Count them as said today?': 'هل تُحتسب ضمن أذكارك اليوم؟',
    'Yes, count them': 'نعم، احتسبها',
    'Not all of them': 'ليس كلها',
    'Pause for me to repeat': 'توقّف لأردّد',
    'In hands-free. Off: recite along, with no gaps': 'في الوضع بدون لمس. عند الإيقاف: ردّد مع التلاوة بلا توقف',
    'Recite along': 'ردّد مع التلاوة',
    'Generated voice': 'صوت مولَّد آليًا',
    'Save picture': 'احفظ الصورة',
    'Sunnah reminders': 'تذكير بالسنة',
    'Key dates': 'مناسبات',
    Smart: 'ذكي',
    Discover: 'اكتشف',
    'Adapts to today': 'يتكيّف مع يومك',
    'Surfaces a feature daily': 'يعرّفك بميزة كل يوم',
    'Today shortcut': 'اختصار اليوم',
    'Your country': 'بلدك',
    Classic: 'أصلي',
    Sahel: 'ساحلي',
    Maghreb: 'مغربي',
    Ottoman: 'عثماني',
    Mughal: 'مغولي',
    Nusantara: 'نوسنتاري',
    Khorasan: 'خراساني',
    Cairo: 'قاهري',
    Copper: 'نحاسي',
    Najd: 'نجدي',
    Gulf: 'خليجي',
    Yemen: 'يمني',
    Swahili: 'سواحلي',
    China: 'صيني',
    Modern: 'حديث',
    'Daily pick': 'اقتراح اليوم',
    'Changes each day': 'يتغير كل يوم',
    Explore: 'استكشف',
    'All features': 'كل المزايا',
    'Not travelling today': 'لست على سفر اليوم',
    'Next fast': 'الصيام القادم',
    'Plan ahead': 'خطط مسبقًا',
    Moments: 'مواقف',
    'Daily adhkār': 'أذكار يومية',
    'Your alerts': 'تنبيهاتك',
    Wallpapers: 'الخلفيات',
    'Phone, tablet and desktop': 'للهاتف واللوحي والحاسوب',
    'Saved to your pictures': 'حُفظت في صورك',
    'Saved to your downloads': 'حُفظ في التنزيلات',
    'Saving in full quality': 'تُحفظ بأعلى جودة',
    'Save in full quality': 'حفظ بأعلى جودة',
    'Picture saved, words copied': 'حُفظت الصورة ونُسخ النص',
    'Could not save the picture': 'تعذّر حفظ الصورة',
    'Share a dhikr': 'شارك ذكرًا',
    'New achievement': 'إنجاز جديد',
    Completed: 'اكتمل',
    'May Allah accept it from you and make it a light for you.': 'تقبّل الله منك وجعله نورًا لك.',
    'A card ready for your status': 'بطاقة جاهزة لحالتك',
    'The sky at': 'السماء عند',
    'Voice and recitation': 'التنبيه الصوتي والقراءة',
    'Morning, evening and bedtime': 'الصباح والمساء وقبل النوم',
    'Adhkār reciting': 'قراءة الأذكار',
    'It could not begin. Try again.': 'تعذّر بدء القراءة. حاول مجددًا.',
    'Its reminder is off': 'التذكير متوقف',
    'You get a notification.': 'يصلك إشعار.',
    'A short voice says it is time.': 'صوت قصير ينبّهك إلى الوقت.',
    'The adhkār begin by themselves. Say them along.': 'تبدأ الأذكار وحدها، فردّدها معها.',
    'Choose what happens at the time of each.': 'اختر ما يحدث عند وقت كلٍّ منها.',
    'Needs its recordings first': 'يحتاج إلى تنزيل تسجيلاته أولًا',
    'See how it looks': 'شاهد كيف يبدو',
    Preview: 'معاينة',
    Storm: 'عاصفة',
    Notification: 'إشعار',
    Voice: 'صوت',
    Recite: 'قراءة',
    'A few spoken words tell you it is time.': 'تنبيه صوتي قصير عند دخول الوقت.',
    'Say each dhikr': 'تكرار كل ذكر',
    'Its full count': 'بالعدد الكامل',
    Once: 'مرة واحدة',
    'Try it now': 'جرّب الآن',
    'On iPhone, tap the reminder, then Hands-free.': 'على الآيفون، اضغط التذكير ثم «دون لمس».',
    'Available in the installed apps.': 'متاح في التطبيقات المثبّتة.',
    'At its time, a voice can tell you, or the adhkār can begin by themselves so you say them along.':
      'عند دخول الوقت يمكنك سماع تنبيه قصير أو بدء قراءة الأذكار تلقائيًا لتردّد معها.',
    'Change reminder times': 'تعديل أوقات التذكير',
    'How it plays': 'خيارات التشغيل',
    'Plays through': 'مخرج الصوت',
    'Device audio': 'صوت الجهاز',
    'Headphones only': 'سماعات الرأس فقط',
    Loudness: 'مستوى الصوت',
    'Begins softly and rises': 'يبدأ منخفضًا ويرتفع تدريجيًا',
    Soft: 'منخفض',
    Medium: 'متوسط',
    Strong: 'قوي',
    Vibration: 'الاهتزاز',
    Full: 'كامل',
    'Also when my phone is on silent': 'التشغيل حتى في الوضع الصامت',
    'Waits while you are on a call, praying or listening.': 'ينتظر إن كنت في مكالمة أو صلاة أو استماع.',
    'Plays while Adhkār is open or in the tray.': 'يعمل والتطبيق مفتوح أو في شريط المهام.',
    'Finish setting up': 'أكمل الإعداد',
    'Ready on this phone': 'جاهزية الهاتف',
    'Ready on': 'جاهزية',
    'this phone': 'الهاتف',
    Notifications: 'الإشعارات',
    'Exact timing': 'التوقيت الدقيق',
    'Unrestricted battery': 'بطارية بلا تقييد',
    'Allow battery use': 'اسمح باستخدام البطارية',
    'Allow over other apps': 'اسمح بالظهور فوق التطبيقات',
    'Do Not Disturb': 'عدم الإزعاج',
    'Allow Do Not Disturb': 'اسمح بوضع «عدم الإزعاج»',
    'Settings · Reminders': 'الإعدادات · التذكيرات',
    'Back to now': 'العودة إلى الآن',
    Middle: 'منتصف الليل',
    'The moon': 'القمر',
    'The moon over': 'القمر فوق',
    'New moon': 'محاق',
    'Full moon': 'بدر',
    'First quarter': 'التربيع الأول',
    'Last quarter': 'التربيع الأخير',
    'Waxing crescent': 'هلال متزايد',
    'Waning crescent': 'هلال متناقص',
    'Waxing gibbous': 'أحدب متزايد',
    'Waning gibbous': 'أحدب متناقص',
    Lit: 'الإضاءة',
    Moonrise: 'طلوع القمر',
    Moonset: 'غروب القمر',
    'The night of': 'ليلة',
    'Playback interrupted': 'توقّف التشغيل مؤقتًا',
    'Adhān to iqāmah': 'بين الأذان والإقامة',
    'After the prayer': 'بعد الصلاة',
    'Open now': 'مفتوح الآن',
    'Later today': 'لاحقًا اليوم',
    'Earlier today': 'سابقًا اليوم',
    Passed: 'انقضى',
    'Today’s times': 'أوقات اليوم',
    'Next · 24-hour dial': 'التالي · قرص ٢٤ ساعة',
    '24-hour dial': 'قرص ٢٤ ساعة',
    'Hover or tap a time to read of it. Tap again to return to now.':
      'مرّر المؤشر أو اضغط على أي وقت لقراءته، واضغط مرة أخرى للعودة إلى الآن.',
    'Last hour of Friday': 'آخر ساعة من الجمعة',
    'While fasting': 'أثناء الصيام',
    'Laylat al-Qadr': 'ليلة القدر',
    'Sūrat al-Kahf': 'سورة الكهف',
    'Backup saved': 'حُفظت النسخة الاحتياطية',
    'Sealed. Tell them the passphrase yourself.': 'خُتمت. أبلغهم كلمة المرور بنفسك.',
    'Not saved': 'لم يُحفظ',
    'Backup not saved': 'لم تُحفظ النسخة الاحتياطية',
    'Your own phrase': 'ذكرك الخاص',
    Clear: 'مسح',
    'Starts with your next change.': 'تبدأ مع أول تغيير في سجلك.',
    'Your data is safe. Go back to Today.': 'بياناتك محفوظة. عُد إلى صفحة اليوم.',
    'Tap the bar above the player to go to any āyah.': 'اضغط الشريط فوق المشغّل للانتقال إلى أي آية.',
    'Your password still works.': 'وتبقى كلمة المرور صالحة.',
    'What is owed, and where your signed will is held.': 'ما عليك من حقوق، ومكان وصيتك الموقّعة.',
    'Habits are never shared.': 'لا تُشارك العادات أبدًا.',
    'Encrypted. Keep it apart from your password.': 'مشفّرة. احفظها بعيدًا عن كلمة المرور.',
    'Choose a different password for this entry.': 'اختر كلمة مرور أخرى لهذا المُدخل.',
    'Works while this page is open.': 'يعمل ما دامت الصفحة مفتوحة.',
    'Your whole record and settings on this device will be erased. This cannot be undone.':
      'سيُمحى سجلّك وإعداداتك كلها من هذا الجهاز، ولا يمكن التراجع.',
    'Where are you?': 'أين أنت؟',
    'Prayer times and qibla need your location.': 'تحتاج المواقيت والقبلة إلى موقعك.',
    'Follow the travel ruling you trust.': 'اتبع من تثق به في أحكام السفر.',
    'Adjust to your local sighting': 'اضبطه على رؤية بلدك',
    'All collections': 'كل المجموعات',
    'Answered times': 'أوقات الإجابة',
    'Tap a time to read of it.': 'اضغط على أي وقت لقراءته.',
    'In the last third of every night, Allah answers whoever calls upon Him.':
      'في الثلث الأخير من كل ليلة يستجيب الله لمن دعاه.',
    'It is prayed two by two, and closed with one before Fajr.': 'تُصلى مثنى مثنى، وتُختم بركعة قبل الفجر.',
    'Sunnah moments': 'سنن اليوم',
    'Seek Laylat al-Qadr': 'تحرَّ ليلة القدر',
    'Ramaḍān begins tonight': 'يبدأ رمضان الليلة',
    'The first tarāwīḥ is tonight and the first fast is tomorrow, if the crescent is confirmed. Ramaḍān Mubārak.':
      'أول التراويح الليلة وأول الصيام غدًا إن ثبتت رؤية الهلال. رمضان مبارك.',
    'ʿĪd is tomorrow': 'العيد غدًا',
    'The takbīr begins from sunset. Give zakāt al-fiṭr before the ʿĪd prayer.':
      'يبدأ التكبير من غروب الشمس. أخرج زكاة الفطر قبل صلاة العيد.',
    'An odd night of the last ten. Seek Laylat al-Qadr: Allāhumma innaka ʿafuwwun tuḥibbu al-ʿafwa faʿfu ʿannī.':
      'ليلة وتر من العشر الأواخر. تحرَّ ليلة القدر.',
    'The last ten nights. Keep striving in prayer, Qurʾān and duʿāʾ.':
      'العشر الأواخر. واصل الاجتهاد في الصلاة والقرآن والدعاء.',
    'Send abundant ṣalawāt upon the Prophet ﷺ tonight and tomorrow.': 'أكثر من الصلاة على النبي ﷺ الليلة وغدًا.',
    'Fasting it expiates two years of sins (Muslim 1162). Best of duʿāʾ is on this day.':
      'صيامه يكفّر ذنوب سنتين (مسلم ١١٦٢)، وخير الدعاء في هذا اليوم.',
    'The day of ʿĪd': 'يوم العيد',
    'Taqabbalallāhu minnā wa minkum: may Allah accept from us and from you. The greeting of the Companions.':
      'تقبّل الله منّا ومنكم. بهذا كان الصحابة يهنّئ بعضهم بعضًا.',
    ʿĀshūrāʾ: 'عاشوراء',
    'Fasting the 10th (with the 9th) expiates the year before (Muslim 1162).':
      'صيام العاشر (مع التاسع) يكفّر السنة التي قبله (مسلم ١١٦٢).',
    'The first ten of Dhū al-Ḥijjah': 'عشر ذي الحجة الأولى',
    'No days are dearer to Allah for good deeds. Increase in takbīr, taḥmīd and tahlīl.':
      'العمل الصالح فيها أحب إلى الله منه في غيرها. أكثر من التكبير والتحميد والتهليل.',
    'Tap the page for the controls. Hold a verse to open it.': 'اضغط الصفحة للأدوات، واضغط مطوّلًا على آية لفتحها.',
    'Hold a sūrah for listening and memory options.': 'اضغط مطوّلًا على أي سورة لخيارات الاستماع والحفظ.',
    'Remove downloaded recitations?': 'حذف التلاوات المنزّلة؟',
    'They can be downloaded again at any time.': 'يمكن تنزيلها مجددًا في أي وقت.',
    'Remove a city to add another.': 'احذف مدينة لإضافة أخرى.',
    'Current location': 'الموقع الحالي',
    'Remove city': 'حذف المدينة',
    'No matching cities': 'لا توجد مدن مطابقة',
    'Reset today’s progress?': 'إعادة ضبط تقدّم اليوم؟',
    'Fajr Sunnah': 'سنّة الفجر',
    'Prayer recorded': 'سُجّلت الصلاة',
    'Delete this duʿāʾ?': 'حذف هذا الدعاء؟',
    'It will be removed from your journal.': 'سيُحذف من دفترك.',
    'Translation unavailable': 'الترجمة غير متاحة',
    'Try loading the translation again?': 'هل تريد إعادة محاولة تحميل الترجمة؟',
    Retry: 'إعادة المحاولة',
    'Tap to undo': 'اضغط للتراجع',
    'Travel mode ends at Fajr.': 'ينتهي وضع السفر عند الفجر.',
    'Travel guide': 'دليل السفر',
    Coordinates: 'الإحداثيات',
    'Clear the record?': 'مسح السجل؟',
    'Owed and made-up counts return to zero.': 'تعود أعداد الفوائت والقضاء إلى الصفر.',
    'Confirm you prayed Dhuhr and ʿAṣr together. This entry is for Dhuhr only, excluding Jumuʿah.':
      'أكّد أنك جمعت بين الظهر والعصر. هذا الخيار للظهر فقط ولا يشمل الجمعة.',
    'Save khatm': 'حفظ الختمة',
    'Save this khatm and start a new reading record?': 'حفظ هذه الختمة وبدء سجل قراءة جديد؟',
    'Fast logged. May Allah accept it.': 'سُجّل الصيام، تقبّل الله منك.',
    'Calendar updated': 'حُدّث التقويم',
    'Make-up fast removed for today': 'أُلغي قضاء اليوم',
    'Make-up fast logged. May Allah accept it.': 'سُجّل يوم القضاء، تقبّل الله منك.',
    'Log night prayer outside Ramaḍān under Qiyām al-layl': 'سجّل قيام الليل خارج رمضان في صفحة قيام الليل',
    'Fasting record': 'سجل الصيام',
    'Share card': 'مشاركة البطاقة',
    'Larger text': 'تكبير الخط',
    'Share this principle': 'شارك القاعدة',
    'The duʿāʾ for breaking the fast': 'دعاء الإفطار',
    'Booklets, timetables, year planner & waṣiyyah': 'كتيّبات، جداول المواقيت، مخطط السنة والوصية',
    'Waṣiyyah reminder': 'تذكير الوصية',
    'On Today, until it is written, then once a year': 'في صفحة اليوم حتى تُكتب، ثم مرة كل عام',
    'Write your waṣiyyah': 'اكتب وصيتك',
    'Finish your waṣiyyah': 'أكمل وصيتك',
    'Is your waṣiyyah still true?': 'هل ما زالت وصيتك صحيحة؟',
    'What you owe, whom you trust, what you wish': 'ما عليك، ومن تأتمنه، وما توصي به',
    'A year since you last read it': 'مضى عام على آخر قراءة لها',
    'Still true': 'ما زالت صحيحة',
    'Read it': 'اقرأها',
    Waṣiyyah: 'الوصية',
    'Waṣiyyah & inheritance': 'الوصية والميراث',
    'Your will, and each heir’s share': 'وصيتك، ونصيب كل وارث',
    'Who inherits, and how much': 'من يرث، وكم نصيبه',
    'Divide someone’s estate': 'قسمة تركة',
    'Turned off. It is under Settings, Notifications.': 'أُوقف. تجده في الإعدادات، الإشعارات.',
    Record: 'تدوين',
    Prepare: 'إعداد',
    'Turn off': 'إيقاف',
    'Silence duration': 'مدة الصمت',
    'Friday silence': 'صمت يوم الجمعة',
    'Reminder of the day': 'تذكير اليوم',
    'Next reminder': 'التذكير التالي',
    Family: 'الأهل والرحم',
    'The three Quls': 'المعوّذات الثلاث',
    'Three Quls after ṣalāh, 1 or 3 times': 'المعوّذات بعد الصلاة، مرة أو ثلاثًا',
    'Subḥānallāhi wa bi-ḥamdih (by the number of His creation)': 'سبحان الله وبحمده عدد خلقه',
    'Seeking forgiveness a hundred times': 'الاستغفار مئة مرة',
    'The Prophet ﷺ told Juwayriyah these four phrases said three times after Fajr outweigh a whole morning of remembrance.':
      'أخبر النبي ﷺ جويرية أن هذه الكلمات الأربع ثلاث مرات بعد الفجر تزن ذكر صباح كامل.',
    'The Messenger of Allah ﷺ said: “By Allah, I seek forgiveness from Allah and turn to Him in repentance more than seventy times a day” (al-Bukhārī 6307), and in Ṣaḥīḥ Muslim 2702: “a hundred times a day.” He ﷺ also said that no morning came upon him but he sought Allah’s forgiveness in it a hundred times.':
      'قال رسول الله ﷺ: «والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة» (البخاري ٦٣٠٧)، وفي صحيح مسلم ٢٧٠٢: «مائة مرة في اليوم». وقال ﷺ: «ما أصبحت غداة قط إلا استغفرت الله فيها مائة مرة».',
    'Upon the fiṭrah of Islām': 'على فطرة الإسلام',
    'The way of Islām': 'دين الإسلام',
    'The Prophet ﷺ would say this in the morning and in the evening.': 'كان النبي ﷺ يقوله إذا أصبح وإذا أمسى.',
    'Pleased with Allah as my Lord': 'رضيت بالله ربًّا',
    'A promise of Paradise': 'وعد بالجنة',
    'Ḥasan li-ghayrih': 'حسن لغيره',
    'Whoever says it in the morning, the Prophet ﷺ guarantees to take him by the hand until he admits him to Paradise.':
      'من قالها إذا أصبح فالنبي ﷺ زعيم أن يأخذ بيده حتى يدخله الجنة.',
    'Subḥānallāhil-ʿAẓīm wa biḥamdih': 'سبحان الله العظيم وبحمده',
    'Whoever says it a hundred times in the morning, and likewise in the evening, no one will bring the like of what he brings.':
      'من قالها مئة مرة حين يصبح وحين يمسي لم يأتِ أحد بمثل ما جاء به.',
    'A hundred times before sunrise and before sunset: better than a hundred camels.':
      'مئة مرة قبل طلوع الشمس وقبل غروبها: أفضل من مئة بدنة.',
    'A hundred times before sunrise and before sunset: better than a hundred horses given to be ridden in the way of Allah.':
      'مئة مرة قبل طلوع الشمس وقبل غروبها: أفضل من مئة فرس يُحمل عليها في سبيل الله.',
    'A hundred times before sunrise and before sunset: better than freeing a hundred slaves.':
      'مئة مرة قبل طلوع الشمس وقبل غروبها: أفضل من عتق مئة رقبة.',
    'Said at the end of every obligatory prayer, before the salām (or immediately after it; scholars hold both understandings of “dubura kulli ṣalāh”).':
      'يُقال في آخر كل صلاة مكتوبة قبل السلام، أو عقبه مباشرة؛ ولأهل العلم القولان في معنى «دبر كل صلاة».',
    'Remembrance of Allah, better than gold and jihād': 'ذكر الله، خير من الذهب والجهاد',
    'Better than spending gold and silver, and better than meeting your enemy in battle.':
      'خير من إنفاق الذهب والفضة، وخير من لقاء العدو في القتال.',
    'Tirmidhī 3377 · Ṣaḥīḥ': 'الترمذي ٣٣٧٧ · صحيح',
    'Four phrases three times after Fajr': 'أربع كلمات ثلاث مرات بعد الفجر',
    'Subḥānallāhi wa bi-ḥamdihī ʿadada khalqih… outweighs a whole morning of remembrance.':
      'سبحان الله وبحمده عدد خلقه… تزن ذكر الصباح كله.',
    'Muslim 2726': 'مسلم ٢٧٢٦',
    'Serve your parents, your jihād is in them': 'برّ والديك، ففيهما فجاهد',
    'A man asked permission for jihād. The Prophet ﷺ asked: “Are your parents alive?” He said yes. He said: “Then strive in their service.”':
      'استأذن رجل النبي ﷺ في الجهاد، فقال: «أحيّ والداك؟» قال: نعم. قال: «ففيهما فجاهد».',
    'Bukhārī 3004': 'البخاري ٣٠٠٤',
    'Honour your mother, then your father': 'أحق الناس بحسن الصحبة: أمك ثم أبوك',
    '“Who is most deserving of my good companionship?” He ﷺ said “Your mother” three times, then “Your father.”':
      '«من أحق الناس بحسن صحابتي؟» قال ﷺ: «أمك» ثلاثًا، ثم قال: «ثم أبوك».',
    'Bukhārī 5971': 'البخاري ٥٩٧١',
    'Keep ties of kinship': 'صلة الرحم',
    'Whoever loves to have his provision expanded and his lifespan extended, let him uphold the ties of kinship.':
      'من أحب أن يُبسط له في رزقه ويُنسأ له في أثره فليصل رحمه.',
    'Bukhārī 5986': 'البخاري ٥٩٨٦',
    'Give, forgive, and be humble for Allah': 'الصدقة والعفو والتواضع لله',
    'Charity never decreases wealth, forgiveness only increases honour, and humility for Allah only raises one’s rank.':
      'ما نقصت صدقة من مال، وما زاد الله عبدًا بعفو إلا عزًّا، وما تواضع أحد لله إلا رفعه الله.',
    'Muslim 2588': 'مسلم ٢٥٨٨',
    'Sunan Abī Dāwūd 1523': 'سنن أبي داود ١٥٢٣',
    'Sunan Abī Dāwūd 5082': 'سنن أبي داود ٥٠٨٢',
    'Jāmiʿ at-Tirmidhī 3575': 'جامع الترمذي ٣٥٧٥',
    'Jāmiʿ at-Tirmidhī 3377': 'جامع الترمذي ٣٣٧٧',
    'Ṣaḥīḥ al-Bukhārī 3004': 'صحيح البخاري ٣٠٠٤',
    'Ṣaḥīḥ al-Bukhārī 5971': 'صحيح البخاري ٥٩٧١',
    'Ṣaḥīḥ al-Bukhārī 5986': 'صحيح البخاري ٥٩٨٦',
    'Ṣaḥīḥ Muslim 2588': 'صحيح مسلم ٢٥٨٨',
    'Ṣaḥīḥ Muslim 2726': 'صحيح مسلم ٢٧٢٦',
    'Ṣaḥīḥ al-Bukhārī 6307': 'صحيح البخاري ٦٣٠٧',
    'Ṣaḥīḥ Muslim 2702': 'صحيح مسلم ٢٧٠٢',
    'Sisters’ fiqh': 'فقه المرأة',
    'Ṣalāh, Ṣiyām, purity & Ramaḍān worship': 'الصلاة والصيام والطهارة وعبادة رمضان',
    'Worship for sisters in Ramaḍān': 'عبادة المرأة في رمضان',
    Ṣaḥīḥ: 'صحيح',
    Ḥasan: 'حسن',
    'Ṣaḥīḥ (al-Albānī)': 'صحيح (الألباني)',
    'Ḥasan (al-Albānī)': 'حسن (الألباني)',
    'Ḥasan Ṣaḥīḥ (al-Albānī)': 'حسن صحيح (الألباني)',
    'Ṣaḥīḥ li-ghayrih (al-Albānī)': 'صحيح لغيره (الألباني)',
    Undo: 'تراجع',
    Custom: 'مخصّص',
    'Delete this phrase?': 'حذف هذا الذكر؟',
    'Past counts stay in your history.': 'تبقى الأعداد السابقة في سجلك.',
    'Remove this session?': 'حذف هذه الجلسة؟',
    'Session removed': 'أُزيلت الجلسة',
    Removed: 'أُزيلت',
    'Restore defaults?': 'استعادة الافتراضي؟',
    'On-screen dhikr settings will return to how they came.': 'ستعود إعدادات الذكر على الشاشة كما كانت.',
    Restore: 'استعادة',
    'Recent searches cleared': 'مُسح سجل البحث',
    'Removed from saved': 'أُزيل من المحفوظات',
    'Recent sessions': 'الجلسات الأخيرة'
  });
  A.applyLang();
})();

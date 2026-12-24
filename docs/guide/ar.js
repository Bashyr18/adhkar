/* The guide in Arabic: every marked line of index.html, by its English. Interface words follow the app's own Arabic
   (web/js/i18n.js). tools/guide-check.js fails if a line of the page is missing here. */
(() => {
  const num = (n) => n.toLocaleString('ar-EG');
  /* and: a comma between, and the letter wāw joined to the last */
  const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join('، ') + ' و' + a.at(-1));
  window.AR = {
    text: {
      'Adhkār by Bashir Badmus': 'أذكار، من بشير بادموس',
      Adhkār: 'أذكار',
      'Day or night': 'نهار أو ليل',
      'Get Adhkār': 'حمّل التطبيق',
      'By Bashir Badmus': 'من بشير بادموس',
      'Remembrance for every moment': 'أذكارك في كل وقت',
      'Daily adhkār, prayer times, duʿāʾ, Jumuʿah and Ramaḍān in one private app. Free, no ads, no account.':
        'أذكار اليوم ومواقيت الصلاة والدعاء والجمعة ورمضان في تطبيق واحد يحفظ خصوصيتك. مجاني، بلا إعلانات ولا حساب.',
      'Get it on Google Play': 'حمّله من Google Play',
      'Help bring it to iOS': 'ادعم نسخة iOS',
      Windows: 'ويندوز',

      /* the fund */
      'Help bring Adhkār to iOS': 'ساهم في وصول أذكار إلى iOS',
      'iOS apps are built and published from a Mac. This fund buys one, for Adhkār, Miftāḥ, Janāzah Companion and the free Islamic apps that follow.':
        'تطبيقات iOS تُبنى وتُنشر من جهاز ماك. وهذه المساهمات لشراء جهاز واحد، لتطبيقات أذكار ومفتاح ورفيق الجنازة وما يليها من تطبيقات إسلامية مجانية.',
      'MacBook Pro 16-inch in Space Black': 'ماك بوك برو ١٦ بوصة باللون الأسود الفلكي',
      'Adhkār on its screen': 'تطبيق أذكار على شاشته',
      'MacBook Pro 16-inch, M5 Max, 64 GB, 4 TB': 'ماك بوك برو ١٦ بوصة، M5 Max، ذاكرة ٦٤ غ.ب، تخزين ٤ ت.ب',
      'The parts of the Mac': 'أجزاء الجهاز',
      'Try an amount': 'جرّب مبلغًا',
      Share: 'مشاركة',
      Contributors: 'المساهمون',
      'Contributors, in the order received': 'المساهمون بترتيب الوصول',
      Anonymous: 'فاعل خير',
      Contribute: 'ساهم',
      Close: 'إغلاق',
      'By transfer to this account. Use the SWIFT code from outside Nigeria.':
        'بالتحويل إلى هذا الحساب. ومن خارج نيجيريا استخدم رمز SWIFT.',
      Bank: 'المصرف',
      'Account name': 'اسم الحساب',
      'Account number': 'رقم الحساب',
      'SWIFT / BIC': 'رمز SWIFT / BIC',
      'The iOS fund': 'صندوق نسخة iOS',
      Case: 'الهيكل',
      Battery: 'البطارية',
      Storage: 'التخزين',
      Memory: 'الذاكرة',
      Chip: 'المعالج',
      Keyboard: 'المفاتيح',
      Screen: 'الشاشة',
      'The Space Black aluminium body.': 'هيكل من الألمنيوم باللون الأسود الفلكي.',
      'A full day of work, even when the power is out.': 'يوم عمل كامل، ولو انقطعت الكهرباء.',
      '4 TB for Xcode, the simulators and every release.': '٤ ت.ب لبرنامج Xcode والمحاكيات وكل إصدار.',
      '64 GB to run the tools and the simulators together.': '٦٤ غ.ب لتشغيل الأدوات والمحاكيات معًا.',
      'M5 Max, for quick builds.': 'M5 Max لبناء سريع.',
      'Where the apps are written.': 'هنا تُكتب التطبيقات.',
      'Sharp enough to check every mark of the Arabic.': 'دقيقة تكفي لمراجعة كل حركة في النص العربي.',

      /* the tour */
      'Inside Adhkār': 'داخل التطبيق',
      'App tour, screen by screen': 'جولة في التطبيق، شاشة شاشة',
      Today: 'اليوم',
      Reader: 'القارئ',
      Prayer: 'الصلاة',
      Duʿāʾ: 'الدعاء',
      Jumuʿah: 'الجمعة',
      Ramaḍān: 'رمضان',
      Widgets: 'الأدوات',
      Desktop: 'الحاسوب',
      Watch: 'الساعة',
      'Opens to what is due now': 'يفتح على ما حان وقته',
      '<b>Begin in one tap.</b> The play button opens the morning or evening adhkār.':
        '<b>ابدأ بلمسة.</b> زر التشغيل يفتح أذكار الصباح أو المساء.',
      '<b>Log each prayer</b> from the same page.': '<b>سجّل كل صلاة</b> من الصفحة نفسها.',
      '<b>Choose your masjid.</b> Hold the artwork to pick from 15.':
        '<b>اختر مسجدك.</b> اضغط مطوّلًا على الصورة لتختار من ١٥ مسجدًا.',
      'Focused, calm reading': 'قراءة هادئة بلا تشتيت',
      '<b>Count on your fingers.</b> The app keeps your place and your pace.':
        '<b>اعدد على أصابعك.</b> والتطبيق يحفظ موضعك ويضبط وتيرتك.',
      '<b>Hands-free.</b> Hear each dhikr, then repeat it in the pause.':
        '<b>بدون لمس.</b> استمع إلى كل ذكر ثم ردّده في التوقف.',
      '<b>Every text sourced</b>, with its reference and grade.': '<b>كل نص بمصدره</b>، مع مرجعه ودرجته.',
      'Offline prayer times &amp; qibla': 'المواقيت والقبلة بلا إنترنت',
      '<b>34,000 cities</b>, worked out on your device without internet.':
        '<b>٣٤ ألف مدينة</b>، تُحسب مواقيتها على جهازك بلا إنترنت.',
      '<b>Qibla compass</b> that vibrates gently when you face it.': '<b>بوصلة القبلة</b> تهتز برفق حين تستقبلها.',
      '<b>Learn the prayer</b> step by step, with what to say in each.':
        '<b>تعلّم الصلاة</b> خطوة خطوة، مع ما يُقال في كل منها.',
      'The best times to ask': 'أوقات يُرجى فيها إجابة الدعاء',
      '<b>A dial of the day</b> with the times named in authentic hadith, for your city.':
        '<b>دائرة اليوم</b> بالأوقات الواردة في الأحاديث الصحيحة، بحسب مدينتك.',
      '<b>Your own duʿāʾ list</b>, with a reminder when each time opens.':
        '<b>قائمة أدعيتك</b>، مع تنبيه عند دخول كل وقت.',
      '<b>A private notebook</b>, encrypted on your device.': '<b>دفتر خاص</b> مشفّر على جهازك.',
      'Friday has its own page': 'للجمعة صفحتها',
      '<b>Sūrat al-Kahf</b> in muṣḥaf pages, ready from Thursday at Maghrib.':
        '<b>سورة الكهف</b> بصفحات المصحف، جاهزة من مغرب الخميس.',
      '<b>The sunnahs of the day</b> as a short checklist.': '<b>سنن اليوم</b> في قائمة قصيرة.',
      '<b>The last hour</b> before Maghrib, with a reminder for duʿāʾ.': '<b>آخر ساعة</b> قبل المغرب، مع تنبيه للدعاء.',
      'Ramaḍān, day by day': 'رمضان يومًا بيوم',
      '<b>Suḥūr and ifṭār</b> counted down each day.': '<b>السحور والإفطار</b> بعدّ تنازلي كل يوم.',
      '<b>Fasts, tarāwīḥ and your juzʾ</b>, each logged in a tap.': '<b>الصيام والتراويح والجزء</b>، كلٌّ يُسجَّل بلمسة.',
      '<b>After ʿĪd</b>, the fasts of Shawwāl and any to make up.': '<b>بعد العيد</b>، صيام شوال وما عليك من قضاء.',
      'On your home screen': 'على شاشتك الرئيسية',
      '<b>Four widgets</b> for prayer times, tasbīḥ and habits.': '<b>أربع أدوات</b> للمواقيت والتسبيح والعادات.',
      '<b>A floating counter</b> for a set of 33 over any app.': '<b>عدّاد عائم</b> لثلاث وثلاثين فوق أي تطبيق.',
      '<b>A prayer countdown</b> beside the status bar.': '<b>عدّ تنازلي للصلاة</b> بجوار شريط الحالة.',

      /* the computer and the watch */
      'On Windows': 'على ويندوز',
      'The whole day on one screen. Space counts, Ctrl+K goes anywhere.':
        'يومك كله على شاشة واحدة. مفتاح المسافة للعدّ، وCtrl+K للانتقال إلى أي صفحة.',
      'On Wear OS': 'على ساعات Wear OS',
      'Prayer times, tasbīḥ, qibla and the Hijri moon on your watch.':
        'المواقيت والتسبيح والقبلة وقمر الشهر الهجري على ساعتك.',

      /* getting it */
      Android: 'أندرويد',
      'Android 8.0 and up.': 'أندرويد ٨ فما فوق.',
      'Direct APK': 'ملف APK مباشر',
      'Windows 10 and 11.': 'ويندوز ١٠ و١١.',
      Download: 'تنزيل',
      'Portable, no install': 'نسخة محمولة بلا تثبيت',
      'Wear OS': 'Wear OS',
      'With or without your phone.': 'مع هاتفك أو بدونه.',
      'Google Play': 'Google Play',
      'Direct Wear APK': 'ملف APK للساعة',
      'iOS &amp; macOS': 'iOS وmacOS',
      'Waiting for a Mac.': 'بانتظار جهاز ماك.',
      'See the fund': 'المساهمة',
      'Scan for Google Play': 'امسح لفتح Google Play',
      'Installing the APK': 'تثبيت ملف APK',
      'Open <b>Adhkar.apk</b> from your Downloads folder.': 'افتح <b>Adhkar.apk</b> من مجلد التنزيلات.',
      'If prompted, allow your browser to install apps, then return to the prompt.':
        'إن طُلب منك، اسمح للمتصفح بتثبيت التطبيقات ثم ارجع.',
      'Tap <b>Install</b>. If Play Protect flags a direct sideload, select <b>Install anyway</b>.':
        'اضغط <b>تثبيت</b>. وإن نبّهك Play Protect فاختر <b>التثبيت على أي حال</b>.',
      'Installing on Windows': 'التثبيت على ويندوز',
      'Run <b>Adhkar-Setup.exe</b> from your Downloads folder.': 'شغّل <b>Adhkar-Setup.exe</b> من مجلد التنزيلات.',
      'If Windows SmartScreen appears, click <b>More info</b>, then <b>Run anyway</b>.':
        'إن ظهرت نافذة SmartScreen فاضغط <b>مزيد من المعلومات</b> ثم <b>التشغيل على أي حال</b>.',
      'Follow the quick setup prompt to install.': 'اتبع الخطوات حتى ينتهي التثبيت.',
      'How updates work': 'التحديثات',
      'Google Play handles updates automatically. Direct APK and Windows builds notify you inside the app when a new release is ready and verify the package signature before installing.':
        'يتولى Google Play التحديث تلقائيًا. أما نسخة APK المباشرة ونسخة ويندوز فتنبهانك داخل التطبيق عند صدور تحديث، وتتحققان من توقيعه قبل تثبيته.',
      Privacy: 'الخصوصية',
      'Your prayer logs, adhkār counts, and private notes never leave your device. Internet access is only used when you download recitations, enable live weather, search a city name, or check for updates. <a href="../privacy.html">Read the privacy policy</a>':
        'سجل صلواتك وأذكارك وملاحظاتك لا يغادر جهازك. ولا يُستخدم الإنترنت إلا لتنزيل التلاوات أو الطقس أو البحث عن مدينة أو التحقق من التحديثات. <a href="../privacy.html">سياسة الخصوصية</a>',
      Sources: 'المصادر',
      'Texts and grades are drawn from Ḥiṣn al-Muslim, the Uthmani script via Quran.com, The Clear Quran by Dr Mustafa Khattab, and sunnah.com. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">View full attributions</a>':
        'النصوص والدرجات من حصن المسلم، والرسم العثماني من Quran.com، وترجمة د. مصطفى خطاب، وموقع sunnah.com. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">جميع المصادر</a>',

      /* the maker */
      'Designed and built by': 'تصميم وتطوير',
      'Bashir Badmus': 'بشير بادموس',
      'Independent product designer and software engineer. One person designs, illustrates and builds Adhkār, Miftāḥ, Janāzah Companion and other free, open-source Islamic apps, as ṣadaqah jāriyah for the ummah.':
        'مصمم منتجات ومهندس برمجيات مستقل. شخص واحد يصمّم ويرسم ويبرمج أذكار ومفتاح ورفيق الجنازة وتطبيقات إسلامية أخرى مجانية ومفتوحة المصدر، صدقةً جارية للأمة.',
      'Work with Bashir': 'اعمل مع بشير',
      'Source on GitHub': 'المصدر على GitHub',
      'Support the project': 'ادعم المشروع',
      'Adhkār by Bashir Badmus. Open source under GPL-3.0.': 'أذكار، من بشير بادموس. مفتوح المصدر برخصة GPL-3.0.',
      Releases: 'الإصدارات',
      'Report an issue': 'أبلغ عن مشكلة',

      /* the pictures */
      'Today screen showing the next prayer over a masjid and the adhkār due now':
        'شاشة اليوم: الصلاة القادمة فوق مسجد، وأذكار هذا الوقت',
      'Daily prayer and dhikr tracker': 'عدّاد الأذكار والصلوات اليومية',
      'Adhkār reader screen': 'شاشة قراءة الأذكار',
      'Hands-free recitation session in light mode': 'جلسة أذكار بدون لمس',
      'Daily prayer timetable': 'مواقيت صلوات اليوم',
      'Qibla compass screen': 'بوصلة القبلة',
      '24-hour dial of blessed times for duʿāʾ': 'دائرة أوقات الدعاء في اليوم',
      'Private encrypted notebook': 'دفتر خاص مشفّر',
      'Today screen on Friday': 'شاشة اليوم في الجمعة',
      'Sūrat al-Kahf in muṣḥaf script': 'سورة الكهف بخط المصحف',
      'Today screen during Ramaḍān': 'شاشة اليوم في رمضان',
      'Ramaḍān fast tracker': 'سجل صيام رمضان',
      'Adhkār widgets on an Android home screen': 'أدوات أذكار على شاشة أندرويد الرئيسية',
      'Floating tasbīḥ bubble and prayer countdown': 'عدّاد تسبيح عائم وعدّ تنازلي للصلاة',
      'Adhkār on Windows': 'أذكار على ويندوز',
      'Next prayer tile on Wear OS': 'الصلاة القادمة على الساعة',
      'Tasbīḥ counter on Wear OS': 'عدّاد التسبيح على الساعة',
      'Hijri month and lunar phase on Wear OS': 'الشهر الهجري وطور القمر على الساعة',
      'QR code to open Adhkār on Google Play': 'رمز لفتح أذكار على Google Play'
    },
    fund: {
      downloads: (n) => {
        const k = n % 100;
        return num(n) + (k > 2 && k < 11 ? ' تنزيلات' : k > 10 ? ' تنزيلًا' : ' تنزيل');
      },
      of: (goal) => `جُمعت من ${goal}`,
      sum: (have, goal) => `${have} من ${goal}`,
      left: (part, sum) => `${part}: بقي ${sum}`,
      done: (part) => `${part}: اكتمل`,
      gave: (name, shares) => `${name}: ${join(shares)}`,
      built: (shares) => join(shares),
      more: (n) => `عرض الكل (${n})`,
      thanks: 'شكرًا لك.',
      share: (part, n) => (n ? `${n} من ${part}` : part),
      tried: (sum, whole, bit) =>
        sum +
        (whole.length ? ' ستُكمل ' + (whole.length > 2 ? num(whole.length) + ' أجزاء' : join(whole)) : '') +
        (bit ? (whole.length ? ' وتغطي ' : ' ستغطي ') + bit : ''),
      rest: (sum) => `${sum} ستُكمل الجهاز`,
      to: (pct) => `ليبلغ المجموع ${pct}.`,
      worth: (sum, naira) => `${sum} تعادل نحو ${naira}.`,
      all: 'شاهده مكتملًا',
      back: 'من جديد',
      copy: 'نسخ',
      copied: 'نُسخ',
      link: 'نُسخ الرابط'
    }
  };
})();

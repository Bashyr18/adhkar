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
      'The whole Qurʾān in Madinah muṣḥaf pages, daily adhkār, prayer times, duʿāʾ, Jumuʿah and Ramaḍān in one private app. Free, no ads, no account.':
        'القرآن كاملًا بصفحات مصحف المدينة، مع أذكار اليوم ومواقيت الصلاة والدعاء والجمعة ورمضان في تطبيق واحد يحفظ خصوصيتك. مجاني، بلا إعلانات ولا حساب.',
      'Get it on Google Play': 'حمّله من Google Play',
      'Help bring it to iOS': 'ادعم نسخة iOS',
      Windows: 'ويندوز',

      /* the fund */
      'Help bring Adhkār to iOS': 'ساهم في وصول أذكار إلى iOS',
      'iOS apps are built and published from a Mac. This fund buys one, for Adhkār, <a href="https://bashyr18.github.io/miftah-app/guide/">Miftāḥ</a>, Janāzah Companion and the free Islamic apps that follow.':
        'تطبيقات iOS تُبنى وتُنشر من جهاز ماك. وهذه المساهمات لشراء جهاز واحد، لتطبيقات أذكار و<a href="https://bashyr18.github.io/miftah-app/guide/">مفتاح</a> ورفيق الجنازة وما يليها من تطبيقات إسلامية مجانية.',
      'MacBook Pro 16-inch in Space Black': 'ماك بوك برو ١٦ بوصة باللون الأسود الفلكي',
      'Adhkār on its screen': 'تطبيق أذكار على شاشته',
      'MacBook Pro 16-inch, M5 Max, 64 GB, 4 TB': 'ماك بوك برو ١٦ بوصة، M5 Max، ذاكرة ٦٤ غ.ب، تخزين ٤ ت.ب',
      'The parts of the Mac': 'أجزاء الجهاز',
      'Try an amount': 'جرّب مبلغًا',
      Amounts: 'مبالغ',
      Share: 'مشاركة',
      Contributors: 'المساهمون',
      'Contributors, in the order received': 'المساهمون بترتيب الوصول',
      Anonymous: 'فاعل خير',
      Contribute: 'ساهم',
      Close: 'إغلاق',
      'For a smaller gift or paying by card, <a href="https://b3templates.gumroad.com/coffee">Buy me a coffee</a>.':
        'لمساهمة أصغر أو للدفع بالبطاقة، <a href="https://b3templates.gumroad.com/coffee">ادعمني بفنجان قهوة</a>.',
      'Bank transfer': 'التحويل البنكي',
      'By transfer to this account.': 'بالتحويل إلى هذا الحساب.',
      'Buy me a coffee': 'فنجان قهوة',
      'For a smaller gift, or if you would rather pay by card.': 'لمساهمة أصغر، أو لمن يفضّل الدفع بالبطاقة.',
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
      'The film': 'الفيلم',
      'Play the film': 'شغّل الفيلم',
      'Inside Adhkār': 'داخل التطبيق',
      'The whole Qurʾān, 604 pages': 'القرآن كاملًا في ٦٠٤ صفحات',
      'The Madinah muṣḥaf page by page, with sūrah, juzʾ, ḥizb, map, saved verses, mark as read, night colours and fifteen reciters.':
        'مصحف المدينة صفحةً صفحة، مع فهرس السور والأجزاء والأحزاب والخريطة والآيات المحفوظة وتعليم المقروء وألوان الليل وخمسة عشر قارئًا.',
      'Khatm, memorisation and prayer': 'الختمة والحفظ والصلاة',
      'Set a reading goal in or after Ramaḍān, track your khatm on Today, test memorised pages, and pick passages for each rakʿah.':
        'ضع خطة للختم في رمضان وبعده، وتابع وردك من «اليوم»، واختبر محفوظك، واختر مقاطع لكل ركعة في الصلاة.',
      'Opens to what is due now': 'يفتح على ما حان وقته',
      'Morning and evening adhkār, your khatm line, prayer checks, and a setup checklist on Android. Your profile, reminders, settings and theme sit on the avatar at the top right.':
        'أذكار الصباح والمساء وورد الختمة وتسجيل الصلوات وقائمة إكمال الإعداد على أندرويد. وحسابك والتنبيهات والإعدادات والمظهر في صورتك أعلى الشاشة.',
      'Focused, calm reading': 'قراءة هادئة بلا تشتيت',
      'Count on your fingers at 1×, 1.5× or 2× speed, choose 10 or 100 for the morning and evening tahlīl, or listen hands-free. Arabic mode shows Arabic alone.':
        'اعدد على أصابعك بسرعة ١× أو ١٫٥× أو ٢×، واختر ١٠ أو ١٠٠ لتهليل الصباح والمساء، أو استمع بدون لمس. ووضع العربية يعرض العربية وحدها.',
      'Prayer times without internet': 'المواقيت بلا إنترنت',
      '34,000 cities, worked out on your device. The qibla compass vibrates gently as you face it.':
        '٣٤ ألف مدينة تُحسب مواقيتها على جهازك، وبوصلة للقبلة تهتز برفق حين تستقبلها.',
      'The best times to ask': 'أوقات يُرجى فيها الدعاء',
      'Times of acceptance for your city, your duʿāʾ list, an encrypted notebook, and greetings and share cards for ʿĪd, Ramaḍān, ʿArafah, Jumuʿah and key days.':
        'أوقات الإجابة لمدينتك، وقائمة دعائك، ودفتر خاص مشفّر، وتهاني وبطاقات للمشاركة في العيدين ورمضان وعرفة والجمعة والأيام المباركة.',
      'Friday has its own page': 'للجمعة صفحتها',
      'Sūrat al-Kahf in the muṣḥaf reader, the sunnahs of the day, a shareable greeting card, and a reminder for the last hour before Maghrib.':
        'سورة الكهف في قارئ المصحف، وسنن اليوم، وبطاقة تهنئة للمشاركة، وتنبيه لآخر ساعة قبل المغرب.',
      'Ramaḍān and tarāwīḥ': 'رمضان والتراويح',
      'Suḥūr, ifṭār, fasts and your khatm. Tarāwīḥ adapts whether you lead, pray behind an imam or pray at home, with reminders to revise the night’s portion.':
        'السحور والإفطار والصيام والختمة. والتراويح تتابعك إمامًا أو مأمومًا أو في البيت، مع تذكير لمراجعة ورد الليلة.',
      'On your home screen': 'على شاشتك الرئيسية',
      'Six Android widgets including your Qurʾān page and passages for prayer, a floating counter over any app, and a prayer countdown beside the status bar.':
        'ست أدوات على أندرويد تشمل صفحتك من القرآن ومقاطع الصلاة، وعدّاد عائم فوق أي تطبيق، وعدّ تنازلي للصلاة بجوار شريط الحالة.',

      /* the computer and the watch */
      'On Windows': 'على ويندوز',
      'The whole day on one screen, and the muṣḥaf open two pages wide. Space counts, Ctrl+K finds any sūrah, page or dhikr.':
        'يومك كله على شاشة واحدة، والمصحف مفتوح صفحتين معًا. المسافة للعدّ، وCtrl+K للوصول إلى أي سورة أو صفحة أو ذكر.',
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
      'Search, insights and backups': 'البحث والإحصاءات والنسخ الاحتياطي',
      'Search finds sūrahs, verses, pages and juzʾ alongside adhkār and hadith. Insights includes your daily Qurʾān reading with your prayers and adhkār. Your reading record travels in backups and encrypted local Wi-Fi sync between Android and Windows, and Android can save a weekly copy to Downloads.':
        'يجد البحث السور والآيات والصفحات والأجزاء مع الأذكار والأحاديث. وتضم الإحصاءات قراءتك اليومية للقرآن مع الصلوات والأذكار. ويُحفظ سجل القراءة في النسخ الاحتياطي والمزامنة المحلية المشفّرة عبر الواي فاي بين أندرويد وويندوز، ويمكن لأندرويد حفظ نسخة أسبوعية في مجلد التنزيلات.',
      Sources: 'المصادر',
      'The adhkār are from Ḥiṣn al-Muslim, the 604 muṣḥaf pages from the King Fahd Complex via Quran.com with The Clear Quran translation, and the hadith from sunnah.com with their grades. Where a dhikr has no recording, a generated voice reads it and is marked as one. The Qurʾān is heard only from its reciters. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">See every source</a>':
        'الأذكار من حصن المسلم، وصفحات المصحف الستمائة والأربع من مجمع الملك فهد عبر Quran.com مع ترجمة The Clear Quran، والأحاديث من sunnah.com مع درجاتها. وما ليس له تسجيل من الأذكار يقرؤه صوت مُولَّد ويُذكر ذلك عنده، أما القرآن فلا يُسمع إلا من قرّائه. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">جميع المصادر</a>',
      Privacy: 'الخصوصية',
      'Your prayer logs, reading record, adhkār counts and private notes never leave your device. Internet access is only used when you fetch additional Qurʾān pages or recitations, enable live weather, resolve a GPS city name, or check for updates in direct downloads. <a href="../privacy.html">Read the privacy policy</a>':
        'سجل صلواتك وقراءتك وأذكارك وملاحظاتك لا يغادر جهازك. ولا يُستخدم الإنترنت إلا لتنزيل صفحات إضافية من القرآن أو التلاوات أو الطقس الحي أو جلب اسم المدينة من الموقع أو التحقق من التحديثات في النسخ المباشرة. <a href="../privacy.html">سياسة الخصوصية</a>',

      /* the maker */
      'Designed and built by': 'تصميم وتطوير',
      'Bashir Badmus': 'بشير بادموس',
      'A one-man team designing, illustrating and building Adhkār, <a href="https://bashyr18.github.io/miftah-app/guide/">Miftāḥ</a>, Janāzah Companion and other free, open-source Islamic apps for the ummah.':
        'فريق من شخص واحد يصمّم ويرسم ويبني أذكار و<a href="https://bashyr18.github.io/miftah-app/guide/">مفتاح</a> ورفيق الجنازة وتطبيقات إسلامية أخرى مجانية ومفتوحة المصدر، للأمة.',
      'Work with Bashir': 'اعمل مع بشير',
      'Source on GitHub': 'المصدر على GitHub',
      'Support the project': 'ادعم المشروع',

      /* the foot of the page */
      'Free, for the ummah.': 'مجاني، للأمة.',
      'All releases': 'كل الإصدارات',
      Projects: 'المشاريع',
      'Adhkār on GitHub': 'أذكار على GitHub',
      Miftāḥ: 'مفتاح',
      Help: 'المساعدة',
      Installing: 'التثبيت',
      'Open source under GPL-3.0.': 'مفتوح المصدر برخصة GPL-3.0.',
      'Back to top': 'إلى الأعلى',
      'Report an issue': 'أبلغ عن مشكلة',

      /* the pictures */
      'Qurʾān home screen with khatm progress and sūrah index': 'شاشة القرآن الرئيسية مع تقدّم الختمة وفهرس السور',
      'Madinah muṣḥaf page in the Qurʾān reader': 'صفحة من مصحف المدينة في قارئ القرآن',
      'Memorised pages and daily review cards': 'صفحات الحفظ وبطاقات المراجعة اليومية',
      'Suggested Qurʾān passages for each rakʿah of prayer': 'مقاطع مقترحة من القرآن لكل ركعة في الصلاة',
      'Today screen showing the next prayer over a masjid and the adhkār due now':
        'شاشة اليوم: الصلاة القادمة فوق مسجد، وأذكار هذا الوقت',
      'Daily prayer and dhikr tracker': 'عدّاد الأذكار والصلوات اليومية',
      'Adhkār reader screen': 'شاشة قراءة الأذكار',
      'Hands-free recitation session': 'جلسة أذكار بدون لمس',
      'Daily prayer timetable': 'مواقيت صلوات اليوم',
      'Qibla compass screen': 'بوصلة القبلة',
      '24-hour dial of blessed times for duʿāʾ': 'دائرة أوقات الدعاء في اليوم',
      'Private encrypted notebook': 'دفتر خاص مشفّر',
      'Today screen on Friday': 'شاشة اليوم في الجمعة',
      'Sūrat al-Kahf in muṣḥaf script': 'سورة الكهف بخط المصحف',
      'Today screen during Ramaḍān': 'شاشة اليوم في رمضان',
      'Tarāwīḥ planner with tonight’s portion and rakʿahs': 'خطة التراويح مع ورد الليلة والركعات',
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
      plus: (sum) => sum.replace('\u2066', '\u2066+'),
      full: 'اكتمل',
      next: 'كن التالي',
      add: (sum) => `ساهم بـ ${sum}`,
      share: (part, n) => (n ? `${n} من ${part}` : part),
      tried: (sum, whole, bit) =>
        sum +
        (whole.length ? ' ستُكمل ' + (whole.length > 2 ? num(whole.length) + ' أجزاء' : join(whole)) : '') +
        (bit ? (whole.length ? ' وتغطي ' : ' ستغطي ') + bit : ''),
      rest: (sum) => `${sum} ستُكمل الجهاز`,
      to: (pct) => `ليبلغ المجموع ${pct}.`,
      all: 'شاهده مكتملًا',
      back: 'من جديد',
      copy: 'نسخ',
      copied: 'نُسخ',
      link: 'نُسخ الرابط'
    }
  };
})();

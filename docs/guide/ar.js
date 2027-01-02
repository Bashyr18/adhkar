/* The guide in Arabic: every marked line of index.html, by its English. Interface words follow the app's own Arabic
   (web/js/i18n.js). tools/guide-check.js fails if a line of the page is missing here. */
(() => {
  const num = (n) => n.toLocaleString('ar-EG');
  /* and: a comma between, and the letter wāw joined to the last */
  const join = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join('، ') + ' و' + a.at(-1));
  window.AR = {
    text: {
      'Adhkar: Free Islamic App for Quran, Adhkar & Prayer Times':
        'أذكار: تطبيق إسلامي مجاني للقرآن والأذكار ومواقيت الصلاة',
      'All it holds': 'كل ما فيه',
      Adhkār: 'أذكار',
      Donate: 'تبرّع',
      'Donate to the iOS fund': 'تبرّع لصندوق نسخة iOS',
      'Day or night': 'نهار أو ليل',
      'Get Adhkār': 'حمّل التطبيق',
      'By Bashir Badmus': 'من بشير بادموس',
      'Remembrance for every moment': 'أذكارك في كل وقت',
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
      'Share Adhkār': 'شارك أذكار',
      'Card shape': 'شكل البطاقة',
      'Card theme': 'مظهر البطاقة',
      Post: 'منشور',
      Status: 'حالة',
      Night: 'ليل',
      Day: 'نهار',
      'Share card': 'مشاركة البطاقة',
      'Save image': 'حفظ الصورة',
      'Share page': 'مشاركة الصفحة',
      'Copy details': 'نسخ التفاصيل',
      'Copy donate link': 'نسخ رابط التبرّع',
      'Masjid poster': 'ملصق للمسجد',
      'Scan to open this on your phone': 'امسح الرمز لفتحها على هاتفك',
      'Card saved.': 'تم حفظ البطاقة.',
      'Card saved and details copied.': 'تم حفظ البطاقة ونسخ التفاصيل.',
      'Account details copied.': 'تم نسخ بيانات الحساب.',
      Fund: 'الدعم',
      Film: 'الفيلم',
      Inside: 'الداخل',
      Get: 'حمّل',
      'Page navigation': 'التنقل في الصفحة',
      'Scroll to top': 'الانتقال إلى الأعلى',
      'Scroll to bottom': 'الانتقال إلى الأسفل',
      Contributors: 'المساهمون',
      'Contributors, in the order received': 'المساهمون بترتيب الوصول',
      Anonymous: 'فاعل خير',
      Contribute: 'ساهم',
      Close: 'إغلاق',
      'For a smaller gift or paying by card, <a href="https://b3labs.gumroad.com/coffee">Buy me a coffee</a>.':
        'لمساهمة أصغر أو للدفع بالبطاقة، <a href="https://b3labs.gumroad.com/coffee">ادعمني بفنجان قهوة</a>.',
      'Bank transfer': 'التحويل البنكي',
      Card: 'البطاقة',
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
      'Keep up with daily adhkār, check prayer times offline and pick up the Qurʾān where you left off. Free and private, with no ads or account.':
        'حافظ على أذكارك اليومية، واعرف مواقيت الصلاة بلا إنترنت، وتابع قراءة القرآن من حيث توقفت. مجانًا وبخصوصية، بلا إعلانات أو حساب.',
      'Read the Madinah muṣḥaf, listen as each verse lights up, or find any verse from a few letters, in Arabic, transliteration or English.':
        'اقرأ مصحف المدينة، واستمع مع تظليل كل آية، أو ابحث عن أي آية بأحرف قليلة منها.',
      'Does it break my wuḍūʾ?': 'هل ينقض وضوئي؟',
      '166 questions on purity, fasting, prayer, sisters’ fiqh and other people’s festivals. Each has the scholars’ words and a link to the source.':
        '١٦٦ سؤالًا في الطهارة والصيام والصلاة وفقه المرأة وأعياد غير المسلمين، وفي كل جواب كلام العلماء ورابط المصدر.',
      'Set a goal to finish the Qurʾān, test the pages you know, pray qiyām al-layl all year and tarāwīḥ in Ramaḍān, and pick passages for each rakʿah.':
        'ضع خطة لختم القرآن، واختبر محفوظك، وصلِّ قيام الليل طوال العام والتراويح في رمضان، واختر مقاطع لكل ركعة.',
      'Begin the morning or evening adhkār in one tap, and log each prayer from the same page.':
        'ابدأ أذكار الصباح أو المساء بلمسة، وسجّل كل صلاة من الصفحة نفسها.',
      'Count on your fingers, or listen and repeat hands-free. Every text has its reference and grade.':
        'اعدد على أصابعك، أو استمع وردّد بدون لمس. ولكل نص مرجعه ودرجته.',
      'The times named in authentic hadith, for your city, with your own duʿāʾ list and an encrypted notebook.':
        'الأوقات الواردة في الأحاديث الصحيحة بحسب مدينتك، مع قائمة أدعيتك ودفتر خاص مشفّر.',
      'Sūrat al-Kahf in muṣḥaf pages, the sunnahs of the day, and a reminder for the last hour before Maghrib.':
        'سورة الكهف بصفحات المصحف، وسنن اليوم، وتنبيه لآخر ساعة قبل المغرب.',
      'Ramaḍān, day by day': 'رمضان يومًا بيوم',
      'Suḥūr and ifṭār counted down. Fasts, tarāwīḥ and your juzʾ, each logged in a tap.':
        'عدّ تنازلي للسحور والإفطار، والصيام والتراويح والجزء تُسجَّل كلها بلمسة.',
      'Six widgets, fifteen quiet wallpapers, a floating counter over any app, and a prayer countdown beside the status bar.':
        'ست أدوات، وخمس عشرة خلفية هادئة، وعدّاد عائم فوق أي تطبيق، وعدّ تنازلي للصلاة بجوار شريط الحالة.',
      'The whole day on one screen. Space counts, Ctrl+K goes anywhere.':
        'يومك كله على شاشة واحدة. مفتاح المسافة للعدّ، وCtrl+K للانتقال إلى أي صفحة.',
      'The adhkār are from Ḥiṣn al-Muslim, the Qurʾān from Quran.com, and the hadith from sunnah.com with their grades. Where a dhikr has no recording, a generated voice reads it and is marked as one. The Qurʾān is heard only from its reciters. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">See every source</a>':
        'الأذكار من حصن المسلم، والقرآن من Quran.com، والأحاديث من sunnah.com مع درجاتها. وما ليس له تسجيل من الأذكار يقرؤه صوت مُولَّد ويُذكر ذلك عنده، أما القرآن فلا يُسمع إلا من قرّائه. <a href="https://github.com/Bashyr18/adhkar/blob/main/NOTICE.md">جميع المصادر</a>',
      'Your prayer logs, adhkār counts, and private notes never leave your device. Internet access is only used when you download Qurʾān pages or recitations, enable live weather, search a city name, or check for updates. <a href="../privacy.html">Read the privacy policy</a>':
        'سجل صلواتك وأذكارك وملاحظاتك لا يغادر جهازك. ولا يُستخدم الإنترنت إلا لتنزيل صفحات القرآن أو التلاوات أو الطقس أو البحث عن مدينة أو التحقق من التحديثات. <a href="../privacy.html">سياسة الخصوصية</a>',
      'Ramaḍān fast tracker': 'سجل صيام رمضان',
      'The whole Qurʾān, 604 pages': 'القرآن كاملًا في ٦٠٤ صفحات',
      'Learn by heart': 'احفظ عن ظهر قلب',
      'One verse at a time on the page itself: look, say it from memory, then join it to the rest. What is due for review comes back by itself.':
        'آية آية على الصفحة نفسها: انظر، ثم اقرأ من حفظك، ثم صِلها بما قبلها. وما حان وقت مراجعته يعود إليك من نفسه.',
      'Tajwīd on every verse': 'التجويد على كل آية',
      'Hold any verse to see its rules, and why each one applies to those letters. Study the principles, then practise with a quiz that returns to your weak spots.':
        'اضغط مطوّلًا على أي آية لترى أحكامها، ولماذا جاء كل حكم في تلك الحروف. وراجع القواعد، ثم تدرّب باختبار يعود إلى مواضع الضعف.',
      'Khatm, memorisation and prayer': 'الختمة والحفظ والصلاة',
      'Opens to what is due now': 'يفتح على ما حان وقته',
      'Focused, calm reading': 'قراءة هادئة بلا تشتيت',
      'Prayer times without internet': 'المواقيت بلا إنترنت',
      '34,000 cities, worked out on your device. The qibla compass vibrates gently as you face it.':
        '٣٤ ألف مدينة تُحسب مواقيتها على جهازك، وبوصلة للقبلة تهتز برفق حين تستقبلها.',
      'The best times to ask': 'أوقات يُرجى فيها الدعاء',
      'Friday has its own page': 'للجمعة صفحتها',
      'Your waṣiyyah, and every heir’s share': 'وصيتك، ونصيب كل وارث',
      'Write your waṣiyyah one part at a time. Tap the family on a tree, and see each share with its reason and its verse or hadith.':
        'اكتب وصيتك جزءًا جزءًا. واضغط أفراد الأسرة على الشجرة، وانظر كل نصيب مع سببه وآيته أو حديثه.',
      'On your home screen': 'على شاشتك الرئيسية',

      /* the computer and the watch */
      'On Windows': 'على ويندوز',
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
      Privacy: 'الخصوصية',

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
      'A memorising lesson with one verse lit on its page': 'درس حفظ، وآية واحدة مضاءة في صفحتها',
      'The tajwīd rules of one verse, each with its reason': 'أحكام التجويد في آية واحدة، ولكل حكم سببه',
      'Tajwīd rules, principles and practice': 'أحكام التجويد وقواعده والتدريب عليها',
      'Memorising progress against the plan': 'تقدم الحفظ مقارنة بالخطة',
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
      'Fiqh answers on what breaks wuḍūʾ': 'أجوبة فقهية في نواقض الوضوء',
      'One answer with its evidence and scholars': 'جواب بدليله وأقوال العلماء فيه',
      'Today screen on Friday': 'شاشة اليوم في الجمعة',
      'Sūrat al-Kahf in muṣḥaf script': 'سورة الكهف بخط المصحف',
      'Today screen during Ramaḍān': 'شاشة اليوم في رمضان',
      'The family of an estate on a tree': 'أسرة التركة على شجرة',
      'Each heir’s share of an estate': 'نصيب كل وارث من التركة',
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

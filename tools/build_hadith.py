"""Verbatim hadith for the Virtues, Deeds and Answered pages.
Arabic and English come from fawazahmed0/hadith-api (the English editions are the sunnah.com translations), saved in
tools/src/hadith. Each entry is a slice of the source between two markers: nothing is retyped or paraphrased.
Muslim is matched by its ʿAbd al-Bāqī number (sunnah.com numbering), the others by hadith number.
One documented exception: Tirmidhī 3513 drops the word "karīm", which al-Albānī found is not established (the app
omits it everywhere).
Output: web/js/hadith.js (window.HADITH = { 'bukhari:1145': { ar, en, g } })."""
import io, json, os, re

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src', 'hadith')
OUT = os.path.join(ROOT, '..', 'web', 'js', 'hadith.js')

# ref: (Arabic spec, English spec). A spec is 'q1'/'q2' (the nth quoted passage) or (start, end), end inclusive, None = to the end.
# A trailing '+' on a spec marks a cut mid-passage, shown with an ellipsis.
SPEC = {
    'bukhari:1145': ('q1', ('Our Lord, the Blessed', None)),
    'abudawud:521': ('q1', ('The supplication made between', None)),
    'tirmidhi:3499': (('قِيلَ يَا رَسُولَ', 'الْمَكْتُوبَاتِ'), ('It was said', None)),
    'abudawud:1048': (('يَوْمُ الْجُمُعَةِ', 'بَعْدَ الْعَصْرِ'), ('Friday is divided', None)),
    'bukhari:935': ('q1', ('There is an hour (opportune time)', 'meet his demand.')),
    'tirmidhi:3585': (('خَيْرُ الدُّعَاءِ', 'يَوْمِ عَرَفَةَ', '+'), ('The best of supplication is the supplication of the Day of `Arafah.', 'the Day of `Arafah.', '+')),
    'tirmidhi:3513': (('قُلْتُ يَا رَسُولَ', 'فَاعْفُ عَنِّي'), ('I said', None)),
    'muslim:482': ('q1', ('The nearest a servant', None)),
    'muslim:2732': ('q1', ('There is no believing servant', None)),
    'abudawud:1536': ('q1', ('Three supplications are answered', None)),
    'bukhari:1154': ('q1', ('Whoever gets up at night', None)),
    'abudawud:2540': ('q1', ('Two (prayers) are not rejected', 'grapple with each other.')),
    'bukhari:6405': ('q1', ("Whoever says, 'Subhan Allah wa bihamdihi,'", None)),
    'bukhari:6403': ('q1', ('Whoever says: "La ilaha', None)),
    'muslim:2698': ('q2', ('Is one amongst you powerless', None)),
    'bukhari:6406': ('q1', ('There are two expressions', None)),
    'muslim:408': ('q1', ('He who blesses me once', None)),
    'bukhari:5013': ('q1', ('By Him in Whose Hand', None)),
    'bukhari:2311': (('إِذَا أَوَيْتَ إِلَى فِرَاشِكَ فَاقْرَأْ آيَةَ الْكُرْسِيِّ', 'حَتَّى تُصْبِحَ'), ('Whenever you go to bed', 'till morning.')),
    'muslim:234': ('q2', ('If anyone amongst you performs the ablution', None)),
    'muslim:728': ('q1', ('A house will be built in Paradise', "twelve rak'ahs")),
    'muslim:656': ('q1', ('He who observed the', None)),
    'muslim:720': ('q1', ('In the morning charity is due', None)),
    'muslim:725': ('q1', ('The two rak', None)),
    'muslim:755': ('q1', ('If anyone is afraid', None)),
    'bukhari:614': ('q1', ('Whoever after listening to the Adhan', None)),
    'bukhari:1981': (('أَوْصَانِي', None), ('My friend (the Prophet', None)),
    'tirmidhi:1956': (('تَبَسُّمُكَ', 'لَكَ صَدَقَةٌ', '+'), ('Your smiling in the face of your brother is charity', 'is charity', '+')),
    'bukhari:652': ('q1', ('While a man was going on a way', 'forgave him for that.')),
    'muslim:2568': ('q1', ('The one who visits the sick', None)),
    'bukhari:1417': ('q1', ('Save yourself from Hell-fire', None)),
    'muslim:2626': ('q1', ("Don't consider anything", None)),
    'bukhari:6464': ('q1', ('Do good deeds properly', None)),
    'bukhari:1147': (('مَا كَانَ رَسُولُ اللَّهِ', 'إِحْدَى عَشْرَةَ رَكْعَةً'), ("Allah's Messenger (ﷺ) never exceeded", 'or in other months')),
    'bukhari:990': ('q1', ('The night prayer is offered', None)),
    'abudawud:1502': (('رَأَيْتُ رَسُولَ اللَّهِ', 'بِيَمِينِهِ'), ('I saw the Messenger of Allah', None)),
    'muslim:748': ('q1', ('The prayer of those who are penitent', None)),
    # Friday: its virtue, its Sunnahs, its hour, and the first verses of al-Kahf
    'abudawud:1047': (('إِنَّ مِنْ أَفْضَلِ أَيَّامِكُمْ', 'مَعْرُوضَةٌ عَلَىَّ', '+'), ('Among the most excellent of your days', 'will be submitted to me.', '+')),
    'bukhari:880': (('الْغُسْلُ يَوْمَ الْجُمُعَةِ', 'إِنْ وَجَدَ'), ('The taking of a bath on Friday', 'if it is available.')),
    'bukhari:881': (('مَنِ اغْتَسَلَ يَوْمَ الْجُمُعَةِ', 'يَسْتَمِعُونَ الذِّكْرَ'), ('Any person who takes a bath on Friday', None)),
    'bukhari:891': (('كَانَ النَّبِيُّ', None), ('The Prophet (ﷺ) used to recite', None)),
    'bukhari:934': (('إِذَا قُلْتَ لِصَاحِبِكَ', 'فَقَدْ لَغَوْتَ'), ('When the Imam is delivering the Khutba', None)),
    'muslim:853': (('هِيَ مَا بَيْنَ', 'أَنْ تُقْضَى الصَّلاَةُ'), ('It is between the time', None)),
    'muslim:809': (('مَنْ حَفِظَ', 'عُصِمَ مِنَ الدَّجَّالِ'), ('If anyone learns by heart', None)),
    # dress, ʿawrah, nifās, and making up fasts but not prayers
    'abudawud:4173': ('q1', ('If a woman uses perfume', None)),
    'bukhari:5885': (('لَعَنَ رَسُولُ اللَّهِ', 'بِالرِّجَالِ'), ("Allah's Messenger (ﷺ) cursed", None)),
    'abudawud:4031': ('q1', ('He who copies any people', None)),
    'abudawud:4029': ('q1', ('If anyone wears a garment', None)),
    'abudawud:641': ('q1', ('Allah does not accept the prayer', 'wears a veil.')),
    'bukhari:5787': ('q1', ('The part of an Izar', None)),
    'tirmidhi:2798': ('q1', ('Cover your thigh', None)),
    'abudawud:311': (('كَانَتِ النُّفَسَاءُ', 'أَرْبَعِينَ لَيْلَةً'), ('The woman having bleeding after delivery', 'forty nights')),
    'tirmidhi:994': ('q1', ('Wear the white among your garments', None)),
    'nasai:5144': ('q1', ('These two are forbidden', None)),
    'muslim:335#3': (('كَانَ يُصِيبُنَا ذَلِكَ', 'الصَّلاَةِ'), ('We passed through this', None)),
    # how to pray: the evidence behind each step of the Ṣalāh guide
    'bukhari:631': (('صَلُّوا كَمَا رَأَيْتُمُونِي أُصَلِّي', 'أُصَلِّي'), ('Pray as you have seen me praying', 'praying')),
    'bukhari:757': (('إِذَا قُمْتَ إِلَى الصَّلاَةِ', 'فِي صَلاَتِكَ كُلِّهَا'), ('When you stand for Prayer', None)),
    'muslim:498': (('كَانَ رَسُولُ اللَّهِ صلى الله عليه وسلم يَسْتَفْتِحُ', 'بِالتَّسْلِيمِ'), ('The Messenger of Allah (ﷺ) used to begin prayer', None)),
    'bukhari:739': (('كَانَ إِذَا دَخَلَ فِي الصَّلاَةِ', 'إِلَى نَبِيِّ اللَّهِ صلى الله عليه وسلم'), ('Whenever Ibn `Umar started', None)),
    'bukhari:740': (('كَانَ النَّاسُ يُؤْمَرُونَ', 'فِي الصَّلاَةِ'), ('The people were ordered', 'in the prayer')),
    'bukhari:756': ('q1', ('Whoever does not recite', None)),
    'bukhari:780': ('q1', ('Say Amin', 'will be forgiven')),
    'bukhari:812': ('q1', ('I have been ordered', None)),
    'bukhari:828': (('رَأَيْتُهُ إِذَا كَبَّرَ', 'وَقَعَدَ عَلَى مَقْعَدَتِهِ'), ('I saw him raising', None)),
    'bukhari:823': (('رَأَى النَّبِيَّ', 'قَاعِدًا'), ('I saw the Prophet', None)),
    'abudawud:996': (('كَانَ يُسَلِّمُ عَنْ يَمِينِهِ', 'خَدِّهِ'), ('The Prophet (ﷺ) used to give the salutation', 'was seen')),
    'bukhari:722': (('إِنَّمَا جُعِلَ الإِمَامُ', 'وَإِذَا سَجَدَ فَاسْجُدُوا'), ('The Imam is (appointed) to be followed', 'prostrate (after him)')),
    'bukhari:359': ('q1', ('None of you should offer', None)),
    'bukhari:1203': ('q1', ('The saying', 'for women.')),
    'muslim:440': ('q1', ('The best rows for men', None)),
    'abudawud:567': ('q1', ('Do not prevent', None)),
    # the Tracker's daily counts
    'muslim:2702': ('q1', ('There is (at times)', None)),
    'muslim:597': ('q1', ('If anyone extols Allah', None)),
    # sujūd as-sahw & prayer quiz references
    'bukhari:1': (('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', 'مَا نَوَى'), ('The reward of deeds depends upon the intentions', 'what he has intended.')),
    'bukhari:135': (('لاَ تُقْبَلُ صَلاَةُ مَنْ أَحْدَثَ', 'حَتَّى يَتَوَضَّأَ'), ('The prayer of a person who does Hadath', 'performs the ablution.')),
    'bukhari:403': (('بَيْنَا النَّاسُ بِقُبَاءٍ', 'إِلَى الْكَعْبَةِ'), ('While the people were offering the Fajr prayer', None)),
    'bukhari:744': (('كَانَ رَسُولُ اللَّهِ', None), ("Allah's Messenger (ﷺ) used to keep silent", None)),
    'abudawud:1036': (('إِذَا قَامَ الإِمَامُ فِي الرَّكْعَتَيْنِ', 'سَجْدَتَىِ السَّهْوِ'), ("When an imam stands up at the end of two rak'ahs", 'prostrations of forgetfulness.')),
    'ibnmajah:897': (('أَنَّ النَّبِيَّ', None), ('the Prophet (ﷺ) used to say between the two prostrations', None)),
    'bukhari:1224': (('صَلَّى لَنَا رَسُولُ اللَّهِ', 'ثُمَّ سَلَّمَ'), ("Allah's Messenger (ﷺ) once led us", None)),
    'bukhari:1226': (('صَلَّى الظُّهْرَ خَمْسًا', 'بَعْدَ مَا سَلَّمَ'), ("Once Allah's Messenger", None)),
    'bukhari:1229': (('فَصَلَّى رَكْعَتَيْنِ ثُمَّ سَلَّمَ ثُمَّ كَبَّرَ', None), ('So the Prophet (ﷺ) offered two more', None)),
    'bukhari:401': (('وَإِذَا شَكَّ أَحَدُكُمْ', 'سَجْدَتَيْنِ'), ('if anyone of you is doubtful', None)),
    'muslim:571': ('q1', ('When any one of you is in doubt', None)),
    # Ramaḍān, the last ten nights, Zakāt al-Fiṭr and ʿĪd al-Fiṭr
    'muslim:1079#2': ('q1', ('When it is the month of Ramadan', None)),
    'muslim:760': ('q1', ('He who observed the fasts of Ramadan', None)),
    'muslim:759': ('q1', ('He who observed prayer at night during Ramadan', None)),
    'muslim:1095': ('q1', ('Take meal a little before dawn', None)),
    'muslim:1151#6': ('q1', ('Allah, the Exalted and Majestic, said:', None)),
    'muslim:1152': ('q1', ('In Paradise there is a gate which is called Rayyan', None)),
    'muslim:1098': ('q1', ('The people will continue to prosper', None)),
    'muslim:2308': (('كَانَ رَسُولُ اللَّهِ', None), ("Allah's Messenger (ﷺ) was the most generous", None)),
    'muslim:804': (('اقْرَءُوا الْقُرْآنَ', 'لأَصْحَابِهِ', '+'), ("Recite the Qur'an", 'those who recite It.', '+')),
    'muslim:1153': ('q1', ('Every servant of Allah who observes fast for a day', None)),
    'muslim:1150': ('q1', ('If any one of you is invited to a meal', None)),
    'muslim:1080': ('q1', ('Do not fast till you see the new moon', None)),
    'muslim:1174': (('كَانَ رَسُولُ اللَّهِ', None), ('when the last ten nights began', None)),
    'muslim:1175': (('كَانَ رَسُولُ اللَّهِ', None), ("Allah's Messenger (ﷺ) used to exert himself", None)),
    'muslim:1169': (('تَحَرَّوْا لَيْلَةَ الْقَدْرِ', 'مِنْ رَمَضَانَ'), ('Look for (and in the words of Waki, seek)', None)),
    'muslim:1172': (('كَانَ رَسُولُ اللَّهِ', None), ('the Messenger of Allah (ﷺ) used to observe', None)),
    'muslim:1165': ('q1', ('I see that your dreams agree', None)),
    'muslim:1170': ('q1', ('He who amongst you remembers', None)),
    'muslim:984': (('فَرَضَ زَكَاةَ الْفِطْرِ', None), ("Allah's Messenger (way peace be upon him) prescribed", None)),
    'muslim:986': (('أَمَرَ بِزَكَاةِ الْفِطْرِ', None), ('the Messenger of Allah (ﷺ) ordered that the Sadaqat-ul-Fitr', None)),
    'muslim:1164': ('q1', ('He who observed the fast of Ramadan', None)),
    # Ramaḍān's odd nights, the night prayer behind an imam, zakāt al-fiṭr a day or two early, and the Sunnahs of ʿĪd
    'bukhari:2017': ('q1', ('Search for the Night of Qadr', None)),
    'tirmidhi:806': (('مَنْ قَامَ مَعَ الإِمَامِ', 'قِيَامُ لَيْلَةٍ'), ('whoever stands (praying) with the Imam', 'the whole night.')),
    'bukhari:1511': (('وَكَانُوا يُعْطُونَ', None), ('People used to give Sadaqat-ul-Fitr (even)', None)),
    'bukhari:953': (('كَانَ رَسُولُ اللَّهِ', 'يَأْكُلَ تَمَرَاتٍ'), ("Allah's Messenger (ﷺ) never proceeded", 'some dates.')),
    'bukhari:986': (('كَانَ النَّبِيُّ', 'خَالَفَ الطَّرِيقَ'), ('On the Day of `Id', None)),
    'muslim:890#2': (('كُنَّا نُؤْمَرُ بِالْخُرُوجِ', None), ('We were commanded to go out', None)),
    # days people add to (js/days.js): what is established about each
    'bukhari:2697': ('q1', ('If somebody innovates', None)),
    'bukhari:4662': (('السَّنَةُ اثْنَا عَشَرَ', None), ('the year is twelve months', None)),
    'bukhari:349': (('هِيَ خَمْسٌ وَهْىَ خَمْسُونَ', 'لَدَىَّ'), ('These are five prayers', 'does not change.')),
    'bukhari:1969': (('فَمَا رَأَيْتُ رَسُولَ اللَّهِ', None), ("I never saw Allah's Messenger", None)),
    'bukhari:1294': ('q1', ('He who slaps his cheeks', None)),
    'bukhari:5757': ('q1', ("There is no 'Adwa", None)),
    'bukhari:1914': ('q1', ('None of you should fast', None)),
    'muslim:1162#5': ('q1', ('It is (the day) when I was born', None)),
    'muslim:1162#2': (('وَسُئِلَ عَنْ صَوْمِ يَوْمِ عَاشُورَاءَ', 'السَّنَةَ الْمَاضِيَةَ'), ("He was asked about fasting on the day of 'Ashura", 'preceding year.')),
    'muslim:1163': ('q1', ('The most excellent fast after Ramadan', None)),
    # the days worth sharing (js/cards.js)
    'muslim:1162#1': (('صِيَامُ يَوْمِ عَرَفَةَ', 'وَالسَّنَةَ الَّتِي بَعْدَهُ'), ("I seek from Allah that fasting on the day of 'Arafa", 'the preceding and the coming years')),
    'muslim:1348': ('q1', ('There is no day when God', None)),
    'muslim:1977#3': ('q1', ('When any one of you intending', 'touched (cut).')),
    'muslim:1961#5': (('إِنَّ أَوَّلَ مَا نَبْدَأُ بِهِ', 'أَصَابَ سُنَّتَنَا'), ('The first (act) with which', 'our Sunnah (practice).')),
    'muslim:1141': ('q1', ('The days of Tashriq', None)),
    'muslim:1134#2': ('q1', ('If I live till the next (year)', 'on the 9th')),
    # After-Ṣalāh 3 Quls (1× after every prayer vs. 3× morning & evening) and After-Ṣalāh duʿāʾ
    'abudawud:1523': (('أَمَرَنِي رَسُولُ اللَّهِ', 'كُلِّ صَلاَةٍ'), ('The Messenger of Allah (ﷺ) commanded me', None)),
    'abudawud:5082': (('قُلْ هُوَ اللَّهُ أَحَدٌ', 'مِنْ كُلِّ شَىْءٍ'), ('Say: "Say, He is Allah, One,"', None)),
    'tirmidhi:3575': (('هوَ اللَّهُ أَحَدٌ', 'مِنْ كُلِّ شَيْءٍ'), ('Say: “Say: He is Allah, the One”', 'against everything.')),
    'abudawud:1522': (('أُوصِيكَ يَا مُعَاذُ', 'وَحُسْنِ عِبَادَتِكَ'), ('Never leave to recite this supplication', 'worshipping You well.')),
    # High-reward small deeds & Reminder of the Day (dhikr > jihād, parents, kinship, charity & humility, morning tasbīḥ)
    'tirmidhi:3377': (('أَلاَ أُنَبِّئُكُمْ بِخَيْرِ أَعْمَالِكُمْ', 'ذِكْرُ اللَّهِ تَعَالَى'), ('Should I not inform you of the best of your deed', 'Most High].')),
    'bukhari:3004': (('جَاءَ رَجُلٌ إِلَى النَّبِيِّ', 'فَفِيهِمَا فَجَاهِدْ'), ('A man came to the Prophet (ﷺ) asking', None)),
    'bukhari:5971': (('جَاءَ رَجُلٌ إِلَى رَسُولِ اللَّهِ', 'ثُمَّ أَبُوكَ'), ("A man came to Allah's Messenger (ﷺ)", None)),
    'bukhari:5986': (('مَنْ أَحَبَّ أَنْ يُبْسَطَ', 'فَلْيَصِلْ رَحِمَهُ'), ('Whoever loves that he be granted more wealth', None)),
    'muslim:2588': (('مَا نَقَصَتْ صَدَقَةٌ', 'رَفَعَهُ اللَّهُ'), ('Charity does not decrease wealth', None)),
    'muslim:2726': (('لَقَدْ قُلْتُ بَعْدَكِ', 'وَمِدَادَ كَلِمَاتِهِ'), ('I recited four words three times', None)),
    # Sisters' fiqh (js/v-guide.js): ṣalāh, ṣiyām, purity (ḥayḍ, nifās, istiḥāḍah, ghusl) and Ramaḍān worship
    'abudawud:1067': (('الْجُمُعَةُ حَقٌّ وَاجِبٌ', 'أَوْ مَرِيضٌ'), ('The Friday prayer in congregation is a necessary duty', 'sick person.')),
    'bukhari:228': (('إِنَّمَا ذَلِكِ عِرْقٌ', 'ذَلِكَ الْوَقْتُ'), ('No, because it is from a blood vessel', None)),
    'bukhari:305': (('فَإِنَّ ذَلِكَ شَىْءٌ كَتَبَهُ اللَّهُ', 'حَتَّى تَطْهُرِي'), ('This is the thing which Allah has ordained', None)),
    'bukhari:1950': (('كَانَ يَكُونُ عَلَىَّ الصَّوْمُ', 'إِلاَّ فِي شَعْبَانَ'), ('Sometimes I missed some days of Ramadan', "month of Sha'ban.")),
    'bukhari:5195': (('لاَ يَحِلُّ لِلْمَرْأَةِ أَنْ تَصُومَ', 'إِلاَّ بِإِذْنِهِ'), ('It is not lawful for a lady to fast', 'when he is at home')),
    'abudawud:2408': (('إِنَّ اللَّهَ تَعَالَى وَضَعَ شَطْرَ الصَّلاَةِ', 'أَوِ الْحُبْلَى'), ('Allah has remitted half the prayer', 'woman who is pregnant')),
    'abudawud:307': (('كُنَّا لاَ نَعُدُّ الْكُدْرَةَ', 'بَعْدَ الطُّهْرِ شَيْئًا'), ('We would not take into consideration brown and yellow', None)),
    'tirmidhi:807': (('مَنْ فَطَّرَ صَائِمًا', 'الصَّائِمِ شَيْئًا'), ('Whoever provides the food for a fasting person', None)),
    'muslim:330': (('إِنِّي امْرَأَةٌ أَشُدُّ ضَفْرَ رَأْسِي', 'فَتَطْهُرِينَ'), ('I am a woman who has closely plaited hair', None)),
    'muslim:332': (('تَأْخُذُ فِرْصَةً مِنْ مِسْكٍ', 'أَثَرَ الدَّمِ'), ('A woman asked the Messenger of Allah', 'trace of blood.')),
    # Fiqh answers (js/v-answers.js): what breaks wuḍūʾ, ghusl and the fast, and the festivals of others
    'abudawud:179': (('أن النبي', 'ولم يتوضأ'), ('The Prophet (ﷺ) kissed', 'He did not perform ablution.')),
    'abudawud:181': (('من مس ذكره', 'فليتوضأ'), ('He who touches his penis', None)),
    'abudawud:182': (('فجاء رجل', 'مضغة منه'), ('A man came to him', 'a part of his body.')),
    'abudawud:184': (('سئل رسول الله', 'لا تتوضئوا منها'), ('The Messenger of Allah (ﷺ) was asked about performing ablution after eating the flesh', 'Do not perform ablution after eating it.')),
    'abudawud:332': (('الصعيد الطيب', 'فإن ذلك خير'), ('Clean earth is a means', 'for that is better.')),
    'abudawud:354': ('q1', ('If any one of you performs ablution', None)),
    'abudawud:355': (('أتيت النبي', None), ('I came to the Prophet', None)),
    'abudawud:1134': (('قدم رسول الله', 'ويوم الفطر'), ('When the Messenger of Allah', None)),
    'abudawud:2350': ('q1', ('When any of you hears', None)),
    'abudawud:2367': ('q1', ('A man who cupped', 'broke their fast.')),
    'nasai:5': ('q1', ('Siwak is a means', None)),
    'tirmidhi:96': (('كان رسول الله', 'وبول ونوم'), ("When we were traveling", None)),
    'tirmidhi:720': (('من ذرعه', 'فليقض'), ('Whoever is overcome', None)),
    'tirmidhi:788': ('q1', ('Perform Wudu well', None)),
    'bukhari:130': (('جاءت أم سليم', 'إذا رأت الماء'), ("Um-Sulaim came to", 'if she notices a discharge.')),
    'bukhari:137': (('أنه شكا', None), ("My uncle asked", None)),
    'bukhari:210': (('أن النبي', None), ('The Prophet (ﷺ) ate', None)),
    'bukhari:269': (('كنت رجلا مذاء', None), ('I used to get emotional', None)),
    'bukhari:291': ('q1', ('When a man sits', None)),
    'bukhari:304': (('أليس إذا حاضت', 'ولم تصم'), ("Isn't it true that a woman", 'during her menses?')),
    'bukhari:513': (('كنت أنام', 'بسطتهما'), ("I used to sleep in front", 'I stretched them.')),
    'bukhari:887': ('q1', ('If I had not found it hard', None)),
    'bukhari:1356': (('كان غلام يهودي', None), ('A young Jewish boy', None)),
    'bukhari:1894': (('الصيام جنة', 'إني صائم. مرتين'), ('Fasting is a shield', 'I am fasting."')),
    'bukhari:1903': ('q1', ('Whoever does not give up', None)),
    'bukhari:1904': (('وإذا كان يوم صوم', 'إني امرؤ صائم'), ('If one of you is fasting', "I am fasting.'")),
    'bukhari:1919': (('كلوا واشربوا', 'يطلع الفجر'), ('Carry on taking your meals', None)),
    'bukhari:1926': (('أن رسول الله', 'ويصوم'), ("At times Allah's Messenger", None)),
    'bukhari:1927': (('كان النبي', 'أملككم لإربه'), ('The Prophet (ﷺ) used to kiss', 'than any of you.')),
    'bukhari:1933': ('q1', ('If somebody eats', None)),
    'bukhari:1936': (('بينما نحن جلوس', 'ستين مسكينا'), ('While we were sitting', 'feed sixty poor persons?')),
    'bukhari:1939': (('احتجم النبي', None), ('The Prophet (ﷺ) was cupped', None)),
    'bukhari:1954': ('q1', ('When night falls', None)),
    'bukhari:2615': (('أهدي للنبي', 'جبة سندس'), ('A Jubba (i.e. cloak)', 'presented to the Prophet.')),
    'bukhari:2617': (('أن يهودية', 'فأكل منها'), ('A Jewess brought', 'who ate from it.')),
    'bukhari:2619': (('إني لم أكسكها', 'قبل أن يسلم'), ('I have not given it to you to wear', None)),
    'bukhari:2620': (('قدمت على أمي', None), ('My mother came to me', None)),
    'muslim:303': (('كنت رجلا مذاء', None), ('I was one whose prostatic', None)),
    'muslim:313': (('جاءت أم سليم', 'إذا رأت الماء'), ('Umm Sulaim went to', 'when she sees the liquid')),
    'muslim:343#2': ('q1', ('Bathing is obligatory', None)),
    'muslim:348': (('إذا جلس بين شعبها', 'وإن لم ينزل'), ('When a man has sexual intercourse', 'Even if there is no orgasm.')),
    'muslim:349': (('إذا جلس بين شعبها', None), ('When anyone sits', None)),
    'muslim:360': (('أن رجلا', 'نعم فتوضأ من لحوم الإبل'), ('A man asked the Messenger', "Yes, perform ablution (after eating) camel's flesh.")),
    'muslim:361': (('شكي إلى', 'أو يجد ريحا'), ('a person made a complaint', 'passing wind).')),
    'muslim:362': ('q1', ('If any one of you has pain', None)),
    'muslim:376#3': (('كان أصحاب رسول الله', 'ولا يتوضئون'), ('the Companion of the Messenger', 'did not perform ablution.')),
    'muslim:1106#4': (('كان رسول الله', None), ("Allah's Messenger (ﷺ) used to kiss", None)),
    'muslim:1109#2': (('كان رسول الله', None), ('The dawn broke upon', None)),
    'muslim:1111#3': (('أن رجلا', None), ('a person had intercourse', None)),
    'muslim:1155': ('q1', ('If anyone forgets', None)),
    'abudawud:175': (('أن النبي', 'الوضوء والصلاة'), ('The Prophet (ﷺ) saw a person', None)),
    'abudawud:3161': (('من غسل الميت', 'فليتوضأ'), ('He who washes the dead', None)),
    'bukhari:39': (('إن الدين يسر', 'من الدلجة'), ('Religion is very easy', 'last hours of the nights.')),
    'bukhari:172': (('إذا شرب الكلب', 'سبعا'), ('If a dog drinks', None)),
    'bukhari:223': (('أنها أتت', 'ولم يغسله'), ('I brought my young son', None)),
    'bukhari:224': (('أتى النبي', 'فتوضأ'), ('Once the Prophet', None)),
    'bukhari:5364': (('خذي ما يكفيك', 'بالمعروف'), ('Take what is sufficient', None)),
    'bukhari:5942': (('الواشمة', None), ('Allah has cursed the lady', 'lengthened artificially.')),
    'bukhari:7352': ('q1', ('If a judge gives a verdict', None)),
    'tirmidhi:610': (('ينضح بول', 'بول الجارية'), ('The urine of the boy is sprinkled', "the girl's urine is washed.")),
    'ibnmajah:2045': (('إن الله وضع', 'وما استكرهوا عليه'), ('Allah has forgiven my nation', None)),
    'ibnmajah:2340': (('لا ضرر', 'ولا ضرار'), ('There should be neither', 'reciprocating harm.')),
    # The waṣiyyah and the estate: that it is written, its third, no bequest to an heir, the order of the shares, a debt to Allah
    'bukhari:2738': (('مَا حَقُّ امْرِئٍ', 'مَكْتُوبَةٌ عِنْدَهُ'), ('It is not permissible for any Muslim', None)),
    'bukhari:2742': (('قُلْتُ يَا رَسُولَ اللَّهِ، أُوصِي', 'يَتَكَفَّفُونَ النَّاسَ', '+'), ('I said, "O Allah', 'begging others', '+')),
    'abudawud:2870': (('إِنَّ اللَّهَ قَدْ أَعْطَى', None), ('Allah has appointed', None)),
    'bukhari:6764': ('q1', ('A Muslim cannot be the heir', None)),
    'tirmidhi:2109': ('q1', ('The murderer will not inherit', None)),
    'bukhari:6732': (('أَلْحِقُوا الْفَرَائِضَ', None), ("Give the Fara'id", None)),
    'bukhari:6736': (('سُئِلَ أَبُو مُوسَى', 'وَمَا بَقِيَ فَلِلأُخْتِ'), ('Abu Musa was asked', 'the rest is for the sister.')),
    'bukhari:1852': (('أَنَّ امْرَأَةً', None), ('A woman from the tribe of Juhaina', None)),
}
# typing errors in the source English, corrected (the sunnah.com page reads as fixed here)
FIX = {'muslim:1162#2': [('whereupon be said', 'whereupon he said')],
       'muslim:1163': [("God's month. al-Muharram", "God's month, al-Muharram")],
       'abudawud:641': [('wears a veil', 'wears a khimār')],   # the hadith's own word, explained in NOTE below
       # the Arabic is the plural, al-muʿawwidhāt; the dual is Tirmidhī 2903 (explained in NOTE below)
       'abudawud:1523': [("Mu'awwidhatan (the last two surahs of the Qur'an)", 'al-Muʿawwidhāt')],
       'muslim:571': [('does Dot know', 'does not know'), ("(rak'ahs). he should", "(rak'ahs), he should"), ('is sure of. then', 'is sure of, then')],
       'muslim:760': [('Lailat-ul- Qadr', 'Lailat-ul-Qadr')],
       'muslim:1152': [('Day on Resurrection', 'Day of Resurrection')],
       'muslim:2308': [('month of Ramadin', 'month of Ramadan')],
       'muslim:804': [('recite It', 'recite it')],
       'muslim:984': [('(way peace be upon him)', '(may peace be upon him)')],
       'muslim:360': [('may peace he upon him', 'may peace be upon him'), ('ablution it you', 'ablution if you')],
       'muslim:361': [('as it something', 'as if something'), ('said:He', 'said: He')],
       'muslim:303': [('Miqdad. b.', 'Miqdad b.')],
       'muslim:1111#3': [('said:Can', 'said: Can')],
       'bukhari:1894': [("'I am fasting", 'I am fasting')],
       'bukhari:1904': [("'I am fasting", 'I am fasting')],
       'muslim:362': [('be should not', 'he should not')],
       'muslim:376#3': [('the Companion of', 'the Companions of')],
       'muslim:1164': [('Shawwal. it would', 'Shawwal, it would')],
       # al-mukhabbaʾah is "dhāt al-khidr" (al-Nawawī, Sharḥ Muslim, on this narration): explained in square brackets
       'muslim:890#2': [('hidden away ladies and', 'hidden away ladies [young women who kept to their private quarters at home, as al-Nawawī explains] and')]}
# a word of explanation shown beneath a hadith, in English and Arabic
NOTE = {'abudawud:1523': ('Al-Muʿawwidhāt: al-Ikhlāṣ, al-Falaq and an-Nās, as Ibn Ḥajar explains (Fatḥ al-Bārī 9/62) and the Permanent Committee answered (2nd series 2/185).',
                          'المعوذات: الإخلاص والفلق والناس، كما بيّنه ابن حجر (فتح الباري ٩/٦٢) وأفتت به اللجنة الدائمة (المجموعة الثانية ٢/١٨٥).'),
        'bukhari:5757': ('ʿAdwā: disease spreading by itself, without Allah’s will. Ṭiyarah: taking omens. Hāmah: a superstition about a bird. Ṣafar: the month, thought to be unlucky.',
                         'العدوى: انتقال المرض بنفسه بغير مشيئة الله. والطيرة: التشاؤم. والهامة: طائر كانوا يتشاءمون به. وصفر: الشهر، وكانوا يتشاءمون به.'),
        'abudawud:641': ('Khimār: the covering of the head, drawn down over the neck and chest (from khamara, to cover, as Ibn Kathīr explains on an-Nūr 24:31). With the rest of her clothing it conceals the hair, head, neck and body. Covering the ʿawrah is a condition for the prayer to be valid: if a grown woman prays with her hair, neck or body uncovered, her prayer is not valid and must be repeated. This holds even when she prays alone in her own room.',
                         'الخمار: غطاء الرأس يُسدل على العنق والصدر (من خمّر: غطّى، كما بيّنه ابن كثير في تفسير النور ٣١). ومع بقية ثيابها يستر الشعر والرأس والعنق والبدن. وستر العورة شرط لصحة الصلاة: فإن صلّت المرأة البالغة وقد ظهر شعرها أو عنقها أو بدنها لم تصح صلاتها ووجبت إعادتها، ولو كانت تصلي وحدها في غرفتها.')}
GRADE_BY = 'Al-Albani'


def load(lang, ref):
    book, n = ref.split(':')
    if book == 'muslim':
        full = json.load(io.open(os.path.join(SRC, lang + '-muslim-full.json'), encoding='utf-8'))['hadiths']
        eng = json.load(io.open(os.path.join(SRC, 'eng-muslim-full.json'), encoding='utf-8'))['hadiths']
        k = 1
        if '#' in n: n, k = n.split('#')[0], int(n.split('#')[1])   # muslim:335#3 = the third narration under 335
        hn = [h for h in eng if str(h.get('arabicnumber', '')).split('.')[0] == n][k - 1]['hadithnumber']
        return [h for h in full if h['hadithnumber'] == hn][0]
    p = os.path.join(SRC, '%s-%s-%s.json' % (lang, book, n))
    if not os.path.exists(p) and ref == 'tirmidhi:3513' and lang == 'ara': p = os.path.join(ROOT, 'src', 'tirmidhi-3513.json')
    return json.load(io.open(p, encoding='utf-8-sig'))['hadiths'][0]


def clean(t):
    t = t.replace('‏', '').replace('‎', '')
    t = re.sub(r'\s+', ' ', t)
    return t.strip()


def strip_marks(s):
    s = s.replace('"', '').replace('“', '').replace('”', '').replace('{', '﴿').replace('}', '﴾')
    s = re.sub(r'\s+', ' ', s).strip().strip("'‘’ :")
    return s.rstrip(' .').strip() + ('' if s.endswith(('?', '!', '…')) else '.')


MARK = re.compile('[ً-ْٰـ]')


def find(text, pat, start=0):
    """Index of pat in text, ignoring the order of Arabic diacritics (sources differ, e.g. shadda before ḍamma).
    Returns (i, j) into the original text; the slice itself is always the source's own characters."""
    if pat in text[start:]:
        i = text.index(pat, start); return i, i + len(pat)
    key = lambda s: [c for c in s if not MARK.match(c)]
    base, idx = [], []
    for k, ch in enumerate(text):
        if not MARK.match(ch): base.append(ch); idx.append(k)
    p = ''.join(key(pat)); b = ''.join(base)
    m = b.find(p, len([k for k in idx if k < start]))
    if m < 0: raise ValueError('marker not found: ' + pat)
    i, j = idx[m], idx[m + len(p) - 1] + 1
    while j < len(text) and MARK.match(text[j]): j += 1
    return i, j


def take(text, spec):
    more = False
    if spec in ('q1', 'q2'):
        quoted = re.findall(r'"([^"]+)"', text)
        quoted = [q for q in quoted if len(q.strip()) > 3]
        s = quoted[int(spec[1]) - 1]
    else:
        a, b = spec[0], spec[1]; more = len(spec) > 2
        i, _ = find(text, a)
        if b is None: s = text[i:]
        else: _, j = find(text, b, i); s = text[i:j]
    assert s in text
    out = strip_marks(s)
    return out[:-1] + '…' if more and out.endswith('.') else out + ('…' if more and not out.endswith('…') else '')


H = {}
for ref, (sa, se) in SPEC.items():
    ar_src, en_src = load('ara', ref), load('eng', ref)
    ar_t, en_t = clean(ar_src['text']), clean(en_src['text'])
    try: ar, en = take(ar_t, sa), take(en_t, se)
    except Exception as e: raise SystemExit("%s: %s | %s" % (ref, e, (ar_t[:300], en_t[:300])))
    if ref == 'tirmidhi:3513':
        ar = ar.replace(' كَرِيمٌ', '')
        en = en.replace('[Generous,] ', '').replace(' [Karīmun]', '')
    # braces there mark a variant reading, not a verse
    if ref == 'bukhari:2620': ar = ar.replace('﴿', '').replace('﴾', '')
    g = ''
    if ref.split(':')[0] in ('bukhari', 'muslim'): g = 'Ṣaḥīḥ'
    else:
        gr = [x['grade'] for x in en_src.get('grades', []) if x['name'] == GRADE_BY]
        g = (gr[0] + ' (al-Albānī)') if gr else ''
    for x, y in FIX.get(ref, []): en = en.replace(x, y)
    en = en[0].upper() + en[1:]
    key = ref.split('#')[0] if ref.split('#')[0] not in H else ref
    H[key] = {'ar': ar, 'en': en, 'g': g.replace('Sahih', 'Ṣaḥīḥ').replace('Hasan', 'Ḥasan')}
    if ref in NOTE: H[ref]['x'], H[ref]['xa'] = NOTE[ref]

# the words of the taslīm, as the narration quotes them (once; it is said to the right, then to the left)
_t = clean(load('ara', 'abudawud:996')['text']); _q = take(_t, 'q1').rstrip('.'); _i, _j = find(_q, 'وَرَحْمَةُ اللَّهِ')
H['say:taslim'] = {'ar': _q[:_j], 'en': 'Peace be upon you, and mercy of Allah', 'g': ''}
# Qurʾān verses quoted on the same pages: Uthmani text and The Clear Quran (tools/src/quran-extra.json)
QX = json.load(io.open(os.path.join(ROOT, 'src', 'quran-extra.json'), encoding='utf-8'))
for k, v in QX.items():
    H['quran:' + k] = {'ar': v['ar'], 'en': v['en'].replace(' — ', ', ').replace('—', ', '), 'g': ''}

# the verses of inheritance, whole, from the app's own muṣḥaf and translation
_js = lambda f, n: json.loads(re.search(r'window\.' + n + r'=(.*);', io.open(os.path.join(ROOT, '..', 'web', 'js', f), encoding='utf-8').read(), re.S).group(1))
_ar, _en = _js('quran-text.js', 'QURAN_TEXT'), _js('quran-en.js', 'QURAN_EN')
for k in ('4:11', '4:12', '4:176', '8:75', '33:5'):
    su, ay = map(int, k.split(':'))
    H['quran:' + k] = {'ar': _ar[k].replace('۞ ', ''), 'en': _en[su - 1][ay - 1].replace(' — ', ', ').replace('—', ', '), 'g': ''}

# a narration that is not in the six books: copied from the page it names (tools/src/hadith-extra.json), with its own reference and link
for k, v in json.load(io.open(os.path.join(ROOT, 'src', 'hadith-extra.json'), encoding='utf-8')).items():
    H[k] = {'ar': v['ar'], 'en': v['en'], 'g': v['g'], 'r': v['ref'], 'u': v['from']}

io.open(OUT, 'w', encoding='utf-8').write('/* Generated by tools/build_hadith.py from verified sources; do not edit by hand. */\nwindow.HADITH=' + json.dumps(H, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('hadith:', len(H))

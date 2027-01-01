/**
 * Arabic version of site.ts: the same facts, translated.
 *
 * Rules:
 *  - Same facts, same numbers, same links as site.ts. Nothing added, nothing left out.
 *    A field that is null or empty in site.ts is null or empty here too.
 *  - Every string here is a PROPOSED translation (2026-11-24) and needs
 *    Yousef's review before it goes to main.
 *  - Proper names stay in Latin letters where they are names of things (Theil-Sen, ResNet18,
 *    AUC, PyTorch, the deck title "Beyond the Streak"), and become Arabic where the
 *    organisation itself uses an Arabic name (موهبة، كاوست، سدايا).
 *  - Types come from site.ts, so a missing or extra field is a type error.
 */

import type {
  Achievement,
  CompetitiveProgramming,
  Hcgcc,
  HcgccModel,
  Identity,
  Mizan,
  ProjectPage,
  Retina,
  TrainingItem,
  Ui,
  Verisight,
} from './site';
import {
  competitiveProgramming as cpEn,
  hcgcc as hcgccEn,
  identity as identityEn,
  mizan as mizanEn,
  retina as retinaEn,
  verisight as verisightEn,
} from './site';

export const identity: Identity = {
  ...identityEn,
  name: 'يوسف الشريف',
  location: 'جدة، المملكة العربية السعودية',
  school: 'مدارس عبدالرحمن فقيه النموذجية، الصف الحادي عشر، دفعة 2028',
  tagline: 'طالب في المرحلة الثانوية يركّز على تعلّم الآلة في التصوير الطبي.',
  gpa: 'المعدل 4.0/4.0',
};

// PROPOSED: Arabic translation of Yousef's bio (2026-12-12).
export const aboutBio: string | null =
  'طالب ثانوي في جدة، يركّز على تعلّم الآلة في التصوير الطبي وعلى البرمجة التنافسية.';

/** PROPOSED: Arabic translation of Yousef's research interests (2026-12-12). */
export const researchInterests: string | null = 'التصوير الطبي، والذكاء الاصطناعي الموثوق، وتقييم جودة الصور، وتحليل السلاسل الزمنية، والخوارزميات، والذكاء الاصطناعي للأمن الوطني، والاستخبارات الجغرافية المكانية (GEOINT)، ودمج بيانات المستشعرات';

export const proofChips: readonly string[] = [
  'فضية WAICY العالمية 2026',
  'برونزية أذكى 2024',
  'متأهل لنهائيات نسمو 2026',
  'تميّز موهبة، دفعة 2028',
];

export const mizan: Mizan = {
  ...mizanEn,
  title: 'ميزان: هل الاتجاه حقيقي؟',
  teamCredit: 'بناه يوسف جلال ويوسف الشريف (فريق من أربعة أعضاء).',
  bullets: [
    'تطبيق ويب يختبر ما إذا كان التغيّر في بيانات المناخ من NASA POWER منذ 1981 اتجاهًا حقيقيًا، أم قفزة مفاجئة، أم مجرد ضجيج.',
    'الطرق: ميل Theil-Sen، واختبار Mann-Kendall مع تصحيح الارتباط الذاتي، والمقارنة بين القفزة والاتجاه، وضبط معدل الاكتشافات الخاطئة.',
    'معايَر على بيانات محاكاة: نحو ⁦5%⁩ إنذارات كاذبة على الضجيج الخالص، مقابل ما يصل إلى ⁦44%⁩ لخط الاتجاه العادي.',
    'في 525 اختبارًا عبر 15 منطقة في المملكة العربية السعودية، ارتفعت حرارة الهواء في المناطق الخمس عشرة كلها (من 0.24 إلى 0.49 درجة مئوية لكل عقد)؛ وفي 10 من 15 منطقة كان اتجاه أشعة الشمس يُفسَّر بالقدر نفسه بقفزة عند تغيير NASA لمصدر بياناتها عام 2001.',
  ],
};

// PROPOSED translation (2026-12-04). Names (VeriSight AI, CEVR-Net, ResNet-18, TBX11K) stay in Latin letters.
export const verisight: Verisight = {
  ...verisightEn,
  oneLine:
    'مشروع بحثي في WAICY يستكشف كيف يتحقق الذكاء الاصطناعي من الأدلة وراء تنبؤاته على صور الأشعة السينية للصدر، ويقرر متى يعيد التقييم.',
  bullets: [
    'إطار عمل اسمه ⁦CEVR⁠-⁠Net⁩ يتحقق من الأدلة وراء تنبؤ النموذج على الصورة الطبية ويقرر ما إذا كان سيعيد التقييم، على ثلاث مراحل: التنبؤ، ثم التحدي، ثم التصحيح.',
    'التنبؤ: مُرمِّز ResNet-18 مشترك مع رأسين للتصنيف وتحديد الموضع يعطي درجة للمرض وخريطة للأدلة.',
    'التحدي: ثلاثة تدخلات على الخصائص تحجب السياق، والأدلة المشتبه بها على المرض، ومنطقة ضابطة مُزاحة؛ وتُكوِّن الاستجابات بصمة موثوقية من 520 بُعدًا.',
    'التصحيح: شبكة استرداد (\u2066520–64–32–10\u2069) تقدّر ما إذا كانت كل إعادة تقييم ستصحح خطأً أو تُحدث خطأً جديدًا، وسياسة حساسة للتكلفة لا تعيد التقييم إلا حين تتجاوز الفائدة المتوقعة عتبة معايَرة.',
    'إثبات المفهوم: الكشف عن السل النشط في 8,260 صورة أشعة سينية للصدر من TBX11K، منها 1,764 صورة محجوزة للاختبار النهائي.',
  ],
  // Arabic spelling of Hassan Sultan's name: PROPOSED, needs Yousef's check.
  teamCredit: 'الفريق: حسن سلطان، يوسف الشريف',
  myRole: 'دوري: البحث والهندسة البرمجية. درست الأعمال السابقة، وشاركت حسن في بناء النموذج، وأجريت التجارب على 8,260 صورة أشعة سينية للصدر. ثم بنيت العرض التجريبي المباشر الذي يتيح لأي شخص أن يرى كيف يعمل.',
  results:
    'بحسب التقييم الذي أعلنه الفريق على 1,764 صورة أشعة سينية للصدر محجوزة للاختبار، بلغت دقة VeriSight ‏⁦99.26%⁩ وحساسيته ⁦96.95%⁩ و⁦AUROC 98.90%⁩. وخفّض الاسترداد التكيفي حالات السل الفائتة من 10 إلى 5 من أصل 164، مع بقاء النوعية دون تغيير عند ⁦99.50%⁩. وانخفض مجموع الأخطاء من 18 إلى 13: إذ صحّح 10 أخطاء وأضاف 5. وهذا فرق صغير على مجموعة اختبار واحدة، كما أن الأوزان المدرّبة وسجلات التنبؤات غير منشورة، فلا يمكن التحقق من النتائج بشكل مستقل.',
  resultLine: 'دقة ⁦99.26%⁩ وحساسية ⁦96.95%⁩ على 1,764 صورة أشعة سينية للصدر محجوزة للاختبار (بحسب تقييم الفريق).',
  workstationNote: 'منصة الموثوقية المباشرة تعمل بأوزان غير مدرّبة: فهي تعرض طريقة عمل النظام، لا نتائج اختباره.',
  disclaimer: 'نموذج بحثي أولي فقط. ليس جهازًا طبيًا.',
};

export const retina: Retina = {
  ...retinaEn,
  title: 'فارز جودة صور الشبكية',
  period: '2024 – الآن',
  oneLine:
    'يفرز صور قاع العين إلى صور قابلة للتقييم وغير قابلة للتقييم، ويكشف الصور المكررة، ثم يقيّم شدة اعتلال الشبكية السكري.',
  origin: 'انطلق من عمل المعالجة المسبقة لصور الشبكية في برنامج أذكى الصيفي من سدايا (2024).',
  stage1: 'قياس السطوع والتباين ودقة الصورة والحدّة داخل الشبكية؛ وكشف الملفات المكررة تمامًا.',
  stage2: 'شبكة ResNet18 مدرّبة مسبقًا لاستخراج الخصائص، مع انحدار لوجستي.',
  resultLine: '⁦AUC 0.997⁩ (أي اعتلال في الشبكية) و0.978 (اعتلال يستدعي الإحالة) على 366 صورة محجوزة للاختبار، لكنه لم يكتشف سوى ⁦14%⁩ من الحالات التي تستدعي الإحالة في مستشفى آخر.',
  data: '3,662 صورة من APTOS 2019، وهي مجموعة بيانات عامة على Kaggle من مستشفى أرافيند للعيون (2,930 للتدريب، و366 للتحقق، و366 للاختبار المحجوز).',
  limitations:
    'على 400 صورة من مجموعة بيانات مستشفى آخر (DeepDRiD)، لم يكتشف النموذج المدرَّب على APTOS وحدها سوى 25 حالة من أصل 180 تستدعي الإحالة (⁦14%⁩). ومن الأسباب أن الكاميرا في APTOS تكشف جزءًا كبيرًا من الإجابة: فأبعاد الصورة وقطر الشبكية وحدهما يحققان AUC قدره 0.966 لأي اعتلال. وعند تدريب الطريقة نفسها على صور 300 مريض آخر من DeepDRiD، اكتشفت 136 حالة من أصل 180 (⁦76%⁩). فهي تحتاج إلى صور تدريب من الكاميرات التي ستُستخدم معها.',
  disclaimer: 'للبحث والتعليم فقط. ليس جهازًا طبيًا.',
};

export const hcgcc: Hcgcc = {
  ...hcgccEn,
  // The deck's own title stays as it is.
  competition: 'مسابقة هارفارد كريمسون العالمية لدراسات الحالة 2026',
  competitionShort: 'HCGCC ‏2026',
  result: 'متأهل إقليمي ضمن أفضل\u00a010\u00a0فرق في منطقة الشرق الأوسط وأفريقيا وروسيا',
  // Arabic spellings from Yousef (2026-11-24).
  myRole: 'دوري: قدت إعداد عرض الاستراتيجية والنموذج المالي وتصميم الشرائح.',
  teamCredit: 'فريق Fortune: عبدالعزيز الصغير، يوسف الشريف، عبدالله الرويس، أحمد الحصين',
  theCase: 'نما عدد مستخدمي دولينجو اليوميين بنسبة ⁦23%⁩، بينما لم تنمُ الحجوزات إلا بنسبة ⁦8%⁩.',
  answerIntro: '«امنح التعلّم مجانًا، وبِع الإثبات»، خطة من ثلاثة أجزاء:',
  plan: [
    {
      name: 'ذكاء التقدّم',
      text: 'اختبارات مستوى مجانية، وتقارير تقدّم في Super، وشهادة باختبار مراقَب بسعر 10 دولارات (نحو 81 مليون دولار من الإيرادات المقدّرة بحلول السنة المالية 2029)',
    },
    {
      name: 'امتلاك الدفع',
      text: 'دفع عبر الويب بـ Pix وUPI لتقليل رسوم متاجر التطبيقات والوصول إلى المتعلّمين الذين لا يملكون بطاقات ائتمان (نحو 16 مليون دولار سنويًا)',
    },
    {
      name: 'الدفع مقابل التقدّم',
      text: 'تدفع الحكومات وجهات العمل عن كل متعلّم وعن كل خطوة تقدّم موثّقة (نحو 23 مليون دولار من الإيرادات)',
    },
  ],
  headlineNumbers: [
    { value: '\u2067\u206623%\u2069 مقابل \u20668%\u2069\u2069', label: 'نمو المستخدمين اليوميين مقابل نمو الحجوزات' },
    { value: '+$120M', label: 'سنويًا بحلول السنة المالية 2029 (تقديري)' },
    { value: '$71M', label: 'صافي القيمة الحالية لثلاث سنوات (تقديري)' },
  ],
};

export const competitiveProgramming: CompetitiveProgramming = cpEn;

export const achievements: readonly Achievement[] = [
  {
    date: 'ديسمبر 2026',
    sources: 'waicy-2026',
    title: 'WAICY ‏2026: الجائزة الفضية عالميًا، مسار عرض الذكاء الاصطناعي للمرحلة الثانوية (VeriSight AI)',
    detail: 'المسابقة العالمية للذكاء الاصطناعي للشباب، مع حسن سلطان؛ الفريق السعودي الوحيد الحاصل على ميدالية في مسار عرض الذكاء الاصطناعي للمرحلة الثانوية.',
  },
  {
    date: 'نوفمبر 2026',
    sources: 'hcgcc-2026',
    title: 'مسابقة هارفارد كريمسون العالمية لدراسات الحالة (HCGCC) ‏2026: متأهل إقليمي ضمن أفضل\u00a010\u00a0فرق في منطقة الشرق الأوسط وأفريقيا وروسيا',
    detail: 'ضمن أفضل\u00a010\u00a0فرق في إحدى خمس مناطق عالمية؛ قدت إعداد عرض الاستراتيجية والنموذج المالي وتصميم الشرائح.',
  },
  {
    date: 'يونيو 2026',
    sources: 'nsmo-2026',
    title: 'أولمبياد العلوم والرياضيات الوطني «نسمو» (NSMO) ‏2026: متأهل للنهائيات، المعلوماتية',
    detail: 'واحد من 108 متأهلين في مسار المعلوماتية 2، اختيروا من بين أكثر من 85,000 طالب؛ ووصل إلى النهائي في الرياض، ثم كان من بين 48 طالبًا تأهّلوا لملتقى النخبة الأول في موهبة.',
  },
  {
    date: 'يناير 2026',
    title: 'تحدي بيبراس للمعلوماتية 2025: الميدالية البرونزية',
    detail: 'مسابقة وطنية في التفكير الحاسوبي بمشاركة أكثر من 61,000 طالب.',
  },
  {
    date: 'أبريل 2025',
    sources: 'spring-camp-2025',
    title: 'ملتقى موهبة الربيعي للمعلوماتية 2025: الميدالية البرونزية',
    detail: 'المسابقة الداخلية لملتقى مسار الأولمبياد الدولي للمعلوماتية.',
  },
  {
    date: 'أبريل 2024',
    sources: 'athka-2024',
    title: 'برونزية أذكى 2024، الأولمبياد الوطني للبرمجة والذكاء الاصطناعي',
    detail: 'واحد من 35 فائزًا بميدالية في المستوى المتوسط، من بين أكثر من 260,000 مسجّل؛ وتأهّل إلى النهائي في الرياض بين 298 طالبًا.',
  },
  {
    date: 'يناير 2020',
    title: 'الأولمبياد العالمي للروبوت 2020: المركز الخامس على مستوى المملكة العربية السعودية (الفئة العادية)',
    detail: 'مع فريق روبو فقيه.',
  },
  // TODO(content): Tamayuz "since" date (month/year)
  {
    date: null,
    title: 'برنامج تميّز (موهبة)، دفعة 2028',
    detail: 'برنامج موهبة الانتقائي لطلاب الصف الحادي عشر للالتحاق بالجامعات المرموقة. طالب موهوب مسجَّل لدى موهبة منذ 2019 (درجة مقياس موهبة: 1604).',
  },
];

export const training: readonly TrainingItem[] = [
  {
    name: 'برنامج موهبة للتدريب على أولمبياد المعلوماتية',
    dates: 'نوفمبر 2024 – نوفمبر 2026',
    detail: 'أكثر من 500 ساعة تدريب معتمدة في الخوارزميات وهياكل البيانات وC++ في ملتقيات بأكاديمية طويق وكاوست، استعدادًا لاختيار منتخبَي IOI وAPIO.',
  },
  { name: 'برنامج كاوست الصيفي للذكاء الاصطناعي', dates: 'يوليو 2026', detail: '60 ساعة تدريبية.' },
  {
    name: 'برنامج موهبة للالتحاق بالجامعات المرموقة (التحضير لبرنامج تميّز)',
    dates: 'أبريل – مايو 2026',
    detail: '56 ساعة: تحضير لاختبار SAT، وورش عن التقديم للجامعات، وإرشاد.',
  },
  { name: 'NVIDIA DLI: أساسيات التعلّم العميق', dates: 'أغسطس 2024' },
  {
    name: 'برنامج أذكى الصيفي لتدريب الفائزين من سدايا (ذكاء اصطناعي، مشروع في التصوير الطبي)',
    dates: 'يوليو – أغسطس 2024',
    detail: 'متدرّب: أكثر من 200 ساعة تدريب في الذكاء الاصطناعي والبرمجة، وبناء خط معالجة مسبقة لصور الشبكية.',
  },
  {
    name: 'تدريب أولمبياد أذكى 2024 (سدايا)',
    dates: 'ديسمبر 2023 – أبريل 2024',
    detail: 'أكثر من 250 ساعة في Python وC++ والخوارزميات وهياكل البيانات، منها مرحلة التدريب الرسمية عن بُعد للأولمبياد (30 ساعة).',
  },
];

export const ui: Ui = {
  meta: {
    title: 'يوسف الشريف',
    ogImageAlt: 'رسم لنجم يعبره حزام رفيع طويل من الغبار ومذنّبان، على خلفية مليئة بالنجوم',
    description: 'يوسف الشريف، طالب في المرحلة الثانوية في مدارس عبدالرحمن فقيه النموذجية بجدة، المملكة العربية السعودية، يركّز على تعلّم الآلة في التصوير الطبي.',
  },
  heroSubline: ['جدة، المملكة العربية السعودية', 'مدارس عبدالرحمن فقيه النموذجية · دفعة 2028'],
  skipLink: 'انتقل إلى المحتوى',
  nav: {
    projects: 'المشاريع',
    library: 'المكتبة',
    status: 'الحالة',
    achievements: 'الإنجازات',
    contact: 'تواصل',
    themes: 'المظاهر',
    themeNames: { default: 'الافتراضي', frost: 'الصقيع', aurora: 'الشفق', ember: 'الجمر' },
    backgrounds: 'الخلفيات',
    home: 'الصفحة الرئيسية',
    main: 'القائمة الرئيسية',
    otherLanguage: 'English',
    otherLanguageLabel: 'النسخة الإنجليزية',
  },
  hero: {
    downloadCv: 'تنزيل السيرة الذاتية',
  },
  projects: {
    heading: 'المشاريع',
  },
  mizan: {
    meta: 'مشروع فريق في NASA Space Apps ‏2026',
    code: 'الكود على GitHub',
    liveApp: 'التطبيق المباشر',
  },
  verisight: {
    meta: 'WAICY ‏2026 · الجائزة الفضية عالميًا',
    code: 'الكود على GitHub',
    liveApp: 'التطبيق المباشر',
    stack: 'الأدوات',
  },
  retina: {
    results: 'النتائج (مجموعة الاختبار المحجوزة)',
    anyRetinopathy: 'أي اعتلال في الشبكية',
    referable: 'اعتلال يستدعي الإحالة',
    crossValidation: 'التحقق المتقاطع المتكرر: تختلف النتائج حسب التقسيم',
    testSet: 'مجموعة الاختبار المحجوزة: 366 صورة، منها 167 فيها اعتلال (137 تستدعي الإحالة).',
    limitations: 'أين أخفق',
    stage1: 'المرحلة الأولى، الجودة',
    stage2: 'المرحلة الثانية، التقييم',
    data: 'البيانات',
    stack: 'الأدوات',
    code: 'الكود على GitHub',
    liveApp: 'التطبيق المباشر',
  },
  cp: {
    heading: 'البرمجة التنافسية',
    codeforces: 'Codeforces',
    usaco: 'USACO',
    keyInsight: 'الفكرة الأساسية',
    complexity: 'التعقيد',
  },
  hcgcc: {
    theCase: 'الحالة',
    ourAnswer: 'إجابتنا',
    openDeck: 'فتح العرض (PDF)',
    downloadDeck: 'تنزيل العرض (PDF)',
    slideAlt:
      'شريحة الملخص التنفيذي من عرض Beyond the Streak: الوضع الحالي، وأربع مشكلات جذرية، وتحليل البيئة الخارجية (PEST)، والاستراتيجية ذات الخطوات الثلاث، والخلاصة',
  },
  achievements: {
    heading: 'الإنجازات',
    training: 'التدريب',
    sources: { official: 'النتائج الرسمية', results: 'النتائج', background: 'عن المسابقة' },
    sourceOtherLang: '(بالإنجليزية)',
  },
  contact: {
    heading: 'تواصل',
    email: 'البريد الإلكتروني',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    downloadCv: 'تنزيل السيرة الذاتية',
    noJsEmail: 'فعّل JavaScript لرؤية البريد الإلكتروني. وهو موجود أيضًا في السيرة الذاتية.',
  },
  notFound: {
    heading: 'الصفحة غير موجودة',
    body: 'هذه الصفحة غير موجودة.',
    home: 'العودة إلى الرئيسية',
  },
  footer: 'يوسف الشريف',
  pages: {
    allProjects: 'كل المشاريع',
    nextProject: 'المشروع التالي',
    navLabel: 'المشاريع',
  },
  verisightDemo: {
    // PROPOSED: Arabic translation; awaiting Yousef's approval.
    // Word joiners keep CEVR-Net on one line; the isolate keeps its hyphen in place.
    heading: 'كيف يتحقق ⁦CEVR⁠-⁠Net⁩ من التنبؤ',
    intro:
      'المراحل الثلاث خطوةً بخطوة على صورة أشعة صدر مرسومة بالكود. لا يعمل أي نموذج هنا: يُظهر هذا الشرح كيف يعمل النظام، لا نتائجه.',
    imageLabel: 'صورة أشعة صدر مرسومة بالكود، وفوقها المرحلة الحالية',
    stages: { predict: 'التنبؤ', challenge: 'التحدي', correct: 'التصحيح' },
    stagesLabel: 'المرحلة',
    predictText: 'يعطي مُرمِّز ResNet-18 مشترك درجةً للمرض وخريطة أدلة بحجم 32 × 32 تُبيّن أين نظر النموذج.',
    challengeText:
      'ثلاثة تدخلات على الخصائص، كلٌّ منها يحجب جزءًا من الصورة. وتُكوِّن استجابة التنبؤ لها بصمة موثوقية من 520 بُعدًا.',
    interventions: { context: 'حجب السياق', evidence: 'حجب الأدلة', control: 'منطقة ضابطة مُزاحة' },
    interventionsLabel: 'التدخل',
    signature: 'بصمة الموثوقية، 520 قيمة',
    signatureNote: 'تجمع بصمة واحدة التدخلات الثلاثة، لذا تبقى كما هي أيًّا كان التدخل الذي تعرضه. هذه الصورة للتوضيح، وليست من مخرجات النموذج.',
    correctText:
      'تقدّر شبكة استرداد \u2066520–64–32–10\u2069 ما إذا كانت إعادة التقييم ستصحح خطأً أو تُحدث خطأً جديدًا. وتعيد سياسة حساسة للتكلفة التقييم فقط حين تتجاوز الفائدة المتوقعة عتبة معايَرة.',
    network: 'شبكة الاسترداد، \u2066520–64–32–10\u2069',
    newExample: 'مثال جديد',
    noscript: 'فعّل JavaScript لرؤية الشرح.',
  },
  formal: {
    // PROPOSED (2026-12-12): Arabic labels for the formal page.
    research: 'الاهتمامات البحثية',
    link: 'أكاديمي',
    title: 'الصفحة الأكاديمية',
    // PROPOSED (2026-12-14): the formal page's own search description.
    description: 'الصفحة الأكاديمية ليوسف الشريف: المشاريع مع أشكالها، والإنجازات، والتدريب، والمساهمات مفتوحة المصدر.',
    openSource: 'المصادر المفتوحة',
    openSourceNote: 'طلبات دمج مقبولة في مشاريع أخرى، تُجلب مباشرة من GitHub.',
    loading: 'جارٍ التحميل من GitHub…',
    failed: 'تعذّر الوصول إلى GitHub الآن.',
    seeOnGithub: 'شاهدها على GitHub',
    showMore: 'عرض المزيد',
    // One wording per Arabic plural form of {repos} (src/lib/plural.ts).
    count: {
      one: 'طلبات الدمج المقبولة: {prs}، في مشروع آخر واحد',
      two: 'طلبات الدمج المقبولة: {prs}، في مشروعين آخرين',
      few: 'طلبات الدمج المقبولة: {prs}، في {repos} مشاريع أخرى',
      many: 'طلبات الدمج المقبولة: {prs}، في {repos} مشروعًا آخر',
      other: 'طلبات الدمج المقبولة: {prs}، في {repos} مشروع آخر',
    },
    merged: 'دُمج',
    fullSite: 'الموقع الكامل',
  },
  mizanLab: {
    heading: 'مختبر الإنذارات الكاذبة',
    intro:
      'لبيانات المناخ ذاكرة: السنة الدافئة تجعل السنة التالية أكثر ميلًا للدفء. خط الاتجاه العادي يعامل كل سنة كأنها مستقلة، فيجد اتجاهات في بيانات لا اتجاه فيها. كل سلسلة أدناه ضجيج خالص. ارفع الذاكرة واحسب كم مرة ينخدع كل اختبار.',
    chartLabel: 'سلسلة واحدة من الضجيج الخالص مدتها 45 سنة، من 1981 إلى 2025، مع خط اتجاه مستقيم مرسوم عبرها',
    slider: 'الذاكرة بين السنوات',
    sliderHelp: '0 تعني أن كل سنة مستقلة، و0.9 تعني أن كل سنة تكرر سابقتها في الغالب.',
    run: 'شغّل 400 سلسلة جديدة',
    newExample: 'مثال جديد',
    plain: 'خط الاتجاه العادي',
    corrected: 'الاختبار المصحَّح',
    // Follows "{a} من {n}": the noun agrees with {n}.
    falseAlarms: { few: 'سلاسل أعطت إنذارًا كاذبًا', other: 'سلسلة أعطت إنذارًا كاذبًا' },
    of: 'من',
    notRun: 'جارٍ التشغيل',
    trendFound: 'وُجد اتجاه',
    noTrend: 'لا اتجاه',
    fooled: 'انخدع',
    legendFooled: 'انخدع: اعتبر الضجيج اتجاهًا',
    legendCorrect: 'صحيح: لا اتجاه',
    note: 'الاختبار العادل ينخدع في نحو ⁦5%⁩ من المرات. هذه النسخة داخل المتصفح أبسط من نظام ميزان الكامل، لذا توقّع أن ترتفع النسبة قليلًا عندما تكون الذاكرة قوية جدًا.',
    noscript: 'فعّل JavaScript لتشغيل المختبر.',
  },
  retinaGate: {
    heading: 'بوابة الجودة',
    intro:
      'لا يستطيع النموذج تقييم ما لا يراه. قبل التقييم، تُقاس كل صورة داخل الشبكية من حيث السطوع والتباين والحدّة. الحدود مأخوذة من 1,450 صورة قيّمها أطباء، و⁦98.5%⁩ منها تجتاز البوابة. جرّب الأمثلة، أو أفسد إحداها بالمنزلقات، أو افحص صورتك.',
    imageLabel: 'الصورة قيد الفحص، وتتغيّر بالإعدادات المجاورة لها',
    sourcesLabel: 'الصور',
    samples: { clear: 'صورة واضحة', blurry: 'خارج التركيز', dark: 'داكنة جدًا' },
    yourPhoto: 'صورتك',
    dropHere: 'أو أفلت صورة هنا',
    privacy: 'تُفحص صورتك داخل متصفحك ولا تُرفع إلى أي مكان.',
    exposure: 'الإضاءة',
    contrast: 'التباين',
    blur: 'الضبابية',
    reset: 'إعادة ضبط المنزلقات',
    tableCaption: 'فحوص الجودة للصورة',
    check: 'الفحص',
    value: 'القيمة',
    allowed: 'المسموح',
    to: 'إلى',
    result: 'النتيجة',
    brightness: 'السطوع',
    contrastCheck: 'التباين',
    sharpness: 'الحدّة',
    pass: 'اجتاز',
    fail: 'لم يجتز',
    verdictOk: 'قابلة للتقييم',
    verdictBad: 'غير قابلة للتقييم',
    reasons: { 'too dark': 'داكنة جدًا', 'too bright': 'ساطعة جدًا', 'too flat': 'باهتة جدًا', 'too blurry': 'ضبابية جدًا' },
    notFundus: 'لا تبدو هذه صورة شبكية، لذا قد لا تعني النتيجة الكثير.',
    unreadable: 'تعذّرت قراءة هذه الصورة.',
    fingerprint: 'البصمة',
    duplicate: 'نسخة مطابقة تمامًا للأصل',
    notDuplicate: 'ليست نسخة مكررة',
    note: 'الصور المكررة تمامًا تشترك في البصمة نفسها، لذا فإن تغيير أي إعداد يغيّرها.',
    credit: 'صور الأمثلة: مجموعة بيانات APTOS 2019 Blindness Detection على Kaggle، مستشفى أرافيند للعيون.',
    noscript: 'فعّل JavaScript لتجربة بوابة الجودة.',
  },
  eyeGate: {
    hint: 'اسحب صورة شبكية إلى العين لفحص جودتها.',
    tapHint: 'المس صورة شبكية لتعطيها للعين.',
    samplesLabel: 'صور شبكية للتجربة',
    sampleAlt: { clear: 'صورة شبكية واضحة', blurry: 'صورة شبكية خارج التركيز', dark: 'صورة شبكية داكنة جدًا' },
    panelLabel: 'فحص الجودة',
    shapesHint: 'المس شكلًا صغيرًا لتنقله إلى المنتصف، والمس الشكل الكبير لتتفاعل معه.',
    done: 'تم',
    shortOk: 'قابلة للتقييم', // phones: the result under the eye
    shortBad: 'غير قابلة للتقييم',
    more: 'افتح بوابة الجودة كاملة',
  },
  library: {
    heading: 'المكتبة',
    intro: 'كل الشهادات في مكان واحد. افتح أي عنصر لترى الأصل.',
    entries: { one: 'عنصر', two: 'عنصران', few: 'عناصر', many: 'عنصرًا', other: 'عنصر' },
    searchLabel: 'ابحث في المكتبة',
    searchPlaceholder: 'ابحث بالاسم أو الجهة أو السنة',
    filterLabel: 'التصفية حسب النوع',
    listLabel: 'الشهادات',
    all: 'الكل',
    plural: { award: 'الجوائز', competition: 'المسابقات', program: 'البرامج', course: 'الدورات' },
    singular: { award: 'جائزة', competition: 'مسابقة', program: 'برنامج', course: 'دورة' },
    undated: 'بدون تاريخ',
    viewOne: 'عرض الشهادة',
    viewMany: { two: 'عرض الشهادتين', few: 'عرض {n} شهادات', many: 'عرض {n} شهادة', other: 'عرض {n} شهادة' },
    showing: 'عرض {shown} من {total}',
    noMatch: 'لا شيء في هذا التصنيف.',
    noMatchQuery: 'لا توجد نتائج لـ «{q}».',
    certificate: 'شهادة',
    previous: 'السابق',
    next: 'التالي',
    keysHint: 'استخدم مفاتيح الأسهم للتنقل بين الشهادات، وEsc للإغلاق.',
    openFull: 'افتح بالحجم الكامل',
    close: 'إغلاق',
    seeAll: 'شاهد كل الشهادات في المكتبة',
  },
  hcgccBuilder: {
    heading: 'ابنِ الإجابة',
    intro: 'فعّل كل جزء من الخطة لترى كم يضيف إلى الإيرادات المقدّرة.',
    on: 'مفعّل',
    off: 'متوقف',
    totalLabel: 'من أصل 120 مليون دولار إضافية سنويًا بحلول السنة المالية 2029 (تقديري)',
  },
  // PROPOSED translation (2026-12-04)
  status: {
    heading: 'الحالة',
    description: 'إحصاءات يوسف الشريف المباشرة من GitHub وCodeforces.',
    loading: 'إحصاءات مباشرة (جارٍ التحميل…)',
    updated: 'إحصاءات مباشرة (آخر تحديث {t})',
    stale: 'إحصاءات مباشرة (نسخة محفوظة من {t})',
    partial: 'إحصاءات مباشرة (آخر تحديث {t}، ولم يُحمَّل نشاط GitHub الأخير)',
    failed: 'تعذّر الوصول إلى {site} الآن.',
    retry: 'حاول مجددًا',
    refresh: 'تحديث',
    layout: 'الوضع',
    layoutBoard: 'لوحة',
    layoutCards: 'بطاقات',
    online: 'متصل',
    away: 'بعيد',
    offline: 'غير متصل',
    onLaptop: 'على حاسوبي الآن',
    laptopSeen: 'آخر ظهور على حاسوبي {t}',
    lastGithub: 'آخر نشاط على GitHub {t}',
    lastCodeforces: 'آخر حل على Codeforces {t}',
    activity: 'النشاط، آخر {n} يومًا',
    daysAgo: 'قبل {n} يومًا',
    today: 'اليوم',
    github: 'GitHub',
    codeforces: 'Codeforces',
    openPrs: 'طلبات الدمج المفتوحة',
    mergedPrs: 'طلبات الدمج المقبولة',
    mergedSummary: {
      one: '{n} مقبولة في مستودع واحد',
      two: '{n} مقبولة في مستودعين',
      few: '{n} مقبولة في {r} مستودعات',
      many: '{n} مقبولة في {r} مستودعًا',
      other: '{n} مقبولة في {r} مستودع',
    },
    mergedInto: 'دُمجت في',
    latestMerged: 'أحدث المقبولة',
    opened: 'فُتح {t}',
    merged: 'دُمج {t}',
    draft: 'مسودة',
    none: 'لا شيء حاليًا.',
    repos: 'المستودعات',
    open: 'مفتوحة',
    rating: 'التقييم',
    maxRating: 'أعلى تقييم',
    contests: 'المسابقات',
    unrated: 'بلا تقييم',
    lastContest: 'آخر مسابقة',
    place: 'المركز {n}',
    solvedIn: 'المسائل المحلولة في المسابقة',
    noneSolved: 'لم تُحل أي مسألة في المسابقة.',
    latestSubmissions: 'أحدث الحلول المرسلة',
    ranks: {
      newbie: 'Newbie',
      pupil: 'Pupil',
      specialist: 'Specialist',
      expert: 'Expert',
      'candidate master': 'Candidate master',
      master: 'Master',
      'international master': 'International master',
      grandmaster: 'Grandmaster',
      'international grandmaster': 'International grandmaster',
      'legendary grandmaster': 'Legendary grandmaster',
    },
    verdicts: {
      OK: 'مقبول',
      WRONG_ANSWER: 'إجابة خاطئة',
      TIME_LIMIT_EXCEEDED: 'تجاوز الوقت',
      MEMORY_LIMIT_EXCEEDED: 'تجاوز الذاكرة',
      RUNTIME_ERROR: 'خطأ أثناء التشغيل',
      COMPILATION_ERROR: 'خطأ في الترجمة البرمجية',
      IDLENESS_LIMIT_EXCEEDED: 'تجاوز مهلة الخمول',
      PARTIAL: 'جزئي',
      SKIPPED: 'تم تخطيه',
      CHALLENGED: 'مُخترق',
      TESTING: 'قيد الاختبار',
    },
    noscript: 'تحتاج هذه الصفحة إلى JavaScript لتحميل البيانات المباشرة. حساباتي:',
  },
};

export const projectPages: readonly ProjectPage[] = [
  { slug: 'verisight', title: verisight.title, meta: ui.verisight.meta, line: verisight.oneLine, result: verisight.resultLine },
  { slug: 'mizan', title: mizan.title, meta: ui.mizan.meta, line: mizan.bullets[0] ?? '', result: mizan.bullets[2] ?? null },
  { slug: 'retina', title: retina.title, meta: retina.period, line: retina.oneLine, result: retina.resultLine },
  { slug: 'hcgcc', title: hcgcc.title, meta: `${hcgcc.competition} · ${hcgcc.result}`, line: hcgcc.theCase, result: hcgcc.headlineNumbers[1] ? `\u2066${hcgcc.headlineNumbers[1].value}\u2069 ${hcgcc.headlineNumbers[1].label}` : null },
];

export const hcgccModel: HcgccModel = {
  totalM: 120,
  parts: [
    { name: 'ذكاء التقدّم', amountM: 81 },
    { name: 'امتلاك الدفع', amountM: 16 },
    { name: 'الدفع مقابل التقدّم', amountM: 23 },
  ],
};

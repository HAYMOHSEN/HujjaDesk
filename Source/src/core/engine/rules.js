'use strict';
/**
 * HujjaDesk rule set: reviewer panels, the pillars each panel expects to see,
 * the wording detectors, and the bilingual question / answer-framework templates.
 *
 * Terms are written naturally (Arabic with hamza / ta marbuta etc.); they are
 * normalised with the same function as the document text before matching.
 * English terms ending in "*" match any word continuation (competit* → competitor, competition…).
 */

const PERSONAS = {
  academic: {
    name: { en: 'Thesis & research defense committee', ar: 'لجنة مناقشة رسالة أو بحث' },
    short: { en: 'Thesis defense', ar: 'مناقشة رسالة' },
    blurb: {
      en: 'Examiners probe your contribution, method, validation, prior work and limitations.',
      ar: 'يركّز الممتحنون على المساهمة والمنهجية والتحقق والدراسات السابقة والمحددات.',
    },
    icon: 'cap',
  },
  grant: {
    name: { en: 'Grant & funding review panel', ar: 'لجنة تقييم مقترح تمويل' },
    short: { en: 'Grant panel', ar: 'لجنة تمويل' },
    blurb: {
      en: 'Reviewers score objectives, work plan, budget, team, impact and risk.',
      ar: 'يقيّم المحكّمون الأهداف وخطة العمل والميزانية والفريق والأثر والمخاطر.',
    },
    icon: 'grant',
  },
  investor: {
    name: { en: 'Investor pitch', ar: 'عرض أمام مستثمرين' },
    short: { en: 'Investors', ar: 'مستثمرون' },
    blurb: {
      en: 'Investors test the market, business model, traction, competition and the ask.',
      ar: 'يختبر المستثمرون السوق ونموذج العمل والزخم والمنافسة وحجم التمويل المطلوب.',
    },
    icon: 'investor',
  },
  executive: {
    name: { en: 'Executive board', ar: 'مجلس إدارة وقيادة تنفيذية' },
    short: { en: 'Board', ar: 'مجلس إدارة' },
    blurb: {
      en: 'Leaders want the decision, the return, the owners, the timeline and the risks.',
      ar: 'تريد القيادة القرار المطلوب والعائد والمسؤولين والجدول الزمني والمخاطر.',
    },
    icon: 'board',
  },
  client: {
    name: { en: 'Skeptical client & procurement', ar: 'عميل متشكك ولجنة مشتريات' },
    short: { en: 'Client', ar: 'عميل' },
    blurb: {
      en: 'Buyers push on scope, total cost, delivery, support, proof and data security.',
      ar: 'يضغط المشترون على النطاق والتكلفة الكلية والتسليم والدعم والإثبات وأمن البيانات.',
    },
    icon: 'client',
  },
};

const PERSONA_ORDER = ['academic', 'grant', 'investor', 'executive', 'client'];

/* ----------------------------------------------------------------------------
 * Pillars: what each panel expects to find somewhere in the document.
 * -------------------------------------------------------------------------- */
const RISK_TERMS = ['risk', 'risks', 'mitigation', 'mitigate', 'contingency', 'fallback', 'downside', 'worst case', 'worst-case',
  'المخاطر', 'مخاطر', 'خطة بديلة', 'التخفيف', 'تخفيف', 'الطوارئ', 'السيناريو الأسوأ'];

const PILLARS = {
  academic: [
    {
      id: 'contribution',
      name: { en: 'Contribution & research gap', ar: 'المساهمة والفجوة البحثية' },
      terms: ['contribution*', 'novelty', 'novel', 'research gap', 'gap in', 'problem statement', 'research question*', 'hypothes*',
        'المساهمة', 'مساهمة', 'الإسهام', 'إسهام', 'الفجوة البحثية', 'فجوة', 'مشكلة البحث', 'مشكلة الدراسة', 'سؤال البحث', 'أسئلة البحث', 'فرضية', 'فرضيات', 'الجديد في'],
      question: {
        en: 'In one sentence: what exactly is new in your work, and which gap in the literature does it close?',
        ar: 'في جملة واحدة: ما الجديد تحديداً في عملك، وأي فجوة في الأدبيات يسدّها؟',
      },
      defense: {
        en: 'State the gap, then your contribution, then the evidence: “Prior work does X but not Y; we show Y, measured by Z.” Keep it under 30 seconds and point to the slide that proves it.',
        ar: 'اذكر الفجوة ثم مساهمتك ثم الدليل: «الدراسات السابقة تعالج كذا ولا تعالج كذا؛ نحن نثبت كذا ونقيسه بكذا». اجعلها أقل من 30 ثانية وأشر إلى الشريحة التي تثبتها.',
      },
    },
    {
      id: 'method',
      name: { en: 'Methodology', ar: 'المنهجية' },
      terms: ['methodology', 'method', 'methods', 'approach', 'experimental setup', 'research design', 'framework', 'procedure', 'model',
        'المنهجية', 'منهجية', 'طريقة البحث', 'المنهج', 'الإعداد التجريبي', 'تصميم البحث', 'الإطار', 'النموذج', 'الطريقة'],
      question: {
        en: 'Why did you choose this method over the obvious alternatives, and what would change if you had used another one?',
        ar: 'لماذا اخترت هذه المنهجية بدلاً من البدائل الواضحة، وما الذي كان سيتغيّر لو استخدمت غيرها؟',
      },
      defense: {
        en: 'Name one or two alternatives you considered, give the deciding criterion (data available, accuracy, cost, reproducibility) and admit what the chosen method cannot do.',
        ar: 'سمِّ بديلاً أو اثنين درستهما، واذكر المعيار الحاسم (البيانات المتاحة، الدقة، التكلفة، قابلية التكرار)، واعترف بما لا تستطيع المنهجية المختارة فعله.',
      },
    },
    {
      id: 'validation',
      name: { en: 'Validation & evaluation', ar: 'التحقق والتقييم' },
      terms: ['validation', 'validate*', 'evaluation', 'evaluate*', 'experiment*', 'results', 'sensitivity', 'statistical*', 'significance', 'test bench', 'hardware-in-the-loop', 'case study', 'verification', 'verified',
        'التحقق', 'تحقق', 'التقييم', 'تقييم', 'تجربة', 'تجارب', 'تجريبي', 'تجريبية', 'النتائج', 'تحليل الحساسية', 'دلالة إحصائية', 'إحصائي', 'دراسة حالة', 'اختبار'],
      question: {
        en: 'How do you know your results are not an artefact of your setup? Were they validated experimentally, statistically or against independent data?',
        ar: 'كيف تتأكد أن نتائجك ليست ناتجة عن إعداد التجربة نفسه؟ هل تحققت منها تجريبياً أو إحصائياً أو ببيانات مستقلة؟',
      },
      defense: {
        en: 'Describe the validation step by step, give the error margin or confidence interval, and name the parameter your results are most sensitive to.',
        ar: 'صِف خطوات التحقق بالترتيب، واذكر هامش الخطأ أو فترة الثقة، وسمِّ المعامل الأكثر تأثيراً على نتائجك.',
      },
    },
    {
      id: 'prior',
      name: { en: 'Comparison with prior work', ar: 'المقارنة مع الدراسات السابقة' },
      terms: ['related work', 'literature', 'prior work', 'previous work', 'previous studies', 'state of the art', 'state-of-the-art', 'baseline', 'benchmark*', 'compared with', 'compared to', 'comparison',
        'الدراسات السابقة', 'الأعمال السابقة', 'الأدبيات', 'مراجعة الأدبيات', 'الإطار النظري', 'مقارنة', 'المقارنة', 'خط الأساس'],
      question: {
        en: 'How does your result compare with the best published method on the same metric — not just with a simple baseline?',
        ar: 'كيف تقارن نتيجتك بأفضل طريقة منشورة على المقياس نفسه، وليس فقط بحالة أساس بسيطة؟',
      },
      defense: {
        en: 'Have a small table ready: two or three recent references, the same metric, the same conditions, and your margin. If you could not reproduce them, say why.',
        ar: 'جهّز جدولاً صغيراً: مرجعان أو ثلاثة حديثة، المقياس نفسه، الظروف نفسها، والفارق لصالحك. وإن لم تستطع إعادة نتائجهم فاذكر السبب.',
      },
    },
    {
      id: 'limitations',
      name: { en: 'Limitations', ar: 'المحددات والقيود' },
      terms: ['limitation*', 'threats to validity', 'threat to validity', 'constraint*', 'shortcoming*', 'weakness*', 'caveat*', 'assumptions',
        'المحددات', 'محددات', 'القيود', 'قيود', 'أوجه القصور', 'قصور', 'حدود الدراسة', 'نقاط الضعف'],
      question: {
        en: 'Your document does not spell out its limitations. What are the two biggest ones, and do they weaken your main claim?',
        ar: 'لا يذكر عرضك محدداته بوضوح. ما أكبر قيدين في عملك، وهل يُضعفان ادعاءك الرئيسي؟',
      },
      defense: {
        en: 'Name two concrete limitations yourself (sample size, simulation assumptions, data period…), explain why the core contribution still holds, and how future work would remove them.',
        ar: 'اذكر بنفسك قيدين محددين (حجم العينة، افتراضات المحاكاة، فترة البيانات…) ووضّح لماذا تبقى المساهمة الأساسية قائمة وكيف يعالجهما العمل المستقبلي.',
      },
    },
    {
      id: 'future',
      name: { en: 'Future work', ar: 'العمل المستقبلي' },
      terms: ['future work', 'future research', 'next steps', 'further research', 'outlook', 'recommendation*',
        'العمل المستقبلي', 'الأعمال المستقبلية', 'الخطوات القادمة', 'التوصيات', 'توصيات', 'أبحاث مستقبلية'],
      question: {
        en: 'If you had another year, what would you do next — and why did you not do it in this work?',
        ar: 'لو كان لديك عام إضافي، ماذا ستفعل بعد ذلك؟ ولماذا لم تنفّذه في هذا العمل؟',
      },
      defense: {
        en: 'Give one or two specific next steps that follow directly from your limitations, with the reason they were out of scope (time, data, equipment).',
        ar: 'قدّم خطوة أو اثنتين محددتين تنبعان مباشرة من محدداتك، مع سبب خروجهما عن النطاق (الوقت، البيانات، المعدات).',
      },
    },
  ],
  grant: [
    {
      id: 'objectives',
      name: { en: 'Objectives & measurable outcomes', ar: 'الأهداف والمخرجات القابلة للقياس' },
      terms: ['objective*', 'aim', 'aims', 'goal*', 'deliverable*', 'outcome*', 'kpi*', 'target*',
        'الأهداف', 'أهداف', 'الهدف', 'المخرجات', 'مخرجات', 'النتائج المتوقعة', 'مؤشرات'],
      question: {
        en: 'How will the panel know, at the end of the project, that each objective was achieved? What is the measurable outcome for each?',
        ar: 'كيف ستعرف اللجنة في نهاية المشروع أن كل هدف تحقق؟ ما المخرَج القابل للقياس لكل هدف؟',
      },
      defense: {
        en: 'Map each objective to one deliverable and one indicator with a number and a date (e.g. “prototype tested at 5 kW by month 18”).',
        ar: 'اربط كل هدف بمخرَج واحد ومؤشر واحد برقم وتاريخ (مثلاً: «نموذج أولي مختبَر عند 5 كيلوواط بحلول الشهر 18»).',
      },
    },
    {
      id: 'workplan',
      name: { en: 'Work plan & timeline', ar: 'خطة العمل والجدول الزمني' },
      terms: ['work package*', 'work plan', 'workplan', 'timeline', 'gantt', 'milestone*', 'schedule', 'phase*', 'month',
        'خطة العمل', 'الجدول الزمني', 'حزمة عمل', 'حزم العمل', 'مراحل', 'المراحل', 'معالم', 'الشهر'],
      question: {
        en: 'Walk us through the critical path: which task, if it slips by three months, delays the whole project?',
        ar: 'اشرح لنا المسار الحرج: أي مهمة لو تأخرت ثلاثة أشهر ستؤخر المشروع بأكمله؟',
      },
      defense: {
        en: 'Identify the one dependency on the critical path, the buffer you planned for it, and what you would do if it slipped.',
        ar: 'حدّد الاعتمادية الحرجة، والهامش الزمني المخطط لها، وما ستفعله إن تأخرت.',
      },
    },
    {
      id: 'budget',
      name: { en: 'Budget justification', ar: 'تبرير الميزانية' },
      terms: ['budget', 'cost*', 'personnel', 'equipment', 'funding requested', 'requested amount', 'justification',
        'الميزانية', 'ميزانية', 'التكاليف', 'تكاليف', 'التكلفة', 'المعدات', 'الرواتب', 'المبلغ المطلوب', 'تبرير'],
      question: {
        en: 'Which budget line would you cut first if the panel offered 70% of the requested amount, and what would you no longer deliver?',
        ar: 'لو عرضت اللجنة 70% من المبلغ المطلوب، أي بند ستقلّصه أولاً، وما الذي لن تتمكن من تسليمه؟',
      },
      defense: {
        en: 'Show that each major line is tied to a task, and have a pre-planned reduced scope that still delivers the core objective.',
        ar: 'أظهر أن كل بند رئيسي مرتبط بمهمة، وجهّز نطاقاً مخفّضاً مُعدّاً مسبقاً يحقق الهدف الأساسي.',
      },
    },
    {
      id: 'team',
      name: { en: 'Team & capacity', ar: 'الفريق والقدرات' },
      terms: ['team', 'consortium', 'partner*', 'principal investigator', 'co-investigator*', 'expertise', 'track record', 'collaborat*',
        'الفريق', 'فريق', 'الشركاء', 'شركاء', 'الباحث الرئيسي', 'الخبرة', 'خبرة', 'التعاون'],
      question: {
        en: 'Why is this team the right one to deliver this — and who does what if a key person leaves?',
        ar: 'لماذا هذا الفريق هو الأنسب للتنفيذ؟ ومن يتولّى المهام إن غادر عضو رئيسي؟',
      },
      defense: {
        en: 'Link each work package to a named role and a past result that proves the capability; mention the back-up for the most critical role.',
        ar: 'اربط كل حزمة عمل بدور محدد ونتيجة سابقة تثبت القدرة، واذكر البديل للدور الأكثر حساسية.',
      },
    },
    {
      id: 'impact',
      name: { en: 'Impact, dissemination & sustainability', ar: 'الأثر والنشر والاستدامة' },
      terms: ['impact', 'dissemination', 'disseminate', 'exploitation', 'beneficiar*', 'sustainab*', 'outreach', 'publication*', 'commerciali*',
        'الأثر', 'أثر', 'النشر', 'الاستدامة', 'المستفيدين', 'المستفيدون', 'التسويق', 'نقل المعرفة'],
      question: {
        en: 'Who benefits, how many of them, and what happens to the results after the funding ends?',
        ar: 'من المستفيد، وكم عددهم، وماذا يحدث للنتائج بعد انتهاء التمويل؟',
      },
      defense: {
        en: 'Name the beneficiary groups with a rough number, the channel that reaches them, and the owner who keeps the results alive after the grant.',
        ar: 'سمِّ الفئات المستفيدة مع تقدير لعددها، والقناة التي تصل إليها، والجهة التي تحافظ على النتائج بعد انتهاء المنحة.',
      },
    },
    {
      id: 'risk',
      name: { en: 'Risk management', ar: 'إدارة المخاطر' },
      terms: RISK_TERMS,
      question: {
        en: 'What is the single biggest technical risk, how likely is it, and what is your fallback if it happens?',
        ar: 'ما أكبر خطر تقني منفرد، وما احتمال حدوثه، وما خطتك البديلة إن حدث؟',
      },
      defense: {
        en: 'Present a short risk table: risk, likelihood, impact, mitigation, early-warning sign. Lead with the technical risk the panel is most likely to suspect.',
        ar: 'اعرض جدول مخاطر مختصراً: الخطر، الاحتمال، الأثر، التخفيف، مؤشر الإنذار المبكر. وابدأ بالخطر التقني الذي يُرجَّح أن تشكّ فيه اللجنة.',
      },
    },
    {
      id: 'novelty',
      name: { en: 'Novelty & state of the art', ar: 'الحداثة والوضع الراهن' },
      terms: ['state of the art', 'state-of-the-art', 'novelty', 'novel', 'innovation', 'innovative', 'beyond', 'existing solutions', 'literature',
        'الحداثة', 'الابتكار', 'ابتكار', 'مبتكر', 'الوضع الراهن', 'الحلول الحالية', 'الحلول القائمة', 'الأدبيات'],
      question: {
        en: 'What does this project do that existing solutions or funded projects do not already do?',
        ar: 'ما الذي يقدّمه هذا المشروع ولا تقدّمه الحلول القائمة أو المشاريع الممولة سابقاً؟',
      },
      defense: {
        en: 'Cite the closest existing work by name and state the specific step beyond it, with the metric that shows the step.',
        ar: 'استشهد بأقرب عمل قائم بالاسم، واذكر الخطوة المحددة التي تتجاوزه، والمقياس الذي يُظهرها.',
      },
    },
  ],
  investor: [
    {
      id: 'problem',
      name: { en: 'Problem & target customer', ar: 'المشكلة والعميل المستهدف' },
      terms: ['problem', 'pain point*', 'pain', 'customer*', 'target market', 'segment*', 'persona', 'user*',
        'المشكلة', 'مشكلة', 'العملاء', 'العميل', 'الشريحة', 'الفئة المستهدفة', 'المستخدمين'],
      question: {
        en: 'Who exactly feels this problem most, how do they solve it today, and what does it cost them?',
        ar: 'من يشعر بهذه المشكلة أكثر من غيره تحديداً، وكيف يحلّها اليوم، وكم تكلّفه؟',
      },
      defense: {
        en: 'Describe one concrete customer, the workaround they use today, and the cost of that workaround in money or time.',
        ar: 'صِف عميلاً واحداً محدداً، والحل المؤقت الذي يستخدمه اليوم، وتكلفة هذا الحل بالمال أو الوقت.',
      },
    },
    {
      id: 'market',
      name: { en: 'Market size', ar: 'حجم السوق' },
      terms: ['tam', 'sam', 'som', 'market size', 'addressable market', 'market opportunity', 'market',
        'حجم السوق', 'السوق المستهدف', 'السوق', 'فرصة السوق'],
      question: {
        en: 'How did you size the market — top-down from a report, or bottom-up from customers × price? Which number would you defend?',
        ar: 'كيف حسبت حجم السوق: من أعلى إلى أسفل من تقرير، أم من أسفل إلى أعلى (عدد العملاء × السعر)؟ وأي رقم ستدافع عنه؟',
      },
      defense: {
        en: 'Lead with the bottom-up number (reachable customers × realistic price) and use the report figure only as context.',
        ar: 'ابدأ بالرقم المحسوب من أسفل إلى أعلى (العملاء الممكن الوصول إليهم × سعر واقعي) واستخدم رقم التقارير سياقاً فقط.',
      },
    },
    {
      id: 'model',
      name: { en: 'Business model & unit economics', ar: 'نموذج العمل واقتصاديات الوحدة' },
      terms: ['business model', 'revenue model', 'pricing', 'price', 'subscription*', 'cac', 'ltv', 'unit economics', 'margin*', 'break-even', 'breakeven', 'payback', 'monetiz*', 'monetis*',
        'نموذج العمل', 'نموذج الإيرادات', 'التسعير', 'السعر', 'اشتراك', 'هامش', 'هامش الربح', 'نقطة التعادل', 'تكلفة الاستحواذ', 'القيمة الدائمة'],
      question: {
        en: 'What does it cost you to acquire one customer, how much do they pay you over their lifetime, and when do you break even?',
        ar: 'كم تكلّفك عملية اكتساب عميل واحد، وكم يدفع لك طوال مدة تعامله، ومتى تصل إلى نقطة التعادل؟',
      },
      defense: {
        en: 'Give one simple line: price − direct cost = margin; CAC vs. lifetime value; number of customers needed to cover fixed costs.',
        ar: 'قدّم سطراً واحداً بسيطاً: السعر − التكلفة المباشرة = الهامش؛ تكلفة الاكتساب مقابل القيمة الدائمة للعميل؛ عدد العملاء اللازم لتغطية التكاليف الثابتة.',
      },
    },
    {
      id: 'competition',
      name: { en: 'Competition & moat', ar: 'المنافسة والميزة الدفاعية' },
      terms: ['competit*', 'alternative*', 'moat', 'differentiat*', 'barrier*', 'defensib*', 'incumbent*',
        'المنافسين', 'المنافسة', 'منافس', 'منافسين', 'ميزة تنافسية', 'الميزة التنافسية', 'البدائل', 'التميز'],
      question: {
        en: 'What stops a large incumbent from copying this within six months?',
        ar: 'ما الذي يمنع شركة كبيرة قائمة من نسخ هذه الفكرة خلال ستة أشهر؟',
      },
      defense: {
        en: 'Name your real moat (proprietary data, deep expertise, distribution, switching costs, regulatory position) and the evidence it exists today.',
        ar: 'سمِّ ميزتك الدفاعية الحقيقية (بيانات خاصة، خبرة عميقة، قنوات توزيع، تكلفة التحوّل، وضع تنظيمي) والدليل على وجودها اليوم.',
      },
    },
    {
      id: 'traction',
      name: { en: 'Traction', ar: 'الزخم والنتائج المحققة' },
      terms: ['traction', 'pilot*', 'revenue to date', 'paying customers', 'active users', 'growth', 'letters of intent', 'loi', 'waitlist', 'signed', 'mrr', 'arr',
        'الزخم', 'تجربة', 'تجريبي', 'العملاء الحاليين', 'عملاء حاليين', 'إيرادات حالية', 'النمو', 'خطاب نوايا', 'مستخدمين نشطين', 'تعاقد'],
      question: {
        en: 'What evidence do you have that customers want this — signed customers, pilots, revenue, or letters of intent?',
        ar: 'ما الدليل على أن العملاء يريدون هذا: عملاء متعاقدون، تجارب، إيرادات، أم خطابات نوايا؟',
      },
      defense: {
        en: 'Lead with your strongest proof point and its trend; if you are pre-revenue, show the pilot or commitment that is closest to money.',
        ar: 'ابدأ بأقوى دليل لديك واتجاهه؛ وإن لم تكن هناك إيرادات بعد فاعرض التجربة أو الالتزام الأقرب إلى المال.',
      },
    },
    {
      id: 'team',
      name: { en: 'Team', ar: 'الفريق' },
      terms: ['team', 'founder*', 'co-founder*', 'cofounder*', 'ceo', 'cto', 'advisor*', 'leadership',
        'الفريق', 'فريق', 'المؤسس', 'المؤسسين', 'المؤسسون', 'المستشارين'],
      question: {
        en: 'Why is this team the one to win this market — what have you done before that proves it?',
        ar: 'لماذا هذا الفريق هو من سيكسب هذا السوق؟ ما الذي أنجزتموه سابقاً ويثبت ذلك؟',
      },
      defense: {
        en: 'For each founder, one line of relevant proof (built, sold or scaled something similar). Name the key hire you still need.',
        ar: 'لكل مؤسس سطر واحد من الإثبات ذي الصلة (بنى أو باع أو وسّع شيئاً مشابهاً)، وسمِّ التعيين الأساسي الذي ما زلت تحتاجه.',
      },
    },
    {
      id: 'ask',
      name: { en: 'The ask & use of funds', ar: 'المبلغ المطلوب واستخدام الأموال' },
      terms: ['raising', 'we are raising', 'investment', 'funding round', 'use of funds', 'seed', 'series a', 'pre-seed', 'valuation', 'the ask', 'runway',
        'نطلب', 'نسعى لجمع', 'التمويل المطلوب', 'جولة', 'جولة تمويل', 'استخدام الأموال', 'التقييم', 'الاستثمار المطلوب'],
      question: {
        en: 'How much are you raising, what milestones will it buy, and how many months of runway does it give you?',
        ar: 'كم تريد أن تجمع، وأي معالم ستحققها بهذا المبلغ، وكم شهراً من التشغيل يكفيك؟',
      },
      defense: {
        en: 'Give the amount, the split (e.g. 50% product, 30% sales, 20% operations), the 2–3 milestones it reaches, and the runway in months.',
        ar: 'اذكر المبلغ، وتوزيعه (مثلاً 50% للمنتج و30% للمبيعات و20% للتشغيل)، والمعالم التي سيحققها (2–3)، ومدة التشغيل بالأشهر.',
      },
    },
    {
      id: 'risk',
      name: { en: 'Risks', ar: 'المخاطر' },
      terms: RISK_TERMS,
      question: {
        en: 'What is the most likely reason this fails in the first year, and what is your plan B?',
        ar: 'ما السبب الأرجح لفشل المشروع في سنته الأولى، وما خطتك البديلة؟',
      },
      defense: {
        en: 'Name the top two risks honestly and pair each with a concrete action and an early-warning indicator. Investors trust founders who see the risks.',
        ar: 'سمِّ أكبر خطرين بصراحة واربط كلاً منهما بإجراء عملي ومؤشر إنذار مبكر؛ المستثمرون يثقون بمن يرى المخاطر.',
      },
    },
  ],
  executive: [
    {
      id: 'decision',
      name: { en: 'Decision requested', ar: 'القرار المطلوب' },
      terms: ['decision', 'approve', 'approval', 'we recommend', 'recommendation', 'request', 'we request', 'sign-off', 'endorse*',
        'القرار', 'قرار', 'الموافقة', 'موافقة', 'نوصي', 'التوصية', 'توصية', 'المطلوب', 'نطلب', 'اعتماد'],
      question: {
        en: 'What decision do you need from this board today — in one sentence?',
        ar: 'ما القرار الذي تحتاجه من هذا المجلس اليوم، في جملة واحدة؟',
      },
      defense: {
        en: 'Open and close with the same sentence: “We ask you to approve X, costing Y, to achieve Z by date D.”',
        ar: 'ابدأ واختم بالجملة نفسها: «نطلب منكم اعتماد كذا، بتكلفة كذا، لتحقيق كذا بحلول تاريخ كذا».',
      },
    },
    {
      id: 'roi',
      name: { en: 'Return & total cost', ar: 'العائد والتكلفة الكلية' },
      terms: ['roi', 'return on investment', 'payback', 'tco', 'total cost', 'cost*', 'budget', 'saving*', 'npv', 'irr', 'business case',
        'العائد', 'عائد', 'العائد على الاستثمار', 'فترة الاسترداد', 'التكلفة', 'تكلفة', 'الميزانية', 'الوفر', 'توفير', 'دراسة الجدوى'],
      question: {
        en: 'What is the net return and payback period — and why is this a better use of the budget than the next-best initiative?',
        ar: 'ما العائد الصافي وفترة الاسترداد؟ ولماذا هذا استخدام أفضل للميزانية من المبادرة البديلة التالية؟',
      },
      defense: {
        en: 'Compare total cost of ownership with the savings or revenue over 12–24 months, and give a conservative case alongside the expected one.',
        ar: 'قارن التكلفة الكلية للملكية بالوفر أو الإيراد خلال 12–24 شهراً، وقدّم سيناريو متحفظاً إلى جانب المتوقع.',
      },
    },
    {
      id: 'timeline',
      name: { en: 'Timeline & milestones', ar: 'الجدول الزمني والمعالم' },
      terms: ['timeline', 'roadmap', 'milestone*', 'phase*', 'quarter', 'q1', 'q2', 'q3', 'q4', 'schedule', 'go-live', 'rollout',
        'الجدول الزمني', 'خارطة الطريق', 'خريطة الطريق', 'مراحل', 'المرحلة', 'معالم', 'الربع', 'الإطلاق'],
      question: {
        en: 'What will we see in the first 60 days that proves this is on track?',
        ar: 'ما الذي سنراه خلال أول 60 يوماً ويثبت أن المشروع يسير كما خُطط له؟',
      },
      defense: {
        en: 'Give milestones at 30, 60 and 90 days, each with a measurable result the board can check.',
        ar: 'قدّم معالم عند 30 و60 و90 يوماً، لكلٍّ منها نتيجة قابلة للقياس يستطيع المجلس التحقق منها.',
      },
    },
    {
      id: 'owners',
      name: { en: 'Ownership & KPIs', ar: 'المسؤوليات ومؤشرات الأداء' },
      terms: ['owner*', 'accountab*', 'responsible', 'raci', 'kpi*', 'metric*', 'sponsor', 'project lead', 'team lead',
        'المسؤول', 'مسؤول', 'المسؤولية', 'مؤشرات الأداء', 'مؤشر', 'مؤشرات', 'الراعي'],
      question: {
        en: 'Who is personally accountable for delivering this, and which one KPI should the board watch?',
        ar: 'من المسؤول شخصياً عن تنفيذ هذا، وما المؤشر الواحد الذي يجب أن يراقبه المجلس؟',
      },
      defense: {
        en: 'Name the accountable owner per phase and one headline KPI with its current value and target.',
        ar: 'سمِّ المسؤول عن كل مرحلة، ومؤشراً رئيسياً واحداً بقيمته الحالية والمستهدفة.',
      },
    },
    {
      id: 'risk',
      name: { en: 'Risks & mitigation', ar: 'المخاطر وخطط التخفيف' },
      terms: RISK_TERMS,
      question: {
        en: 'What could make this fail, and at what point would you recommend stopping?',
        ar: 'ما الذي قد يُفشل هذا المشروع، وعند أي نقطة ستوصي بإيقافه؟',
      },
      defense: {
        en: 'Show the top three risks with owners and mitigations, and a clear stop/go criterion. Boards value an exit condition.',
        ar: 'اعرض أكبر ثلاثة مخاطر مع المسؤول وخطة التخفيف، ومعياراً واضحاً للاستمرار أو التوقف؛ المجالس تقدّر وجود شرط خروج.',
      },
    },
    {
      id: 'alternatives',
      name: { en: 'Alternatives considered', ar: 'البدائل المدروسة' },
      terms: ['alternative*', 'option*', 'do nothing', 'status quo', 'scenario*', 'trade-off*', 'tradeoff*',
        'البدائل', 'بدائل', 'الخيارات', 'خيارات', 'الوضع الحالي', 'عدم التنفيذ', 'السيناريوهات', 'سيناريو'],
      question: {
        en: 'What happens if we do nothing — and which alternatives did you reject?',
        ar: 'ماذا يحدث إن لم نفعل شيئاً؟ وما البدائل التي استبعدتها؟',
      },
      defense: {
        en: 'Show the do-nothing cost and one or two alternatives in a small comparison; explain the deciding criterion.',
        ar: 'اعرض تكلفة عدم التنفيذ وبديلاً أو اثنين في مقارنة صغيرة، ووضّح المعيار الحاسم.',
      },
    },
  ],
  client: [
    {
      id: 'scope',
      name: { en: 'Scope & deliverables', ar: 'النطاق والتسليمات' },
      terms: ['scope', 'deliverable*', 'in scope', 'out of scope', 'statement of work', 'requirements', 'specification*',
        'نطاق العمل', 'النطاق', 'التسليمات', 'المخرجات', 'المتطلبات', 'المواصفات', 'خارج النطاق'],
      question: {
        en: 'What exactly is included — and what is not? Where will we be surprised by extra charges?',
        ar: 'ما الذي يشمله العرض تحديداً، وما الذي لا يشمله؟ وأين سنُفاجأ برسوم إضافية؟',
      },
      defense: {
        en: 'List the deliverables and state explicitly what is out of scope and how change requests are priced.',
        ar: 'اسرد التسليمات واذكر صراحة ما هو خارج النطاق وكيف تُسعَّر طلبات التغيير.',
      },
    },
    {
      id: 'price',
      name: { en: 'Price & total cost', ar: 'السعر والتكلفة الكلية' },
      terms: ['price', 'pricing', 'cost*', 'fee*', 'licen*', 'payment terms', 'invoice*', 'quotation', 'quote',
        'السعر', 'الأسعار', 'التكلفة', 'الرسوم', 'الترخيص', 'شروط الدفع', 'عرض السعر', 'الدفعات'],
      question: {
        en: 'What will this really cost us over three years, including licences, support, training and internal effort?',
        ar: 'كم سيكلفنا هذا فعلياً خلال ثلاث سنوات، بما فيها التراخيص والدعم والتدريب والجهد الداخلي؟',
      },
      defense: {
        en: 'Give a three-year total with each component, and note which costs are fixed and which depend on usage.',
        ar: 'قدّم إجمالي ثلاث سنوات مع كل مكوّن، ووضّح أي التكاليف ثابت وأيها مرتبط بالاستخدام.',
      },
    },
    {
      id: 'delivery',
      name: { en: 'Implementation timeline', ar: 'الجدول الزمني للتنفيذ' },
      terms: ['timeline', 'schedule', 'go-live', 'implementation', 'onboarding', 'rollout', 'delivery date', 'milestone*', 'week*',
        'الجدول الزمني', 'التنفيذ', 'التشغيل', 'موعد التسليم', 'مراحل', 'الأسبوع', 'التدريب'],
      question: {
        en: 'When will we be live, what do you need from our side, and what happens if you are late?',
        ar: 'متى سنبدأ التشغيل الفعلي، وما المطلوب من جانبنا، وماذا يحدث إن تأخرتم؟',
      },
      defense: {
        en: 'Show the plan with dates, the client-side dependencies, and the remedy you offer for delays you cause.',
        ar: 'اعرض الخطة بالتواريخ، والاعتماديات المطلوبة من العميل، والتعويض الذي تقدمه عن التأخير الناتج عنكم.',
      },
    },
    {
      id: 'support',
      name: { en: 'Support, SLA & warranty', ar: 'الدعم والضمان ومستوى الخدمة' },
      terms: ['support', 'sla', 'service level', 'warranty', 'maintenance', 'response time', 'helpdesk', 'after-sales', 'uptime',
        'الدعم', 'دعم فني', 'الضمان', 'ضمان', 'الصيانة', 'زمن الاستجابة', 'اتفاقية مستوى الخدمة', 'خدمة ما بعد البيع'],
      question: {
        en: 'If something critical breaks after delivery, how fast do you respond, and what is contractually guaranteed?',
        ar: 'إن تعطّل شيء حرج بعد التسليم، ما سرعة استجابتكم، وما المضمون تعاقدياً؟',
      },
      defense: {
        en: 'State the warranty period, response and resolution times by severity, and how updates are delivered — without hidden costs.',
        ar: 'اذكر مدة الضمان، وزمن الاستجابة والحل حسب درجة الخطورة، وكيف تُقدَّم التحديثات دون تكاليف خفية.',
      },
    },
    {
      id: 'proof',
      name: { en: 'Proof & references', ar: 'الإثبات وسابقة الأعمال' },
      terms: ['case stud*', 'reference*', 'track record', 'pilot*', 'proven', 'testimonial*', 'clients', 'customers', 'portfolio', 'previous projects',
        'دراسة حالة', 'دراسات حالة', 'سابقة أعمال', 'سابقة الأعمال', 'عملاؤنا', 'عملائنا', 'مرجع', 'مراجع', 'تجربة', 'مشاريع سابقة', 'مشاريع مماثلة'],
      question: {
        en: 'Why should we choose you over our current, cheaper supplier? Show us a similar client where this worked.',
        ar: 'لماذا نختاركم بدلاً من المورّد الحالي الأرخص؟ أرونا عميلاً مشابهاً نجح معه هذا.',
      },
      defense: {
        en: 'Bring one comparable case with numbers (time, cost, reliability) and offer a small paid pilot to lower the client’s risk.',
        ar: 'قدّم حالة مماثلة واحدة بالأرقام (وقت، تكلفة، موثوقية) واعرض مرحلة تجريبية صغيرة لتقليل مخاطرة العميل.',
      },
    },
    {
      id: 'security',
      name: { en: 'Data security & compliance', ar: 'أمن البيانات والامتثال' },
      terms: ['security', 'secure', 'data protection', 'privacy', 'compliance', 'compliant', 'iso 27001', 'iso', 'gdpr', 'encryption', 'audit*', 'certified', 'certification*',
        'الأمن', 'أمن البيانات', 'حماية البيانات', 'الخصوصية', 'الامتثال', 'التشفير', 'شهادة', 'الاعتماد', 'التدقيق'],
      question: {
        en: 'Where will our data be stored, who can access it, and which certifications or audits back that up?',
        ar: 'أين ستُخزَّن بياناتنا، ومن يستطيع الوصول إليها، وما الشهادات أو عمليات التدقيق التي تثبت ذلك؟',
      },
      defense: {
        en: 'Answer the three questions directly (location, access, certification) and offer your security documentation for review.',
        ar: 'أجب عن الأسئلة الثلاثة مباشرة (المكان، الصلاحيات، الشهادات) واعرض تقديم وثائق الأمن للمراجعة.',
      },
    },
  ],
};

/* ----------------------------------------------------------------------------
 * Classic questions: asked by almost every panel of this kind.
 * -------------------------------------------------------------------------- */
const CLASSICS = {
  academic: [
    { id: 'c30s', question: { en: 'Summarise your thesis and its main finding in 30 seconds.', ar: 'لخّص رسالتك ونتيجتها الرئيسية في 30 ثانية.' },
      defense: { en: 'Problem → method → main result with one number → why it matters. Rehearse it until it fits in 30 seconds.', ar: 'المشكلة ← المنهجية ← النتيجة الرئيسية برقم واحد ← لماذا تهمّ. تدرّب عليها حتى تكفيها 30 ثانية.' } },
    { id: 'cagain', question: { en: 'If you started this work again today, what would you do differently?', ar: 'لو بدأت هذا العمل من جديد اليوم، ماذا ستفعل بشكل مختلف؟' },
      defense: { en: 'Pick one honest, specific improvement (data, design choice, scope) and show what you learned from it — it signals maturity, not weakness.', ar: 'اختر تحسيناً واحداً صادقاً ومحدداً (البيانات، قرار تصميمي، النطاق) وبيّن ما تعلّمته منه؛ فهذا يدل على النضج لا الضعف.' } },
    { id: 'capply', question: { en: 'Who can use your results in practice, and what would they need to do it?', ar: 'من يمكنه الاستفادة من نتائجك عملياً، وما الذي يحتاجه لذلك؟' },
      defense: { en: 'Name one realistic user group and the concrete step between your result and their use (tool, standard, dataset, prototype).', ar: 'سمِّ فئة مستخدمين واقعية والخطوة العملية بين نتيجتك واستخدامهم لها (أداة، معيار، قاعدة بيانات، نموذج أولي).' } },
  ],
  grant: [
    { id: 'cwhynow', question: { en: 'Why should this be funded now rather than in the next call?', ar: 'لماذا يجب تمويل هذا الآن بدلاً من الدورة القادمة؟' },
      defense: { en: 'Point to a time-bound reason: a policy deadline, a technology becoming ready, a partner window or a growing cost of delay.', ar: 'أشر إلى سبب مرتبط بالوقت: موعد تنظيمي، أو تقنية أصبحت جاهزة، أو فرصة شراكة، أو تكلفة متزايدة للتأخير.' } },
    { id: 'cafter', question: { en: 'What happens to the project after the funding period ends?', ar: 'ماذا يحدث للمشروع بعد انتهاء فترة التمويل؟' },
      defense: { en: 'Describe the owner, the follow-on funding or revenue, and the assets (data, prototypes, curricula) that remain in use.', ar: 'صِف الجهة المسؤولة، والتمويل اللاحق أو الإيرادات، والأصول التي تبقى قيد الاستخدام (بيانات، نماذج أولية، مناهج).' } },
    { id: 'cfit', question: { en: 'How does this proposal fit the priorities of this specific call?', ar: 'كيف ينسجم هذا المقترح مع أولويات هذه الدعوة تحديداً؟' },
      defense: { en: 'Quote the call’s own priority wording and map two or three of your objectives to it explicitly.', ar: 'استشهد بصياغة أولويات الدعوة نفسها واربط هدفين أو ثلاثة من أهدافك بها صراحة.' } },
  ],
  investor: [
    { id: 'cwhynow', question: { en: 'Why now? What changed that makes this possible or urgent today?', ar: 'لماذا الآن؟ ما الذي تغيّر وجعل هذا ممكناً أو ملحّاً اليوم؟' },
      defense: { en: 'Name the shift (technology cost, regulation, behaviour change) and when it happened.', ar: 'سمِّ التحوّل (تكلفة التقنية، تنظيم جديد، تغيّر السلوك) ومتى حدث.' } },
    { id: 'cexit', question: { en: 'How do investors get their money back — who would acquire you, or how do you reach an IPO?', ar: 'كيف يستعيد المستثمرون أموالهم؟ من قد يستحوذ عليكم، أو كيف تصلون إلى الطرح العام؟' },
      defense: { en: 'Name two or three realistic acquirer types and a comparable transaction; keep it short.', ar: 'سمِّ نوعين أو ثلاثة من المستحوذين المحتملين وصفقة مشابهة، وباختصار.' } },
    { id: 'cwrong', question: { en: 'What is the one assumption that, if wrong, kills this business?', ar: 'ما الافتراض الوحيد الذي إن ثبت خطؤه انتهى هذا المشروع؟' },
      defense: { en: 'Name it yourself and show how you are testing it cheaply and quickly.', ar: 'سمِّه بنفسك وبيّن كيف تختبره بسرعة وبتكلفة منخفضة.' } },
  ],
  executive: [
    { id: 'cnothing', question: { en: 'What happens if we do nothing for another year?', ar: 'ماذا يحدث إن لم نفعل شيئاً لعام آخر؟' },
      defense: { en: 'Quantify the cost of delay (lost revenue, risk exposure, rising cost) in one number.', ar: 'قدّر تكلفة التأخير (إيراد ضائع، تعرّض للمخاطر، تكلفة متزايدة) برقم واحد.' } },
    { id: 'cpeople', question: { en: 'What does this mean for our people and their workload?', ar: 'ماذا يعني هذا لموظفينا وأعباء عملهم؟' },
      defense: { en: 'Explain who is affected, the training or hiring needed, and how you will handle resistance to change.', ar: 'وضّح من سيتأثر، والتدريب أو التوظيف اللازم، وكيف ستتعامل مع مقاومة التغيير.' } },
    { id: 'csmall', question: { en: 'Can we start smaller and still learn what we need?', ar: 'هل يمكن أن نبدأ بنطاق أصغر ونتعلم مع ذلك ما نحتاج إليه؟' },
      defense: { en: 'Offer a phased option with a first-phase budget, a decision point and what it will prove.', ar: 'اعرض خياراً مرحلياً بميزانية للمرحلة الأولى ونقطة قرار وما ستثبته تلك المرحلة.' } },
  ],
  client: [
    { id: 'cyear2', question: { en: 'What will this cost us in year two and year three?', ar: 'كم سيكلفنا هذا في السنة الثانية والثالثة؟' },
      defense: { en: 'Separate one-time and recurring costs and state any price-increase terms upfront.', ar: 'افصل التكاليف لمرة واحدة عن المتكررة، واذكر أي شروط لزيادة الأسعار منذ البداية.' } },
    { id: 'cexit', question: { en: 'If we leave you later, can we take our data and keep working?', ar: 'إن قررنا الانتقال عنكم لاحقاً، هل نستطيع أخذ بياناتنا ومواصلة العمل؟' },
      defense: { en: 'Explain the export format, the hand-over process and any exit fees, plainly.', ar: 'وضّح صيغة تصدير البيانات وإجراءات التسليم وأي رسوم خروج، بوضوح.' } },
    { id: 'cteam', question: { en: 'Who exactly will work on our account, and what happens if they leave?', ar: 'من سيعمل على حسابنا تحديداً، وماذا يحدث إن غادر؟' },
      defense: { en: 'Name the roles (and people if possible), the back-up arrangement and how knowledge is documented.', ar: 'سمِّ الأدوار (والأشخاص إن أمكن)، وترتيبات البديل، وكيف تُوثَّق المعرفة.' } },
  ],
};

/* ----------------------------------------------------------------------------
 * Wording detectors
 * -------------------------------------------------------------------------- */
const DETECTORS = {
  superlative: {
    severity: 'high',
    terms: ['the best', 'best-in-class', 'best in class', 'best solution', 'best possible', 'world-class', 'world class',
      'uniquely positioned', 'unique solution', 'unique approach', 'truly unique', 'one-of-a-kind', 'one of a kind',
      'the only', 'only solution', 'revolutionary', 'revolutioni*', 'game-changer', 'game changer', 'game-changing', 'groundbreaking', 'ground-breaking',
      'unprecedented', 'unmatched', 'unrivaled', 'unrivalled', 'unbeatable', 'guaranteed', 'we guarantee', 'perfect solution', 'perfect fit', 'flawless',
      'no competitors', 'no competitor', 'no competition', 'zero risk', 'risk-free', 'risk free', 'no risk',
      '100% accurate', '100% accuracy', '100% secure', '100% reliable', '100% safe', '100% success',
      'first-ever', "world's first", 'first of its kind', 'industry-leading', 'market-leading', 'never fails', 'always works',
      'الأفضل', 'أفضل حل', 'الأول من نوعه', 'الأولى من نوعها', 'الأول في العالم', 'الأول عالميا', 'الوحيد', 'الوحيدة',
      'فريد من نوعه', 'فريدة من نوعها', 'ثوري', 'ثورة في', 'مضمون', 'مضمونة', 'نضمن', 'غير مسبوق', 'غير مسبوقة', 'لا مثيل له', 'لا مثيل لها',
      'بدون منافس', 'بلا منافس', 'لا يوجد منافس', 'لا منافس', 'مثالي', 'مثالية', 'دقة 100%', 'دقة مطلقة', 'بدون مخاطر', 'بلا مخاطر',
      'خال من المخاطر', 'خالية من المخاطر', 'صفر مخاطر', 'الأقوى', 'لا يخطئ', 'لا يفشل', 'لا تفشل', 'عالمي المستوى', 'الحل الأمثل', 'يتفوق على الجميع'],
    category: { en: 'Strong claim needs proof', ar: 'ادعاء قوي يحتاج إثباتاً' },
    question: {
      en: 'On {ref} you say “{term}”. What independent evidence supports that claim — and against whom were you compared?',
      ar: 'في {ref} تقول «{term}». ما الدليل المستقل الذي يدعم هذا الادعاء، ومع من قورنت؟',
    },
    defense: {
      en: 'Replace the absolute word with a measured statement: the metric, the conditions and the source (“28% lower cost than the two leading alternatives in our 2025 test”). If you cannot measure it, soften it before the meeting.',
      ar: 'استبدل الكلمة المطلقة بعبارة مقيسة: المقياس، والظروف، والمصدر («تكلفة أقل بـ 28% من البديلين الرئيسيين في اختبارنا لعام 2025»). وإن لم تستطع قياسها فخفّفها قبل الاجتماع.',
    },
  },
  intensifier: {
    severity: 'high',
    terms: ['significantly', 'dramatically', 'drastically', 'massively', 'hugely', 'substantially', 'considerably', 'greatly', 'vastly', 'tremendously', 'exponentially',
      'huge improvement', 'major improvement', 'much faster', 'much better', 'much cheaper', 'far better', 'a lot',
      'بشكل كبير', 'بشكل ملحوظ', 'بشكل هائل', 'بشكل جذري', 'بشكل ملموس', 'تحسن كبير', 'تحسن هائل', 'تحسن ملحوظ', 'تحسين كبير', 'زيادة كبيرة', 'انخفاض كبير', 'بنسبة كبيرة', 'أضعاف مضاعفة'],
    category: { en: 'Vague magnitude', ar: 'حجم غير محدد' },
    question: {
      en: 'On {ref} you say “{term}”. By how much exactly, compared with what, and measured how?',
      ar: 'في {ref} تقول «{term}». بكم تحديداً، ومقارنة بماذا، وكيف قِيس ذلك؟',
    },
    defense: {
      en: 'Give the number, the baseline and the measurement in one sentence. A vague intensifier invites the panel to assume the effect is small.',
      ar: 'اذكر الرقم وخط الأساس وطريقة القياس في جملة واحدة؛ فالعبارة المبهمة تدفع اللجنة إلى افتراض أن الأثر صغير.',
    },
  },
  comparative: {
    severity: 'medium',
    terms: ['faster', 'cheaper', 'better', 'more efficient', 'more accurate', 'more reliable', 'more secure', 'more affordable', 'more effective', 'more robust',
      'lower cost', 'higher accuracy', 'higher efficiency', 'improved',
      'أسرع', 'أرخص', 'أكثر كفاءة', 'أكثر دقة', 'أكثر موثوقية', 'أكثر أمانا', 'أقل تكلفة', 'أعلى دقة', 'أعلى كفاءة', 'أداء أفضل', 'أفضل أداء'],
    baselineMarkers: ['than', 'compared', 'comparison', 'vs', 'vs.', 'versus', 'relative to', 'baseline', 'benchmark', 'over the',
      'مقارنة', 'بالمقارنة', 'مقابل', 'قياسا', 'من', 'عن'],
    category: { en: 'Comparison without a baseline', ar: 'مقارنة بلا أساس' },
    question: {
      en: '“{term}” than what? On {ref} the comparison point is not stated.',
      ar: '«{term}» مقارنة بماذا؟ في {ref} لا تظهر نقطة المقارنة.',
    },
    defense: {
      en: 'Name the baseline (current process, leading alternative, previous version) and the measured difference with its unit.',
      ar: 'سمِّ نقطة المقارنة (الطريقة الحالية، البديل الرئيسي، الإصدار السابق) والفرق المقيس بوحدته.',
    },
  },
  evidence: {
    severity: 'high',
    terms: ['studies show', 'studies have shown', 'research shows', 'research has shown', 'research suggests', 'evidence shows', 'evidence suggests',
      'it is well known', 'it is widely known', 'it is widely accepted', 'experts agree', 'experts say', 'everyone knows', 'scientifically proven', 'clinically proven', 'literature shows',
      'تشير الدراسات', 'أثبتت الدراسات', 'أظهرت الدراسات', 'تؤكد الدراسات', 'أثبتت الأبحاث', 'تشير الأبحاث', 'أظهرت الأبحاث',
      'من المعروف', 'من المعلوم', 'يتفق الخبراء', 'يرى الخبراء', 'ثبت علميا', 'مثبت علميا', 'أثبت العلم'],
    category: { en: 'Evidence without a citation', ar: 'إحالة إلى أدلة بلا مرجع' },
    question: {
      en: 'On {ref}: “{term}” — which studies exactly? Can you name the source and its year?',
      ar: 'في {ref}: «{term}» — أي دراسات تحديداً؟ هل يمكنك تسمية المصدر وسنته؟',
    },
    defense: {
      en: 'Add the reference on the slide (author, year) or keep it ready on a backup slide. Prefer one strong recent source over “studies show”.',
      ar: 'أضف المرجع على الشريحة (المؤلف، السنة) أو جهّزه في شريحة احتياطية؛ مصدر واحد قوي وحديث أفضل من «تشير الدراسات».',
    },
  },
  assumption: {
    severity: 'high',
    terms: ['we assume', 'assuming', 'assumption', 'we expect', 'expected to', 'is expected', 'are expected', 'projected', 'we forecast', 'forecasted', 'forecast to', 'we anticipate', 'anticipated',
      'we estimate', 'estimated', 'will reach', 'will grow', 'will double', 'will triple',
      'نفترض', 'بافتراض', 'افتراض', 'على افتراض', 'نتوقع', 'من المتوقع', 'نقدر', 'يقدر', 'تقديرنا',
      'سيصل', 'ستصل', 'سنحقق', 'سيحقق', 'سننمو', 'سيتضاعف'],
    category: { en: 'Key assumption', ar: 'افتراض جوهري' },
    question: {
      en: 'Your argument on {ref} rests on an assumption (“{term}”). What is it based on, and what happens if it turns out wrong?',
      ar: 'يقوم طرحك في {ref} على افتراض («{term}»). على ماذا يستند، وماذا يحدث إن ثبت خطؤه؟',
    },
    defense: {
      en: 'Give the source of the assumption (historical data, industry benchmark, pilot) and show a conservative case: the conclusion should still hold if the key figure is 20–30% worse.',
      ar: 'اذكر مصدر الافتراض (بيانات تاريخية، معيار قطاعي، تجربة) وأظهر سيناريو متحفظاً: يجب أن يصمد الاستنتاج حتى لو كان الرقم الرئيسي أسوأ بنسبة 20–30%.',
    },
  },
  timeline: {
    severity: 'medium',
    terms: ['soon', 'very soon', 'in the near future', 'near future', 'shortly', 'asap', 'as soon as possible', 'in due course', 'at a later stage', 'later phase', 'eventually',
      'coming months', 'in the coming years',
      'قريبا', 'في المستقبل القريب', 'لاحقا', 'في أقرب وقت', 'في مرحلة لاحقة', 'خلال الفترة القادمة', 'في الأشهر القادمة', 'في السنوات القادمة', 'مستقبلا'],
    category: { en: 'Vague timing', ar: 'توقيت غير محدد' },
    question: {
      en: 'On {ref} you say “{term}”. When exactly — which date or milestone, and who owns it?',
      ar: 'في {ref} تقول «{term}». متى تحديداً؟ ما التاريخ أو المعلم، ومن المسؤول عنه؟',
    },
    defense: {
      en: 'Replace the vague phrase with a month or quarter and the milestone that marks it; if it depends on something, name the dependency.',
      ar: 'استبدل العبارة المبهمة بشهر أو ربع سنة والمعلم الذي يحدده؛ وإن كان مرتبطاً بشيء آخر فسمِّ هذه الاعتمادية.',
    },
  },
  hedge: {
    severity: 'medium',
    terms: ['we hope', 'hopefully', 'might', 'perhaps', 'probably', 'we believe', 'we think', 'we feel', 'it seems', 'seems to', 'appears to', 'could potentially',
      'نأمل', 'نعتقد', 'ربما', 'قد يكون', 'من المحتمل', 'يبدو أن', 'نظن', 'لعل', 'من الممكن أن'],
    category: { en: 'Hedged statement', ar: 'عبارة متردّدة' },
    question: {
      en: 'On {ref} you say “{term}”. Is that a result or a belief? What would make you certain?',
      ar: 'في {ref} تقول «{term}». هل هذه نتيجة أم قناعة؟ وما الذي يجعلك متأكداً؟',
    },
    defense: {
      en: 'Either back the statement with your evidence and state it confidently, or present it openly as a hypothesis with the test that will confirm it.',
      ar: 'إما أن تدعم العبارة بدليلك وتقولها بثقة، أو تقدّمها صراحة كفرضية مع الاختبار الذي سيؤكدها.',
    },
  },
};

const DENSE = {
  severity: 'medium',
  wordLimit: 90,
  category: { en: 'Text-heavy slide', ar: 'شريحة مزدحمة بالنص' },
  question: {
    en: '{ref} has about {count} words. Can you give us its message in one sentence?',
    ar: 'في {ref} نحو {count} كلمة. هل يمكنك أن تعطينا رسالتها في جملة واحدة؟',
  },
  defense: {
    en: 'Prepare the one-sentence takeaway and say it first; move details to speaker notes or a backup slide.',
    ar: 'جهّز رسالة الشريحة في جملة واحدة وقلها أولاً، وانقل التفاصيل إلى ملاحظات المتحدث أو شريحة احتياطية.',
  },
};

const METRIC = {
  severity: 'medium',
  category: { en: 'Key figure to defend', ar: 'رقم رئيسي يحتاج دفاعاً' },
  question: {
    en: 'How exactly did you arrive at {value} on {ref}? What is the source, and how much does it change if your main assumption moves by ±20%?',
    ar: 'كيف وصلت تحديداً إلى {value} في {ref}؟ ما المصدر، وكم يتغيّر الرقم لو تغيّر افتراضك الرئيسي بنسبة ±20%؟',
  },
  defense: {
    en: 'Show the calculation or source for {value} in two sentences, and have a conservative case ready that still supports your conclusion.',
    ar: 'اعرض طريقة حساب {value} أو مصدره في جملتين، وجهّز سيناريو متحفظاً يبقى فيه استنتاجك صحيحاً.',
  },
};

const INCONSISTENCY = {
  severity: 'high',
  category: { en: 'Figures that may not match', ar: 'أرقام قد لا تتطابق' },
  question: {
    en: '“{label}” appears as {a} on {refA} but as {b} on {refB}. Which one is right?',
    ar: '«{label}» يظهر بقيمة {a} في {refA} وبقيمة {b} في {refB}. أيّهما الصحيح؟',
  },
  defense: {
    en: 'Check both figures before the meeting. If they measure different things (year, scope, scenario), label them clearly on the slides so the difference is obvious.',
    ar: 'تحقق من الرقمين قبل الاجتماع. وإن كانا يقيسان أشياء مختلفة (سنة، نطاق، سيناريو) فوضّح ذلك على الشرائح حتى يكون الفرق جلياً.',
  },
};

const MISSING = {
  category: { en: 'Missing: {pillar}', ar: 'ركن مفقود: {pillar}' },
  why: {
    en: 'HujjaDesk found no clear treatment of “{pillar}” anywhere in the document.',
    ar: 'لم يعثر حُجّة دِسك على تناول واضح لـ «{pillar}» في أي جزء من المستند.',
  },
};

const CLASSIC_CATEGORY = { en: 'Classic panel question', ar: 'سؤال معتاد من اللجنة' };

const REF_LABELS = {
  slide: { en: 'slide {n}', ar: 'الشريحة {n}' },
  page: { en: 'page {n}', ar: 'الصفحة {n}' },
  section: { en: 'section {n}', ar: 'القسم {n}' },
  paragraph: { en: 'paragraph {n}', ar: 'الفقرة {n}' },
  notes: { en: ' (speaker notes)', ar: ' (ملاحظات المتحدث)' },
  whole: { en: 'the whole document', ar: 'المستند بأكمله' },
  and: { en: ' and ', ar: ' و' },
};

const CITATION_MARKERS = [
  /\[\s*\d{1,3}(?:\s*[,–\-]\s*\d{1,3})*\s*\]/u,
  /\((?:[^()]{1,60}?)\b(?:19|20)\d{2}[a-z]?\)/u,
  /(?<![\p{L}])et al\.?/u,
  /(?<![\p{L}])doi[:\s]/u,
  /(?<![\p{L}])(?:source|sources|reference|references|ref\.)\s*:/u,
  /(?<![\p{L}])(?:المصدر|المصادر|المرجع|المراجع|مرجع)\s*[:：]/u,
  /(?<![\p{L}])و?اخرون/u,
];

module.exports = {
  PERSONAS, PERSONA_ORDER, PILLARS, CLASSICS, DETECTORS, DENSE, METRIC, INCONSISTENCY, MISSING,
  CLASSIC_CATEGORY, REF_LABELS, CITATION_MARKERS,
};

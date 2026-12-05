// HujjaDesk UI strings — English and Arabic.
const en = {
  'app.name': 'HujjaDesk',
  'app.tag': 'Pitch & defense rehearsal',
  'nav.new': 'New review', 'nav.review': 'Current review', 'nav.rehearse': 'Rehearse', 'nav.history': 'History',
  'nav.settings': 'Settings', 'nav.help': 'Help', 'nav.offline': 'Offline · on this PC',

  'home.title': 'Prepare for the hard questions',
  'home.lead': 'Drop your deck, thesis or proposal. HujjaDesk reads it the way a demanding panel would and shows you the questions to prepare, each linked to the slide or page that triggers it.',
  'drop.title': 'Drop a file here', 'drop.or': 'or', 'drop.choose': 'Choose file…',
  'drop.formats': 'Presentations (.pptx, .odp) · Documents (.docx, .odt) · PDF · Text (.txt, .md)',
  'drop.privacy': 'Read on this computer only. Nothing is uploaded.',
  'drop.change': 'Choose another', 'drop.ready': 'Ready to review', 'drop.sample': 'No file at hand? Try a sample thesis deck',
  'home.panel': 'Who will you face?',
  'opt.qlang': 'Questions in', 'opt.auto': 'Match the document', 'opt.en': 'English', 'opt.ar': 'Arabic',
  'opt.count': 'Number of questions', 'opt.notes': 'Include speaker notes', 'opt.notes.help': 'What you plan to say counts too.',
  'home.start': 'Start the cross-examination', 'home.needFile': 'Choose a file to begin.',
  'home.recent': 'Recent reviews', 'home.all': 'See all',

  'prog.title': 'Preparing your cross-examination', 'prog.read': 'Reading the file', 'prog.extract': 'Extracting slides, pages and sections',
  'prog.review': 'Reviewing as: {panel}', 'prog.cancel': 'Cancel', 'prog.note': 'Everything runs on this computer.',

  'err.title': 'Couldn’t review this file',
  'err.storage': 'Couldn’t complete the change. Check available space and access to the data folder in Settings, then try again.',
  'err.unsupported': 'HujjaDesk can’t read this type of file. Use .pptx, .docx, .pdf, .odp, .odt, .txt or .md.',
  'err.legacy_format': 'This is an older file format (.{ext}). Open it and save it as .pptx or .docx, then try again.',
  'err.encrypted': 'This file is password-protected. Save a copy without the password and try again.',
  'err.corrupt': 'This file looks damaged or isn’t a valid document. Try opening it and saving it again.',
  'err.too_large': 'This file is too large to review safely. Try a copy without embedded videos, or split it into parts.',
  'err.empty': 'This file is empty.',
  'err.no_text': 'No readable text was found. If this is a scanned PDF it has no text layer, and HujjaDesk doesn’t read images.',
  'err.not_found': 'The file can’t be found. It may have been moved, renamed or deleted.',
  'err.timeout': 'Reading this file took too long and was stopped. Try a smaller or simpler copy.',
  'err.crashed': 'The document reader stopped unexpectedly. The file may be too complex. Your other work is safe.',
  'err.wrong_type': 'The file’s extension doesn’t match its content (for example, a document saved with a presentation extension). Rename it with the right extension.',
  'err.internal': 'Something unexpected went wrong. Please try again. If it keeps happening, copy the diagnostic info in Settings and contact support.',
  'err.forbidden': 'That action isn’t allowed.',
  'err.locate': 'Locate the file…',

  'rev.panel': 'Panel', 'rev.switch': 'Switch panel', 'rev.recheck': 'Re-check file',
  'rev.recheck.tip': 'Read the latest version of the file again. Your notes and statuses are kept.',
  'rev.rehearse': 'Rehearse', 'rev.export': 'Export', 'exp.pdf': 'Defense kit (PDF)', 'exp.html': 'Defense kit (web page)',
  'exp.done': 'Defense kit exported', 'exp.show': 'Show in folder',
  'rev.lang': 'Questions in {lang}', 'rev.sections': '{n} sections', 'rev.slides': '{n} slides', 'rev.pages': '{n} pages',
  'rev.truncated': 'This document is very long; HujjaDesk reviewed the first part only.',
  'rev.readiness': 'Readiness estimate', 'rev.readiness.of': 'of 100',
  'rev.readiness.help': 'Based on missing pillars and wording a reviewer would challenge. It does not judge whether your facts are right.',
  'bd.missing': '{n} of {of} pillars missing', 'bd.high': '{n} high-priority findings', 'bd.medium': '{n} medium findings', 'bd.pts': '−{p}',
  'rev.questions': 'Questions', 'rev.progress': '{ready} of {total} ready',
  'rev.legend.ready': 'Ready', 'rev.legend.needs': 'Needs work', 'rev.legend.new': 'Not started',
  'sev.critical': 'Critical', 'sev.high': 'High', 'sev.medium': 'Medium', 'sev.standard': 'Classic', 'sev.custom': 'Yours',
  'tab.questions': 'Questions', 'tab.coverage': 'Coverage', 'tab.figures': 'Figures', 'tab.document': 'Document',
  'f.all': 'All', 'f.open': 'Not ready', 'f.critical': 'Critical', 'f.high': 'High', 'f.medium': 'Medium', 'f.standard': 'Classic', 'f.custom': 'Yours', 'f.dismissed': 'Dismissed',
  'q.search': 'Search questions', 'q.add': 'Add your own question', 'q.none': 'No questions match.',
  'q.why': 'Why the panel will ask', 'q.fw': 'Answer framework', 'q.answer': 'Your answer',
  'q.answer.ph': 'Draft your answer in two or three sentences. Lead with the point, then the evidence.',
  'q.saved': 'Saved', 'q.also': 'Also on', 'q.whole': 'Whole document',
  'st.new': 'Not started', 'st.needs-work': 'Needs work', 'st.ready': 'Ready', 'st.dismissed': 'Dismissed',
  'q.dismiss': 'Not applicable', 'q.restore': 'Restore', 'q.copy': 'Copy question', 'q.copied': 'Question copied', 'q.delete': 'Delete question',
  'q.dismissedNote': 'Dismissed: not counted in your progress or the readiness estimate shown in exports.',
  'q.practiced': 'Practiced {n}×',
  'q.rehearseThis': 'Rehearse from here',
  'add.title': 'Add your own question', 'add.q': 'Question', 'add.q.ph': 'e.g. Why did you choose this sample size?',
  'add.cat': 'Topic (optional)', 'add.cat.ph': 'e.g. Method', 'add.fw': 'How you plan to answer (optional)', 'add.save': 'Add question',
  'del.q': 'Delete this question and your notes for it?',
  'cov.intro': 'What reviewers in “{panel}” expect to find, and where HujjaDesk found it.',
  'cov.found': 'Found', 'cov.missing': 'Not found', 'cov.goto': 'See the question',
  'fig.intro': 'Every figure in your document. Panels often ask where a number comes from, so make sure each one has a source and the same value everywhere.',
  'fig.col.figure': 'Figure', 'fig.col.kind': 'Type', 'fig.col.where': 'Where', 'fig.col.context': 'Context', 'fig.col.source': 'Source cited',
  'fig.kind.percent': 'Percentage', 'fig.kind.currency': 'Money', 'fig.kind.multiplier': 'Multiplier', 'fig.kind.count': 'Count',
  'fig.none': 'No figures found in this document.', 'fig.incons': '{n} figure label(s) appear with different values. See the questions marked “Figures that may not match”.',
  'yes': 'Yes', 'no': 'No',
  'doc.intro': 'The text HujjaDesk read, in order. Use it to check that nothing important was missed.',
  'doc.notes': 'Speaker notes', 'doc.hidden': 'Hidden slide', 'doc.untitled': '(no title)',
  'recheck.done': 'Re-checked: {resolved} resolved, {added} new. Readiness {before} → {after}.',
  'switch.title': 'Review with another panel', 'switch.body': 'HujjaDesk will create a new review of the same document for the panel you choose. This review stays in your history.', 'switch.go': 'Create review',

  'reh.title': 'Rehearsal', 'reh.of': 'Question {i} of {n}', 'reh.filter': 'Questions',
  'reh.f.all': 'All questions', 'reh.f.open': 'Not ready yet', 'reh.f.top': 'Critical and high only',
  'reh.shuffle': 'Shuffle', 'reh.time': 'Answer time', 'reh.start': 'Start', 'reh.pause': 'Pause', 'reh.resume': 'Resume', 'reh.reset': 'Reset',
  'reh.reveal': 'Show answer framework', 'reh.hide': 'Hide answer framework', 'reh.needs': 'Needs work', 'reh.ready': 'Ready',
  'reh.next': 'Next', 'reh.prev': 'Previous', 'reh.timeUp': 'Time’s up. Close your answer in one sentence.',
  'reh.read': 'Read aloud', 'reh.stop': 'Stop', 'reh.remaining': 'remaining', 'reh.over': 'over time',
  'reh.done.title': 'Round complete', 'reh.done.body': 'You went through {n} questions: {ready} ready, {needs} need work.',
  'reh.again': 'Practice the ones that need work', 'reh.back': 'Back to the review', 'reh.empty': 'No questions match this filter.',
  'reh.noSession': 'Open or start a review first, then rehearse its questions here.',
  'reh.keys': 'Space start/pause · R framework · 1 needs work · 2 ready · arrows move',
  'reh.yourNotes': 'Your notes',

  'hist.title': 'History', 'hist.lead': 'Your past reviews. They are stored only on this computer.',
  'hist.search': 'Search by file name', 'hist.empty': 'No reviews yet. Your first review will appear here.',
  'hist.off': 'History is off: reviews are kept only until you close HujjaDesk. You can change this in Settings.',
  'hist.open': 'Open', 'hist.delete': 'Delete', 'hist.confirm': 'Delete this review and all its notes? This can’t be undone.',
  'hist.deleted': 'Review deleted', 'hist.ready': '{ready}/{total} ready',

  'set.title': 'Settings', 'set.appearance': 'Appearance', 'set.theme': 'Theme', 'set.theme.d': 'Light, dark, or follow Windows.',
  'theme.system': 'Windows default', 'theme.light': 'Light', 'theme.dark': 'Dark',
  'set.lang': 'App language', 'set.lang.d': 'The language of menus and buttons.', 'lang.system': 'Windows default',
  'set.defaults': 'Review defaults', 'set.panel': 'Default panel', 'set.qlang': 'Questions in', 'set.count': 'Number of questions', 'set.notes': 'Include speaker notes',
  'set.rehearsal': 'Rehearsal', 'set.timer': 'Answer time', 'set.sound': 'Sound when time is up',
  'set.privacy': 'Privacy and data', 'set.history': 'Keep review history',
  'set.history.d': 'Reviews, the text read from your files and your notes are saved in your Windows user profile so you can return to them. Turn off to keep nothing after HujjaDesk closes.',
  'set.deleteAll': 'Delete all reviews', 'set.deleteAll.d': 'Removes every saved review and note from this computer.',
  'set.deleteAll.confirm': 'Delete all reviews and notes from this computer? This can’t be undone.', 'set.deleted': 'All reviews deleted',
  'set.location': 'Stored in', 'set.diag': 'Diagnostics', 'set.logs': 'Open log folder', 'set.copyDiag': 'Copy diagnostic info',
  'set.diag.d': 'The log records app events and errors, never the content or names of your documents.', 'set.diag.copied': 'Diagnostic info copied',
  'set.about': 'About', 'about.version': 'Version {v}', 'about.by': 'by Jotech', 'about.privacy': 'Privacy policy', 'about.website': 'Website', 'about.support': 'Contact support',
  'about.offline': 'HujjaDesk works fully offline. It makes no network connections and has no account.',
  'about.notices': 'Third-party notices', 'about.notices.body': 'HujjaDesk includes: Electron (MIT), pdf.js (Apache-2.0), yauzl (MIT), saxes (ISC), IBM Plex Sans Arabic font (SIL Open Font License 1.1).',
  'set.saved': 'Saved',

  'help.title': 'How HujjaDesk works', 'help.lead': 'A rehearsal partner that thinks like your toughest reviewer, and works entirely on this computer.',
  'help.s1.t': 'Drop your file', 'help.s1.d': 'Slides, a thesis, a proposal or a report. HujjaDesk reads the text of every slide, page or section, including tables, chart titles and speaker notes.',
  'help.s2.t': 'Choose the panel', 'help.s2.d': 'Each panel expects different things. A thesis committee looks for limitations and validation; investors look for the market, traction and the ask.',
  'help.s3.t': 'Prepare and rehearse', 'help.s3.d': 'Work through the questions, draft your answers, then rehearse against the clock until every question is marked Ready.',
  'help.rules.t': 'What HujjaDesk looks for',
  'help.rules': [
    'Pillars the panel expects but can’t find in your document (for example limitations, budget justification or the decision you need).',
    'Absolute claims such as “the best” or “guaranteed”, and vague magnitudes such as “significantly”.',
    'Comparisons without a baseline, evidence without a citation, assumptions and forecasts, vague timing and hedged statements.',
    'Every figure, with a check for the same label appearing with different values on different slides or pages.',
    'Text-heavy slides, and the classic questions this kind of panel almost always asks.',
  ],
  'help.panels.t': 'What each panel checks',
  'help.limits.t': 'Good to know',
  'help.limits': [
    'HujjaDesk uses transparent rules, not an online AI. It flags wording and structure; it can’t tell whether a fact or number is correct.',
    'Some flags won’t apply to your situation. Mark them “Not applicable”; they leave your progress.',
    'Text inside pictures, scanned pages and chart data values is not read. Scanned PDFs need text recognition first.',
    'Password-protected files must be saved without the password first. Older .ppt and .doc files must be saved as .pptx or .docx.',
  ],
  'help.keys.t': 'Keyboard shortcuts',
  'help.keys': [
    ['Ctrl+O', 'Choose a file'], ['Ctrl+N', 'New review'], ['Ctrl+E', 'Export the defense kit (PDF)'], ['Ctrl+F', 'Search questions'],
    ['Ctrl+R', 'Rehearse'], ['Ctrl+,', 'Settings'], ['F1', 'Help'], ['Esc', 'Close a dialog'],
    ['Space', 'Rehearsal: start or pause the timer'], ['R', 'Rehearsal: show or hide the answer framework'], ['1 / 2', 'Rehearsal: needs work / ready'],
  ],

  'ob.1.t': 'Face the panel before the panel',
  'ob.1.d': 'HujjaDesk reads your deck, thesis or proposal the way a demanding reviewer would, and lists the questions you are likely to get, each linked to the slide or page behind it, with a framework for your answer.',
  'ob.2.t': 'Your document never leaves this PC',
  'ob.2.d': 'Everything happens on this computer. There is no account, no cloud and no internet connection. You decide whether reviews are kept.',
  'ob.3.t': 'Three steps',
  'ob.3.d': 'Drop a file. Choose who you will face. Work through the questions, write your answers and rehearse against the clock.',
  'ob.next': 'Next', 'ob.skip': 'Skip', 'ob.start': 'Get started',

  'c.cancel': 'Cancel', 'c.close': 'Close', 'c.ok': 'OK', 'c.delete': 'Delete', 'c.save': 'Save', 'c.open': 'Open', 'c.more': 'More',
  'time.now': 'just now',
};

const ar = {
  'app.name': 'حُجّة دِسك',
  'app.tag': 'التحضير للعروض والمناقشات',
  'nav.new': 'مراجعة جديدة', 'nav.review': 'المراجعة الحالية', 'nav.rehearse': 'التدريب', 'nav.history': 'السجل',
  'nav.settings': 'الإعدادات', 'nav.help': 'المساعدة', 'nav.offline': 'دون اتصال · على هذا الحاسوب',

  'home.title': 'استعد للأسئلة الصعبة',
  'home.lead': 'أفلت عرضك أو رسالتك أو مقترحك، وسيقرؤه حُجّة دِسك كما تقرؤه لجنة صارمة، ويُريك الأسئلة التي عليك التحضير لها، وكل سؤال مرتبط بالشريحة أو الصفحة التي أثارته.',
  'drop.title': 'أفلت الملف هنا', 'drop.or': 'أو', 'drop.choose': 'اختر ملفاً…',
  'drop.formats': 'العروض (‎.pptx، ‎.odp) · المستندات (‎.docx، ‎.odt) · PDF · النصوص (‎.txt، ‎.md)',
  'drop.privacy': 'يُقرأ على هذا الحاسوب فقط، ولا يُرفع أي شيء.',
  'drop.change': 'اختر ملفاً آخر', 'drop.ready': 'جاهز للمراجعة', 'drop.sample': 'لا يوجد ملف لديك؟ جرّب عرض رسالة نموذجياً',
  'home.panel': 'أمام من ستقف؟',
  'opt.qlang': 'لغة الأسئلة', 'opt.auto': 'لغة المستند', 'opt.en': 'الإنجليزية', 'opt.ar': 'العربية',
  'opt.count': 'عدد الأسئلة', 'opt.notes': 'تضمين ملاحظات المتحدث', 'opt.notes.help': 'ما تنوي قوله يُحسب أيضاً.',
  'home.start': 'ابدأ الاستجواب', 'home.needFile': 'اختر ملفاً للبدء.',
  'home.recent': 'المراجعات الأخيرة', 'home.all': 'عرض الكل',

  'prog.title': 'نُحضّر أسئلة اللجنة', 'prog.read': 'قراءة الملف', 'prog.extract': 'استخراج الشرائح والصفحات والأقسام',
  'prog.review': 'المراجعة بعين: {panel}', 'prog.cancel': 'إلغاء', 'prog.note': 'كل شيء يجري على هذا الحاسوب.',

  'err.title': 'تعذّرت مراجعة هذا الملف',
  'err.storage': 'تعذّر إتمام التغيير. تحقّق من المساحة المتاحة وصلاحية الوصول إلى مجلد البيانات في الإعدادات، ثم حاول مجدداً.',
  'err.unsupported': 'لا يستطيع حُجّة دِسك قراءة هذا النوع من الملفات. استخدم ‎.pptx أو ‎.docx أو ‎.pdf أو ‎.odp أو ‎.odt أو ‎.txt أو ‎.md.',
  'err.legacy_format': 'هذا تنسيق ملف قديم (‎.{ext}). افتحه واحفظه بصيغة ‎.pptx أو ‎.docx ثم حاول مجدداً.',
  'err.encrypted': 'هذا الملف محمي بكلمة مرور. احفظ نسخة دون كلمة المرور ثم حاول مجدداً.',
  'err.corrupt': 'يبدو أن هذا الملف تالف أو ليس مستنداً صالحاً. جرّب فتحه وحفظه من جديد.',
  'err.too_large': 'هذا الملف أكبر من أن يُراجَع بأمان. جرّب نسخة دون مقاطع فيديو مضمّنة أو قسّمه إلى أجزاء.',
  'err.empty': 'هذا الملف فارغ.',
  'err.no_text': 'لم يُعثر على نص قابل للقراءة. إن كان ملف PDF ممسوحاً ضوئياً فهو بلا طبقة نصية، وحُجّة دِسك لا يقرأ الصور.',
  'err.not_found': 'تعذّر العثور على الملف. ربما نُقل أو أُعيدت تسميته أو حُذف.',
  'err.timeout': 'استغرقت قراءة هذا الملف وقتاً طويلاً فأُوقفت. جرّب نسخة أصغر أو أبسط.',
  'err.crashed': 'توقف قارئ المستندات بشكل غير متوقع، وربما كان الملف معقداً جداً. عملك الآخر سليم.',
  'err.wrong_type': 'امتداد الملف لا يطابق محتواه (مثلاً مستند محفوظ بامتداد عرض تقديمي). أعد تسميته بالامتداد الصحيح.',
  'err.internal': 'حدث خطأ غير متوقع. حاول مجدداً، وإن تكرر فانسخ معلومات التشخيص من الإعدادات وتواصل مع الدعم.',
  'err.forbidden': 'هذا الإجراء غير مسموح.',
  'err.locate': 'حدّد مكان الملف…',

  'rev.panel': 'اللجنة', 'rev.switch': 'تغيير اللجنة', 'rev.recheck': 'إعادة فحص الملف',
  'rev.recheck.tip': 'اقرأ أحدث نسخة من الملف مرة أخرى، مع الاحتفاظ بملاحظاتك وحالات الأسئلة.',
  'rev.rehearse': 'تدرّب', 'rev.export': 'تصدير', 'exp.pdf': 'دليل المناقشة (PDF)', 'exp.html': 'دليل المناقشة (صفحة ويب)',
  'exp.done': 'صُدّر دليل المناقشة', 'exp.show': 'إظهار في المجلد',
  'rev.lang': 'الأسئلة بـ{lang}', 'rev.sections': '{n} أقسام', 'rev.slides': '{n} شريحة', 'rev.pages': '{n} صفحة',
  'rev.truncated': 'هذا المستند طويل جداً؛ راجع حُجّة دِسك الجزء الأول منه فقط.',
  'rev.readiness': 'تقدير الجاهزية', 'rev.readiness.of': 'من 100',
  'rev.readiness.help': 'يعتمد على الأركان المفقودة والعبارات التي سيعترض عليها المراجع، ولا يحكم على صحة حقائقك.',
  'bd.missing': '{n} من {of} أركان مفقودة', 'bd.high': '{n} ملاحظات عالية الأولوية', 'bd.medium': '{n} ملاحظات متوسطة', 'bd.pts': '−{p}',
  'rev.questions': 'الأسئلة', 'rev.progress': '{ready} من {total} جاهز',
  'rev.legend.ready': 'جاهز', 'rev.legend.needs': 'يحتاج عملاً', 'rev.legend.new': 'لم يبدأ',
  'sev.critical': 'حرج', 'sev.high': 'عالٍ', 'sev.medium': 'متوسط', 'sev.standard': 'معتاد', 'sev.custom': 'سؤالك',
  'tab.questions': 'الأسئلة', 'tab.coverage': 'التغطية', 'tab.figures': 'الأرقام', 'tab.document': 'المستند',
  'f.all': 'الكل', 'f.open': 'غير جاهز', 'f.critical': 'حرج', 'f.high': 'عالٍ', 'f.medium': 'متوسط', 'f.standard': 'معتاد', 'f.custom': 'أسئلتي', 'f.dismissed': 'مستبعد',
  'q.search': 'ابحث في الأسئلة', 'q.add': 'أضف سؤالك', 'q.none': 'لا توجد أسئلة مطابقة.',
  'q.why': 'لماذا ستطرحه اللجنة', 'q.fw': 'إطار الإجابة', 'q.answer': 'إجابتك',
  'q.answer.ph': 'اكتب إجابتك في جملتين أو ثلاث: ابدأ بالفكرة ثم الدليل.',
  'q.saved': 'حُفظ', 'q.also': 'يظهر أيضاً في', 'q.whole': 'المستند بأكمله',
  'st.new': 'لم يبدأ', 'st.needs-work': 'يحتاج عملاً', 'st.ready': 'جاهز', 'st.dismissed': 'مستبعد',
  'q.dismiss': 'لا ينطبق', 'q.restore': 'استعادة', 'q.copy': 'نسخ السؤال', 'q.copied': 'نُسخ السؤال', 'q.delete': 'حذف السؤال',
  'q.dismissedNote': 'مستبعد: لا يُحسب في تقدّمك ولا يظهر في التصدير.',
  'q.practiced': 'تدرّبت عليه {n} مرة',
  'q.rehearseThis': 'تدرّب بدءاً من هنا',
  'add.title': 'أضف سؤالك', 'add.q': 'السؤال', 'add.q.ph': 'مثلاً: لماذا اخترت حجم العينة هذا؟',
  'add.cat': 'الموضوع (اختياري)', 'add.cat.ph': 'مثلاً: المنهجية', 'add.fw': 'كيف تنوي الإجابة (اختياري)', 'add.save': 'إضافة السؤال',
  'del.q': 'حذف هذا السؤال وملاحظاتك عليه؟',
  'cov.intro': 'ما يتوقع المراجعون في «{panel}» أن يجدوه، وأين وجده حُجّة دِسك.',
  'cov.found': 'موجود', 'cov.missing': 'غير موجود', 'cov.goto': 'اعرض السؤال',
  'fig.intro': 'كل الأرقام الواردة في مستندك. كثيراً ما تسأل اللجان عن مصدر الرقم، فتأكد أن لكل رقم مصدراً وأنه بالقيمة نفسها في كل مكان.',
  'fig.col.figure': 'الرقم', 'fig.col.kind': 'النوع', 'fig.col.where': 'الموضع', 'fig.col.context': 'السياق', 'fig.col.source': 'المصدر مذكور',
  'fig.kind.percent': 'نسبة مئوية', 'fig.kind.currency': 'مبلغ مالي', 'fig.kind.multiplier': 'مضاعف', 'fig.kind.count': 'عدد',
  'fig.none': 'لا توجد أرقام في هذا المستند.', 'fig.incons': '{n} من التسميات تظهر بقيم مختلفة. راجع الأسئلة المعنونة «أرقام قد لا تتطابق».',
  'yes': 'نعم', 'no': 'لا',
  'doc.intro': 'النص الذي قرأه حُجّة دِسك بالترتيب. استخدمه للتأكد من أنه لم يفُته شيء مهم.',
  'doc.notes': 'ملاحظات المتحدث', 'doc.hidden': 'شريحة مخفية', 'doc.untitled': '(دون عنوان)',
  'recheck.done': 'أُعيد الفحص: {resolved} حُلّت، و{added} جديدة. الجاهزية {before} ← {after}.',
  'switch.title': 'المراجعة أمام لجنة أخرى', 'switch.body': 'سينشئ حُجّة دِسك مراجعة جديدة للمستند نفسه أمام اللجنة التي تختارها، وتبقى هذه المراجعة في السجل.', 'switch.go': 'إنشاء المراجعة',

  'reh.title': 'التدريب', 'reh.of': 'السؤال {i} من {n}', 'reh.filter': 'الأسئلة',
  'reh.f.all': 'كل الأسئلة', 'reh.f.open': 'غير الجاهزة بعد', 'reh.f.top': 'الحرجة والعالية فقط',
  'reh.shuffle': 'ترتيب عشوائي', 'reh.time': 'وقت الإجابة', 'reh.start': 'ابدأ', 'reh.pause': 'إيقاف مؤقت', 'reh.resume': 'متابعة', 'reh.reset': 'إعادة ضبط',
  'reh.reveal': 'اعرض إطار الإجابة', 'reh.hide': 'أخفِ إطار الإجابة', 'reh.needs': 'يحتاج عملاً', 'reh.ready': 'جاهز',
  'reh.next': 'التالي', 'reh.prev': 'السابق', 'reh.timeUp': 'انتهى الوقت. اختم إجابتك بجملة واحدة.',
  'reh.read': 'اقرأ بصوت', 'reh.stop': 'إيقاف', 'reh.remaining': 'متبقٍ', 'reh.over': 'تجاوز الوقت',
  'reh.done.title': 'اكتملت الجولة', 'reh.done.body': 'مررت على {n} سؤالاً: {ready} جاهزة، و{needs} تحتاج عملاً.',
  'reh.again': 'تدرّب على ما يحتاج عملاً', 'reh.back': 'العودة إلى المراجعة', 'reh.empty': 'لا توجد أسئلة تطابق هذا الاختيار.',
  'reh.noSession': 'افتح مراجعة أو ابدأ واحدة أولاً، ثم تدرّب على أسئلتها هنا.',
  'reh.keys': 'مسافة: تشغيل/إيقاف · R: إطار الإجابة · 1: يحتاج عملاً · 2: جاهز · الأسهم: تنقّل',
  'reh.yourNotes': 'ملاحظاتك',

  'hist.title': 'السجل', 'hist.lead': 'مراجعاتك السابقة، محفوظة على هذا الحاسوب فقط.',
  'hist.search': 'ابحث باسم الملف', 'hist.empty': 'لا توجد مراجعات بعد. ستظهر مراجعتك الأولى هنا.',
  'hist.off': 'السجل متوقف: تُحفظ المراجعات حتى إغلاق حُجّة دِسك فقط. يمكنك تغيير ذلك من الإعدادات.',
  'hist.open': 'فتح', 'hist.delete': 'حذف', 'hist.confirm': 'حذف هذه المراجعة وكل ملاحظاتها؟ لا يمكن التراجع عن ذلك.',
  'hist.deleted': 'حُذفت المراجعة', 'hist.ready': '{ready}/{total} جاهز',

  'set.title': 'الإعدادات', 'set.appearance': 'المظهر', 'set.theme': 'السمة', 'set.theme.d': 'فاتحة أو داكنة أو حسب ويندوز.',
  'theme.system': 'حسب ويندوز', 'theme.light': 'فاتحة', 'theme.dark': 'داكنة',
  'set.lang': 'لغة التطبيق', 'set.lang.d': 'لغة القوائم والأزرار.', 'lang.system': 'حسب ويندوز',
  'set.defaults': 'الإعدادات الافتراضية للمراجعة', 'set.panel': 'اللجنة الافتراضية', 'set.qlang': 'لغة الأسئلة', 'set.count': 'عدد الأسئلة', 'set.notes': 'تضمين ملاحظات المتحدث',
  'set.rehearsal': 'التدريب', 'set.timer': 'وقت الإجابة', 'set.sound': 'تنبيه صوتي عند انتهاء الوقت',
  'set.privacy': 'الخصوصية والبيانات', 'set.history': 'الاحتفاظ بسجل المراجعات',
  'set.history.d': 'تُحفظ المراجعات والنص المقروء من ملفاتك وملاحظاتك في ملف المستخدم على ويندوز لتعود إليها لاحقاً. أوقفه كي لا يبقى شيء بعد إغلاق حُجّة دِسك.',
  'set.deleteAll': 'حذف كل المراجعات', 'set.deleteAll.d': 'يزيل كل المراجعات والملاحظات المحفوظة من هذا الحاسوب.',
  'set.deleteAll.confirm': 'حذف كل المراجعات والملاحظات من هذا الحاسوب؟ لا يمكن التراجع عن ذلك.', 'set.deleted': 'حُذفت كل المراجعات',
  'set.location': 'مكان الحفظ', 'set.diag': 'التشخيص', 'set.logs': 'فتح مجلد السجلات', 'set.copyDiag': 'نسخ معلومات التشخيص',
  'set.diag.d': 'يسجّل الملف أحداث التطبيق والأخطاء فقط، ولا يسجّل محتوى مستنداتك أو أسماءها.', 'set.diag.copied': 'نُسخت معلومات التشخيص',
  'set.about': 'حول التطبيق', 'about.version': 'الإصدار {v}', 'about.by': 'من Jotech', 'about.privacy': 'سياسة الخصوصية', 'about.website': 'الموقع', 'about.support': 'التواصل مع الدعم',
  'about.offline': 'يعمل حُجّة دِسك دون اتصال بالكامل، فلا يتصل بالشبكة ولا يحتاج إلى حساب.',
  'about.notices': 'إشعارات الأطراف الثالثة', 'about.notices.body': 'يتضمن حُجّة دِسك: Electron ‏(MIT)، وpdf.js ‏(Apache-2.0)، وyauzl ‏(MIT)، وsaxes ‏(ISC)، وخط IBM Plex Sans Arabic ‏(SIL Open Font License 1.1).',
  'set.saved': 'حُفظ',

  'help.title': 'كيف يعمل حُجّة دِسك', 'help.lead': 'شريك تدريب يفكّر مثل أصعب مُراجع لديك، ويعمل بالكامل على هذا الحاسوب.',
  'help.s1.t': 'أفلت ملفك', 'help.s1.d': 'شرائح أو رسالة أو مقترح أو تقرير. يقرأ حُجّة دِسك نص كل شريحة أو صفحة أو قسم، بما في ذلك الجداول وعناوين الرسوم البيانية وملاحظات المتحدث.',
  'help.s2.t': 'اختر اللجنة', 'help.s2.d': 'لكل لجنة توقعاتها؛ فلجنة المناقشة تبحث عن المحددات والتحقق، والمستثمرون يبحثون عن السوق والزخم والمبلغ المطلوب.',
  'help.s3.t': 'حضّر وتدرّب', 'help.s3.d': 'مرّ على الأسئلة واكتب مسودات إجاباتك، ثم تدرّب مع المؤقت حتى يصبح كل سؤال «جاهزاً».',
  'help.rules.t': 'ما الذي يبحث عنه حُجّة دِسك',
  'help.rules': [
    'الأركان التي تتوقعها اللجنة ولا تجدها في مستندك (مثل المحددات أو تبرير الميزانية أو القرار المطلوب).',
    'الادعاءات المطلقة مثل «الأفضل» و«مضمون»، والعبارات المبهمة مثل «بشكل كبير».',
    'المقارنات بلا أساس، والإحالة إلى أدلة بلا مرجع، والافتراضات والتوقعات، والتوقيت غير المحدد، والعبارات المتردّدة.',
    'كل رقم في المستند، مع فحص ظهور التسمية نفسها بقيم مختلفة في شرائح أو صفحات مختلفة.',
    'الشرائح المزدحمة بالنص، والأسئلة المعتادة التي تطرحها هذه اللجنة غالباً.',
  ],
  'help.panels.t': 'ما تفحصه كل لجنة',
  'help.limits.t': 'معلومات مفيدة',
  'help.limits': [
    'يعتمد حُجّة دِسك على قواعد واضحة لا على ذكاء اصطناعي عبر الإنترنت؛ فهو ينبّه إلى الصياغة والبنية، ولا يستطيع الحكم على صحة حقيقة أو رقم.',
    'قد لا تنطبق بعض التنبيهات على حالتك؛ علّمها «لا ينطبق» فتخرج من حساب تقدّمك.',
    'لا يُقرأ النص داخل الصور ولا الصفحات الممسوحة ضوئياً ولا قيم بيانات الرسوم البيانية؛ ملفات PDF الممسوحة تحتاج إلى التعرّف الضوئي على النص أولاً.',
    'يجب حفظ الملفات المحمية بكلمة مرور دون كلمة المرور أولاً، وحفظ ملفات ‎.ppt و‎.doc القديمة بصيغة ‎.pptx أو ‎.docx.',
  ],
  'help.keys.t': 'اختصارات لوحة المفاتيح',
  'help.keys': [
    ['Ctrl+O', 'اختيار ملف'], ['Ctrl+N', 'مراجعة جديدة'], ['Ctrl+E', 'تصدير دليل المناقشة (PDF)'], ['Ctrl+F', 'البحث في الأسئلة'],
    ['Ctrl+R', 'التدريب'], ['Ctrl+,', 'الإعدادات'], ['F1', 'المساعدة'], ['Esc', 'إغلاق نافذة الحوار'],
    ['Space', 'التدريب: تشغيل المؤقت أو إيقافه'], ['R', 'التدريب: إظهار إطار الإجابة أو إخفاؤه'], ['1 / 2', 'التدريب: يحتاج عملاً / جاهز'],
  ],

  'ob.1.t': 'واجه اللجنة قبل أن تواجهها',
  'ob.1.d': 'يقرأ حُجّة دِسك عرضك أو رسالتك أو مقترحك كما يقرؤه مُراجع صارم، ويسرد الأسئلة المتوقعة، وكل سؤال مرتبط بالشريحة أو الصفحة التي أثارته، مع إطار لإجابتك.',
  'ob.2.t': 'مستندك لا يغادر هذا الحاسوب',
  'ob.2.d': 'كل شيء يجري على هذا الحاسوب؛ لا حساب ولا سحابة ولا اتصال بالإنترنت، وأنت من يقرر الاحتفاظ بالمراجعات.',
  'ob.3.t': 'ثلاث خطوات',
  'ob.3.d': 'أفلت ملفاً، واختر من ستقف أمامه، ثم مرّ على الأسئلة واكتب إجاباتك وتدرّب مع المؤقت.',
  'ob.next': 'التالي', 'ob.skip': 'تخطَّ', 'ob.start': 'لنبدأ',

  'c.cancel': 'إلغاء', 'c.close': 'إغلاق', 'c.ok': 'حسناً', 'c.delete': 'حذف', 'c.save': 'حفظ', 'c.open': 'فتح', 'c.more': 'المزيد',
  'time.now': 'الآن',
};

const DICTS = { en, ar };
let current = 'en';

export function setLang(lang) { current = DICTS[lang] ? lang : 'en'; }
export function getLang() { return current; }
export function t(key, vars) {
  let s = DICTS[current][key];
  if (s === undefined) s = en[key];
  if (s === undefined) return key;
  if (typeof s !== 'string') return s;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  return s;
}
export function hasKey(key) { return Object.prototype.hasOwnProperty.call(en, key); }
export const LOCALE = { en: 'en-GB', ar: 'ar-JO-u-nu-latn' };
export function fmtDate(iso) {
  try {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    const rtf = new Intl.RelativeTimeFormat(LOCALE[current], { numeric: 'auto' });
    if (diff < 45) return t('time.now');
    if (diff < 3600) return rtf.format(-Math.round(diff / 60), 'minute');
    if (diff < 86400) return rtf.format(-Math.round(diff / 3600), 'hour');
    if (diff < 86400 * 7) return rtf.format(-Math.round(diff / 86400), 'day');
    return new Intl.DateTimeFormat(LOCALE[current], { dateStyle: 'medium' }).format(d);
  } catch {
    return '';
  }
}
export function fmtSize(bytes) {
  const u = current === 'ar' ? ['بايت', 'ك.ب', 'م.ب', 'ج.ب'] : ['B', 'KB', 'MB', 'GB'];
  let i = 0; let n = bytes;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n < 10 && i ? n.toFixed(1) : Math.round(n)} ${u[i]}`;
}
export { en as EN_STRINGS, ar as AR_STRINGS };

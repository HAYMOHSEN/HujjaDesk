// Labels shared by several views.
import { getLang, t } from './i18n.js';

const REF = {
  en: { slide: 'Slide {n}', page: 'Page {n}', section: 'Section {n}', paragraph: 'Paragraph {n}', notes: ' (speaker notes)' },
  ar: { slide: 'الشريحة {n}', page: 'الصفحة {n}', section: 'القسم {n}', paragraph: 'الفقرة {n}', notes: ' (ملاحظات المتحدث)' },
};

export function refText(ref) {
  if (!ref) return t('q.whole');
  const L = REF[getLang()] || REF.en;
  let s = (L[ref.kind] || L.section).replace('{n}', ref.index);
  if (ref.part === 'notes') s += L.notes;
  return s;
}

export function sectionsLabel(session) {
  const n = session.report.document.sections;
  if (session.docType === 'pptx' || session.docType === 'odp') return t('rev.slides', { n });
  if (session.docType === 'pdf') return t('rev.pages', { n });
  return t('rev.sections', { n });
}

export function personaName(p) {
  return p ? p.name[getLang()] || p.name.en : '';
}

#!/usr/bin/env python3
"""Demo documents for the Store screenshots. Every organisation, person and figure is fictional."""
import sys
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches
import docx

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else 'demo')
OUT.mkdir(parents=True, exist_ok=True)

def deck(path, slides):
    prs = Presentation()
    for s in slides:
        title, lines = s[0], s[1]
        notes = s[2] if len(s) > 2 else None
        sl = prs.slides.add_slide(prs.slide_layouts[1])
        sl.shapes.title.text = title
        tf = sl.placeholders[1].text_frame
        tf.text = lines[0]
        for l in lines[1:]:
            tf.add_paragraph().text = l
        if notes:
            sl.notes_slide.notes_text_frame.text = notes
    prs.save(OUT / path)

deck('Campus Microgrid MPC - Thesis Defense.pptx', [
    ('Model Predictive Energy Management for a Campus Microgrid', ['MSc thesis defense', 'Department of Mechatronics Engineering']),
    ('Motivation', ['Campus PV covers 31% of daytime demand', 'But 18% of PV energy is curtailed around noon', 'Battery storage is the best way to end curtailment']),
    ('Research question', ['Can a predictive controller cut curtailment and peak grid import without new hardware?']),
    ('Methodology', ['Mixed-integer model predictive control, 24-hour horizon, 15-minute steps', 'We assume perfect day-ahead load forecasts']),
    ('Simulation setup', ['PV array: 250 kWp', 'Battery: 400 kWh / 200 kW', 'Grid import limit: 300 kW']),
    ('Results', ['Curtailment fell from 18% to 4.6%', 'Peak grid import dropped significantly', 'Annual operating cost: 21,400 JOD'],
     'Studies show predictive control is more efficient in practice.'),
    ('Comparison with a rule-based controller', ['Compared with the rule-based baseline, battery cycling fell 12%', 'Annual operating cost: 23,900 JOD']),
    ('Conclusion', ['The controller is ready for deployment', 'It will be installed on campus soon']),
    ('Future work', ['Hardware-in-the-loop validation', 'Forecast uncertainty and stochastic MPC']),
])

deck('Sunline Pitch - Seed Round.pptx', [
    ('Sunline', ['Smart scheduling for small solar sites']),
    ('The problem', ['Small solar sites lose 12% of yield to poor maintenance scheduling', 'Owners plan visits in spreadsheets']),
    ('Our solution', ['A scheduling engine that plans crews around weather and yield', 'Revolutionary set-up in under ten minutes']),
    ('Market', ['TAM: $4.2B across the region', 'SAM: $600M', 'We expect 40% annual growth']),
    ('Business model', ['Subscription: $49 per site per month', 'CAC $420 · LTV $3,100']),
    ('Traction', ['Pilot with 14 sites since March', 'Two letters of intent from regional installers']),
    ('Why we win', ['Market size: TAM $5B according to our latest update', 'Integration with inverter data is our moat']),
    ('Team', ['Two founders: an O&M engineer and a product designer']),
])

deck('رسالة ماجستير - إدارة الطاقة في الشبكات الصغيرة.pptx', [
    ('إدارة الطاقة التنبؤية في شبكة صغيرة لحرم جامعي', ['مناقشة رسالة ماجستير', 'قسم هندسة الميكاترونكس']),
    ('مشكلة البحث', ['تغطي الألواح الشمسية ٣١٪ من الطلب النهاري', 'لكن ١٨٪ من الطاقة الشمسية تُهدر وقت الظهيرة', 'سؤال البحث: هل يمكن خفض الهدر دون معدات جديدة؟']),
    ('المنهجية', ['تحكم تنبؤي بنموذج خطي مختلط بأفق ٢٤ ساعة', 'نفترض أن توقعات الأحمال لليوم التالي دقيقة تماماً']),
    ('إعداد المحاكاة', ['مصفوفة شمسية: ٢٥٠ كيلوواط ذروة', 'بطارية: ٤٠٠ كيلوواط ساعة']),
    ('النتائج', ['انخفض الهدر من ١٨٪ إلى ٤٫٦٪', 'انخفضت ذروة السحب من الشبكة بشكل كبير', 'تكلفة التشغيل السنوية: ٢١٬٤٠٠ دينار'],
     'تشير الدراسات إلى أن التحكم التنبؤي أكثر كفاءة عملياً.'),
    ('المقارنة', ['مقارنة بالمتحكم القائم على القواعد انخفضت دورات البطارية ١٢٪', 'تكلفة التشغيل السنوية: ٢٣٬٩٠٠ دينار']),
    ('الخلاصة', ['خوارزميتنا هي الأفضل وبدون منافس', 'سيُطبَّق النظام في الحرم الجامعي قريباً']),
    ('العمل المستقبلي', ['التحقق عبر منصة اختبار مع العتاد الحقيقي', 'معالجة عدم اليقين في التوقعات']),
])

def proposal(path, title, sections):
    d = docx.Document()
    d.add_heading(title, 0)
    for h, paras in sections:
        d.add_heading(h, 1)
        for p in paras:
            d.add_paragraph(p)
    d.save(OUT / path)

proposal('مقترح منحة - إدارة الطاقة لمحطات التحلية.docx', 'مقترح مشروع: نظام ذكي لإدارة الطاقة في محطات تحلية المياه الصغيرة', [
    ('الأهداف', ['الهدف الأول: خفض استهلاك الطاقة لكل متر مكعب بنسبة ٢٥٪.', 'الهدف الثاني: تشغيل ٤٠٪ من الحمل من الطاقة الشمسية.']),
    ('خطة العمل والجدول الزمني', ['يتكون المشروع من ثلاث حزم عمل خلال ٢٤ شهراً، مع معلم رئيسي في الشهر ١٢.']),
    ('الميزانية', ['الميزانية المطلوبة ١٨٠٬٠٠٠ دينار تغطي المعدات والرواتب والتجارب الميدانية.']),
    ('الفريق', ['يقود المشروع باحث رئيسي بخبرة عشر سنوات مع شريكين من القطاع الصناعي.']),
    ('الأثر المتوقع', ['سيستفيد نحو ١٢٬٠٠٠ نسمة من مياه أرخص، ونتوقع أن تنخفض تكلفة المياه بشكل ملحوظ.']),
])

proposal('Fleet Electrification Pilot - Board Paper.docx', 'Board paper: Fleet electrification pilot', [
    ('Recommendation', ['We recommend approval of a 12-month pilot converting 20 delivery vans to electric.']),
    ('Business case', ['Total cost of ownership falls 18% over five years; payback in 3.4 years.', 'Fuel savings will reach $410,000 a year at full scale.']),
    ('Timeline', ['Phase 1 (Q1): chargers at two depots. Phase 2 (Q2–Q4): 20 vans in service.']),
    ('Ownership', ['Sponsor: COO. Owner: head of logistics. KPI: cost per delivery.']),
    ('Why now', ['Grid tariffs for depots dropped this year, and the vans are significantly cheaper to run.']),
])
print('demo docs in', OUT)

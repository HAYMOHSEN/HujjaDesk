#!/usr/bin/env python3
"""Generates the HujjaDesk test corpus: real Office / PDF / ODF / text files in English and Arabic,
plus deliberately damaged and hostile files. All organisations and figures are fictional."""
import io, os, sys, zipfile, struct, random
from pathlib import Path

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parent / 'files')
OUT.mkdir(parents=True, exist_ok=True)

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.chart.data import CategoryChartData
from pptx.enum.chart import XL_CHART_TYPE
import docx
from docx.shared import Pt as DPt
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

# ---------------------------------------------------------------- PowerPoint (English pitch)
def en_pitch():
    prs = Presentation()
    def slide(title, lines, notes=None, layout=1):
        s = prs.slides.add_slide(prs.slide_layouts[layout])
        s.shapes.title.text = title
        if layout == 1:
            body = s.placeholders[1].text_frame
            body.text = lines[0]
            for l in lines[1:]:
                body.add_paragraph().text = l
        if notes:
            s.notes_slide.notes_text_frame.text = notes
        return s
    slide('Northwind Grid Analytics', ['Smart scheduling for small solar sites'], layout=1)
    slide('The problem', ['Site owners lose 12% of yield to poor scheduling', 'Today they rely on spreadsheets'])
    slide('Our solution', ['The best scheduling engine on the market', 'Significantly faster set-up for installers'],
          notes='Studies show installers hate manual tools. Mention the pilot with Riverbend Co-op.')
    s = slide('Market size', ['TAM: $4.2B across the region', 'SAM: $600M', 'We expect 40% annual growth'])
    s = prs.slides.add_slide(prs.slide_layouts[5])
    s.shapes.title.text = 'Unit economics'
    rows, cols = 3, 3
    tbl = s.shapes.add_table(rows, cols, Inches(1), Inches(2), Inches(8), Inches(1.5)).table
    data = [['Metric', 'Value', 'Note'], ['CAC', '$420', 'blended'], ['LTV', '$3,100', '36-month horizon']]
    for r in range(rows):
        for c in range(cols):
            tbl.cell(r, c).text = data[r][c]
    # group shape with text
    grp = s.shapes.add_group_shape()
    tb = grp.shapes.add_textbox(Inches(1), Inches(4), Inches(6), Inches(1))
    tb.text_frame.text = 'Gross margin 71% at scale'
    # chart
    s2 = prs.slides.add_slide(prs.slide_layouts[5])
    s2.shapes.title.text = 'Traction'
    cd = CategoryChartData(); cd.categories = ['Q1', 'Q2', 'Q3']; cd.add_series('Paying sites', (12, 31, 58))
    ch = s2.shapes.add_chart(XL_CHART_TYPE.COLUMN_CLUSTERED, Inches(1), Inches(1.5), Inches(8), Inches(4.5), cd).chart
    ch.has_title = True; ch.chart_title.text_frame.text = 'Paying sites per quarter'
    s3 = slide('Market recap', ['TAM: $5B according to our update', 'We will reach profitability soon'])
    # hidden backup slide
    s4 = slide('Backup: risks', ['Risk: hardware supply delays', 'Mitigation: two suppliers'])
    s4._element.set('show', '0')
    # dense slide
    slide('Everything about the roadmap', [' '.join(['word'] * 60), ' '.join(['detail'] * 50)])
    prs.save(OUT / 'en_pitch.pptx')

# ---------------------------------------------------------------- PowerPoint (Arabic thesis)
def ar_thesis():
    prs = Presentation()
    def slide(title, lines, notes=None):
        s = prs.slides.add_slide(prs.slide_layouts[1])
        s.shapes.title.text = title
        tf = s.placeholders[1].text_frame
        tf.text = lines[0]
        for l in lines[1:]:
            tf.add_paragraph().text = l
        if notes:
            s.notes_slide.notes_text_frame.text = notes
    slide('إدارة الطاقة في الشبكات الصغيرة', ['رسالة ماجستير — قسم هندسة الميكاترونكس'])
    slide('مشكلة البحث', ['تعاني الشبكات الصغيرة من فقدٍ يصل إلى ١٨٪ من الطاقة المتجددة', 'سؤال البحث: كيف نقلل هذا الفقد؟'])
    slide('المنهجية', ['نموذج تحسين خطي مختلط', 'نفترض ثبات الأحمال خلال الساعة'])
    slide('النتائج', ['خفّض النظام المقترح الفقد بشكل كبير', 'خوارزميتنا هي الأفضل وبدون منافس'],
          notes='تشير الدراسات إلى أن الطرق التقليدية أبطأ.')
    slide('الخلاصة', ['سيتم تطبيق النظام قريباً في محطة تجريبية'])
    prs.save(OUT / 'ar_thesis.pptx')

# ---------------------------------------------------------------- Word (English proposal with headings, table, tracked deletion)
def en_proposal():
    d = docx.Document()
    d.add_heading('Proposal: Offline Grid Monitoring for Rural Clinics', 0)
    d.add_heading('Objectives', 1)
    d.add_paragraph('Objective 1: deploy 40 monitoring kits by month 12. Objective 2: cut outage time by 30%.')
    d.add_heading('Work plan', 1)
    d.add_paragraph('Work package 1 covers design; work package 2 covers field deployment. Milestones are listed below.')
    t = d.add_table(rows=3, cols=2)
    for r, row in enumerate([['Milestone', 'Month'], ['Prototype', '6'], ['Field test', '12']]):
        for c, v in enumerate(row):
            t.cell(r, c).text = v
    d.add_heading('Budget', 1)
    p = d.add_paragraph('The requested budget is 250,000 JOD. ')
    # tracked deletion that must NOT be read
    r = OxmlElement('w:del'); r.set(qn('w:id'), '1'); r.set(qn('w:author'), 'Reviewer')
    run = OxmlElement('w:r'); dt = OxmlElement('w:delText'); dt.text = 'DELETEDTEXT guaranteed success'
    run.append(dt); r.append(run); p._p.append(r)
    d.add_heading('Team', 1)
    d.add_paragraph('The principal investigator has led three funded projects. Our approach is the only solution for rural sites.')
    d.add_heading('Impact', 1)
    d.add_paragraph('Beneficiaries: about 12,000 patients a year. The budget of 300,000 JOD covers equipment and personnel.')
    d.save(OUT / 'en_proposal.docx')

def ar_proposal():
    d = docx.Document()
    d.add_heading('مقترح مشروع: مراقبة جودة الطاقة', 0)
    d.add_heading('الأهداف', 1)
    d.add_paragraph('الهدف الأول: تركيب ٢٥ جهاز قياس. الهدف الثاني: خفض الأعطال بنسبة ٢٠٪.')
    d.add_heading('خطة العمل والجدول الزمني', 1)
    d.add_paragraph('تتكون خطة العمل من ثلاث حزم عمل خلال ١٨ شهراً.')
    d.add_heading('الميزانية', 1)
    d.add_paragraph('الميزانية المطلوبة ١٥٠٬٠٠٠ دينار تغطي المعدات والرواتب.')
    d.save(OUT / 'ar_proposal.docx')

def noheadings_docx():
    d = docx.Document()
    for i in range(30):
        d.add_paragraph(f'Paragraph {i+1}: ' + ' '.join(['text'] * 25) + (' We believe this works.' if i == 17 else ''))
    d.save(OUT / 'noheadings.docx')

# ---------------------------------------------------------------- PDFs
def pdfs():
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    from reportlab.pdfbase import pdfmetrics
    from reportlab.pdfbase.ttfonts import TTFont
    c = canvas.Canvas(str(OUT / 'en_report.pdf'), pagesize=A4)
    pages = [
        ['Quarterly Board Update', 'We recommend approval of the pilot extension.', 'ROI: payback in 14 months.'],
        ['Risks', 'Main risk: supplier delays. Mitigation: dual sourcing.', 'Owner: operations director (KPI: uptime 99.5%).'],
        ['Timeline', 'Milestone 1 in Q2, milestone 2 in Q4.', 'Costs will drop dramatically next year.'],
    ]
    for lines in pages:
        y = 780
        for i, l in enumerate(lines):
            c.setFont('Helvetica-Bold' if i == 0 else 'Helvetica', 16 if i == 0 else 12)
            c.drawString(60, y, l); y -= 28
        c.showPage()
    c.save()

    # Arabic, visual order (shaped + bidi-reordered): the hard case
    import arabic_reshaper
    from bidi.algorithm import get_display
    pdfmetrics.registerFont(TTFont('NotoAr', '/usr/share/fonts/truetype/noto/NotoNaskhArabic-Regular.ttf'))
    c = canvas.Canvas(str(OUT / 'ar_visual.pdf'), pagesize=A4)
    lines = ['تقرير المشروع النهائي', 'هذا النظام هو الأفضل في السوق من حيث الكفاءة', 'نتوقع أن تصل الإيرادات إلى مليون دينار في عام 2027',
             'تم التحقق من النتائج على منصة اختبار في المختبر', 'من المهم أن نذكر أن هذه الدراسة لها محددات واضحة']
    y = 780
    for l in lines:
        c.setFont('NotoAr', 14)
        c.drawRightString(540, y, get_display(arabic_reshaper.reshape(l))); y -= 30
    c.showPage(); c.save()

    # encrypted PDF
    c = canvas.Canvas(str(OUT / 'encrypted.pdf'), pagesize=A4, encrypt='secret123')
    c.drawString(60, 780, 'Confidential'); c.showPage(); c.save()

    # image-only PDF (no text layer)
    c = canvas.Canvas(str(OUT / 'scanned.pdf'), pagesize=A4)
    c.setFillGray(0.3); c.rect(60, 500, 400, 200, fill=1); c.showPage(); c.save()

def chromium_pdf():
    from playwright.sync_api import sync_playwright
    html = '''<html dir="rtl" lang="ar"><body style="font-family:'Noto Naskh Arabic';font-size:18px">
    <h1>مقترح تطوير المختبر</h1><p>من المتوقع أن يخفض المشروع التكاليف بنسبة 25% خلال عامين.</p>
    <p>المنهجية: سنستخدم نموذجاً تجريبياً، وقد تحققنا من النتائج.</p></body></html>'''
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page(); pg.set_content(html); pg.pdf(path=str(OUT / 'ar_logical.pdf'), format='A4'); b.close()
    except Exception as e:
        print('chromium pdf skipped:', e)

# ---------------------------------------------------------------- ODF
def odf():
    def pack(name, mimetype, content):
        with zipfile.ZipFile(OUT / name, 'w') as z:
            z.writestr(zipfile.ZipInfo('mimetype'), mimetype, compress_type=zipfile.ZIP_STORED)
            z.writestr('META-INF/manifest.xml', f'<?xml version="1.0"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0"><manifest:file-entry manifest:full-path="/" manifest:media-type="{mimetype}"/></manifest:manifest>')
            z.writestr('content.xml', content)
    ns = ('xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" '
          'xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:presentation="urn:oasis:names:tc:opendocument:xmlns:presentation:1.0" '
          'xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0"')
    odp = f'''<?xml version="1.0" encoding="UTF-8"?><office:document-content {ns}><office:body><office:presentation>
      <draw:page draw:name="p1"><draw:frame presentation:class="title"><draw:text-box><text:p>Client proposal</text:p></draw:text-box></draw:frame>
      <draw:frame presentation:class="outline"><draw:text-box><text:p>Our service is guaranteed<text:s/>and 3x faster.</text:p></draw:text-box></draw:frame>
      <presentation:notes><draw:frame><draw:text-box><text:p>Mention support SLA.</text:p></draw:text-box></draw:frame></presentation:notes></draw:page>
      <draw:page draw:name="p2"><draw:frame presentation:class="title"><draw:text-box><text:p>Pricing</text:p></draw:text-box></draw:frame>
      <draw:frame><draw:text-box><text:p>Licence fee: 18,000 USD per year</text:p></draw:text-box></draw:frame></draw:page>
    </office:presentation></office:body></office:document-content>'''
    pack('client.odp', 'application/vnd.oasis.opendocument.presentation', odp)
    odt = f'''<?xml version="1.0" encoding="UTF-8"?><office:document-content {ns}><office:body><office:text>
      <text:h text:outline-level="1">Scope</text:h><text:p>Deliverables include installation and training.</text:p>
      <text:h text:outline-level="1">Security</text:h><text:p>Data is encrypted and the vendor is ISO 27001 certified.</text:p>
      <table:table><table:table-row><table:table-cell><text:p>Fee</text:p></table:table-cell><table:table-cell><text:p>$9,000</text:p></table:table-cell></table:table-row></table:table>
    </office:text></office:body></office:document-content>'''
    pack('scope.odt', 'application/vnd.oasis.opendocument.text', odt)

# ---------------------------------------------------------------- text
def texts():
    (OUT / 'utf8.txt').write_text('Executive summary\n\nWe recommend approval. The ROI is 22% and payback is 18 months.\n\nRisks: limited.', encoding='utf-8')
    (OUT / 'utf16.txt').write_bytes('ملخص\n\nنوصي بالموافقة على المشروع لأن العائد مرتفع.'.encode('utf-16'))
    (OUT / 'cp1256.txt').write_bytes('الخطة\r\n\r\nنتوقع أن يرتفع الإنتاج بنسبة 15% في الربع الأول.'.encode('cp1256'))
    (OUT / 'notes.md').write_text('# Talk outline\n\nWe believe this is **revolutionary**.\n\n## Method\n\n- Survey of 120 users\n- Results: 83% satisfied\n\n```\ncode 999999\n```\n', encoding='utf-8')

# ---------------------------------------------------------------- hostile / damaged
def hostile():
    (OUT / 'empty.pptx').write_bytes(b'')
    data = (OUT / 'en_pitch.pptx').read_bytes()
    (OUT / 'truncated.pptx').write_bytes(data[: len(data) // 3])
    (OUT / 'random.pdf').write_bytes(b'%PDF-1.7\n' + os.urandom(20000))
    (OUT / 'notapdf.pdf').write_bytes(b'hello world, I am text')
    (OUT / 'legacy.ppt').write_bytes(bytes.fromhex('D0CF11E0A1B11AE1') + b'\0' * 504)
    (OUT / 'protected.docx').write_bytes(bytes.fromhex('D0CF11E0A1B11AE1') + b'\0' * 504)
    (OUT / 'binary.txt').write_bytes(bytes(range(256)) * 40)
    # docx renamed as pptx
    (OUT / 'wrongtype.pptx').write_bytes((OUT / 'en_proposal.docx').read_bytes())
    # zip bomb: document.xml declares/decompresses to 300 MB
    with zipfile.ZipFile(OUT / 'bomb.docx', 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('[Content_Types].xml', '<Types/>')
        z.writestr('word/document.xml', b'<w:document>' + b' ' * (300 * 1024 * 1024) + b'</w:document>')
    # billion laughs inside docx
    lol = '<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;&lol;">]><w:document xmlns:w="x"><w:body><w:p><w:r><w:t>&lol2;</w:t></w:r></w:p></w:body></w:document>'
    with zipfile.ZipFile(OUT / 'lol.docx', 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('word/document.xml', lol)
    # deeply nested XML
    deep = '<w:document xmlns:w="x"><w:body>' + '<w:sdt><w:sdtContent>' * 5000 + '</w:sdtContent></w:sdt>' * 5000 + '</w:body></w:document>'
    with zipfile.ZipFile(OUT / 'deep.docx', 'w', zipfile.ZIP_DEFLATED) as z:
        z.writestr('word/document.xml', deep)
    # zip path traversal names (must simply be ignored / never written anywhere)
    with zipfile.ZipFile(OUT / 'traversal.pptx', 'w') as z:
        z.writestr('../../evil.txt', 'x')
        z.writestr('ppt/presentation.xml', '<p:presentation xmlns:p="p"/>')
    # whitespace-only text
    (OUT / 'blank.txt').write_text('   \n\n   \n', encoding='utf-8')

def big_deck():
    prs = Presentation()
    for i in range(1, 401):
        s = prs.slides.add_slide(prs.slide_layouts[1])
        s.shapes.title.text = f'Section {i}: results and outlook'
        tf = s.placeholders[1].text_frame
        tf.text = f'Revenue grew {i % 50 + 5}% to ${i * 1.5:.1f}M in region {i}.'
        tf.add_paragraph().text = 'We expect significantly better margins soon; this is the best approach.' if i % 7 == 0 else 'Baseline: compared with last year, costs fell 3% (source: internal audit).'
        s.notes_slide.notes_text_frame.text = f'Speaker note {i}: explain the {i}th result.'
    prs.save(OUT / 'big_deck.pptx')

if __name__ == '__main__':
    big_deck()
    en_pitch(); ar_thesis(); en_proposal(); ar_proposal(); noheadings_docx(); pdfs(); chromium_pdf(); odf(); texts(); hostile()
    for f in sorted(OUT.iterdir()):
        print(f'{f.name:22} {f.stat().st_size:>12,}')

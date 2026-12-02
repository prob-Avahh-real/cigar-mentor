#!/usr/bin/env python3
# 茄塾 · 文档导出：md → html → pdf（Chrome），md → docx（python-docx）
import os, re, subprocess, sys
from pathlib import Path

import markdown
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'docs' / 'export'
OUT.mkdir(parents=True, exist_ok=True)
CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

DOCS = [
    ('README', ROOT / 'README.md', '产品说明'),
    ('ARCHITECTURE', ROOT / 'docs' / 'ARCHITECTURE.md', '架构与设计评审'),
    ('MILESTONES', ROOT / 'docs' / 'MILESTONES.md', '里程碑与验收记录'),
    ('DELIVERY', ROOT / 'docs' / 'DELIVERY.md', '交付说明'),
]

INK = RGBColor(0x2A, 0x1D, 0x18)
BROWN = RGBColor(0x7A, 0x4A, 0x2B)
GOLD = RGBColor(0x9A, 0x6F, 0x2E)
MUTED = RGBColor(0x7C, 0x6A, 0x60)


def set_font(run, name='PingFang SC', size=None, bold=None, color=None, mono=False):
    font = 'Menlo' if mono else name
    run.font.name = font
    r = run._element
    rPr = r.get_or_add_rPr()
    rFonts = rPr.find(qn('w:rFonts'))
    if rFonts is None:
        rFonts = OxmlElement('w:rFonts')
        rPr.append(rFonts)
    rFonts.set(qn('w:eastAsia'), font)
    if size:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if color is not None:
        run.font.color.rgb = color


def shade(cell_or_par, fill):
    el = cell_or_par._tc if hasattr(cell_or_par, '_tc') else cell_or_par._p
    pr = el.get_or_add_tcPr() if hasattr(cell_or_par, '_tc') else el.get_or_add_pPr()
    for old in pr.findall(qn('w:shd')):
        pr.remove(old)
    shd = OxmlElement('w:shd')
    shd.set(qn('w:fill'), fill)
    if hasattr(cell_or_par, '_tc'):
        mar = pr.find(qn('w:tcMar'))
        if mar is not None:
            mar.addprevious(shd)
        else:
            pr.append(shd)
    else:
        pr.append(shd)


def add_runs(par, text, size=10.5, color=INK):
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', r'\1（\2）', text)
    parts = re.split(r'(\*\*[^*]+\*\*|`[^`]+`)', text)
    for part in parts:
        if not part:
            continue
        bold = part.startswith('**') and part.endswith('**')
        code = part.startswith('`') and part.endswith('`')
        content = part[2:-2] if bold else (part[1:-1] if code else part)
        run = par.add_run(content)
        set_font(run, size=size, bold=True if bold else None, color=color, mono=code)
        if code:
            run.font.size = Pt(size - 1)
    return par


def bottom_border(par, color='E0D2BD', sz='4'):
    pPr = par._p.get_or_add_pPr()
    pBdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), sz)
    bottom.set(qn('w:space'), '2')
    bottom.set(qn('w:color'), color)
    pBdr.append(bottom)
    pPr.append(pBdr)


def add_table(doc, rows):
    """docx 用「账本行」代替表格，避免不同 Word 渲染器的列宽差异。"""
    if not rows:
        return
    head = rows[0]
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run('  ｜  '.join(head))
    set_font(r, size=8.5, bold=True, color=GOLD)
    bottom_border(p, 'C9A45E', '6')
    for row in rows[1:]:
        p = doc.add_paragraph()
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.left_indent = Cm(0.1)
        label = row[0] if row else ''
        rest = row[1:] if len(row) > 1 else ['']
        r = p.add_run(label)
        set_font(r, size=9.5, bold=True, color=BROWN)
        r2 = p.add_run('：' + '  ·  '.join(x for x in rest if x))
        set_font(r2, size=9.5, color=INK)
        bottom_border(p)


def add_code(doc, lines):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(6)
    p.paragraph_format.left_indent = Cm(0.2)
    shade(p, 'F3EDE3')
    for i, line in enumerate(lines):
        run = p.add_run(line)
        set_font(run, size=8.5, mono=True, color=RGBColor(0x3A, 0x2A, 0x20))
        if i < len(lines) - 1:
            run.add_break()
    return p


def preprocess_md(text):
    text = re.sub(r'^(\s*)[-*] \[x\] ', r'\1- ✓ ', text, flags=re.M)
    text = re.sub(r'^(\s*)[-*] \[ \] ', r'\1- ○ ', text, flags=re.M)
    return text


def md_to_docx(md_path, out_path):
    lines = preprocess_md(Path(md_path).read_text(encoding='utf-8')).splitlines()
    doc = Document()
    sec = doc.sections[0]
    sec.top_margin = Cm(1.8); sec.bottom_margin = Cm(1.8)
    sec.left_margin = Cm(1.8); sec.right_margin = Cm(1.8)

    normal = doc.styles['Normal']
    normal.font.name = 'PingFang SC'
    normal.font.size = Pt(10.5)
    normal._element.rPr.rFonts.set(qn('w:eastAsia'), 'PingFang SC')
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.25

    for name, size, color in [('Title', 21, BROWN), ('Heading 1', 15, BROWN), ('Heading 2', 12, GOLD), ('Heading 3', 11, INK)]:
        st = doc.styles[name]
        st.font.name = 'Songti SC'
        st._element.rPr.rFonts.set(qn('w:eastAsia'), 'Songti SC')
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = color
        st.paragraph_format.space_before = Pt(12)
        st.paragraph_format.space_after = Pt(4)

    header = sec.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    hr = header.add_run('茄塾 · CIGAR MENTOR')
    set_font(hr, size=8, color=MUTED)
    footer = sec.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    fr = footer.add_run('萌新雪茄赏析 · 带教版')
    set_font(fr, size=8, color=MUTED)

    i = 0
    while i < len(lines):
        line = lines[i].rstrip()
        if not line.strip():
            i += 1
            continue
        if line.startswith('```'):
            code = []
            i += 1
            while i < len(lines) and not lines[i].startswith('```'):
                code.append(lines[i])
                i += 1
            add_code(doc, code)
            i += 1
            continue
        if line.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                raw = lines[i].strip().strip('|')
                cells = [c.strip() for c in raw.split('|')]
                if not all(re.fullmatch(r':?-{2,}:?', c) for c in cells if c):
                    rows.append(cells)
                i += 1
            add_table(doc, rows)
            doc.add_paragraph().paragraph_format.space_after = Pt(2)
            continue
        m = re.match(r'!\[.*?\]\((.+?)\)', line.strip())
        if m:
            img = Path(md_path).parent / m.group(1)
            if img.exists():
                doc.add_picture(str(img), height=Cm(8.6))
                doc.paragraphs[-1].alignment = WD_ALIGN_PARAGRAPH.CENTER
            i += 1
            continue
        if line.startswith('# '):
            doc.add_paragraph(line[2:].strip(), style='Title')
        elif line.startswith('## '):
            doc.add_paragraph(line[3:].strip(), style='Heading 1')
        elif line.startswith('### '):
            doc.add_paragraph(line[4:].strip(), style='Heading 2')
        elif line.startswith('#### '):
            doc.add_paragraph(line[5:].strip(), style='Heading 3')
        elif line.startswith('> '):
            p = doc.add_paragraph()
            p.paragraph_format.left_indent = Cm(0.5)
            add_runs(p, line[2:].strip(), size=10, color=MUTED)
            for r in p.runs:
                r.font.italic = True
        elif re.match(r'^[-*] ', line):
            p = doc.add_paragraph(style='List Bullet')
            add_runs(p, line[2:].strip())
        elif re.match(r'^\d+\. ', line):
            p = doc.add_paragraph(style='List Number')
            add_runs(p, re.sub(r'^\d+\.\s*', '', line))
        elif line.strip() == '---':
            p = doc.add_paragraph()
            p.paragraph_format.space_after = Pt(2)
            run = p.add_run('· · ·')
            set_font(run, size=9, color=MUTED)
            p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        else:
            p = doc.add_paragraph()
            add_runs(p, line.strip())
        i += 1

    doc.save(out_path)
    return out_path


def md_to_html(md_path, out_html, title):
    text = preprocess_md(Path(md_path).read_text(encoding='utf-8'))
    html = markdown.markdown(text, extensions=['tables', 'fenced_code', 'sane_lists'])
    html = re.sub(r'<h1>.*?</h1>', '', html, count=1, flags=re.S)
    base = Path(md_path).parent

    def fix_img(m):
        src = m.group(1)
        p = (base / src).resolve()
        return 'src="file://%s"' % str(p)
    html = re.sub(r'src="([^"]+)"', fix_img, html)
    html = html.replace('<table>', '<table class="tbl">')
    css = """
    @page { size: A4; margin: 16mm 14mm 18mm 14mm; }
    * { box-sizing: border-box; }
    body { font-family: "Songti SC","STSong","PingFang SC",serif; font-size: 10.5pt; line-height: 1.7; color: #2a1d18; margin: 0; }
    .cover { border-bottom: 2px solid #c9a45e; padding-bottom: 10px; margin-bottom: 22px; }
    .brand { font-family: "Songti SC",serif; letter-spacing: .3em; color: #9a6f2e; font-size: 10pt; }
    .doc-title { font-size: 24pt; margin: 4px 0 2px; color: #4a2f1e; }
    .meta { color: #7c6a60; font-size: 9pt; }
    h1 { font-size: 22pt; color: #4a2f1e; margin: 0 0 6px; }
    h2 { font-size: 13.5pt; color: #7a4a2b; border-bottom: 1px solid #e3d3ba; padding-bottom: 4px; margin: 22px 0 8px; page-break-after: avoid; }
    h3 { font-size: 11.5pt; color: #9a6f2e; margin: 14px 0 5px; page-break-after: avoid; }
    p { margin: 6px 0; }
    ul, ol { margin: 6px 0 8px 20px; padding: 0; }
    li { margin: 3px 0; }
    blockquote { margin: 8px 0; padding: 8px 12px; background: #f3ede3; border-left: 3px solid #c96a35; color: #5a4538; }
    code { font-family: Menlo, monospace; font-size: 9pt; background: #f3ede3; padding: 1px 3px; border-radius: 3px; }
    pre { background: #f3ede3; border: 1px solid #e3d3ba; border-radius: 6px; padding: 10px 12px; white-space: pre-wrap; page-break-inside: avoid; }
    pre code { background: none; padding: 0; }
    table.tbl { width: 100%; border-collapse: collapse; margin: 8px 0 12px; font-size: 8.8pt; page-break-inside: auto; }
    table.tbl th { background: #7a4a2b; color: #fff; text-align: left; padding: 6px 7px; border: 1px solid #6b3f24; }
    table.tbl td { padding: 5px 7px; border: 1px solid #e0d2bd; vertical-align: top; }
    table.tbl tr:nth-child(even) td { background: #faf6ee; }
    img { max-height: 112mm; width: auto; max-width: 100%; display: block; margin: 12px auto; border: 1px solid #e3d3ba; border-radius: 8px; }
    hr { border: none; border-top: 1px solid #e3d3ba; margin: 14px 0; }
    a { color: #9a6f2e; text-decoration: none; }
    @media print { h1, h2, h3 { break-after: avoid; } img { break-inside: avoid; } }
    """
    page = ('<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">'
            '<title>%s</title><style>%s</style></head><body>'
            '<div class="cover"><div class="brand">茄塾 · CIGAR MENTOR</div>'
            '<div class="doc-title">%s</div>'
            '<div class="meta">萌新雪茄赏析 · 带教版 · 2026-12-02</div></div>'
            '%s</body></html>') % (title, css, title, html)
    Path(out_html).write_text(page, encoding='utf-8')
    return out_html


def html_to_pdf(html_path, pdf_path):
    cmd = [CHROME, '--headless=new', '--disable-gpu', '--no-pdf-header-footer',
           '--allow-file-access-from-files', '--print-to-pdf=' + str(pdf_path),
           'file://' + str(html_path)]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return pdf_path


for name, md, title in DOCS:
    docx = OUT / (name + '.docx')
    html = OUT / (name + '.html')
    pdf = OUT / (name + '.pdf')
    md_to_docx(md, docx)
    md_to_html(md, html, title)
    html_to_pdf(html, pdf)
    print('ok', name, docx.stat().st_size, pdf.stat().st_size)

print('OUT', OUT)

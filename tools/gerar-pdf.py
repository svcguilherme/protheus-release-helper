"""Gera um PDF a partir de um Markdown simples (títulos, parágrafos e listas).

Uso: python tools/gerar-pdf.py docs/COMO-FUNCIONA.md docs/COMO-FUNCIONA.pdf
"""
import re
import sys

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, ListFlowable, ListItem


def inline(text: str) -> str:
    text = text.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    text = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
    text = re.sub(r'`(.+?)`', r'<font face="Courier">\1</font>', text)
    return text


def build_story(markdown: str):
    styles = getSampleStyleSheet()
    body = ParagraphStyle('corpo', parent=styles['Normal'], fontSize=12, leading=17, spaceAfter=8)
    h1 = ParagraphStyle('h1', parent=styles['Title'], fontSize=24, leading=30, spaceAfter=14, textColor='#1d4ed8')
    h2 = ParagraphStyle('h2', parent=styles['Heading2'], fontSize=17, leading=22, spaceBefore=14, spaceAfter=8, textColor='#1e3a8a')
    numbered = ParagraphStyle('numerado', parent=body, leftIndent=18, firstLineIndent=-18, spaceAfter=6)

    story = []
    bullets = []

    def flush_bullets():
        if bullets:
            items = [ListItem(Paragraph(inline(item), body), leftIndent=14) for item in bullets]
            story.append(ListFlowable(items, bulletType='bullet', start='•', leftIndent=16))
            story.append(Spacer(1, 6))
            bullets.clear()

    paragraph_lines = []

    def flush_paragraph():
        if paragraph_lines:
            story.append(Paragraph(inline(' '.join(paragraph_lines)), body))
            paragraph_lines.clear()

    for raw in markdown.splitlines():
        line = raw.rstrip()
        if not line.strip():
            flush_paragraph()
            flush_bullets()
            continue
        if line.startswith('# '):
            flush_paragraph(); flush_bullets()
            story.append(Paragraph(inline(line[2:]), h1))
        elif line.startswith('## '):
            flush_paragraph(); flush_bullets()
            story.append(Paragraph(inline(line[3:]), h2))
        elif re.match(r'^\d+\. ', line):
            flush_paragraph()
            story.append(Paragraph(inline(line), numbered))
            story.append(Spacer(1, 2))
        elif line.startswith('- '):
            flush_paragraph()
            bullets.append(line[2:])
        else:
            flush_bullets()
            paragraph_lines.append(line.strip())

    flush_paragraph()
    flush_bullets()
    return story


def main() -> None:
    source, target = sys.argv[1], sys.argv[2]
    with open(source, encoding='utf-8') as handle:
        markdown = handle.read()

    document = SimpleDocTemplate(
        target,
        pagesize=A4,
        leftMargin=2.2 * cm,
        rightMargin=2.2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
        title='Como funciona o Protheus Release Helper',
        author='protheus-release-helper',
    )
    document.build(build_story(markdown))
    print(f'PDF gerado: {target}')


if __name__ == '__main__':
    main()

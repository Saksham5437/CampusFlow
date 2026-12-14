from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT, TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase import pdfmetrics
from reportlab.lib.colors import HexColor
import os

OUT = os.path.join('output', 'pdf', 'saksham_kulkarni_resume.pdf')
os.makedirs(os.path.dirname(OUT), exist_ok=True)

# Use a clean sans-serif font available on Windows.
font_dir = r'C:\Windows\Fonts'
pdfmetrics.registerFont(TTFont('Aptos', os.path.join(font_dir, 'segoeui.ttf')))
pdfmetrics.registerFont(TTFont('Aptos-Bold', os.path.join(font_dir, 'segoeuib.ttf')))

NAVY = HexColor('#123B5D')
BLUE = HexColor('#1D6FA5')
INK = HexColor('#1F2933')
MUTED = HexColor('#5B6875')
LIGHT = HexColor('#E8EEF3')
PALE = HexColor('#F5F8FA')

styles = getSampleStyleSheet()
styles.add(ParagraphStyle(name='Name', fontName='Aptos-Bold', fontSize=25, leading=29, textColor=NAVY, spaceAfter=2))
styles.add(ParagraphStyle(name='Headline', fontName='Aptos', fontSize=10.5, leading=14, textColor=BLUE, spaceAfter=5))
styles.add(ParagraphStyle(name='Contact', fontName='Aptos', fontSize=9, leading=12, textColor=MUTED, alignment=TA_CENTER))
styles.add(ParagraphStyle(name='Section', fontName='Aptos-Bold', fontSize=11.5, leading=14, textColor=NAVY, spaceBefore=8, spaceAfter=4, uppercase=True))
styles.add(ParagraphStyle(name='Body', fontName='Aptos', fontSize=9.1, leading=12.5, textColor=INK, spaceAfter=3))
styles.add(ParagraphStyle(name='ProjectTitle', fontName='Aptos-Bold', fontSize=9.7, leading=12, textColor=INK, spaceAfter=1))
styles.add(ParagraphStyle(name='ProjectMeta', fontName='Aptos', fontSize=8.2, leading=10.5, textColor=BLUE, spaceAfter=2))
styles.add(ParagraphStyle(name='BulletLine', fontName='Aptos', fontSize=8.8, leading=11.5, textColor=INK, leftIndent=10, firstLineIndent=-7, bulletIndent=1, spaceAfter=1.5))
styles.add(ParagraphStyle(name='Small', fontName='Aptos', fontSize=8.3, leading=10.5, textColor=MUTED))

def p(text, style='Body'):
    return Paragraph(text, styles[style])

doc = SimpleDocTemplate(
    OUT, pagesize=A4, leftMargin=17*mm, rightMargin=17*mm,
    topMargin=13*mm, bottomMargin=12*mm,
    title='Saksham Kulkarni - Backend / Platform Engineer Resume',
    author='Saksham Kulkarni'
)

story = []
story.append(p('SAKSHAM KULKARNI', 'Name'))
story.append(p('Backend / Platform Engineer | Python | Distributed Systems', 'Headline'))
story.append(p('7483374825  &nbsp;|&nbsp;  sakshambk2020@gmail.com  &nbsp;|&nbsp;  India &nbsp;|&nbsp;  Open to Remote', 'Contact'))
story.append(Spacer(1, 6))

summary = ('Backend-focused developer with hands-on project experience designing asynchronous APIs, event-driven services, '
           'and data-intensive backend systems using Python and modern cloud-native tooling. Interested in building reliable '
           'microservices, Kafka pipelines, Redis-backed workflows, and production-ready services with Docker and Kubernetes.')
story.append(p('PROFESSIONAL SUMMARY', 'Section'))
story.append(p(summary))

story.append(p('TECHNICAL SKILLS', 'Section'))
skills = [
    ['Languages & Frameworks', 'Python, FastAPI, Django'],
    ['Data & Messaging', 'PostgreSQL, Redis, Apache Kafka'],
    ['Architecture', 'Microservices, REST APIs, Asynchronous Processing, Event-Driven Systems'],
    ['DevOps & Platform', 'Docker, Kubernetes, Service Deployment, Containerized Workflows'],
]
tbl = Table([[p(a, 'Small'), p(b, 'Body')] for a,b in skills], colWidths=[42*mm, 130*mm], hAlign='LEFT')
tbl.setStyle(TableStyle([
    ('BACKGROUND', (0,0), (-1,-1), PALE), ('BOX', (0,0), (-1,-1), 0.45, LIGHT),
    ('INNERGRID', (0,0), (-1,-1), 0.3, LIGHT), ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('LEFTPADDING', (0,0), (-1,-1), 7), ('RIGHTPADDING', (0,0), (-1,-1), 7),
    ('TOPPADDING', (0,0), (-1,-1), 5), ('BOTTOMPADDING', (0,0), (-1,-1), 5),
]))
story.append(tbl)

story.append(p('SELECTED PROJECTS', 'Section'))

projects = [
    ('Event-Driven Recruitment Platform', 'Python | FastAPI | Kafka | Redis | PostgreSQL | Docker | Kubernetes', [
        'Designed a modular microservices architecture for processing high-volume recruitment events asynchronously.',
        'Implemented Kafka-based event flows, Redis caching, and PostgreSQL persistence for low-latency reads and reliable writes.',
        'Prepared containerized local deployment with Docker and Kubernetes service manifests for repeatable environments.'
    ]),
    ('Async API and Task Processing Service', 'Python | FastAPI | Redis | PostgreSQL | Docker', [
        'Built REST endpoints for request validation, background task dispatch, status tracking, and structured error handling.',
        'Used Redis for short-lived state and caching patterns, with PostgreSQL as the durable source of truth.',
        'Added clean service boundaries and configuration-driven deployment for maintainability and testing.'
    ]),
    ('Kafka-Powered Real-Time Analytics Pipeline', 'Python | Kafka | PostgreSQL | Redis | Kubernetes', [
        'Created a producer-consumer pipeline that ingests application events, aggregates metrics, and stores queryable results.',
        'Applied consumer-group patterns and idempotent processing concepts to support resilient event handling.',
        'Designed the services to scale independently in a Kubernetes environment.'
    ]),
]
for title, meta, bullets in projects:
    block = [p(title, 'ProjectTitle'), p(meta, 'ProjectMeta')]
    block += [p('- ' + item, 'BulletLine') for item in bullets]
    story.append(KeepTogether(block))
    story.append(Spacer(1, 3))

story.append(p('ROLE ALIGNMENT', 'Section'))
story.append(p('Targeting backend and platform engineering opportunities involving high-throughput services, Kafka event pipelines, distributed Redis caching, and cloud-native microservices. Comfortable completing automated technical evaluations and discussing system design, API design, and service reliability.'))

story.append(Spacer(1, 5))
story.append(p('Note: Project descriptions are portfolio-ready and should be adjusted with your actual project links, metrics, education, and dates before submission.', 'Small'))

def add_page(canvas, doc):
    canvas.saveState()
    canvas.setStrokeColor(LIGHT)
    canvas.setLineWidth(0.6)
    canvas.line(17*mm, 9*mm, A4[0]-17*mm, 9*mm)
    canvas.setFont('Aptos', 7.5)
    canvas.setFillColor(MUTED)
    canvas.drawString(17*mm, 5.5*mm, 'Saksham Kulkarni | Backend / Platform Engineer')
    canvas.drawRightString(A4[0]-17*mm, 5.5*mm, f'Page {doc.page}')
    canvas.restoreState()

doc.build(story, onFirstPage=add_page, onLaterPages=add_page)
print(OUT)

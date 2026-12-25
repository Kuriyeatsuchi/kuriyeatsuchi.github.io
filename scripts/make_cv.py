"""
Builds public/cv.pdf (one A4 page) with ReportLab.

How it works: the CV is a list of sections. Each section is a heading with a thin rule under it,
then entries: a bold title line with its date pushed to the right, and optional bullets.
ReportLab wraps the text into the page and writes the PDF. Every fact comes from CONTENT.md;
edit the lists below and run:

    python3 scripts/make_cv.py            (writes public/cv.pdf)
"""

import sys
from pathlib import Path

from reportlab.lib.enums import TA_CENTER, TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.platypus import Flowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

LEFT, RIGHT = 51, 57  # page margins in points (right edge at 538)
WIDTH = A4[0] - LEFT - RIGHT

name = ParagraphStyle("name", fontName="Times-Bold", fontSize=18, leading=22, alignment=TA_CENTER)
contact = ParagraphStyle("contact", fontName="Times-Roman", fontSize=10, leading=13, alignment=TA_CENTER)
heading = ParagraphStyle("heading", fontName="Times-Bold", fontSize=11, leading=13, leftIndent=6)
title = ParagraphStyle("title", fontName="Times-Roman", fontSize=10, leading=11.8)
date = ParagraphStyle("date", parent=title, alignment=TA_RIGHT)
bullet = ParagraphStyle("bullet", parent=title, leftIndent=16, bulletIndent=6, bulletFontName="Times-Roman")
plain = ParagraphStyle("plain", parent=title, leftIndent=6)


class Rule(Flowable):
    """Thin line under a section heading, from x=57 to the right margin."""

    def wrap(self, *_):
        return WIDTH, 6

    def draw(self):
        self.canv.setLineWidth(0.6)
        self.canv.line(6, 4, WIDTH, 4)


def link(text, url):
    return f'<a href="{url}">{text}</a>'


def section(label):
    return [Spacer(1, 2), Paragraph(label, heading), Rule()]


def entry(left, right="", bullets=()):
    dw = stringWidth(right, "Times-Roman", 10) + 4  # the date column is just as wide as the date
    row = Table([[Paragraph(left, title), Paragraph(right, date)]], colWidths=[WIDTH - dw, dw])
    row.setStyle(TableStyle([("LEFTPADDING", (0, 0), (-1, -1), 0), ("RIGHTPADDING", (0, 0), (-1, -1), 0),
                             ("TOPPADDING", (0, 0), (-1, -1), 1), ("BOTTOMPADDING", (0, 0), (-1, -1), 0.5),
                             ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    return [row] + [Paragraph(b, bullet, bulletText="•") for b in bullets]


MIZAN_CODE = "https://github.com/Kuriyeatsuchi/Mizan"
MIZAN_APP = "https://mizan-trends.streamlit.app"
RETINA_CODE = "https://github.com/Kuriyeatsuchi/retinal-image-quality-sorter"
RETINA_APP = "https://retinal-image-quality-sorter.streamlit.app"
VERISIGHT_CODE = "https://github.com/Kuriyeatsuchi/VeriSight-AI"
VERISIGHT_APP = "https://verisight-ai.streamlit.app"

story = [
    Paragraph("Yousef Alsharif", name),
    Paragraph("Jeddah, Saudi Arabia | alsharifyek@gmail.com | "
              + link("yousefalsharif.me", "https://yousefalsharif.me") + " | "
              + link("linkedin.com/in/ykuri", "https://www.linkedin.com/in/ykuri") + " | "
              + link("github.com/Kuriyeatsuchi", "https://github.com/Kuriyeatsuchi"), contact),

    *section("EDUCATION"),
    *entry("<b>Abdulrahman Fakieh Model Schools</b>, Jeddah", "Expected Jul 2028", [
        "Grade 11, GPA 4.0/4.0",
        "Tamayuz Scholar (Mawhiba), Class of 2028",
        "Mawhiba gifted student since 2019 (MMCAT score: 1604)",
    ]),

    *section("COMPETITIONS AND AWARDS"),
    *entry("<b>WAICY 2026</b>: Global Silver Award, High School AI Showcase Track (project: VeriSight AI)", "Dec 2026", [
        "With Hassan Sultan; the only Saudi team to medal in the High School AI Showcase Track",
    ]),
    *entry("<b>ATHKA 2024 Bronze</b>, National Olympiad for Programming &amp; AI", "Apr 2024", [
        "1 of 35 intermediate medalists, from 260,000+ registrants; reached the 298-student national final in Riyadh",
    ]),
    *entry("<b>National Math and Science Olympiad (NSMO)</b>: Finalist, Informatics", "Jun 2026", [
        "One of 108 Informatics 2 finalists from 85,000+ students; one of 55–57 to qualify for Mawhiba's First Elite Camp",
    ]),
    *entry("<b>Harvard Crimson Global Case Competition 2026</b>: Regional Qualifier, Top 10 (Middle East, Africa, Russia)",
           "Nov 2026"),
    *entry("<b>Mawhiba Informatics Spring Training Camp 2025</b>: Bronze Medal, internal contest", "Apr 2025"),
    *entry("<b>Bebras Informatics Challenge 2025</b>: Bronze Medal (national, 61,000+ participants)", "Jan 2026"),

    *section("RESEARCH AND PROJECTS"),
    *entry("<b>VeriSight AI</b>, WAICY 2026 team project, Global Silver Award ("
           + link("code", VERISIGHT_CODE) + ", " + link("live app", VERISIGHT_APP) + ")", "Nov 2026", [
        "My part: research and engineering; co-built the model, ran the experiments on 8,260 X-rays, built the live demo",
        "Framework (CEVR-Net) that checks the evidence behind a chest X-ray prediction (Predict, Challenge, Correct): "
        "feature interventions form a reliability signature, and a cost-sensitive policy reassesses only when it pays off",
        "Team-reported test on 1,764 held-out TBX11K X-rays: 99.26% accuracy, 96.95% sensitivity, AUROC 98.90%; "
        "recovery halved missed TB cases at unchanged 99.50% specificity and cut errors by 27.78%",
    ]),
    *entry("<b>Mizan: Is the Trend Real?</b> NASA Space Apps team project ("
           + link("code", MIZAN_CODE) + ", " + link("live app", MIZAN_APP) + ")", "Nov 2026", [
        "Web app that tests whether changes in NASA POWER climate data since 1981 are real trends, jumps or noise",
        "Methods: Theil-Sen slopes, Mann-Kendall test with autocorrelation correction, step-vs-trend check, false discovery rate control",
        "Calibrated on simulated data: about 5% false alarms on pure noise, compared with up to 44% for a plain trend line",
        "Across 525 tests in 15 areas of Saudi Arabia, air temperature rose in all 15 (0.24 to 0.49 &#176;C per decade); in 10 of 15 "
        "areas the sunlight trend fit equally well as a jump at NASA's 2001 data-source change",
    ]),
    *entry("<b>Retinal Image Quality Sorter</b> (" + link("code", RETINA_CODE) + ", " + link("live app", RETINA_APP) + ")",
           "2024 to present", [
        "Sorts retinal fundus photos into gradeable and ungradeable using brightness, contrast, resolution and sharpness inside "
        "the retina, and flags duplicate files",
        "Built on 1,450 clinician-graded photos from a private clinical dataset; the quality limits pass 98.5% of them and "
        "reject 97% of the same photos blurred by 2 px",
        "Grades diabetic retinopathy with pretrained ResNet18 features and logistic regression: AUC 0.997 (any retinopathy) "
        "and 0.942 (referable) on a 279-photo held-out split",
    ]),
    *entry("<b>Beyond the Streak</b>, Harvard Crimson Global Case Competition 2026, team Fortune", "Nov 2026", [
        "Led the strategy deck, the financial model and the slide design",
        "Case: Duolingo's daily users grew 23% but bookings grew only 8%",
        "Plan (“Give away the learning, sell the proof”): proctored certificates, web checkout with Pix and UPI, and "
        "pay-for-progress contracts; modeled +$120M a year by FY2029, 3-year NPV $71M",
    ]),

    *section("EXPERIENCE"),
    *entry("<b>Intern, ATHKA Winners Summer Training Program</b>, SDAIA, Riyadh", "Jul 2024 to Aug 2024", [
        "Completed 200+ hours of AI and programming training on site",
        "Built a retinal image preprocessing pipeline for a medical imaging machine learning project",
    ]),
    *entry("<b>Informatics Olympiad Training Program</b>, Mawhiba", "Nov 2024 to Nov 2026", [
        "470+ certified hours of training in algorithms, data structures and C++ toward IOI and APIO team selection, including camps "
        "at Tuwaiq Academy and KAUST",
    ]),
    *entry("<b>Program for Elite Universities (Preparation for Tamayuz)</b>, Mawhiba", "Apr 2026 to May 2026", [
        "SAT preparation, university application workshops and mentorship",
    ]),

    *section("CERTIFICATIONS"),
    Paragraph("KAUST AI Summer Program, 60 hours (2026); NVIDIA DLI: Fundamentals of Deep Learning (2024)", plain),

    *section("SKILLS AND LANGUAGES"),
    Paragraph("<b>Programming:</b> Python, C++, TypeScript, JavaScript, Go, PHP, HTML, CSS | <b>Tools:</b> Git, Astro", plain),
    Paragraph("<b>Libraries:</b> PyTorch, scikit-learn, NumPy, pandas, OpenCV, SciPy, Streamlit, Plotly", plain),
    Paragraph("<b>Languages:</b> Arabic (native), English (fluent), French (elementary)", plain),
]

out = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "public" / "cv.pdf"
doc = SimpleDocTemplate(str(out), pagesize=A4, leftMargin=LEFT, rightMargin=RIGHT, topMargin=30, bottomMargin=22,
                        title="Yousef Alsharif - CV", author="Yousef Alsharif")
doc.build(story)
print(f"wrote {out}")

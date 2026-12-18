# Usage: python3 scripts/build_library.py ~/test/Certificates/'All Certificates' .
"""Build the Library: web images from the certificates + src/content/library.ts.

Run on the device:  python3 build_library.py <Certificates dir> <repo dir>
- Every page becomes a WebP (max 1600px wide) plus a small thumbnail.
- Metadata (EXIF, GPS) is dropped: images are re-encoded from pixels only.
- The KAUST AI certificate's ID number is covered before anything is saved.
"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageOps

SRC, REPO = sys.argv[1], sys.argv[2]
OUT = os.path.join(REPO, 'public', 'library')
os.makedirs(OUT, exist_ok=True)

# slug, category, year, sort key, title, detail, issuer, files
E = [
  # ---------------- Awards ----------------
  ('hcgcc-2026', 'award', 2026, '2026-11', 'HCGCC 2026: Regional Qualifier, Top 10 (Middle East, Africa & Russia)',
   'Harvard Crimson Global Case Competition; Beyond the Streak, team Fortune', 'The Harvard Crimson and Crimson Education',
   ['1 Awards and Honors/2026 HCGCC - Regional Qualifier, Top 10.pdf']),
  ('waicy-2026', 'award', 2026, '2026-12', 'WAICY 2026: Silver Award, High School Category (AI Showcase Track)',
   'VeriSight AI, with Hassan Sultan; 6 December 2026',
   'World Artificial Intelligence Competition for Youth (WAICY)', ['1 Awards and Honors/2026 WAICY - Silver Award, AI Showcase Track.pdf']),
  ('athka-2024', 'award', 2024, '2024-04', 'ATHKA 2024: Bronze Medal, Intermediate Division',
   'National Olympiad for Programming & AI; final in Riyadh, 23–27 April 2024',
   'Mawhiba with SDAIA and the Ministry of Education',
   ['1 Awards and Honors/2024 ATHKA - 1 Bronze Medal.jpg', '1 Awards and Honors/2024 ATHKA - 2 Finals participation.jpg',
    '1 Awards and Honors/2024 ATHKA - 3 School thanks, Bronze Medal.jpg', '1 Awards and Honors/2024 ATHKA - 4 School thanks, qualified for stage 2.jpg']),
  ('spring-camp-2025', 'award', 2025, '2025-04', 'Mawhiba Informatics Spring Training Camp 2025: Bronze Medal',
   'International Olympiads bootcamp in Informatics (computer science), 54 hours',
   'Mawhiba', ['1 Awards and Honors/2025 Mawhiba Spring Camp - Bronze Medal, 54 hours.pdf']),
  ('wro-2020', 'award', 2020, '2020-01', 'World Robot Olympiad 2020: 5th place in Saudi Arabia',
   'Regular category, team Robo Fakieh (elementary school)',
   'Makkah Region Education; Abdulrahman Fakieh Model Schools',
   ['1 Awards and Honors/2020 WRO - 1 Fifth place, Makkah Education.jpg', '1 Awards and Honors/2020 WRO - 2 School thanks, fifth place.jpg']),
  # ---------------- Competitions ----------------
  ('nasa-space-apps-2026', 'competition', 2026, '2026-11', 'NASA Space Apps Challenge 2026: Galactic Problem Solver',
   'Team project (Mizan), 14–15 November 2026', 'NASA Space Apps Challenge', ['2 Competitions/2026 NASA Space Apps - Galactic Problem Solver.pdf']),
  ('nsmo-2026', 'competition', 2026, '2026-06', 'National Math & Science Olympiad (NSMO) 2026: Finalist, Informatics',
   'Passed the Cities and Governorates, Education Departments and National Teams rounds; finals, Informatics 2; '
   'qualified for the first NSMO finals elite camp',
   'Mawhiba; Makkah Region Education',
   ['2 Competitions/2026 NSMO - 4 Finals participation, Informatics 2.jpeg', '2 Competitions/2026 NSMO - 1 Passed Cities and Governorates round.pdf',
    '2 Competitions/2026 NSMO - 2 Passed Education Departments round.pdf', '2 Competitions/2026 NSMO - 3 Passed National Teams round.pdf',
    '2 Competitions/2026 NSMO - 5 Nominated from the finals to the Elite Camp.pdf',
    '2 Competitions/2026 NSMO - 6 Makkah Education, qualified for First Elite Camp.jpeg']),
  ('elo-2026', 'competition', 2026, '2026-02', 'National English Language Olympiad (ELO KSA 2026)',
   'National level, participation', 'English Language Olympia; Ministry of Education', ['2 Competitions/2026 ELO KSA - National English Olympiad.pdf']),
  ('kmc-2025', 'competition', 2025, '2025-12', 'KAUST Mathematics Competition (KMC) 2025',
   'Senior Level, 13 December 2025', 'KAUST Academy',
   ['2 Competitions/2025 KAUST Math Competition - Senior Level.pdf']),
  # Bronze 2025 per Yousef (2026-11-24); the medal certificate isn't in the folder yet.
  ('bebras', 'award', 2025, '2025-01', 'Bebras Informatics Challenge 2025: Bronze Medal',
   'National computational-thinking competition with 61,000+ participants; took part in 2023, 2024 and 2025', 'Mawhiba',
   ['2 Competitions/2025 Bebras.pdf', '2 Competitions/2024 Bebras.pdf', '2 Competitions/2023 Bebras.pdf']),
  ('kangaroo', 'competition', 2026, '2026-01', 'Kangaroo Mathematics Competition',
   'Participated in 2020, 2021, 2022, 2025 and 2026', 'Mawhiba',
   ['2 Competitions/2026 Kangaroo Math.pdf', '2 Competitions/2025 Kangaroo Math.pdf', '2 Competitions/2022 Kangaroo Math.pdf',
    '2 Competitions/2021 Kangaroo Math.pdf', '2 Competitions/2020 Kangaroo Math.pdf']),
  ('mawhoob-2023', 'competition', 2023, '2023-01', 'Mawhoob Competition 2023', 'Participation', 'Mawhiba',
   ['2 Competitions/2023 Mawhoob Competition.pdf']),
  ('madak', 'competition', 2024, '2024-06', 'Madak Space Competition',
   'Distinguished participation', 'Saudi Space Agency', ['2 Competitions/2024 Madak Space Competition - Saudi Space Agency.pdf']),
  ('fll-2022', 'competition', 2022, '2022-12', 'FIRST LEGO League 2022/2023',
   'With the Fakieh STEAM Club team (middle school)', 'Abdulrahman Fakieh Model Schools',
   ['2 Competitions/2022 FIRST LEGO League - Fakieh STEAM Club.jpg']),
  ('wro-2022', 'competition', 2022, '2022-06', 'World Robot Olympiad 2022',
   'Participation (elementary school)', 'Abdulrahman Fakieh Model Schools',
   ['2 Competitions/2022 WRO - Participation.jpg']),
  ('makkah-codes-2022', 'competition', 2022, '2022-04', 'Makkah Coding Competition 2022',
   'First Forum for STEAM Projects and AI, 3 February – 18 April 2022',
   'Office of International and Foreign Education, Makkah',
   ['2 Competitions/2022 Makkah Codes - STEAM and AI Forum.jpg']),
  ('young-researcher', 'competition', None, '0000', 'Young Researcher initiative',
   'Participation (elementary school)', 'Abdulrahman Fakieh Model Schools', ['2 Competitions/Undated Young Researcher initiative - school thanks.jpg']),
  # ---------------- Programs ----------------
  ('tamayuz-2026', 'program', 2026, '2026-10', 'Mawhiba Program for Elite Universities (Preparation for Tamayuz)',
   '56 hours, 2026', 'Mawhiba', ['3 Programs and Camps/2026 Mawhiba Tamayuz Prep - 56 hours.pdf']),
  ('kaust-ai-2026', 'program', 2026, '2026-07', 'KAUST AI Summer Program 2026',
   '60 training hours, 14–30 July 2026', 'KAUST and the Ministry of Education', ['3 Programs and Camps/2026 KAUST AI Summer Program - 60 hours.jpeg']),
  ('elite-camp-2026', 'program', 2026, '2026-08', 'Elite Camp 2026',
   'First Elite Camp after the NSMO finals; International Olympiads bootcamp in Informatics, 74 hours', 'Mawhiba', ['3 Programs and Camps/2026 Mawhiba Elite Camp - 74 hours.pdf']),
  ('elite-camp-2025', 'program', 2025, '2025-12', 'Elite Camp 2025', '100 hours', 'Mawhiba', ['3 Programs and Camps/2025 Mawhiba Elite Camp - 100 hours.pdf']),
  ('winter-camp-2025', 'program', 2025, '2025-11', 'Winter Camp 2025',
   'International Olympiads bootcamp in Informatics, 60 hours', 'Mawhiba', ['3 Programs and Camps/2025 Mawhiba Winter Camp - 60 hours.pdf']),
  ('summer-camp-2025', 'program', 2025, '2025-07', 'Summer Camp 2025',
   'International Olympiads bootcamp in Informatics, 66 hours', 'Mawhiba', ['3 Programs and Camps/2025 Mawhiba Summer Camp - 66 hours.pdf']),
  ('basic-informatics-2025', 'program', 2025, '2025-02', 'Basic Informatics Training 2025',
   '39 hours', 'Mawhiba', ['3 Programs and Camps/2025 Mawhiba Basic Informatics Training - 39 hours.pdf']),
  ('sdaia-athka-2024', 'program', 2024, '2024-08', 'ATHKA Winners Summer Training Program',
   '14 July – 1 August 2024 (AI, medical imaging project)', 'SDAIA Academy', ['3 Programs and Camps/2024 SDAIA ATHKA Winners Summer Program.pdf']),
  ('athka-training-2024', 'program', 2024, '2024-04', 'ATHKA remote training',
   '30 training hours, 5 March – 21 April 2024', 'Mawhiba with SDAIA and the Ministry of Education',
   ['3 Programs and Camps/2024 ATHKA Remote Training - 30 hours.pdf']),
  ('summer-camp-2024', 'program', 2024, '2024-07', 'Summer Camp 2024', '66 hours', 'Mawhiba', ['3 Programs and Camps/2024 Mawhiba Summer Camp - 66 hours.pdf']),
  # ---------------- Courses ----------------
  ('satr-python', 'course', 2026, '2026-04', 'Python 101–104',
   '4 courses, 11 hours, beginner to advanced', 'Tuwaiq Academy (Satr)',
   ['4 Courses/2026 Tuwaiq - Python 101.png', '4 Courses/2026 Tuwaiq - Python 102.png', '4 Courses/2026 Tuwaiq - Python 103.png', '4 Courses/2026 Tuwaiq - Python 104.png']),
  ('satr-data', 'course', 2026, '2026-04', 'Data analysis: intro, NumPy, Pandas and Matplotlib',
   '4 courses, 9 hours', 'Tuwaiq Academy (Satr)',
   ['4 Courses/2026 Tuwaiq - Introduction to data analysis.png', '4 Courses/2026 Tuwaiq - Data analysis & processing NumPy.png',
    '4 Courses/2026 Tuwaiq - Data analysis & processing Pandas.png', '4 Courses/2026 Tuwaiq - Matplotlib Data Representation.png']),
  ('satr-cpp', 'course', 2026, '2026-04', 'C++ 101–104', '4 courses, 4 hours', 'Tuwaiq Academy (Satr)',
   ['4 Courses/2026 Tuwaiq - C++ 101.png', '4 Courses/2026 Tuwaiq - C++ 102.png', '4 Courses/2026 Tuwaiq - C++ 103.png', '4 Courses/2026 Tuwaiq - C++ 104.png']),
  ('satr-iot-scratch', 'course', 2026, '2026-04', 'Intro to IoT and Scratch Level 1', '2 courses, 3 hours',
   'Tuwaiq Academy (Satr)', ['4 Courses/2026 Tuwaiq - Intro To IoT.png', '4 Courses/2026 Tuwaiq - Scratch - Level 1.png']),
  ('nvidia-dli-2024', 'course', 2024, '2024-08', 'NVIDIA DLI: Fundamentals of Deep Learning',
   'Certificate of Competency, 1 August 2024', 'NVIDIA Deep Learning Institute', ['4 Courses/2024 NVIDIA DLI - Fundamentals of Deep Learning.pdf']),
]

# The 10-digit number under the name on the KAUST AI certificate (fractions of width/height).
REDACT = {'3 Programs and Camps/2026 KAUST AI Summer Program - 60 hours.jpeg': [(0.44, 0.43, 0.64, 0.52)]}


def load(path):
    if path.lower().endswith('.pdf'):
        with tempfile.TemporaryDirectory() as d:
            subprocess.run(['pdftoppm', '-r', '150', '-png', '-f', '1', '-l', '1', '-singlefile', path, os.path.join(d, 'p')], check=True,
                           stderr=subprocess.DEVNULL)
            im = Image.open(os.path.join(d, 'p.png'))
            im.load()
            return im
    im = Image.open(path)
    im = ImageOps.exif_transpose(im)
    return im


def trim_white(im):
    """Crop the empty white margin some PDFs carry (Mawhiba pages are portrait sheets)."""
    g = im.convert('L').point(lambda v: 0 if v > 245 else 255)
    box = g.getbbox()
    if box:
        pad = 12
        box = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
        im = im.crop(box)
    return im


entries = []
for slug, cat, year, sort, title, detail, issuer, files in E:
    out_files = []
    for i, rel in enumerate(files):
        im = load(os.path.join(SRC, rel)).convert('RGB')
        for (x0, y0, x1, y1) in REDACT.get(rel, []):
            d = ImageDraw.Draw(im)
            d.rectangle([x0 * im.width, y0 * im.height, x1 * im.width, y1 * im.height], fill=(255, 255, 255))
        if rel.lower().endswith('.pdf'):
            im = trim_white(im)
        im.thumbnail((1600, 1600))
        name = f'{slug}-{i + 1}'
        im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=80, method=6)
        th = ImageOps.fit(im, (240, 170), Image.LANCZOS, centering=(0.5, 0.4))
        th.save(os.path.join(OUT, name + '-thumb.webp'), 'WEBP', quality=70, method=6)
        out_files.append({'src': f'/library/{name}.webp', 'thumb': f'/library/{name}-thumb.webp',
                          'width': im.width, 'height': im.height})
    entries.append({'slug': slug, 'category': cat, 'year': year, 'sort': sort, 'title': title,
                    'detail': detail, 'issuer': issuer, 'files': out_files})

ts = '''/**
 * Library: every certificate, transcribed from the files in test/Certificates/All Certificates.
 * Generated by build_library.py; titles and details are PROPOSED until Yousef approves
 * them in CONTENT.md ("Library").
 */

export type LibraryCategory = 'award' | 'competition' | 'program' | 'course';

export interface LibraryFile {
  src: string;
  thumb: string;
  width: number;
  height: number;
}

export interface LibraryEntry {
  slug: string;
  category: LibraryCategory;
  /** null when the certificate has no date. */
  year: number | null;
  /** YYYY-MM for ordering within a year ("0000" when undated). */
  sort: string;
  title: string;
  detail: string;
  issuer: string;
  files: readonly LibraryFile[];
}

export const library: readonly LibraryEntry[] = ''' + json.dumps(entries, ensure_ascii=False, indent=2) + ';\n'
open(os.path.join(REPO, 'src', 'content', 'library.ts'), 'w', encoding='utf-8').write(ts)
total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
print(len(entries), 'entries', sum(len(e['files']) for e in entries), 'images', round(total / 1e6, 2), 'MB')

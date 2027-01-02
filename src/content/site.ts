/**
 * Site content, transcribed word for word from CONTENT.md.
 *
 * CONTENT.md stays local (gitignored) and is the only source of facts.
 * Rules:
 *  - Never add a fact here that isn't in CONTENT.md.
 *  - A TODO in CONTENT.md becomes `null` (or an empty list) here, with a
 *    `// TODO(content): ...` comment. Components render nothing for it.
 *  - Text in `ui` is microcopy approved by Yousef.
 */

import type { Counted } from '../lib/plural';
import type { SourceKey } from './sources';

export interface Link {
  label: string;
  href: string;
}

/* ------------------------------------------------------------------ */
/* Identity                                                            */
/* ------------------------------------------------------------------ */

export interface Identity {
  name: string;
  location: string;
  school: string;
  tagline: string | null;
  githubUrl: string;
  linkedinUrl: string;
  /**
   * Email stored as two reversed parts so the address never appears as
   * plain text in the HTML. Assembled in the browser by Contact.astro.
   */
  emailReversed: { user: string; domain: string };
  cvHref: string | null;
  headshotSrc: string | null;
  goatcounterCode: string | null;
  /** Shown on the academic page's school line (CV fact, OK'd by Yousef 2026-12-12). */
  gpa: string | null;
}

export const identity: Identity = {
  name: 'Yousef Alsharif',
  location: 'Jeddah, Saudi Arabia',
  school: 'Abdulrahman Fakieh Model Schools, Grade 11, Class of 2028',
  tagline: 'High school student focused on machine learning for medical imaging.',
  githubUrl: 'https://github.com/Kuriyeatsuchi',
  linkedinUrl: 'https://www.linkedin.com/in/ykuri',
  emailReversed: { user: 'keyfirahsla', domain: 'moc.liamg' },
  cvHref: '/cv.pdf',
  headshotSrc: null, // TODO(content): headshot (none for now)
  goatcounterCode: 'kuriyeatsuchi',
  gpa: 'GPA 4.0/4.0',
};

/** About bio (4–5 sentences). */
// Yousef, 2026-12-12 ("the bio you can use for now").
export const aboutBio: string | null =
  'High school student in Jeddah focused on machine learning for medical imaging and competitive programming.';

/** Research interests (Yousef, 2026-12-12). */
export const researchInterests: string | null = 'Medical imaging, trustworthy AI, image quality assessment, time-series analysis, algorithms, AI for national security, geospatial intelligence (GEOINT), sensor fusion';

/* ------------------------------------------------------------------ */
/* Hero proof chips                                                    */
/* ------------------------------------------------------------------ */

export const proofChips: readonly string[] = [
  "WAICY '26 Global Silver", // Yousef, 2026-12-07
  "ATHKA '24 Bronze",
  "NSMO '26 Finalist",
  "Tamayuz Scholar '28",
  // TODO(content): USACO chip (add only once Gold or higher)
];

/* ------------------------------------------------------------------ */
/* Project: Mizan                                                      */
/* ------------------------------------------------------------------ */

export interface Mizan {
  title: string;
  bullets: readonly string[];
  /** Who built it (Yousef, 2026-12-12); wording PROPOSED. */
  teamCredit: string | null;
  codeUrl: string | null;
  liveAppUrl: string | null;
}

export const mizan: Mizan = {
  title: 'Mizan: Is the Trend Real?',
  teamCredit: 'Built by Yousef Jalal and Yousef Alsharif (team of four).',
  bullets: [
    'Web app that tests whether a change in NASA POWER climate data since 1981 is a real trend, an abrupt shift, or noise.',
    'Methods: Theil-Sen slopes, Mann-Kendall test with autocorrelation correction, step-vs-trend check, false discovery rate control.',
    'Calibrated on simulated data: about 5% false alarms on pure noise, compared with up to 44% for a plain trend line.',
    "Across 525 tests in 15 areas of Saudi Arabia, air temperature rose in all 15 (0.24 to 0.49 °C per decade); in 10 of 15 areas the sunlight trend fit equally well as a jump at NASA's 2001 data-source change.",
  ],
  codeUrl: 'https://github.com/Kuriyeatsuchi/Mizan',
  liveAppUrl: 'https://mizan-trends.streamlit.app',
};

/* ------------------------------------------------------------------ */
/* Project: Retinal Image Quality Sorter                               */
/* ------------------------------------------------------------------ */

export interface RetinaResults {
  anyRetinopathyAuc: number;
  anyRetinopathyCi: string | null;
  referableAuc: number;
  referableCi: string | null;
  cvRange: string | null;
}

export interface Retina {
  title: string;
  period: string;
  oneLine: string;
  whyItMatters: string | null;
  origin: string;
  stage1: string;
  stage2: string;
  /** Dataset statement. */
  data: string | null;
  /** One short result line for the project lists (the CV's wording). */
  resultLine: string | null;
  /** Shown on the site (approved by Yousef 2026-11-23). */
  results: RetinaResults | null;
  limitations: string | null;
  stack: readonly string[];
  repoUrl: string | null;
  liveAppUrl: string | null;
  disclaimer: string;
}

export const retina: Retina = {
  title: 'Retinal Image Quality Sorter',
  period: '2024 – present',
  oneLine:
    'Sorts retinal fundus photos into gradeable and ungradeable, flags duplicates, then grades diabetic retinopathy severity.',
  whyItMatters: null, // TODO(content): why it matters
  origin:
    'Grew out of the retinal image preprocessing work at the SDAIA ATHKA summer program (2024).',
  stage1:
    'Brightness, contrast, resolution and sharpness measured inside the retina; exact duplicate files flagged.',
  stage2: 'Pretrained ResNet18 as a feature extractor, plus logistic regression.',
  // Source confirmed 2026-12-26: a subset of the public APTOS 2019 set (see the project repo's README, "Data").
  data: '3,662 photos from APTOS 2019, a public Kaggle dataset by Aravind Eye Hospital (train 2,930 · validation 366 · held-out test 366).',
  resultLine: 'AUC 0.997 (any retinopathy) and 0.978 (referable) on 366 held-out photos, but it caught only 14% of referable cases at another hospital.',
  results: {
    anyRetinopathyAuc: 0.997,
    // Source: results/grader/metrics.json in the project repo.
    anyRetinopathyCi: '0.994–0.999',
    referableAuc: 0.978,
    referableCi: '0.964–0.989',
    cvRange: null, // TODO(content): repeated cross-validation range
  },
  // Source: README and results/external_validation.txt in the project repo.
  limitations:
    "On 400 photos from another hospital's dataset (DeepDRiD), the grader trained only on APTOS caught 25 of 180 referable cases (14%). One reason: in APTOS, the camera gives much of the answer away. Image size and retina diameter alone reach an AUC of 0.966 for any retinopathy. Trained instead on photos of 300 other DeepDRiD patients, the same method caught 136 of 180 (76%). It needs training photos from the cameras it will be used on.",
  // TODO(content): confirm PyTorch before adding it to the stack
  stack: ['Python', 'OpenCV', 'NumPy', 'scikit-learn'],
  repoUrl: 'https://github.com/Kuriyeatsuchi/retinal-image-quality-sorter',
  liveAppUrl: 'https://retinal-image-quality-sorter.streamlit.app',
  disclaimer: 'Research and education only. Not a medical device.',
};

/* ------------------------------------------------------------------ */
/* Project: Beyond the Streak (HCGCC 2026)                             */
/* ------------------------------------------------------------------ */

export interface HeadlineNumber {
  value: string;
  label: string;
}

export interface PlanPart {
  name: string;
  text: string;
}

export interface Hcgcc {
  title: string;
  competition: string;
  /** Short name for tight spots (the Projects menu); same wording as the Achievements line. */
  competitionShort: string;
  result: string;
  teamCredit: string;
  theCase: string;
  answerIntro: string;
  plan: readonly PlanPart[];
  headlineNumbers: readonly HeadlineNumber[];
  myRole: string | null;
  deckHref: string | null;
}

export const hcgcc: Hcgcc = {
  title: 'Beyond the Streak',
  competition: 'Harvard Crimson Global Case Competition 2026',
  competitionShort: 'HCGCC 2026',
  // LinkedIn (Yousef, 2026-12-14): top 10 of one of five regions, i.e. one of the 50 regional finalists.
  // Certificate wording (2026-12-14): Regional Qualifier, Top 10, Middle East, Africa & Russia.
  result: 'Regional Qualifier, Top\u00a010 in the Middle East, Africa & Russia', // no-break space keeps "Top 10" together
  teamCredit:
    'Team Fortune: Abdulaziz Alsaghyir, Yousef Alsharif, Abdullah Alruwais, Ahmad Alhussain',
  theCase: "Duolingo's daily users grew 23% but bookings grew only 8%.",
  answerIntro: '"Give away the learning, sell the proof," a three-part plan:',
  plan: [
    {
      name: 'Progress Intelligence',
      text: 'free level checks, progress reports in Super, and a $10 proctored certificate (~$81M modeled revenue by FY2029)',
    },
    {
      name: 'Own the Checkout',
      text: 'web checkout with Pix and UPI to cut app-store fees and reach learners without credit cards (~$16M a year)',
    },
    {
      name: 'Pay-for-Progress',
      text: 'governments and employers pay per learner and per verified progress step (~$23M revenue)',
    },
  ],
  // Values from CONTENT.md; labels are approved microcopy.
  headlineNumbers: [
    { value: '23% vs 8%', label: 'daily user growth vs bookings growth' },
    { value: '+$120M', label: 'a year by FY2029 (modeled)' },
    { value: '$71M', label: '3-year NPV (modeled)' },
  ],
  // Yousef's LinkedIn (2026-12-14).
  myRole: 'My part: I led the strategy deck, the financial model and the slide design.',
  deckHref: '/hcgcc-deck.pdf',
};

/* ------------------------------------------------------------------ */
/* Project: VeriSight AI (WAICY 2026)                                  */
/* ------------------------------------------------------------------ */

export interface Verisight {
  title: string;
  /** The GitHub repo's own description. */
  oneLine: string;
  bullets: readonly string[];
  teamCredit: string;
  myRole: string | null;
  /** The team's reported benchmark results (project description), or null. */
  results: string | null;
  /** One short result line for the project lists (home, /projects, /formal). */
  resultLine: string | null;
  /** The workstation runs untrained weights; said plainly on the page. */
  workstationNote: string;
  stack: readonly string[];
  codeUrl: string | null;
  liveAppUrl: string | null;
  disclaimer: string;
}

// PROPOSED (2026-12-04): drawn from Yousef's VeriSight materials (CONTENT.md "Project 4"), not yet approved.
export const verisight: Verisight = {
  title: 'VeriSight AI',
  oneLine:
    'A WAICY research project exploring how AI checks the evidence behind chest X-ray predictions and decides when to reassess them.',
  bullets: [
    'A framework, CEVR-Net, that checks the evidence behind a medical image prediction and decides whether to reassess it, in three stages: Predict, Challenge, Correct.',
    'Predict: a shared ResNet-18 encoder with classification and localization heads gives a disease score and an evidence map.',
    'Challenge: three feature interventions suppress the context, the suspected disease evidence and a shifted control; the responses form a 520-dimensional reliability signature.',
    'Correct: a 520–64–32–10 recovery network estimates whether each reassessment would fix or introduce an error, and a cost-sensitive policy reassesses only when the expected benefit passes a calibrated threshold.',
    'Proof of concept: active tuberculosis screening on 8,260 TBX11K chest X-rays, with 1,764 held out for the final test.',
  ],
  teamCredit: 'Team: Hassan Sultan, Yousef Alsharif',
  // Yousef (2026-12-14): he did everything code-related. Wording PROPOSED.
  myRole: 'My part: research and engineering. I studied the prior work, co-built the model with Hassan, and ran the experiments on 8,260 chest X-rays. Then I built the live demo that lets anyone see how it works.',
  // From the WAICY project description Yousef sent (2026-12-07); worded as the team's reported evaluation. PROPOSED.
  results:
    "In the team's reported evaluation on 1,764 held-out chest X-rays, VeriSight reached 99.26% accuracy, 96.95% sensitivity and 98.90% AUROC. Adaptive recovery cut missed tuberculosis cases from 10 to 5 of 164, at an unchanged 99.50% specificity. Total errors fell from 18 to 13: it fixed 10 and introduced 5. That is a small difference on one test set, and the trained weights and prediction logs aren't published, so the results can't be checked independently.",
  resultLine: '99.26% accuracy and 96.95% sensitivity on 1,764 held-out chest X-rays (team-reported).',
  workstationNote:
    'The live Reliability Workstation uses untrained weights: it shows how the system works, not its test results.',
  stack: ['Python', 'PyTorch', 'Streamlit'],
  codeUrl: 'https://github.com/Kuriyeatsuchi/VeriSight-AI',
  liveAppUrl: 'https://verisight-ai.streamlit.app',
  disclaimer: 'Research prototype only. Not a medical device.',
};

/* ------------------------------------------------------------------ */
/* Competitive programming                                             */
/* ------------------------------------------------------------------ */

export interface CpProblem {
  name: string;
  url: string;
  keyInsight: string;
  complexity: string;
}

export interface CompetitiveProgramming {
  codeforcesHandle: string | null;
  usacoDivision: string | null;
  problems: readonly CpProblem[];
}

export const competitiveProgramming: CompetitiveProgramming = {
  codeforcesHandle: 'Kuriyeatsuchi', // Yousef, 2026-12-04
  usacoDivision: null, // TODO(content): USACO division
  problems: [], // TODO(content): 2–3 favorite problems (name + link, key insight, complexity)
};

/* ------------------------------------------------------------------ */
/* Achievements and training                                           */
/* ------------------------------------------------------------------ */

export interface Achievement {
  /** null when CONTENT.md has no date for it. */
  date: string | null;
  title: string;
  detail: string | null;
  /** Results pages and news that back it up (sources.ts). */
  sources?: SourceKey;
}

/** Newest first. ONLY the items in CONTENT.md. */
export const achievements: readonly Achievement[] = [
  // Results page screenshot (Yousef, 2026-12-07); month is when the results came out.
  {
    date: 'Dec 2026',
    sources: 'waicy-2026',
    title: 'WAICY 2026: Global Silver Award, High School AI Showcase Track (VeriSight AI)',
    // LinkedIn (2026-12-14).
    detail:
      'World Artificial Intelligence Competition for Youth, with Hassan Sultan; the only Saudi team to medal in the High School AI Showcase Track.',
  },
  {
    date: 'Nov 2026',
    sources: 'hcgcc-2026',
    title: 'Harvard Crimson Global Case Competition (HCGCC) 2026: Regional Qualifier, Top 10 in the Middle East, Africa & Russia',
    detail: 'Top 10 of one of five global regions; I led the strategy deck, financial model and slide design.',
  },
  {
    date: 'Jun 2026', // LinkedIn date (Yousef, 2026-12-14),
    sources: 'nsmo-2026',
    title: 'National Math & Science Olympiad (NSMO) 2026: Finalist, Informatics',
    detail: "One of 108 finalists in the Informatics 2 track, selected from 85,000+ students; reached the final in Riyadh, then was one of 48 students to qualify for Mawhiba's First Elite Camp.",
  },
  {
    date: 'Jan 2026',
    title: 'Bebras Informatics Challenge 2025: Bronze Medal',
    detail: 'National computational-thinking competition with 61,000+ participants.',
  },
  {
    date: 'Apr 2025',
    sources: 'spring-camp-2025',
    title: 'Mawhiba Informatics Spring Training Camp 2025: Bronze Medal',
    detail: 'Internal contest of the IOI-track camp.',
  },
  {
    date: 'Apr 2024',
    sources: 'athka-2024',
    title:
      // Trailing period dropped on the site (Yousef's review, 2026-11-23).
      'ATHKA 2024 Bronze, National Olympiad for Programming & AI',
    // Medal counts from LinkedIn (2026-12-14).
    detail:
      '1 of 35 intermediate medalists, from 260,000+ registrants; reached the 298-student national final in Riyadh.',
  },
  {
    date: 'Jan 2020',
    title: 'World Robot Olympiad 2020: 5th Place in the Makkah Region (Regular Category)',
    detail: 'With team Robo Fakieh.',
  },
  // TODO(content): Tamayuz "since" date (month/year)
  {
    date: null,
    title: 'Tamayuz Scholar (Mawhiba), Class of 2028',
    // Yousef's explanation + CV fact (2026-12-12); wording PROPOSED. Admission count unconfirmed, left out.
    detail:
      "Mawhiba's selective grade-11 program for elite universities. Mawhiba gifted student since 2019 (MMCAT score: 1604).",
  },
  // TODO(content): USACO
];

export interface TrainingItem {
  name: string;
  dates: string;
  /** One line on what it involved (CV facts, OK'd 2026-12-12), or null. */
  detail?: string | null;
}

export const training: readonly TrainingItem[] = [
  // Newest first by start date; the ongoing program leads.
  {
    name: 'Mawhiba Informatics Olympiad Training Program',
    dates: 'Nov 2024 – Nov 2026',
    detail:
      '500+ certified hours of training in algorithms, data structures and C++ at camps at Tuwaiq Academy and KAUST, toward IOI and APIO team selection.',
  },
  { name: 'KAUST AI Summer Program', dates: 'Jul 2026', detail: '60 training hours.' },
  {
    name: 'Mawhiba Program for Elite Universities (Preparation for Tamayuz)',
    dates: 'Apr – May 2026',
    detail: '56 hours: SAT preparation, university application workshops and mentorship.',
  },
  { name: 'NVIDIA DLI: Fundamentals of Deep Learning', dates: 'Aug 2024' },
  {
    name: 'SDAIA ATHKA Winners Summer Training Program (AI, medical imaging project)',
    dates: 'Jul – Aug 2024',
    detail: 'Intern: 200+ hours of AI and programming training; built a retinal image preprocessing pipeline.',
  },
  {
    // LinkedIn (2026-12-14).
    name: 'ATHKA 2024 Olympiad Training (SDAIA)',
    dates: 'Dec 2023 – Apr 2024',
    detail: "250+ hours in Python, C++, algorithms and data structures, including the olympiad's official 30-hour remote training stage.",
  },
];

/* ------------------------------------------------------------------ */
/* Approved microcopy                                                  */
/* ------------------------------------------------------------------ */

export const ui = {
  meta: {
    title: 'Yousef Alsharif',
    // PROPOSED (alt text of the link-preview image)
    ogImageAlt: 'Illustration of a star with a long, thin ring of dust crossing it and two comets, on a field of stars', // PROPOSED
    // PROPOSED (2026-12-12): the tagline plus the school, so search results say what he does (under 160 characters).
    description:
      'Yousef Alsharif, high school student at Abdulrahman Fakieh Model Schools in Jeddah, Saudi Arabia, focused on machine learning for medical imaging.',
  },
  /** Two lines, rendered one per line. */
  heroSubline: ['Jeddah, Saudi Arabia', 'Abdulrahman Fakieh Model Schools · Class of 2028'],
  skipLink: 'Skip to content',
  nav: {
    projects: 'Projects',
    library: 'Library',
    status: 'Status', // PROPOSED (2026-12-04)
    achievements: 'Achievements',
    contact: 'Contact',
    // PROPOSED (theme menu under the moon)
    themes: 'Themes',
    themeNames: { default: 'Default', frost: 'Frost', aurora: 'Aurora', ember: 'Ember' },
    backgrounds: 'Backgrounds',
    // PROPOSED (screen-reader labels: the moon logo, the main menu, the language switch)
    home: 'home',
    main: 'Main',
    otherLanguage: 'العربية',
    otherLanguageLabel: 'Arabic version',
  },
  hero: {
    downloadCv: 'Download CV',
  },
  projects: {
    heading: 'Projects',
  },
  mizan: {
    meta: 'NASA Space Apps 2026 team project', // date dropped: the year was there twice (Yousef, 2026-12-04)
    code: 'Code on GitHub',
    liveApp: 'Live app',
  },
  // PROPOSED (2026-12-04)
  verisight: {
    meta: 'WAICY 2026 · Global Silver Award', // Global Silver, High School AI Showcase Track (Yousef, 2026-12-07)
    code: 'Code on GitHub',
    liveApp: 'Live app',
    stack: 'Stack',
  },
  retina: {
    // Labels and the cross-validation sentence from CONTENT.md ("Results (held-out test set)").
    results: 'Results (held-out test set)',
    anyRetinopathy: 'Any retinopathy',
    referable: 'Referable retinopathy',
    crossValidation: 'Repeated cross-validation: results vary by split',
    // Counts from CONTENT.md (Data); wording PROPOSED.
    testSet: 'Held-out test set: 366 photos, 167 with retinopathy (137 referable).',
    limitations: 'What broke',
    stage1: 'Stage 1, quality',
    stage2: 'Stage 2, grading',
    data: 'Data', // PROPOSED (2026-12-12)
    stack: 'Stack',
    code: 'Code on GitHub',
    liveApp: 'Live app',
  },
  // Field labels from CONTENT.md; platform names as plain text.
  cp: {
    heading: 'Competitive programming',
    codeforces: 'Codeforces',
    usaco: 'USACO',
    keyInsight: 'Key insight',
    complexity: 'Complexity',
  },
  hcgcc: {
    theCase: 'The case',
    ourAnswer: 'Our answer',
    openDeck: 'Open the deck (PDF)',
    downloadDeck: 'Download the deck (PDF)',
    slideAlt:
      'Executive summary slide from the Beyond the Streak deck: the situation, four root issues, an external environment (PEST) analysis, the three-move strategy and the bottom line',
  },
  achievements: {
    heading: 'Achievements',
    training: 'Training',
    sources: { official: 'Official results', results: 'Results', background: 'Background' },
    /** Shown after a link whose page is in the other language. */
    sourceOtherLang: '(Arabic)',
  },
  contact: {
    heading: 'Contact',
    email: 'Email',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    downloadCv: 'Download CV',
    noJsEmail: "Turn on JavaScript to see the email address. It's also listed in the CV.",
  },
  notFound: {
    heading: 'Page not found',
    body: "This page doesn't exist.",
    home: 'Back to home',
  },
  footer: 'Yousef Alsharif',

  /* -------------------------------------------------------------- */
  /* PROPOSED copy (CONTENT.md "Proposed copy"), NOT approved yet.   */
  /* Don't merge to main until Yousef approves or edits these.       */
  /* -------------------------------------------------------------- */
  pages: {
    allProjects: 'All projects',
    nextProject: 'Next project',
    navLabel: 'Projects',
  },
  verisightDemo: {
    // PROPOSED: labels from CONTENT.md "Project 4"; awaiting Yousef's approval.
    heading: 'How CEVR-Net checks a prediction',
    intro:
      'The three stages, step by step, on a chest X-ray drawn by code. No model runs here: it shows how the system works, not its results.',
    imageLabel: 'A chest X-ray drawn by code, with the current stage drawn over it',
    stages: { predict: 'Predict', challenge: 'Challenge', correct: 'Correct' },
    stagesLabel: 'Stage',
    predictText: 'A shared ResNet-18 encoder gives a disease score and a 32 × 32 evidence map of where the model looked.',
    challengeText:
      'Three feature interventions each hide one part of the picture. How the prediction responds forms a 520-dimensional reliability signature.',
    interventions: { context: 'Suppress context', evidence: 'Suppress evidence', control: 'Shifted control' },
    interventionsLabel: 'Intervention',
    signature: 'Reliability signature, 520 values',
    signatureNote: 'One signature combines all three interventions, so it stays the same whichever one you view. This picture is an illustration, not model output.',
    correctText:
      'A 520–64–32–10 recovery network estimates whether a reassessment would fix or introduce an error. A cost-sensitive policy reassesses only when the expected benefit passes a calibrated threshold.',
    network: 'Recovery network, 520–64–32–10',
    newExample: 'New example',
    noscript: 'Turn on JavaScript to see the walk-through.',
  },
  formal: {
    // PROPOSED (2026-12-12): the formal page's labels.
    research: 'Research interests',
    link: 'Academic',
    title: 'Academic page',
    // PROPOSED (2026-12-14): the formal page's own search description.
    description:
      'Academic page of Yousef Alsharif: projects with figures, achievements, training and open-source contributions.',
    openSource: 'Open source',
    openSourceNote: 'Merged pull requests to other projects, loaded live from GitHub.',
    loading: 'Loading from GitHub…',
    failed: "Couldn't reach GitHub right now.",
    seeOnGithub: 'See them on GitHub',
    showMore: 'Show more',
    // PROPOSED (2026-12-12): the live count on the home page's Open source section.
    count: '{prs} merged pull requests to {repos} other projects' as Counted,
    merged: 'merged',
    fullSite: 'Full site',
  },
  mizanLab: {
    heading: 'The false-alarm lab',
    intro:
      'Climate data has memory: a warm year makes the next one more likely to be warm. A plain trend line treats every year as independent, so it finds trends in data that has none. Every series below is pure noise. Turn up the memory and count how often each test is fooled.',
    chartLabel: 'One 45-year series of pure noise, 1981 to 2025, with a straight trend line fitted through it',
    slider: 'Memory between years',
    sliderHelp: '0 means each year is independent; 0.9 means each year mostly repeats the last.',
    run: 'Run 400 new series',
    newExample: 'New example',
    plain: 'Plain trend line',
    corrected: 'Corrected test',
    falseAlarms: 'false alarms' as Counted,
    of: 'of',
    notRun: 'Running',
    trendFound: 'trend found',
    noTrend: 'no trend',
    fooled: 'fooled',
    legendFooled: 'Fooled: called noise a trend',
    legendCorrect: 'Correct: no trend',
    note: "A fair test is fooled about 5% of the time. This in-browser version is simpler than Mizan's full pipeline, so expect it to drift higher when the memory is very strong.",
    noscript: 'Turn on JavaScript to run the lab.',
  },
  retinaGate: {
    heading: 'The quality gate',
    intro:
      'A model can only grade what it can see. Before grading, each photo is measured inside the retina for brightness, contrast and sharpness. The limits come from 1,450 clinician-graded photos, and 98.5% of them pass. Try the examples, ruin one with the sliders, or check your own.',
    imageLabel: 'The photo being checked, changed by the settings beside it',
    sourcesLabel: 'Photos',
    samples: { clear: 'Clear photo', blurry: 'Out of focus', dark: 'Too dark' },
    yourPhoto: 'Your photo',
    dropHere: 'Or drop a photo here',
    privacy: 'Your photo is checked in your browser and never uploaded.',
    exposure: 'Exposure',
    contrast: 'Contrast',
    blur: 'Blur',
    reset: 'Reset sliders',
    tableCaption: 'Quality checks for the photo',
    check: 'Check',
    value: 'Value',
    allowed: 'Allowed',
    to: 'to', // between two numbers: 45 to 150
    result: 'Result',
    brightness: 'Brightness',
    contrastCheck: 'Contrast',
    sharpness: 'Sharpness',
    pass: 'Pass',
    fail: 'Fail',
    verdictOk: 'Gradeable',
    verdictBad: 'Ungradeable',
    reasons: { 'too dark': 'too dark', 'too bright': 'too bright', 'too flat': 'too flat', 'too blurry': 'too blurry' },
    notFundus: "This doesn't look like a retina photo, so the result may not mean much.",
    unreadable: "Couldn't read that image.",
    fingerprint: 'Fingerprint',
    duplicate: 'exact duplicate of the original',
    notDuplicate: 'not a duplicate',
    note: 'Exact duplicates share a fingerprint, so changing any setting changes it.',
    credit: 'Example photos: APTOS 2019 Blindness Detection dataset (Kaggle), Aravind Eye Hospital.',
    noscript: 'Turn on JavaScript to try the quality gate.',
  },
  eyeGate: {
    hint: 'Drag a retina photo onto the eye to check its quality.',
    tapHint: 'Tap a retina photo to give it to the eye.',
    samplesLabel: 'Example retina photos',
    sampleAlt: { clear: 'Clear retina photo', blurry: 'Out-of-focus retina photo', dark: 'Too-dark retina photo' },
    panelLabel: 'Quality check',
    // PROPOSED (phones: the shapes under the hero buttons)
    shapesHint: 'Tap a small shape to bring it to the middle. Tap the big one to interact with it.', // PROPOSED wording (4 shapes, 2026-12-04)
    done: 'Done',
    shortOk: 'Gradeable', // phones: the result under the eye
    shortBad: 'Ungradeable',
    more: 'Open the full quality gate',
  },
  library: {
    heading: 'Library',
    intro: 'Every certificate in one place. Open an entry to see the original.',
    entries: 'entries' as Counted,
    searchLabel: 'Search the library',
    searchPlaceholder: 'Search by name, issuer or year',
    filterLabel: 'Filter by type',
    listLabel: 'Certificates',
    all: 'All',
    plural: { award: 'Awards', competition: 'Competitions', program: 'Programs', course: 'Courses' },
    singular: { award: 'Award', competition: 'Competition', program: 'Program', course: 'Course' },
    undated: 'Undated',
    viewOne: 'View certificate',
    viewMany: 'View {n} certificates' as Counted,
    showing: 'Showing {shown} of {total}',
    noMatch: 'Nothing in this filter.',
    noMatchQuery: 'Nothing matches “{q}”.',
    certificate: 'certificate',
    previous: 'Previous',
    next: 'Next',
    keysHint: 'Arrow keys move between certificates; Esc closes.',
    openFull: 'Open full size',
    close: 'Close',
    seeAll: 'See every certificate in the Library',
  },
  hcgccBuilder: {
    heading: 'Build the answer',
    intro: 'Switch each part of the plan on to see how much it adds to the modeled revenue.',
    on: 'On',
    off: 'Off',
    totalLabel: 'of +$120M a year by FY2029 (modeled)',
  },
  // PROPOSED (2026-12-04): the live Status page (/status). Data comes live from GitHub and Codeforces.
  status: {
    heading: 'Status',
    description: "Yousef Alsharif's live stats from GitHub and Codeforces.",
    loading: 'Live stats (loading…)',
    updated: 'Live stats (updated {t})', // Yousef's wording, 2026-12-04
    stale: 'Live stats (saved copy from {t})',
    // PROPOSED (2026-12-18): when GitHub sends the PRs but not the recent activity.
    partial: "Live stats (updated {t}; GitHub's recent activity didn't load)",
    failed: "Couldn't reach {site} just now.",
    retry: 'Try again',
    refresh: 'Refresh',
    layout: 'Mode',
    layoutBoard: 'Board',
    layoutCards: 'Cards',
    online: 'Online',
    away: 'Away',
    offline: 'Offline',
    onLaptop: 'on my laptop now',
    laptopSeen: 'last seen on my laptop {t}',
    lastGithub: 'last GitHub activity {t}',
    lastCodeforces: 'last Codeforces submission {t}',
    activity: 'Activity, last {n} days',
    daysAgo: '{n} days ago',
    today: 'Today',
    github: 'GitHub',
    codeforces: 'Codeforces',
    openPrs: 'Open pull requests',
    mergedPrs: 'Merged pull requests',
    mergedSummary: '{n} merged in {r} repos' as Counted,
    mergedInto: 'Merged into',
    latestMerged: 'Latest merged',
    opened: 'opened {t}',
    merged: 'merged {t}',
    draft: 'draft',
    none: 'None right now.',
    repos: 'Repos',
    open: 'Open',
    rating: 'Rating',
    maxRating: 'Max',
    contests: 'Contests',
    unrated: 'Unrated',
    lastContest: 'Last contest',
    place: 'place {n}',
    solvedIn: 'Solved in the contest',
    noneSolved: 'No problems solved in the contest.',
    latestSubmissions: 'Latest submissions',
    ranks: {
      newbie: 'Newbie',
      pupil: 'Pupil',
      specialist: 'Specialist',
      expert: 'Expert',
      'candidate master': 'Candidate master',
      master: 'Master',
      'international master': 'International master',
      grandmaster: 'Grandmaster',
      'international grandmaster': 'International grandmaster',
      'legendary grandmaster': 'Legendary grandmaster',
    },
    verdicts: {
      OK: 'Accepted',
      WRONG_ANSWER: 'Wrong answer',
      TIME_LIMIT_EXCEEDED: 'Time limit exceeded',
      MEMORY_LIMIT_EXCEEDED: 'Memory limit exceeded',
      RUNTIME_ERROR: 'Runtime error',
      COMPILATION_ERROR: 'Compilation error',
      IDLENESS_LIMIT_EXCEEDED: 'Idleness limit exceeded',
      PARTIAL: 'Partial',
      SKIPPED: 'Skipped',
      CHALLENGED: 'Hacked',
      TESTING: 'Testing',
    },
    noscript: 'This page needs JavaScript to load the live data. My profiles:',
  },
} as const;

/** The shape of `ui` with every string widened, so the Arabic copy (site.ar.ts) can match it. */
type Widen<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { readonly [K in keyof T]: Widen<T[K]> };
export type Ui = Widen<typeof ui>;

/* ------------------------------------------------------------------ */
/* Project pages (order on the home page and in "Next project")        */
/* ------------------------------------------------------------------ */

export interface ProjectPage {
  slug: 'verisight' | 'mizan' | 'retina' | 'hcgcc';
  title: string;
  meta: string;
  line: string;
  /** One result, shown under the line on the home page (2026-12-12). From CONTENT.md. */
  result: string | null;
}

export const projectPages: readonly ProjectPage[] = [
  { slug: 'verisight', title: verisight.title, meta: ui.verisight.meta, line: verisight.oneLine, result: verisight.resultLine },
  { slug: 'mizan', title: mizan.title, meta: ui.mizan.meta, line: mizan.bullets[0] ?? '', result: mizan.bullets[2] ?? null },
  { slug: 'retina', title: retina.title, meta: retina.period, line: retina.oneLine, result: retina.resultLine },
  { slug: 'hcgcc', title: hcgcc.title, meta: `${hcgcc.competition} · ${hcgcc.result}`, line: hcgcc.theCase, result: hcgcc.headlineNumbers[1] ? `${hcgcc.headlineNumbers[1].value} ${hcgcc.headlineNumbers[1].label}` : null },
];

/** Modeled revenue by part (CONTENT.md "Our answer" and "Model"), in $M. */
export const hcgccModel = {
  totalM: 120,
  parts: [
    { name: 'Progress Intelligence', amountM: 81 },
    { name: 'Own the Checkout', amountM: 16 },
    { name: 'Pay-for-Progress', amountM: 23 },
  ],
} as const;

export type HcgccModel = Widen<typeof hcgccModel>;

import type { QuestionCategory } from '../types'

export interface MockSectionConfig {
  id: string
  name: string
  categories: Exclude<QuestionCategory, 'mixed' | 'missed'>[]
  defaultQuestions: number
  defaultMinutes: number
  note?: string
}

export interface MockExamPattern {
  slug: 'tcs' | 'infosys' | 'wipro' | 'deloitte' | 'hcltech'
  companyName: string
  examName: string
  tier: string
  officialTotalMinutes: number
  negativeMarkingDefault: boolean
  strictSectionLock: boolean
  noBackNavigation: boolean
  sourceName: string
  sourceUrl: string
  lastUpdated: string
  verificationNote: string
  patternStatus: 'reported_pattern' | 'invite_variable'
  sections: MockSectionConfig[]
}

/**
 * Campus placement examination patterns compiled from published 2026 prep guides
 * and drive reports. Recruiters frequently adjust exact section counts per drive;
 * always verify against your official assessment invitation.
 */
export const MOCK_EXAM_PATTERNS: MockExamPattern[] = [
  {
    slug: 'tcs',
    companyName: 'TCS',
    examName: 'TCS NQT (Integrated)',
    tier: 'Ninja / Digital / Prime',
    officialTotalMinutes: 190,
    negativeMarkingDefault: false,
    strictSectionLock: true,
    noBackNavigation: true,
    sourceName: 'GeeksforGeeks TCS NQT Guide & PrepInsta 2026 Syllabus',
    sourceUrl: 'https://www.geeksforgeeks.org/competitive-exam-experiences/tcs-nqt-exam-preparation-and-guide/',
    lastUpdated: '2026-07-09',
    verificationNote:
      'Integrated Foundation (75 min, ~65 Qs) + Advanced Quant/Reasoning (25 min, ~15 Qs) + Coding (90 min, 2 problems) reported. No negative marking; question locking enabled.',
    patternStatus: 'reported_pattern',
    sections: [
      {
        id: 'tcs-verbal',
        name: 'Foundation · Verbal Ability',
        categories: ['grammar', 'vocab', 'corporate'],
        defaultQuestions: 6,
        defaultMinutes: 8,
        note: 'Full exam reports ~25–26 min for verbal comprehension, grammar & communication.',
      },
      {
        id: 'tcs-quant',
        name: 'Foundation · Numerical Ability',
        categories: ['quant'],
        defaultQuestions: 6,
        defaultMinutes: 8,
        note: 'Full exam reports ~20 Qs in 25 min.',
      },
      {
        id: 'tcs-reasoning',
        name: 'Foundation · Reasoning Ability',
        categories: ['reasoning'],
        defaultQuestions: 6,
        defaultMinutes: 8,
        note: 'Full exam reports ~20 Qs in 25 min.',
      },
      {
        id: 'tcs-advanced',
        name: 'Advanced · Quant, Reasoning & Core',
        categories: ['quant', 'reasoning', 'core'],
        defaultQuestions: 6,
        defaultMinutes: 10,
        note: 'Digital/Prime qualifier; coding is practiced separately in the Coding Arena.',
      },
    ],
  },
  {
    slug: 'infosys',
    companyName: 'Infosys',
    examName: 'Infosys SE / DSE / SP',
    tier: 'System Engineer · DSE · SP',
    officialTotalMinutes: 100,
    negativeMarkingDefault: false,
    strictSectionLock: true,
    noBackNavigation: false,
    sourceName: 'InfySkill Infosys 2026 Pattern & HackWithInfy Reports',
    sourceUrl: 'https://www.infyskill.in/guides/infosys-exam-pattern',
    lastUpdated: '2026-11-30',
    verificationNote:
      'Infosys does not publicly publish fixed test counts. SE drives typically run ~100 min across Reasoning, Mathematical Ability, Verbal, and Pseudocode; DSE/SP runs a 3-hour coding test (3 problems).',
    patternStatus: 'invite_variable',
    sections: [
      {
        id: 'infy-reasoning',
        name: 'Logical Reasoning',
        categories: ['reasoning'],
        defaultQuestions: 5,
        defaultMinutes: 8,
      },
      {
        id: 'infy-math',
        name: 'Mathematical Ability',
        categories: ['quant'],
        defaultQuestions: 5,
        defaultMinutes: 10,
      },
      {
        id: 'infy-verbal',
        name: 'Verbal Ability',
        categories: ['grammar', 'vocab'],
        defaultQuestions: 5,
        defaultMinutes: 6,
      },
      {
        id: 'infy-pseudo',
        name: 'Pseudocode & Core CS',
        categories: ['core'],
        defaultQuestions: 5,
        defaultMinutes: 7,
      },
    ],
  },
  {
    slug: 'wipro',
    companyName: 'Wipro',
    examName: 'Wipro Elite NTH (NLTH)',
    tier: 'Project Engineer',
    officialTotalMinutes: 128,
    negativeMarkingDefault: false,
    strictSectionLock: true,
    noBackNavigation: false,
    sourceName: 'GUVI & InfySkill Wipro Elite NTH 2026 Guides',
    sourceUrl: 'https://www.guvi.in/blog/wipro-elite-nth-exam-pattern/',
    lastUpdated: '2026-11-30',
    verificationNote:
      'Reported baseline: Aptitude (~48 min), Written Communication/Essay (20 min — practice in Speaking & Essay), and Coding (60 min, 2 problems). Exact counts vary by drive invite.',
    patternStatus: 'invite_variable',
    sections: [
      {
        id: 'wipro-quant',
        name: 'Quantitative Ability',
        categories: ['quant'],
        defaultQuestions: 5,
        defaultMinutes: 6,
      },
      {
        id: 'wipro-logic',
        name: 'Logical Reasoning',
        categories: ['reasoning'],
        defaultQuestions: 5,
        defaultMinutes: 6,
      },
      {
        id: 'wipro-verbal',
        name: 'Verbal & Written Style',
        categories: ['grammar', 'vocab', 'corporate'],
        defaultQuestions: 5,
        defaultMinutes: 6,
      },
    ],
  },
  {
    slug: 'deloitte',
    companyName: 'Deloitte',
    examName: 'Deloitte NLA',
    tier: 'Analyst / Technology',
    officialTotalMinutes: 90,
    negativeMarkingDefault: false,
    strictSectionLock: false,
    noBackNavigation: false,
    sourceName: 'PrepInsta Deloitte NLA 2026 & Knowledge Gate AI Guide',
    sourceUrl: 'https://prepinsta.com/deloitte-nla/syllabus/',
    lastUpdated: '2026-10-29',
    verificationNote:
      'Reported 90-min test with Quantitative (10), Logical (12), English (13), Technical MCQ (30), and Coding (2). Some drives also include Versant-style spoken English checks.',
    patternStatus: 'reported_pattern',
    sections: [
      {
        id: 'del-quant',
        name: 'Quantitative Ability',
        categories: ['quant'],
        defaultQuestions: 4,
        defaultMinutes: 6,
      },
      {
        id: 'del-logic',
        name: 'Logical Reasoning',
        categories: ['reasoning'],
        defaultQuestions: 5,
        defaultMinutes: 7,
      },
      {
        id: 'del-english',
        name: 'English & Workplace Comm',
        categories: ['grammar', 'vocab', 'corporate'],
        defaultQuestions: 5,
        defaultMinutes: 6,
      },
      {
        id: 'del-tech',
        name: 'Technical Skills (MCQ)',
        categories: ['core'],
        defaultQuestions: 6,
        defaultMinutes: 8,
      },
    ],
  },
  {
    slug: 'hcltech',
    companyName: 'HCLTech',
    examName: 'HCLTech GET Online Assessment',
    tier: 'Graduate Engineer Trainee',
    officialTotalMinutes: 90,
    negativeMarkingDefault: false,
    strictSectionLock: false,
    noBackNavigation: false,
    sourceName: 'Unstop HCL Exam Pattern & Knowledge Gate AI Drive Guide',
    sourceUrl: 'https://www.knowledgegate.ai/blog/hcltech-recruitment-process-and-test-pattern-stage-by-stage',
    lastUpdated: '2026-10-30',
    verificationNote:
      'HCLTech invitations vary by role and campus drive. Reported typical layout: Quantitative (15–20), Logical (15–20), Verbal (10–15), and Technical Knowledge (15–20) totaling ~90 min.',
    patternStatus: 'invite_variable',
    sections: [
      {
        id: 'hcl-quant',
        name: 'Quantitative Aptitude',
        categories: ['quant'],
        defaultQuestions: 5,
        defaultMinutes: 7,
      },
      {
        id: 'hcl-logic',
        name: 'Logical Reasoning',
        categories: ['reasoning'],
        defaultQuestions: 5,
        defaultMinutes: 7,
      },
      {
        id: 'hcl-verbal',
        name: 'Verbal Ability',
        categories: ['grammar', 'vocab'],
        defaultQuestions: 4,
        defaultMinutes: 6,
      },
      {
        id: 'hcl-tech',
        name: 'Technical Knowledge',
        categories: ['core'],
        defaultQuestions: 5,
        defaultMinutes: 8,
      },
    ],
  },
]

export interface MockSectionResult {
  sectionId: string
  name: string
  total: number
  answered: number
  correct: number
  wrong: number
  score: number
  maxScore: number
  accuracy: number
  timeUsedSec: number
  timeLimitSec: number
}

export interface MockExamReport {
  id: string
  companySlug: MockExamPattern['slug']
  companyName: string
  examName: string
  simulationMode: 'verified_bank' | 'mixed_ai_simulation'
  negativeMarking: boolean
  completedAt: string
  totalQuestions: number
  answered: number
  correct: number
  wrong: number
  rawScore: number
  maxScore: number
  accuracy: number
  totalTimeSec: number
  sections: MockSectionResult[]
}

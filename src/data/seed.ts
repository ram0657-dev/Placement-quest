import type { CompanyPattern, PlacementTrend, Question, RoadmapTask } from '../types'

export const RANKS = [
  'Freshman Rookie',
  'Campus Contender',
  'Logic Explorer',
  'Aptitude Ace',
  'Clear Speaker',
  'Offer Ready',
  'Interview Lead',
  'Drive Legend',
]

export function calcLevel(xp: number) {
  let level = 1
  let rem = xp
  let need = 120
  while (rem >= need) {
    rem -= need
    level++
    need = Math.round(120 * Math.pow(1.18, level - 1))
  }
  return { level, rem, need, rank: RANKS[Math.min(level - 1, RANKS.length - 1)] }
}

export const PLACEMENT_OFFICER_MSG = `Respected Sir/Madam,

I am preparing actively for the upcoming February 2027 campus placement drives. Could you please share the tentative schedule, list of visiting companies, and any specific eligibility criteria or assessment patterns we should focus on?

Thank you for your guidance and support.

Best regards,
Abhiram Krishna
B.Tech, Sreenidhi Institute of Science and Technology (SNIST)`

export const SKILL_DEMAND = [
  { name: 'Java', value: 57, max: 60 },
  { name: 'Analytical Skills', value: 44, max: 60 },
  { name: 'AWS / Cloud', value: 42, max: 60 },
  { name: 'AI (General)', value: 36, max: 60 },
  { name: 'SQL', value: 32, max: 60 },
  { name: 'Python', value: 26, max: 60 },
]

export const AI_FRESHER_ROLES = [
  { role: 'AI/ML Engineer', share: 28 },
  { role: 'Data Analyst', share: 24 },
  { role: 'Prompt Engineer', share: 12 },
  { role: 'AI Operations', share: 10 },
  { role: 'Data Scientist', share: 9 },
  { role: 'GenAI Developer', share: 7 },
  { role: 'AI QA & Testing', share: 5 },
]

export const COMPANY_PATTERNS: CompanyPattern[] = [
  {
    slug: 'tcs',
    name: 'TCS NQT',
    tier: 'Ninja / Digital / Prime · ~24k FY27',
    eligibility: '60% aggregate in 10th/12th/diploma/degree, no active backlogs, gap ≤ 24 months, full-time only, age 18–28.',
    rounds:
      'Integrated 190m test: Part A Foundation (75m: Numerical 25m, Verbal 25m, Reasoning 25m) → Part B Advanced (115m: Adv Quant+Reasoning 25m + 2 Coding Qs/90m). Non-adaptive, no negative marking, on-screen calc only.',
    compensation: 'Ninja ₹3.36L · Digital/Prime ₹7–12L (~65% trend)',
    key_focus: ['DSA', 'Aptitude', 'Verbal', 'Calc Speed'],
  },
  {
    slug: 'infosys',
    name: 'Infosys',
    tier: 'SE · DSE · SP · 20k+ FY27',
    eligibility: 'No active backlogs, ready to relocate. Infosys maintained a 20,000+ fresher target for FY27.',
    rounds:
      'SE (~100m · 5 sections): Reasoning, Math, Verbal, Pseudocode (bitwise/loops/recursion) & Numerical Puzzles. DSE/SP/HackWithInfy 2026: 3 coding Qs in 3 hrs (Easy, Greedy, DP/Graphs).',
    compensation: 'DSE ~₹6.25L · SP ~₹9.5L+',
    key_focus: ['Pseudocode', 'Bitwise', 'Greedy', 'DP/Graphs'],
  },
  {
    slug: 'cognizant',
    name: 'Cognizant GenC',
    tier: '3 Skill Clusters',
    eligibility: 'Compulsory Spoken English, aptitude & technical cluster tests.',
    rounds:
      'AI-scored Spoken English elimination (~60 tasks) → Aptitude (~80 Qs: ~25 Quant, ~35 Logical, ~20 Verbal) → Cluster Test: C1 (Java, ANSI SQL, Web) · C2 (Python, ANSI SQL, Cloud) · C3 (C#, ANSI SQL, Web).',
    compensation: 'GenC ₹4L · GenC Next ₹6.75L+',
    key_focus: ['ANSI SQL', 'Java/Python', 'Cloud', 'Spoken English'],
  },
  {
    slug: 'accenture',
    name: 'Accenture',
    tier: 'Cognitive + Gamified',
    eligibility: 'Automated assessment scoring across all stages.',
    rounds:
      'Psychometric (54 Qs/20m) → Gamified Cognitive (3 games/20m) → Tech MCQs (45 Qs/45m: Network, Security, Cloud, Pseudocode, MS Office) → Coding + Comm.',
    compensation: 'ASE / AASE ₹4.5–6.5L',
    key_focus: ['Cloud', 'Security', 'Pseudocode', 'Gamified Logic'],
  },
  {
    slug: 'wipro',
    name: 'Wipro Elite NTH',
    tier: 'On-Demand FY27 · Turbo',
    eligibility: 'No active backlog. Wipro stated FY27 fresher hiring is "completely on demand" with no fixed quota.',
    rounds:
      'Aptitude (~48 Qs/48m) → NLP-scored Essay (20m, 200–260 words — avoid contractions!) → 2 Coding Qs (60m).',
    compensation: 'Elite ₹3.5–4L · Turbo ~₹6.5L',
    key_focus: ['Formal Essay', 'No Contractions', 'Aptitude', 'Coding'],
  },
  {
    slug: 'hcltech',
    name: 'HCLTech',
    tier: 'GET · 10k–11k FY27',
    eligibility: 'Strong CS/engineering fundamentals. Management projected 10,000–11,000 graduate hires for FY27.',
    rounds:
      'Aptitude + Verbal + Reasoning → Core CS / Tech Fundamentals MCQs (DBMS, OS, Cloud, OOP) → Basic Coding → Technical & HR interviews.',
    compensation: 'GET ₹3.6–4.5L · Specialist higher',
    key_focus: ['Core CS', 'Cloud', 'SQL', 'Problem Solving'],
  },
  {
    slug: 'zoho',
    name: 'Zoho',
    tier: '5-Round Craft',
    eligibility: 'No fixed % cutoff — pure problem-solving & debugging skill.',
    rounds:
      'Written (Aptitude + C Output: pointers/strings/matrices) → Basic Coding (5–8 probs) → OOP Mini-App (~3h, booking/parking) → Tech HR → HR.',
    compensation: '₹6.5–10L+',
    key_focus: ['C Pointers', 'OOP Design', 'Mini-App', 'Debugging'],
  },
]

export const PLACEMENT_TRENDS: PlacementTrend[] = [
  {
    id: 'nasscom-fy26-315b',
    title: 'India tech hits $315B revenue; 2.3% net headcount growth',
    category: 'Industry Outlook',
    summary:
      'NASSCOM Annual Strategic Review 2026 estimates $315B FY26 revenue (+6.1% YoY), $10–12B AI-driven revenue, and 2M+ professionals upskilled in AI. Hiring is selective and capability-driven.',
    source_name: 'NASSCOM FY26(E) · Feb/Nov 2026',
    source_url: 'https://www.innovativeacademy.in/blog/india-cloud-jobs-2027-nasscom-fy26-data',
    metric_label: 'AI Revenue',
    metric_value: '$10–12B',
  },
  {
    id: 'it-firms-fy27-targets',
    title: 'FY27 fresher targets: TCS ~24k, Infosys 20k+, HCLTech 10–11k',
    category: 'Hiring Volume',
    summary:
      'TCS reported ~24,000–25,000 fresher offers in H1 FY27, Infosys kept its 20,000+ target, HCLTech expects 10,000–11,000 hires, and Wipro is hiring completely on demand.',
    source_name: 'Masai / PTI / Moneycontrol · Dec 2026',
    source_url: 'https://www.masaischool.com/blog/fresher-hiring-2027-it-services-what-to-expect/',
    metric_label: 'Top 3 FY27',
    metric_value: '~55k+',
  },
  {
    id: 'gcc-vs-it-2027',
    title: 'GCCs rise to 11% of fresher hiring; AI roles pay 20–25% more',
    category: 'GCC & Pay',
    summary:
      'Global Capability Centres grew from 8% → 11% of fresher hiring while traditional IT fell 32% → 24%. Deloitte India reports 20–25% pay premiums for AI & data skills; ~60% prefer internship proof.',
    source_name: 'justinterview / Deloitte · Nov–Dec 2026',
    source_url: 'https://justinterview.ai/resources/what-to-assess-when-hiring-freshers-2027',
    metric_label: 'GCC Share',
    metric_value: '8% → 11%',
  },
  {
    id: 'hyderabad-ai-jobs-2027',
    title: 'AI Engineer is Hyderabad’s fastest-growing role; +19% fresher AI/ML',
    category: 'AI & Local Hub',
    summary:
      'LinkedIn reported AI Engineer as the #1 fastest-growing role in Hyderabad, with India adding 311,000 AI-related jobs since 2023. foundit places Hyderabad among the top 3 AI-led fresher hubs.',
    source_name: 'LinkedIn / Naukri / foundit · Dec 2026',
    source_url: 'https://www.masaischool.com/resources/ai-jobs-in-india-2027',
    metric_label: 'Fresher AI/ML',
    metric_value: '+19% YoY',
  },
  {
    id: 'nasscom-aiml-skills-2026',
    title: 'AI/ML, Cloud & Cyber drive ~65% of India tech demand',
    category: 'Skill Demand',
    summary:
      'Per 1,000 postings: Java (57), Analytical Skills (44), AWS/Cloud (42), AI General (36), SQL (32), Python (26). Legacy manual QA & IT support continue shrinking.',
    source_name: 'NASSCOM / foundit · Dec 2026',
    source_url: 'https://cyberdefence.org.in/blog/it-job-market-2027-india-outlook/',
    metric_label: 'Core Triad',
    metric_value: '~65%',
  },
  {
    id: 'nasscom-ai-native-2026',
    title: 'New 2027 assessment standard: No-AI fundamentals + AI judgment',
    category: 'Interviews',
    summary:
      'Companies increasingly pair a short no-AI core screen with AI-assisted coding/debugging rounds that grade framing, verification, and clear verbal explanation.',
    source_name: 'justinterview / Interview Cake · Dec 2026',
    source_url: 'https://www.interviewcake.com/ai-assisted-coding-interview',
    metric_label: 'Ready Rate',
    metric_value: '16% Gen Z',
  },
]

export const JAM_TOPICS = [
  { t: 'AI in Everyday Student Life', tip: '1 real example of AI saving time + 1 thing humans still do better.' },
  { t: 'Should Remote Work Stay Forever?', tip: 'Contrast flexibility vs. team bonding, then pick your clear side.' },
  { t: 'One Skill Every Graduate Needs in 2027', tip: 'Name it, explain with an analogy, say how you practice it daily.' },
  { t: 'Failure Is a Better Teacher Than Success', tip: 'Share one short setback and what habit changed afterward.' },
  { t: 'Speak 1 Minute About Your College (Day 3 Task)', tip: 'Highlight SNIST environment, NSS/clubs, and what you built or learned.' },
]

export const HR_PROMPTS = [
  { t: 'Tell me about yourself.', tip: 'Present (B.Tech/branch) → Past (NSS/project impact) → Future (why this role).' },
  { t: 'Why this company? (TCS / Infosys / Cognizant / Accenture / Wipro)', tip: 'Connect 1 company strength to your learning goal & adaptability.' },
  { t: 'Describe a challenge you solved in a team.', tip: 'Use STAR: Situation → Task → Action you took → Result.' },
  { t: 'What are your strengths and weaknesses?', tip: '1 proof-backed strength + 1 real fixable weakness with your fix.' },
  { t: 'Where do you see yourself in 5 years?', tip: 'Show steady technical growth, ownership, and mentoring juniors.' },
  { t: 'Explain your project in 3 minutes (+ why you chose it).', tip: 'Problem → Stack & DB design → Challenge faced → Next improvement.' },
]

// Complete 72-question bank (all 70 from PlacementQuest v1 + 2 new 2027 AI/RAG questions)
export const QUESTION_BANK: Question[] = [
  // Quantitative (16)
  { id: 'q1', category: 'quant', tag: 'Percentages', prompt: 'A laptop priced at ₹40,000 gets a 15% discount. What is the sale price?', options: ['₹34,000', '₹35,000', '₹36,000', '₹32,500'], answer_index: 0, explanation: 'Split 15% into 10% + 5%. 10% of ₹40,000 = ₹4,000; half of that (5%) = ₹2,000. Discount = ₹6,000 → ₹40,000 − ₹6,000 = ₹34,000.' },
  { id: 'q2', category: 'quant', tag: 'Successive %', prompt: 'A price rises by 20% and then drops by 20%. What is the net change?', options: ['0% (no change)', '4% decrease', '4% increase', '2% decrease'], answer_index: 1, explanation: 'Start at ₹100 → +20% makes ₹120 → −20% removes ₹24, leaving ₹96 (a 4% drop). Shortcut: −(x²/100)%.' },
  { id: 'q3', category: 'quant', tag: 'Profit & Loss', prompt: 'Sold at ₹600 for a 20% profit. What was the cost price?', options: ['₹480', '₹500', '₹520', '₹450'], answer_index: 1, explanation: '₹600 = 120% of Cost Price. CP = ₹600 ÷ 1.2 = ₹500.' },
  { id: 'q4', category: 'quant', tag: 'Time & Distance', prompt: 'A 150 m train crosses a pole in 6 seconds. Speed in km/h?', options: ['75 km/h', '80 km/h', '90 km/h', '108 km/h'], answer_index: 2, explanation: 'Speed = 150 ÷ 6 = 25 m/s. Multiply by 18/5 to convert to km/h: 25 × 18/5 = 90 km/h.' },
  { id: 'q5', category: 'quant', tag: 'Time & Work', prompt: 'A finishes a job in 12 days, B in 18 days. How long working together?', options: ['6.5 days', '7.2 days', '8 days', '9.6 days'], answer_index: 1, explanation: 'LCM(12,18)=36 units. A=3/day, B=2/day → combined 5/day → 36 ÷ 5 = 7.2 days.' },
  { id: 'q6', category: 'quant', tag: 'Ratios', prompt: 'Ratio of boys to girls is 3:5. Total students = 64. How many girls?', options: ['24', '32', '40', '48'], answer_index: 2, explanation: '3 + 5 = 8 groups. Each = 64 ÷ 8 = 8. Girls have 5 groups → 5 × 8 = 40.' },
  { id: 'q7', category: 'quant', tag: 'Averages', prompt: 'Average of 5 numbers is 24. Removing one drops average to 20. Removed number?', options: ['32', '36', '40', '44'], answer_index: 2, explanation: 'Total of 5 = 120. Total of 4 = 80. Removed number = 120 − 80 = 40.' },
  { id: 'q8', category: 'quant', tag: 'Probability', prompt: 'A fair coin is tossed twice. Probability of at least one head?', options: ['1/4', '1/2', '3/4', '2/3'], answer_index: 2, explanation: '4 outcomes: HH, HT, TH, TT. 3 of 4 have at least one head → 3/4.' },
  { id: 'q9', category: 'quant', tag: 'Probability', prompt: 'Two fair dice are rolled. Probability that sum is 7?', options: ['1/6', '1/12', '5/36', '1/9'], answer_index: 0, explanation: '6 favorable pairs out of 36 → 6/36 = 1/6.' },
  { id: 'q10', category: 'quant', tag: 'Simple Interest', prompt: 'Simple interest on ₹5,000 at 8% p.a. for 3 years?', options: ['₹1,000', '₹1,200', '₹1,500', '₹1,120'], answer_index: 1, explanation: '8% of ₹5,000 = ₹400/yr × 3 = ₹1,200.' },
  { id: 'q11', category: 'quant', tag: 'Compound Interest', prompt: 'Compound interest on ₹10,000 at 10% p.a. for 2 years (annual)?', options: ['₹2,000', '₹2,100', '₹2,200', '₹1,900'], answer_index: 1, explanation: 'Year 1: ₹1,000 (bal ₹11,000). Year 2: ₹1,100. Total CI = ₹2,100.' },
  { id: 'q12', category: 'quant', tag: 'Pipes & Cisterns', prompt: 'Pipe A fills in 10h; Pipe B empties in 15h. Both open → time to fill?', options: ['20 hours', '25 hours', '30 hours', '35 hours'], answer_index: 2, explanation: 'Tank = 30L (LCM). Net = +3 − 2 = +1 L/h → 30 hours.' },
  { id: 'q13', category: 'quant', tag: 'Mixtures', prompt: '20L mix has 20% water. Add 5L water. New water %?', options: ['25%', '30%', '36%', '40%'], answer_index: 2, explanation: 'Water = 4L + 5L = 9L inside 25L total → 9/25 = 36%.' },
  { id: 'q14', category: 'quant', tag: 'Ages', prompt: 'Father is 3× son’s age. In 12 years, he’ll be 2× as old. Son’s age now?', options: ['8', '10', '12', '15'], answer_index: 2, explanation: '3x + 12 = 2(x + 12) → x = 12 years.' },
  { id: 'q15', category: 'quant', tag: 'Boat & Stream', prompt: 'Boat = 12 km/h still water, stream = 3 km/h. Time for 30 km downstream?', options: ['1.5 h', '2 h', '2.5 h', '3 h'], answer_index: 1, explanation: 'Downstream speed = 12 + 3 = 15 km/h → 30 ÷ 15 = 2 hours.' },
  { id: 'q16', category: 'quant', tag: 'Work & Wages', prompt: 'A (6 days) and B (12 days) earn ₹900 together. A’s share?', options: ['₹450', '₹550', '₹600', '₹650'], answer_index: 2, explanation: 'A is 2× faster (ratio 2:1) → 2/3 × ₹900 = ₹600.' },

  // Reasoning (12)
  { id: 'r1', category: 'reasoning', tag: 'Number Series', prompt: 'Next number: 2, 6, 12, 20, 30, ?', options: ['38', '40', '42', '44'], answer_index: 2, explanation: 'Gaps are +4, +6, +8, +10… next gap is +12 → 30 + 12 = 42.' },
  { id: 'r2', category: 'reasoning', tag: 'Number Series', prompt: 'Next number: 3, 9, 27, 81, ?', options: ['162', '243', '324', '189'], answer_index: 1, explanation: 'Multiply by 3 → 81 × 3 = 243.' },
  { id: 'r3', category: 'reasoning', tag: 'Coding-Decoding', prompt: 'If CAT = 3120, what is DOG?', options: ['4157', '4156', '4147', '3157'], answer_index: 0, explanation: 'Alphabet positions: D=4, O=15, G=7 → 4157.' },
  { id: 'r4', category: 'reasoning', tag: 'Coding-Decoding', prompt: 'If CODE → DPEF, then JAVA → ?', options: ['KBWB', 'KBWA', 'JBWB', 'LCXC'], answer_index: 0, explanation: 'Shift each letter +1: J→K, A→B, V→W, A→B → KBWB.' },
  { id: 'r5', category: 'reasoning', tag: 'Directions', prompt: 'Walk 4 km North, then 3 km East. Distance from start?', options: ['7 km', '5 km', '6 km', '4.5 km'], answer_index: 1, explanation: '3-4-5 right triangle: √(16 + 9) = 5 km.' },
  { id: 'r6', category: 'reasoning', tag: 'Blood Relations', prompt: '"He is the only son of my father’s father." Who is he to Ravi?', options: ['Uncle', 'Brother', 'Father', 'Grandfather'], answer_index: 2, explanation: 'Father’s father = grandfather. His only son = Ravi’s father.' },
  { id: 'r7', category: 'reasoning', tag: 'Permutations', prompt: 'How many ways to arrange letters of CAT?', options: ['3', '6', '9', '12'], answer_index: 1, explanation: '3! = 3 × 2 × 1 = 6.' },
  { id: 'r8', category: 'reasoning', tag: 'Permutations', prompt: 'How many 2-digit numbers from 1, 2, 3, 4 without repetition?', options: ['8', '12', '16', '24'], answer_index: 1, explanation: '4 choices × 3 choices = 12.' },
  { id: 'r9', category: 'reasoning', tag: 'Clock Angle', prompt: 'Smaller angle between clock hands at 3:00?', options: ['60°', '75°', '90°', '120°'], answer_index: 2, explanation: 'Each hour = 30° → 3 × 30° = 90°.' },
  { id: 'r10', category: 'reasoning', tag: 'Syllogism', prompt: 'All coders drink coffee. Ananya is a coder. Conclusion?', options: ['All coffee drinkers are coders', 'Ananya drinks coffee', 'Some coders drink tea', 'None'], answer_index: 1, explanation: 'Coders circle inside Coffee Drinkers circle → Ananya drinks coffee.' },
  { id: 'r11', category: 'reasoning', tag: 'Odd One Out', prompt: 'Which does NOT belong?', options: ['Python', 'Java', 'HTML', 'C++'], answer_index: 2, explanation: 'HTML is a markup language; the others are general-purpose programming languages.' },
  { id: 'r12', category: 'reasoning', tag: 'Divisibility', prompt: 'Smallest positive number to add to 105 to make it divisible by 8?', options: ['1', '3', '5', '7'], answer_index: 3, explanation: 'Next multiple of 8 after 104 is 112 → 112 − 105 = 7.' },

  // Grammar (10)
  { id: 'g1', category: 'grammar', tag: 'Subject-Verb', prompt: 'Choose the correct sentence:', options: ['Neither the manager nor the interns was late.', 'Neither the manager nor the interns were late.', 'Neither the manager nor the interns is late.', 'Neither the manager nor the interns has been late.'], answer_index: 1, explanation: 'With "neither…nor", the verb agrees with the nearest subject ("interns" → "were").' },
  { id: 'g2', category: 'grammar', tag: 'Subject-Verb', prompt: 'Each of the candidates ___ required to bring a resume.', options: ['are', 'were', 'is', 'have'], answer_index: 2, explanation: '"Each" is always singular → "is".' },
  { id: 'g3', category: 'grammar', tag: 'Prepositions', prompt: 'She is very good ___ explaining complex ideas simply.', options: ['in', 'at', 'on', 'with'], answer_index: 1, explanation: 'Always "good at" a skill.' },
  { id: 'g4', category: 'grammar', tag: 'Tenses', prompt: 'By the time we reached the hall, the keynote ___.', options: ['already started', 'has already started', 'had already started', 'will start'], answer_index: 2, explanation: 'Earlier of two past actions uses past perfect: "had already started".' },
  { id: 'g5', category: 'grammar', tag: 'Pronouns', prompt: 'Between you and ___, this design is cleaner.', options: ['I', 'me', 'myself', 'mine'], answer_index: 1, explanation: 'Prepositions take object pronouns → "between me".' },
  { id: 'g6', category: 'grammar', tag: 'Articles', prompt: 'He is ___ honest engineer from ___ university in Hyderabad.', options: ['a / an', 'an / a', 'an / an', 'a / a'], answer_index: 1, explanation: '"honest" starts with vowel sound (an); "university" starts with "you" sound (a).' },
  { id: 'g7', category: 'grammar', tag: 'Parallelism', prompt: 'Pick the parallel sentence:', options: ['I like coding, to swim, and reading.', 'I like coding, swimming, and reading.', 'I like to code, swimming, and to read.', 'I like code, swim, and reading.'], answer_index: 1, explanation: 'Keep list items in matching form (-ing, -ing, -ing).' },
  { id: 'g8', category: 'grammar', tag: 'Error Spotting', prompt: 'Error-free sentence:', options: ['He didn’t knew the answer.', 'He didn’t know the answer.', 'He doesn’t knew the answer.', 'He didn’t knows the answer.'], answer_index: 1, explanation: '"Didn’t" carries past tense; main verb stays base form ("know").' },
  { id: 'g9', category: 'grammar', tag: 'Comparatives', prompt: 'This solution is ___ than the previous one.', options: ['more efficient', 'more efficiently', 'most efficient', 'efficienter'], answer_index: 0, explanation: 'Comparing two items → "more efficient".' },
  { id: 'g10', category: 'grammar', tag: 'Prepositions', prompt: 'Submit the assignment ___ Friday evening.', options: ['since', 'by', 'from', 'during'], answer_index: 1, explanation: '"by" sets a deadline ("on or before").' },

  // Vocabulary & Idioms (8)
  { id: 'v1', category: 'vocab', tag: 'Synonym', prompt: 'Closest synonym of "MITIGATE":', options: ['Worsen', 'Lessen / Ease', 'Ignore', 'Accelerate'], answer_index: 1, explanation: 'Like shock absorbers — mitigate means soften or reduce severity.' },
  { id: 'v2', category: 'vocab', tag: 'Synonym', prompt: 'Closest synonym of "PRAGMATIC":', options: ['Practical', 'Daydreaming', 'Stubborn', 'Confusing'], answer_index: 0, explanation: 'Pragmatic = focused on real-world, practical outcomes.' },
  { id: 'v3', category: 'vocab', tag: 'Antonym', prompt: 'Opposite of "AMBIGUOUS":', options: ['Vague', 'Clear', 'Complex', 'Hidden'], answer_index: 1, explanation: 'Ambiguous = unclear; opposite = clear.' },
  { id: 'v4', category: 'vocab', tag: 'Idiom', prompt: '"Hit the ground running" means:', options: ['Trip immediately', 'Start a role energetically & effectively', 'Cancel a project', 'Work late daily'], answer_index: 1, explanation: 'Ready to contribute effectively from day one.' },
  { id: 'v5', category: 'vocab', tag: 'One-Word Sub', prompt: 'A person who speaks two languages fluently:', options: ['Monolingual', 'Bilingual', 'Polyglot', 'Orator'], answer_index: 1, explanation: 'Bi = two, lingual = language.' },
  { id: 'v6', category: 'vocab', tag: 'Synonym', prompt: 'Closest synonym of "RESILIENT":', options: ['Fragile', 'Adaptable & tough', 'Lazy', 'Silent'], answer_index: 1, explanation: 'Bounces back strongly under pressure.' },
  { id: 'v7', category: 'vocab', tag: 'Idiom', prompt: '"Think outside the box" means:', options: ['Leave office', 'Solve creatively', 'Follow manual strictly', 'Delay'], answer_index: 1, explanation: 'Go beyond conventional assumptions.' },
  { id: 'v8', category: 'vocab', tag: 'Antonym', prompt: 'Opposite of "CONCISE":', options: ['Brief', 'Wordy / Verbose', 'Polite', 'Accurate'], answer_index: 1, explanation: 'Concise = crisp & brief; opposite = wordy/verbose.' },

  // Corporate Communication (7)
  { id: 'c1', category: 'corporate', tag: 'Email Tone', prompt: 'Replace: "I didn’t finish the task coz I was busy."', options: ['Sorry bro, couldn’t do it.', 'I’m slightly delayed due to competing priorities; I’ll share it by 5 PM.', 'You gave too much work.', 'Maybe tomorrow.'], answer_index: 1, explanation: 'Ownership + calm reason + exact ETA.' },
  { id: 'c2', category: 'corporate', tag: 'Interview', prompt: 'Best way to say "I don’t know" in an interview:', options: ['No idea, skip.', 'I’m not completely sure right now, but here’s how I’d reason through it…', 'We weren’t taught that.', 'Bluff confidently.'], answer_index: 1, explanation: 'Honesty + structured reasoning beats bluffing.' },
  { id: 'c3', category: 'corporate', tag: 'Email Tone', prompt: 'Replace: "Send me the file ASAP."', options: ['Send now!', 'Could you please share the file by 4 PM today so I can stay on schedule?', 'Need it ASAP!!', 'Reply fast.'], answer_index: 1, explanation: 'Polite request + clear deadline + reason.' },
  { id: 'c4', category: 'corporate', tag: 'HR Classic', prompt: 'Strongest answer to "What is your biggest weakness?"', options: ['I’m a perfectionist.', 'I have none.', 'Earlier I over-committed; now I use a priority checklist to balance deadlines.', 'I hate waking up early.'], answer_index: 2, explanation: 'Real, fixable habit + concrete system you built.' },
  { id: 'c5', category: 'corporate', tag: 'Follow-up', prompt: 'Best opening line for a thank-you email after an interview:', options: ['Hey, am I selected?', 'Thank you for taking the time to speak with me today about the Software Engineer role.', 'Tell me my result fast.', 'Hope you liked me.'], answer_index: 1, explanation: 'Warm, specific, and names the exact role.' },
  { id: 'c6', category: 'corporate', tag: 'Teamwork', prompt: 'Replace: "My teammate ruined our college project."', options: ['He was useless.', 'We hit a coordination gap, so I helped realign tasks and finish integration in time.', 'I did everything alone.', 'Not my fault.'], answer_index: 1, explanation: 'Focus on solutions & leadership, never blame.' },
  { id: 'c7', category: 'corporate', tag: 'AI-Era Interview · 2027', prompt: 'In an AI-assisted coding interview, what impresses evaluators MOST?', options: ['Copying the first AI output verbatim without reading it', 'Framing clear requirements, verifying edge cases, and explaining why you kept or modified AI code', 'Asking the AI to write comments only', 'Hiding that you tested the solution'], answer_index: 1, explanation: '2027 AI-enabled rounds grade framing, edge-case verification, and clear explanation.' },

  // Core CS & Output (19)
  { id: 'cs1', category: 'core', tag: 'OOP', prompt: 'Hiding internal details and showing only essential features is called:', options: ['Inheritance', 'Abstraction', 'Polymorphism', 'Compilation'], answer_index: 1, explanation: 'Car dashboard: steering & pedals without exposing engine cylinders.' },
  { id: 'cs2', category: 'core', tag: 'OOP', prompt: 'Wrapping data and methods together into a single unit with access control is:', options: ['Encapsulation', 'Recursion', 'Overloading', 'Normalization'], answer_index: 0, explanation: 'Like a medicine capsule — seals ingredients safely inside.' },
  { id: 'cs3', category: 'core', tag: 'SQL', prompt: 'Which SQL JOIN returns ALL rows from the left table and matching rows from the right?', options: ['INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'CROSS JOIN'], answer_index: 1, explanation: 'LEFT JOIN preserves all left rows even with no right match (NULL).' },
  { id: 'cs4', category: 'core', tag: 'OS', prompt: 'Which of these is NOT one of the 4 Coffman conditions for Deadlock?', options: ['Mutual Exclusion', 'Hold and Wait', 'Preemption allowed', 'Circular Wait'], answer_index: 2, explanation: 'Deadlock requires NO preemption.' },
  { id: 'cs5', category: 'core', tag: 'Networks', prompt: 'Key difference between TCP and UDP:', options: ['TCP is faster & unreliable', 'TCP is connection-oriented & reliable; UDP is faster & connectionless', 'UDP guarantees packet order', 'TCP is only for video calls'], answer_index: 1, explanation: 'TCP = registered post. UDP = live broadcast.' },
  { id: 'cs6', category: 'core', tag: 'C Output', prompt: 'In C, what does `int x = 5; printf("%d", x++);` print?', options: ['4', '5', '6', 'Compiler error'], answer_index: 1, explanation: 'Post-increment prints 5 first, then increments to 6.' },
  { id: 'cs7', category: 'core', tag: 'C Output', prompt: 'In C, what does `int a = 5 / 2;` store in `a`?', options: ['2.5', '2', '3', '2.0'], answer_index: 1, explanation: 'Integer division truncates decimals → `2`.' },
  { id: 'cs8', category: 'core', tag: 'DBMS', prompt: 'Main goal of Database Normalization (1NF → 3NF):', options: ['Slow down queries', 'Reduce duplicate data & prevent update anomalies', 'Delete all foreign keys', 'Avoid primary keys'], answer_index: 1, explanation: 'Store shared facts once and link by ID.' },
  { id: 'cs9', category: 'core', tag: 'DSA', prompt: 'Time complexity of Binary Search on a sorted array of n elements:', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], answer_index: 1, explanation: 'Each comparison halves the search space → O(log n).' },
  { id: 'cs10', category: 'core', tag: 'SQL', prompt: 'Which clause filters grouped rows AFTER `GROUP BY`?', options: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], answer_index: 1, explanation: 'WHERE filters rows before grouping; HAVING filters groups after.' },
  { id: 'cs11', category: 'core', tag: 'SQL · Cognizant', prompt: 'In ANSI SQL, a table has 5 rows and 2 have NULL in `salary`. What does `COUNT(salary)` return?', options: ['5', '3', '2', 'NULL'], answer_index: 1, explanation: '`COUNT(column)` skips NULL (returns 3); `COUNT(*)` returns 5.' },
  { id: 'cs12', category: 'core', tag: 'Cloud · Accenture', prompt: 'Which cloud model provides raw virtual servers while YOU manage the OS and apps?', options: ['SaaS', 'PaaS', 'IaaS', 'Serverless'], answer_index: 2, explanation: 'IaaS (e.g. AWS EC2) = empty apartment you furnish.' },
  { id: 'cs13', category: 'core', tag: 'Security · Accenture', prompt: 'Which defense most reliably stops SQL Injection attacks in backend code?', options: ['Hiding table names', 'Parameterized queries / prepared statements', 'Turning off HTTPS', 'Renaming columns'], answer_index: 1, explanation: 'Prepared statements treat user input strictly as data.' },
  { id: 'cs14', category: 'core', tag: 'Pseudocode · Infosys', prompt: 'What does `x = 6; y = 3; print(x ^ y)` output? (`^` = bitwise XOR)', options: ['3', '5', '7', '9'], answer_index: 1, explanation: '6 = 110, 3 = 011 → XOR = 101 = 5.' },
  { id: 'cs15', category: 'core', tag: 'Pseudocode · Infosys', prompt: 'In `for i = 1 to 16: i = i * 2`, how many times does the loop body execute?', options: ['4', '5', '8', '16'], answer_index: 1, explanation: 'Values: 1, 2, 4, 8, 16 → 5 iterations.' },
  { id: 'cs16', category: 'core', tag: 'C Output · Zoho', prompt: 'In C, what does `printf("%zu", sizeof("zoho"));` print?', options: ['3', '4', '5', '8'], answer_index: 2, explanation: 'Includes null terminator `\\0`: z, o, h, o, \\0 = 5 bytes.' },
  { id: 'cs17', category: 'core', tag: 'C Output · Zoho', prompt: 'Given `int a[] = {10, 20, 30}; int *p = a;`, what is `*(p + 1)`?', options: ['11', '20', '30', 'Memory address'], answer_index: 1, explanation: 'Pointer arithmetic moves to a[1] = 20.' },
  { id: 'cs18', category: 'core', tag: 'OS · Core', prompt: 'Which statement accurately compares a Process and a Thread?', options: ['Processes share heap memory by default', 'Threads in the same process share memory space', 'Creating a process is faster than a thread', 'Threads cannot run concurrently'], answer_index: 1, explanation: 'Threads share heap memory within the same process.' },
  { id: 'cs19', category: 'core', tag: 'AI & LLM · 2027', prompt: 'In an AI engineering interview, what does RAG (Retrieval-Augmented Generation) solve?', options: ['Makes GPUs use zero power', 'Grounds LLM answers in verified external docs to reduce hallucinations', 'Compiles C++ faster', 'Replaces SQL permanently'], answer_index: 1, explanation: 'RAG is like an open-book exam: looks up real docs before answering.' },
]

export const DEFAULT_ROADMAP: RoadmapTask[] = [
  { id: 'p1d1', phase: 'Phase 1 · Dec 24', title: 'Pick best coding language + 15 mixed aptitude Qs (20 min)', detail: 'Baseline diagnostic', done: false },
  { id: 'p1d1b', phase: 'Phase 1 · Dec 24', title: 'Send placement officer message + record 60s intro', detail: 'Use template below', done: false },
  { id: 'p1d2', phase: 'Phase 1 · Dec 25', title: 'Loops & functions (3 problems) + Percentages + Class/Object + Rewrite intro', detail: '3-hour daily split', done: false },
  { id: 'p1d3', phase: 'Phase 1 · Dec 26', title: 'Arrays (largest, 2nd largest, reverse) + Profit & Loss + Encapsulation/Abstraction + 1 min college speech', detail: 'Day 3 Speaking task', done: false },
  { id: 'p1d4', phase: 'Phase 1 · Dec 27', title: 'Redo week’s coding + 15-Q test + Explain 4 OOP concepts aloud + Final intro recording', detail: 'End of kickoff', done: false },
  { id: 'w1a', phase: 'Week 1 · 45% Target', title: 'Arrays, strings, hashing + Ratio, averages, time-work, speed, series', detail: 'DSA + Quant foundation', done: false },
  { id: 'w1b', phase: 'Week 1 · 45% Target', title: 'OOP concepts, basic SQL + Grammar basics', detail: 'Target: 45% Aptitude', done: false },
  { id: 'w2a', phase: 'Week 2 · 55% Target', title: 'Searching, sorting, two pointers + Interest, directions, syllogisms', detail: 'Pattern mastery', done: false },
  { id: 'w2b', phase: 'Week 2 · 55% Target', title: 'SQL joins, normalization, transactions + Email writing & error spotting', detail: 'Cognizant ANSI SQL focus', done: false },
  { id: 'w3a', phase: 'Week 3 · 65% Target', title: 'Recursion, linked lists, stacks, queues + Permutations, probability, puzzles', detail: 'Infosys pseudocode & bitwise', done: false },
  { id: 'w3b', phase: 'Week 3 · 65% Target', title: 'OS processes, networks + Speaking practice', detail: 'Target: 65%', done: false },
  { id: 'w3p', phase: 'Week 3 · Project', title: 'Pick Expense Tracker / Library / Student Results (SQLite/MySQL CRUD)', detail: 'Applied proof for interviews', done: false },
  { id: 'w4a', phase: 'Week 4 · 70% Target', title: 'Binary trees, mixed problems + Timed weak-area aptitude drills', detail: 'Close weak categories', done: false },
  { id: 'w4b', phase: 'Week 4 · 70% Target', title: 'Core quick review + Interview Qs & Wipro 200–260w formal essay', detail: 'Target: 70%', done: false },
  { id: 'w5m1', phase: 'Week 5 · Mocks', title: 'Mon/Fri: Full aptitude & verbal mock (50 min)', detail: 'Simulate on-screen calc', done: false },
  { id: 'w5m2', phase: 'Week 5 · Mocks', title: 'Tue/Wed: Tech mock (20m) + Coding mock (60m) + C output Qs', detail: 'Zoho/Infosys readiness', done: false },
  { id: 'w5m3', phase: 'Week 5 · Mocks', title: 'Thu: HR mock + group discussion practice', detail: 'Explain AI/n8n projects', done: false },
  { id: 'w5m4', phase: 'Week 5 · Final', title: 'Sat/Sun: Final resume polish & readiness check (70% all sections)', detail: 'Feb 2027 drive ready', done: false },
]

export const BADGES = [
  { id: 'b_first', name: 'First Spark', desc: 'Answer 1 question', check: (s: any) => s.totalAns >= 1 },
  { id: 'b_15', name: 'Day 1 Crusher', desc: 'Answer 15 questions', check: (s: any) => s.totalAns >= 15 },
  { id: 'b_50', name: 'Prep Machine', desc: 'Answer 50 questions', check: (s: any) => s.totalAns >= 50 },
  { id: 'b_combo5', name: 'Precision Streak', desc: 'Hit 5x combo', check: (s: any) => s.bestCombo >= 5 },
  { id: 'b_streak3', name: '3-Day Habit', desc: 'Study 3 days straight', check: (s: any) => s.streak >= 3 },
  { id: 'b_sprint10', name: 'Fast Calculator', desc: 'Score 10+ in Sprint', check: (s: any) => s.sprintBest >= 10 },
  { id: 'b_speak', name: 'Clear Communicator', desc: 'Log 1 JAM/HR session', check: (s: any) => s.speakLog.length >= 1 },
  { id: 'b_lv5', name: 'Offer Ready', desc: 'Reach Level 5', check: (s: any) => calcLevel(s.xp).level >= 5 },
]

export const TRACK_CARDS = [
  { id: 'quant' as const, title: 'Quantitative Aptitude', desc: 'Percentages, Profit & Loss, Ratios, Time & Work, Speed, CI/SI & Probability.' },
  { id: 'reasoning' as const, title: 'Logical Reasoning', desc: 'Series, coding-decoding, directions, blood relations, permutations & syllogisms.' },
  { id: 'grammar' as const, title: 'Grammar & Usage', desc: 'Subject-verb agreement, prepositions, tenses, articles & error spotting.' },
  { id: 'vocab' as const, title: 'Vocabulary & Idioms', desc: 'High-frequency placement synonyms, antonyms, idioms & substitutions.' },
  { id: 'corporate' as const, title: 'Corporate Communication', desc: 'Upgrade casual phrasing into clear, professional email, HR & AI-era responses.' },
  { id: 'core' as const, title: 'Core CS & Output', desc: 'OOP, SQL joins, Cloud, Security, Pseudocode, C output & 2027 AI/RAG concepts.' },
]

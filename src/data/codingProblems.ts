export interface CodingTestCase {
  id: string
  input: any[]
  expected: any
  hidden?: boolean
  label: string
}

export interface CodingProblem {
  id: string
  title: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  companies: string[]
  topic: string
  functionName: string
  description: string
  constraints: string[]
  targetComplexity: string
  hint: string
  starterCode: string
  referenceSolution: string
  testCases: CodingTestCase[]
}

export const CODING_PROBLEMS: CodingProblem[] = [
  {
    id: 'cp-two-sum',
    title: 'Two Sum Indices',
    difficulty: 'Easy',
    companies: ['TCS', 'Infosys', 'Wipro', 'HCLTech'],
    topic: 'Arrays & HashMap',
    functionName: 'twoSum',
    description:
      'Given an array of integers nums and an integer target, return the indices [i, j] (i < j) of the two numbers such that they add up to target. You may assume exactly one valid answer exists.',
    constraints: ['2 <= nums.length <= 10^4', '-10^9 <= nums[i], target <= 10^9', 'Do not use the same element twice'],
    targetComplexity: 'O(n) time · O(n) space',
    hint: 'Store each visited number and its index in a Map, checking for target - nums[i] as you iterate.',
    starterCode: `function twoSum(nums, target) {\n  // Return [i, j] with i < j\n  \n}`,
    referenceSolution: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    testCases: [
      { id: 'ts-1', input: [[2, 7, 11, 15], 9], expected: [0, 1], label: 'Sample 1' },
      { id: 'ts-2', input: [[3, 2, 4], 6], expected: [1, 2], label: 'Sample 2' },
      { id: 'ts-3', input: [[3, 3], 6], expected: [0, 1], hidden: true, label: 'Duplicate values' },
      { id: 'ts-4', input: [[-3, 4, 3, 90], 0], expected: [0, 2], hidden: true, label: 'Negative numbers' },
    ],
  },
  {
    id: 'cp-equilibrium-index',
    title: 'Array Equilibrium Index',
    difficulty: 'Easy',
    companies: ['TCS', 'Wipro', 'Deloitte'],
    topic: 'Prefix Sum',
    functionName: 'equilibriumIndex',
    description:
      'Find the smallest 0-based index where the sum of elements strictly to the left equals the sum of elements strictly to the right. Return -1 if no such index exists.',
    constraints: ['1 <= nums.length <= 10^5', 'Left sum of index 0 is 0; right sum of last index is 0'],
    targetComplexity: 'O(n) time · O(1) space',
    hint: 'Compute totalSum once, then track leftSum in a single pass comparing leftSum === totalSum - leftSum - nums[i].',
    starterCode: `function equilibriumIndex(nums) {\n  // Return smallest equilibrium index or -1\n  \n}`,
    referenceSolution: `function equilibriumIndex(nums) {\n  const total = nums.reduce((a, b) => a + b, 0);\n  let left = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (left === total - left - nums[i]) return i;\n    left += nums[i];\n  }\n  return -1;\n}`,
    testCases: [
      { id: 'eq-1', input: [[1, 7, 3, 6, 5, 6]], expected: 3, label: 'Sample 1' },
      { id: 'eq-2', input: [[1, 2, 3]], expected: -1, label: 'No equilibrium' },
      { id: 'eq-3', input: [[2, 1, -1]], expected: 0, hidden: true, label: 'Index 0 edge case' },
      { id: 'eq-4', input: [[5]], expected: 0, hidden: true, label: 'Single element' },
    ],
  },
  {
    id: 'cp-valid-anagram',
    title: 'Valid Anagram Check',
    difficulty: 'Easy',
    companies: ['Wipro', 'HCLTech', 'Deloitte'],
    topic: 'Strings & Frequency Map',
    functionName: 'isAnagram',
    description:
      'Given two strings s and t, return true if t is an anagram of s (same characters with identical frequencies, ignoring case and spaces), and false otherwise.',
    constraints: ['0 <= s.length, t.length <= 10^4', 'Ignore ASCII spaces and compare case-insensitively'],
    targetComplexity: 'O(n) time · O(k) space',
    hint: 'Normalize both strings (lowercase + strip spaces), return false immediately if lengths differ, then use a character count object or Map.',
    starterCode: `function isAnagram(s, t) {\n  // Return boolean\n  \n}`,
    referenceSolution: `function isAnagram(s, t) {\n  const a = s.toLowerCase().replace(/\\s+/g, '');\n  const b = t.toLowerCase().replace(/\\s+/g, '');\n  if (a.length !== b.length) return false;\n  const counts = {};\n  for (const ch of a) counts[ch] = (counts[ch] || 0) + 1;\n  for (const ch of b) {\n    if (!counts[ch]) return false;\n    counts[ch]--;\n  }\n  return true;\n}`,
    testCases: [
      { id: 'an-1', input: ['anagram', 'nagaram'], expected: true, label: 'Sample 1' },
      { id: 'an-2', input: ['rat', 'car'], expected: false, label: 'Sample 2' },
      { id: 'an-3', input: ['Dormitory', 'Dirty room'], expected: true, hidden: true, label: 'Case & spaces' },
      { id: 'an-4', input: ['aabb', 'abbb'], expected: false, hidden: true, label: 'Frequency mismatch' },
    ],
  },
  {
    id: 'cp-max-subarray',
    title: 'Maximum Subarray Sum (Kadane)',
    difficulty: 'Medium',
    companies: ['Infosys', 'TCS', 'Deloitte'],
    topic: 'Dynamic Programming / Greedy',
    functionName: 'maxSubArray',
    description:
      'Given an integer array nums (which may contain negative numbers), find the contiguous subarray with the largest sum and return that sum.',
    constraints: ['1 <= nums.length <= 10^5', 'Must handle all-negative arrays correctly'],
    targetComplexity: 'O(n) time · O(1) space',
    hint: 'Initialize both cur and best to nums[0]. At each step, cur = Math.max(nums[i], cur + nums[i]).',
    starterCode: `function maxSubArray(nums) {\n  // Return maximum contiguous subarray sum\n  \n}`,
    referenceSolution: `function maxSubArray(nums) {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    if (cur > best) best = cur;\n  }\n  return best;\n}`,
    testCases: [
      { id: 'ms-1', input: [[-2, 1, -3, 4, -1, 2, 1, -5, 4]], expected: 6, label: 'Sample 1' },
      { id: 'ms-2', input: [[1]], expected: 1, label: 'Single positive' },
      { id: 'ms-3', input: [[-5, -2, -8, -1]], expected: -1, hidden: true, label: 'All negative' },
      { id: 'ms-4', input: [[5, 4, -1, 7, 8]], expected: 23, hidden: true, label: 'Mostly positive' },
    ],
  },
  {
    id: 'cp-balanced-brackets',
    title: 'Balanced Brackets Validator',
    difficulty: 'Medium',
    companies: ['Infosys', 'Deloitte', 'HCLTech'],
    topic: 'Stacks',
    functionName: 'isValidBrackets',
    description:
      'Given a string containing only (), {}, and [], determine whether the input string is valid: every open bracket must be closed by the same type in the correct order.',
    constraints: ['0 <= s.length <= 10^4', 'Empty string is considered valid'],
    targetComplexity: 'O(n) time · O(n) space',
    hint: 'Push opening brackets onto a stack. On a closing bracket, check that the top of the stack matches.',
    starterCode: `function isValidBrackets(s) {\n  // Return boolean\n  \n}`,
    referenceSolution: `function isValidBrackets(s) {\n  const stack = [];\n  const match = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') stack.push(ch);\n    else if (stack.pop() !== match[ch]) return false;\n  }\n  return stack.length === 0;\n}`,
    testCases: [
      { id: 'bb-1', input: ['()[]{}'], expected: true, label: 'Sample 1' },
      { id: 'bb-2', input: ['(]'], expected: false, label: 'Mismatched' },
      { id: 'bb-3', input: ['{[]()}'], expected: true, hidden: true, label: 'Nested valid' },
      { id: 'bb-4', input: ['((('], expected: false, hidden: true, label: 'Unclosed' },
      { id: 'bb-5', input: [''], expected: true, hidden: true, label: 'Empty string' },
    ],
  },
  {
    id: 'cp-min-coins',
    title: 'Minimum Coins Change',
    difficulty: 'Hard',
    companies: ['Infosys', 'TCS'],
    topic: 'Dynamic Programming',
    functionName: 'coinChange',
    description:
      'Given an array of coin denominations coins and a total amount, return the fewest number of coins needed to make up that amount. If it cannot be made up, return -1.',
    constraints: ['1 <= coins.length <= 12', '0 <= amount <= 10^4', 'Return 0 when amount is 0'],
    targetComplexity: 'O(amount × coins) time · O(amount) space',
    hint: 'Use bottom-up DP: dp[0] = 0, initialize others to Infinity, and relax dp[a] = Math.min(dp[a], dp[a - c] + 1).',
    starterCode: `function coinChange(coins, amount) {\n  // Return minimum coin count or -1\n  \n}`,
    referenceSolution: `function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(Infinity);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}`,
    testCases: [
      { id: 'mc-1', input: [[1, 2, 5], 11], expected: 3, label: 'Sample 1' },
      { id: 'mc-2', input: [[2], 3], expected: -1, label: 'Impossible' },
      { id: 'mc-3', input: [[1, 3, 4], 6], expected: 2, hidden: true, label: 'Greedy trap (3+3 vs 4+1+1)' },
      { id: 'mc-4', input: [[1, 5, 10], 0], expected: 0, hidden: true, label: 'Zero amount' },
    ],
  },
]

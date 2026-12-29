export interface CodingTestCase {
  id: string
  input: any[]
  expected: any
  hidden?: boolean
  label: string
}

export interface MultiLangSolution {
  javascript: string
  python: string
  java: string
  cpp: string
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
  approachSteps: string[]
  starterCode: string
  referenceSolution: string
  solutions: MultiLangSolution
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
    hint: 'Store each visited number and its index in a HashMap, checking for target - nums[i] as you iterate.',
    approachSteps: [
      'Create an empty hash map (dictionary) mapping value → index.',
      'Loop through nums with index i and compute complement = target - nums[i].',
      'If complement already exists in the map, return [map[complement], i] immediately.',
      'Otherwise, store map[nums[i]] = i and continue to the next element.',
    ],
    starterCode: `function twoSum(nums, target) {\n  // Return [i, j] with i < j\n  \n}`,
    referenceSolution: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
    solutions: {
      javascript: `function twoSum(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return [];\n}`,
      python: `def two_sum(nums: list[int], target: int) -> list[int]:\n    seen = {}\n    for i, num in enumerate(nums):\n        need = target - num\n        if need in seen:\n            return [seen[need], i]\n        seen[num] = i\n    return []`,
      java: `import java.util.HashMap;\n\nclass Solution {\n    public int[] twoSum(int[] nums, int target) {\n        HashMap<Integer, Integer> seen = new HashMap<>();\n        for (int i = 0; i < nums.length; i++) {\n            int need = target - nums[i];\n            if (seen.containsKey(need)) {\n                return new int[] { seen.get(need), i };\n            }\n            seen.put(nums[i], i);\n        }\n        return new int[0];\n    }\n}`,
      cpp: `#include <unordered_map>\n#include <vector>\nusing namespace std;\n\nvector<int> twoSum(vector<int>& nums, int target) {\n    unordered_map<int, int> seen;\n    for (int i = 0; i < (int)nums.size(); i++) {\n        int need = target - nums[i];\n        if (seen.count(need)) return {seen[need], i};\n        seen[nums[i]] = i;\n    }\n    return {};\n}`,
    },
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
    approachSteps: [
      'Compute the total sum of all elements in the array.',
      'Initialize leftSum = 0 and iterate from index 0 to n - 1.',
      'At index i, the right sum is totalSum - leftSum - nums[i].',
      'If leftSum equals rightSum, return i immediately (ensuring the smallest index).',
      'Add nums[i] to leftSum and continue. Return -1 if none matches.',
    ],
    starterCode: `function equilibriumIndex(nums) {\n  // Return smallest equilibrium index or -1\n  \n}`,
    referenceSolution: `function equilibriumIndex(nums) {\n  const total = nums.reduce((a, b) => a + b, 0);\n  let left = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (left === total - left - nums[i]) return i;\n    left += nums[i];\n  }\n  return -1;\n}`,
    solutions: {
      javascript: `function equilibriumIndex(nums) {\n  const total = nums.reduce((a, b) => a + b, 0);\n  let left = 0;\n  for (let i = 0; i < nums.length; i++) {\n    if (left === total - left - nums[i]) return i;\n    left += nums[i];\n  }\n  return -1;\n}`,
      python: `def equilibrium_index(nums: list[int]) -> int:\n    total = sum(nums)\n    left = 0\n    for i, val in enumerate(nums):\n        if left == total - left - val:\n            return i\n        left += val\n    return -1`,
      java: `class Solution {\n    public int equilibriumIndex(int[] nums) {\n        long total = 0, left = 0;\n        for (int n : nums) total += n;\n        for (int i = 0; i < nums.length; i++) {\n            if (left == total - left - nums[i]) return i;\n            left += nums[i];\n        }\n        return -1;\n    }\n}`,
      cpp: `#include <vector>\n#include <numeric>\nusing namespace std;\n\nint equilibriumIndex(vector<int>& nums) {\n    long long total = accumulate(nums.begin(), nums.end(), 0LL);\n    long long left = 0;\n    for (int i = 0; i < (int)nums.size(); i++) {\n        if (left == total - left - nums[i]) return i;\n        left += nums[i];\n    }\n    return -1;\n}`,
    },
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
    approachSteps: [
      'Lowercase both strings and remove all whitespace.',
      'If normalized lengths differ, return false right away.',
      'Count occurrences of every character in string a.',
      'Decrement counts for every character in string b; if any character is missing or hits negative, return false.',
      'Return true if all counts match cleanly.',
    ],
    starterCode: `function isAnagram(s, t) {\n  // Return boolean\n  \n}`,
    referenceSolution: `function isAnagram(s, t) {\n  const a = s.toLowerCase().replace(/\\s+/g, '');\n  const b = t.toLowerCase().replace(/\\s+/g, '');\n  if (a.length !== b.length) return false;\n  const counts = {};\n  for (const ch of a) counts[ch] = (counts[ch] || 0) + 1;\n  for (const ch of b) {\n    if (!counts[ch]) return false;\n    counts[ch]--;\n  }\n  return true;\n}`,
    solutions: {
      javascript: `function isAnagram(s, t) {\n  const a = s.toLowerCase().replace(/\\s+/g, '');\n  const b = t.toLowerCase().replace(/\\s+/g, '');\n  if (a.length !== b.length) return false;\n  const counts = {};\n  for (const ch of a) counts[ch] = (counts[ch] || 0) + 1;\n  for (const ch of b) {\n    if (!counts[ch]) return false;\n    counts[ch]--;\n  }\n  return true;\n}`,
      python: `from collections import Counter\n\ndef is_anagram(s: str, t: str) -> bool:\n    a = "".join(s.lower().split())\n    b = "".join(t.lower().split())\n    return len(a) == len(b) and Counter(a) == Counter(b)`,
      java: `import java.util.HashMap;\n\nclass Solution {\n    public boolean isAnagram(String s, String t) {\n        String a = s.toLowerCase().replaceAll("\\\\s+", "");\n        String b = t.toLowerCase().replaceAll("\\\\s+", "");\n        if (a.length() != b.length()) return false;\n        HashMap<Character, Integer> counts = new HashMap<>();\n        for (char c : a.toCharArray()) counts.put(c, counts.getOrDefault(c, 0) + 1);\n        for (char c : b.toCharArray()) {\n            int rem = counts.getOrDefault(c, 0) - 1;\n            if (rem < 0) return false;\n            counts.put(c, rem);\n        }\n        return true;\n    }\n}`,
      cpp: `#include <algorithm>\n#include <cctype>\n#include <string>\n#include <unordered_map>\nusing namespace std;\n\nbool isAnagram(string s, string t) {\n    auto norm = [](const string& str) {\n        string res;\n        for (char c : str) if (!isspace(c)) res.push_back(tolower(c));\n        return res;\n    };\n    string a = norm(s), b = norm(t);\n    if (a.size() != b.size()) return false;\n    unordered_map<char, int> counts;\n    for (char c : a) counts[c]++;\n    for (char c : b) if (--counts[c] < 0) return false;\n    return true;\n}`,
    },
    testCases: [
      { id: 'an-1', input: ['anagram', 'nagaram'], expected: true, label: 'Sample 1' },
      { id: 'an-2', input: ['rat', 'car'], expected: false, label: 'Sample 2' },
      { id: 'an-3', input: ['Dormitory', 'Dirty room'], expected: true, hidden: true, label: 'Case & spaces' },
      { id: 'an-4', input: ['aabb', 'abbb'], expected: false, hidden: true, label: 'Frequency mismatch' },
    ],
  },
  {
    id: 'cp-rotate-array',
    title: 'Rotate Array by K',
    difficulty: 'Easy',
    companies: ['TCS', 'Wipro', 'HCLTech'],
    topic: 'Arrays & Reversal',
    functionName: 'rotateArray',
    description:
      'Given an integer array nums and a non-negative integer k, rotate the array to the right by k steps and return the rotated array.',
    constraints: ['1 <= nums.length <= 10^5', '0 <= k <= 10^5', 'Handle k larger than array length'],
    targetComplexity: 'O(n) time · O(1) extra space',
    hint: 'Reduce k = k % n. Reverse the whole array, then reverse the first k elements, then reverse the remaining n - k elements.',
    approachSteps: [
      'Normalize k with k = k % nums.length so full rotations cancel out.',
      'Reverse the entire array [0, n - 1].',
      'Reverse the prefix [0, k - 1] so the moved tail elements return to order.',
      'Reverse the suffix [k, n - 1] so the original front elements return to order.',
    ],
    starterCode: `function rotateArray(nums, k) {\n  // Return array rotated right by k steps\n  \n}`,
    referenceSolution: `function rotateArray(nums, k) {\n  const arr = [...nums];\n  const n = arr.length;\n  if (n === 0) return arr;\n  const steps = ((k % n) + n) % n;\n  const rev = (l, r) => {\n    while (l < r) {\n      [arr[l], arr[r]] = [arr[r], arr[l]];\n      l++; r--;\n    }\n  };\n  rev(0, n - 1);\n  rev(0, steps - 1);\n  rev(steps, n - 1);\n  return arr;\n}`,
    solutions: {
      javascript: `function rotateArray(nums, k) {\n  const arr = [...nums];\n  const n = arr.length;\n  if (n === 0) return arr;\n  const steps = ((k % n) + n) % n;\n  const rev = (l, r) => {\n    while (l < r) {\n      [arr[l], arr[r]] = [arr[r], arr[l]];\n      l++; r--;\n    }\n  };\n  rev(0, n - 1);\n  rev(0, steps - 1);\n  rev(steps, n - 1);\n  return arr;\n}`,
      python: `def rotate_array(nums: list[int], k: int) -> list[int]:\n    if not nums:\n        return []\n    k %= len(nums)\n    return nums[-k:] + nums[:-k] if k else nums[:]`,
      java: `class Solution {\n    private void rev(int[] a, int l, int r) {\n        while (l < r) {\n            int tmp = a[l]; a[l++] = a[r]; a[r--] = tmp;\n        }\n    }\n    public int[] rotateArray(int[] nums, int k) {\n        int n = nums.length;\n        if (n == 0) return nums;\n        k = ((k % n) + n) % n;\n        rev(nums, 0, n - 1);\n        rev(nums, 0, k - 1);\n        rev(nums, k, n - 1);\n        return nums;\n    }\n}`,
      cpp: `#include <algorithm>\n#include <vector>\nusing namespace std;\n\nvector<int> rotateArray(vector<int>& nums, int k) {\n    int n = nums.size();\n    if (n == 0) return nums;\n    k = ((k % n) + n) % n;\n    reverse(nums.begin(), nums.end());\n    reverse(nums.begin(), nums.begin() + k);\n    reverse(nums.begin() + k, nums.end());\n    return nums;\n}`,
    },
    testCases: [
      { id: 'ra-1', input: [[1, 2, 3, 4, 5, 6, 7], 3], expected: [5, 6, 7, 1, 2, 3, 4], label: 'Sample 1' },
      { id: 'ra-2', input: [[1, 2], 5], expected: [2, 1], label: 'k > length' },
      { id: 'ra-3', input: [[10, 20, 30], 0], expected: [10, 20, 30], hidden: true, label: 'k = 0' },
      { id: 'ra-4', input: [[10, 20, 30], 3], expected: [10, 20, 30], hidden: true, label: 'Full rotation' },
    ],
  },
  {
    id: 'cp-first-unique',
    title: 'First Non-Repeating Character',
    difficulty: 'Easy',
    companies: ['TCS', 'Infosys', 'Deloitte', 'HCLTech'],
    topic: 'Strings & HashMap',
    functionName: 'firstUniqueChar',
    description:
      'Given a string s, find the first character that appears exactly once and return its 0-based index. If every character repeats, return -1.',
    constraints: ['1 <= s.length <= 10^5', 'Case-sensitive comparison'],
    targetComplexity: 'O(n) time · O(k) space',
    hint: 'Pass 1 counts character frequencies. Pass 2 scans s in order and returns the first index whose count is 1.',
    approachSteps: [
      'Iterate over s and build a frequency map of each character.',
      'Iterate over s a second time from index 0.',
      'Return the first index i where freq[s[i]] === 1.',
      'If no character has frequency 1, return -1.',
    ],
    starterCode: `function firstUniqueChar(s) {\n  // Return 0-based index or -1\n  \n}`,
    referenceSolution: `function firstUniqueChar(s) {\n  const freq = new Map();\n  for (const ch of s) freq.set(ch, (freq.get(ch) || 0) + 1);\n  for (let i = 0; i < s.length; i++) {\n    if (freq.get(s[i]) === 1) return i;\n  }\n  return -1;\n}`,
    solutions: {
      javascript: `function firstUniqueChar(s) {\n  const freq = new Map();\n  for (const ch of s) freq.set(ch, (freq.get(ch) || 0) + 1);\n  for (let i = 0; i < s.length; i++) {\n    if (freq.get(s[i]) === 1) return i;\n  }\n  return -1;\n}`,
      python: `from collections import Counter\n\ndef first_unique_char(s: str) -> int:\n    freq = Counter(s)\n    for i, ch in enumerate(s):\n        if freq[ch] == 1:\n            return i\n    return -1`,
      java: `import java.util.HashMap;\n\nclass Solution {\n    public int firstUniqueChar(String s) {\n        HashMap<Character, Integer> freq = new HashMap<>();\n        for (char c : s.toCharArray()) freq.put(c, freq.getOrDefault(c, 0) + 1);\n        for (int i = 0; i < s.length(); i++) {\n            if (freq.get(s.charAt(i)) == 1) return i;\n        }\n        return -1;\n    }\n}`,
      cpp: `#include <string>\n#include <unordered_map>\nusing namespace std;\n\nint firstUniqueChar(string s) {\n    unordered_map<char, int> freq;\n    for (char c : s) freq[c]++;\n    for (int i = 0; i < (int)s.size(); i++) {\n        if (freq[s[i]] == 1) return i;\n    }\n    return -1;\n}`,
    },
    testCases: [
      { id: 'fu-1', input: ['placement'], expected: 0, label: 'Sample 1' },
      { id: 'fu-2', input: ['aabbcc'], expected: -1, label: 'All repeat' },
      { id: 'fu-3', input: ['loveleetcode'], expected: 2, hidden: true, label: 'Middle unique' },
      { id: 'fu-4', input: ['z'], expected: 0, hidden: true, label: 'Single char' },
    ],
  },
  {
    id: 'cp-move-zeroes',
    title: 'Move Zeroes to End',
    difficulty: 'Easy',
    companies: ['TCS', 'Wipro', 'Infosys'],
    topic: 'Two Pointers',
    functionName: 'moveZeroes',
    description:
      'Given an integer array nums, move all 0s to the end while keeping the relative order of all non-zero elements intact. Return the resulting array.',
    constraints: ['1 <= nums.length <= 10^5', 'Preserve relative order of non-zero elements'],
    targetComplexity: 'O(n) time · O(1) extra space',
    hint: 'Use a write pointer for the next non-zero position, swapping or placing non-zero elements as you scan.',
    approachSteps: [
      'Initialize write = 0 to track where the next non-zero value belongs.',
      'Scan read from 0 to n - 1.',
      'Whenever nums[read] !== 0, swap nums[write] and nums[read], then increment write.',
      'After the loop, all non-zero elements sit at the front in order, and zeroes fill the tail.',
    ],
    starterCode: `function moveZeroes(nums) {\n  // Return array with all 0s moved to the end\n  \n}`,
    referenceSolution: `function moveZeroes(nums) {\n  const arr = [...nums];\n  let write = 0;\n  for (let read = 0; read < arr.length; read++) {\n    if (arr[read] !== 0) {\n      [arr[write], arr[read]] = [arr[read], arr[write]];\n      write++;\n    }\n  }\n  return arr;\n}`,
    solutions: {
      javascript: `function moveZeroes(nums) {\n  const arr = [...nums];\n  let write = 0;\n  for (let read = 0; read < arr.length; read++) {\n    if (arr[read] !== 0) {\n      [arr[write], arr[read]] = [arr[read], arr[write]];\n      write++;\n    }\n  }\n  return arr;\n}`,
      python: `def move_zeroes(nums: list[int]) -> list[int]:\n    arr = nums[:]\n    write = 0\n    for read in range(len(arr)):\n        if arr[read] != 0:\n            arr[write], arr[read] = arr[read], arr[write]\n            write += 1\n    return arr`,
      java: `class Solution {\n    public int[] moveZeroes(int[] nums) {\n        int write = 0;\n        for (int read = 0; read < nums.length; read++) {\n            if (nums[read] != 0) {\n                int tmp = nums[write];\n                nums[write++] = nums[read];\n                nums[read] = tmp;\n            }\n        }\n        return nums;\n    }\n}`,
      cpp: `#include <vector>\n#include <utility>\nusing namespace std;\n\nvector<int> moveZeroes(vector<int>& nums) {\n    int write = 0;\n    for (int read = 0; read < (int)nums.size(); read++) {\n        if (nums[read] != 0) swap(nums[write++], nums[read]);\n    }\n    return nums;\n}`,
    },
    testCases: [
      { id: 'mz-1', input: [[0, 1, 0, 3, 12]], expected: [1, 3, 12, 0, 0], label: 'Sample 1' },
      { id: 'mz-2', input: [[0, 0, 0]], expected: [0, 0, 0], label: 'All zeroes' },
      { id: 'mz-3', input: [[4, 5, 6]], expected: [4, 5, 6], hidden: true, label: 'No zeroes' },
      { id: 'mz-4', input: [[0, 0, 1, -2, 0, 5]], expected: [1, -2, 5, 0, 0, 0], hidden: true, label: 'Leading & negative' },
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
    approachSteps: [
      'Initialize cur = nums[0] (best subarray ending here) and best = nums[0] (global max).',
      'Starting at i = 1, decide whether to extend the previous subarray or restart at nums[i].',
      'Update cur = max(nums[i], cur + nums[i]) and best = max(best, cur).',
      'Because we initialize with nums[0], all-negative arrays correctly return the largest single element.',
    ],
    starterCode: `function maxSubArray(nums) {\n  // Return maximum contiguous subarray sum\n  \n}`,
    referenceSolution: `function maxSubArray(nums) {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    if (cur > best) best = cur;\n  }\n  return best;\n}`,
    solutions: {
      javascript: `function maxSubArray(nums) {\n  let cur = nums[0];\n  let best = nums[0];\n  for (let i = 1; i < nums.length; i++) {\n    cur = Math.max(nums[i], cur + nums[i]);\n    if (cur > best) best = cur;\n  }\n  return best;\n}`,
      python: `def max_sub_array(nums: list[int]) -> int:\n    cur = best = nums[0]\n    for num in nums[1:]:\n        cur = max(num, cur + num)\n        best = max(best, cur)\n    return best`,
      java: `class Solution {\n    public int maxSubArray(int[] nums) {\n        int cur = nums[0], best = nums[0];\n        for (int i = 1; i < nums.length; i++) {\n            cur = Math.max(nums[i], cur + nums[i]);\n            best = Math.max(best, cur);\n        }\n        return best;\n    }\n}`,
      cpp: `#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint maxSubArray(vector<int>& nums) {\n    int cur = nums[0], best = nums[0];\n    for (int i = 1; i < (int)nums.size(); i++) {\n        cur = max(nums[i], cur + nums[i]);\n        best = max(best, cur);\n    }\n    return best;\n}`,
    },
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
    approachSteps: [
      'Create an empty stack and a map from each closing bracket to its matching opener.',
      'For each character ch in s: if it is (, {, or [, push it onto the stack.',
      'Otherwise, pop the top element and check if it equals match[ch]; if not, return false.',
      'At the end, return true only if the stack is completely empty.',
    ],
    starterCode: `function isValidBrackets(s) {\n  // Return boolean\n  \n}`,
    referenceSolution: `function isValidBrackets(s) {\n  const stack = [];\n  const match = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') stack.push(ch);\n    else if (stack.pop() !== match[ch]) return false;\n  }\n  return stack.length === 0;\n}`,
    solutions: {
      javascript: `function isValidBrackets(s) {\n  const stack = [];\n  const match = { ')': '(', '}': '{', ']': '[' };\n  for (const ch of s) {\n    if (ch === '(' || ch === '{' || ch === '[') stack.push(ch);\n    else if (stack.pop() !== match[ch]) return false;\n  }\n  return stack.length === 0;\n}`,
      python: `def is_valid_brackets(s: str) -> bool:\n    stack = []\n    match = {")": "(", "}": "{", "]": "["}\n    for ch in s:\n        if ch in "({[":\n            stack.append(ch)\n        elif not stack or stack.pop() != match[ch]:\n            return False\n    return not stack`,
      java: `import java.util.*;\n\nclass Solution {\n    public boolean isValidBrackets(String s) {\n        Deque<Character> stack = new ArrayDeque<>();\n        Map<Character, Character> match = Map.of(')', '(', '}', '{', ']', '[');\n        for (char c : s.toCharArray()) {\n            if (c == '(' || c == '{' || c == '[') stack.push(c);\n            else if (stack.isEmpty() || stack.pop() != match.get(c)) return false;\n        }\n        return stack.isEmpty();\n    }\n}`,
      cpp: `#include <stack>\n#include <string>\n#include <unordered_map>\nusing namespace std;\n\nbool isValidBrackets(string s) {\n    stack<char> st;\n    unordered_map<char, char> match = {{')', '('}, {'}', '{'}, {']', '['}};\n    for (char c : s) {\n        if (c == '(' || c == '{' || c == '[') st.push(c);\n        else {\n            if (st.empty() || st.top() != match[c]) return false;\n            st.pop();\n        }\n    }\n    return st.empty();\n}`,
    },
    testCases: [
      { id: 'bb-1', input: ['()[]{}'], expected: true, label: 'Sample 1' },
      { id: 'bb-2', input: ['(]'], expected: false, label: 'Mismatched' },
      { id: 'bb-3', input: ['{[]()}'], expected: true, hidden: true, label: 'Nested valid' },
      { id: 'bb-4', input: ['((('], expected: false, hidden: true, label: 'Unclosed' },
      { id: 'bb-5', input: [''], expected: true, hidden: true, label: 'Empty string' },
    ],
  },
  {
    id: 'cp-longest-unique-substr',
    title: 'Longest Substring Without Repeating Chars',
    difficulty: 'Medium',
    companies: ['Infosys', 'TCS', 'Deloitte', 'HCLTech'],
    topic: 'Sliding Window',
    functionName: 'lengthOfLongestSubstring',
    description:
      'Given a string s, return the length of the longest contiguous substring that contains no duplicate characters.',
    constraints: ['0 <= s.length <= 5 * 10^4', 's may include letters, digits, symbols, and spaces'],
    targetComplexity: 'O(n) time · O(min(n, k)) space',
    hint: 'Maintain a sliding window [left, right] and a map of each character’s last seen index. Jump left forward when a duplicate falls inside the window.',
    approachSteps: [
      'Track left = 0, best = 0, and a map lastIndex storing each character’s most recent index.',
      'Expand right from 0 to s.length - 1.',
      'If s[right] was seen at an index >= left, advance left = lastIndex[s[right]] + 1.',
      'Update lastIndex[s[right]] = right and best = max(best, right - left + 1).',
    ],
    starterCode: `function lengthOfLongestSubstring(s) {\n  // Return length of longest unique substring\n  \n}`,
    referenceSolution: `function lengthOfLongestSubstring(s) {\n  const last = new Map();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (last.has(ch) && last.get(ch) >= left) {\n      left = last.get(ch) + 1;\n    }\n    last.set(ch, right);\n    if (right - left + 1 > best) best = right - left + 1;\n  }\n  return best;\n}`,
    solutions: {
      javascript: `function lengthOfLongestSubstring(s) {\n  const last = new Map();\n  let left = 0;\n  let best = 0;\n  for (let right = 0; right < s.length; right++) {\n    const ch = s[right];\n    if (last.has(ch) && last.get(ch) >= left) {\n      left = last.get(ch) + 1;\n    }\n    last.set(ch, right);\n    if (right - left + 1 > best) best = right - left + 1;\n  }\n  return best;\n}`,
      python: `def length_of_longest_substring(s: str) -> int:\n    last = {}\n    left = best = 0\n    for right, ch in enumerate(s):\n        if ch in last and last[ch] >= left:\n            left = last[ch] + 1\n        last[ch] = right\n        best = max(best, right - left + 1)\n    return best`,
      java: `import java.util.HashMap;\n\nclass Solution {\n    public int lengthOfLongestSubstring(String s) {\n        HashMap<Character, Integer> last = new HashMap<>();\n        int left = 0, best = 0;\n        for (int right = 0; right < s.length(); right++) {\n            char c = s.charAt(right);\n            if (last.containsKey(c) && last.get(c) >= left) {\n                left = last.get(c) + 1;\n            }\n            last.put(c, right);\n            best = Math.max(best, right - left + 1);\n        }\n        return best;\n    }\n}`,
      cpp: `#include <algorithm>\n#include <string>\n#include <unordered_map>\nusing namespace std;\n\nint lengthOfLongestSubstring(string s) {\n    unordered_map<char, int> last;\n    int left = 0, best = 0;\n    for (int right = 0; right < (int)s.size(); right++) {\n        char c = s[right];\n        if (last.count(c) && last[c] >= left) left = last[c] + 1;\n        last[c] = right;\n        best = max(best, right - left + 1);\n    }\n    return best;\n}`,
    },
    testCases: [
      { id: 'ls-1', input: ['abcabcbb'], expected: 3, label: 'Sample 1' },
      { id: 'ls-2', input: ['bbbbb'], expected: 1, label: 'All identical' },
      { id: 'ls-3', input: ['pwwkew'], expected: 3, hidden: true, label: 'Window jump' },
      { id: 'ls-4', input: [''], expected: 0, hidden: true, label: 'Empty string' },
    ],
  },
  {
    id: 'cp-merge-intervals',
    title: 'Merge Overlapping Intervals',
    difficulty: 'Medium',
    companies: ['Infosys', 'Deloitte', 'Wipro'],
    topic: 'Sorting & Intervals',
    functionName: 'mergeIntervals',
    description:
      'Given an array of intervals [start, end], merge all overlapping intervals and return the sorted list of non-overlapping intervals.',
    constraints: ['1 <= intervals.length <= 10^4', 'Intervals are considered overlapping when nextStart <= prevEnd'],
    targetComplexity: 'O(n log n) time · O(n) space',
    hint: 'Sort intervals by start time, then compare each interval’s start with the end of the last merged interval.',
    approachSteps: [
      'Sort a copy of the intervals by start coordinate ascending.',
      'Push the first interval into the merged result array.',
      'For each subsequent interval [s, e]: if s <= last[1], merge them by setting last[1] = max(last[1], e).',
      'Otherwise, append [s, e] as a new disjoint interval.',
    ],
    starterCode: `function mergeIntervals(intervals) {\n  // Return merged array of [start, end]\n  \n}`,
    referenceSolution: `function mergeIntervals(intervals) {\n  if (intervals.length <= 1) return intervals.map((x) => [...x]);\n  const sorted = intervals.map((x) => [...x]).sort((a, b) => a[0] - b[0]);\n  const out = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = out[out.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      out.push(sorted[i]);\n    }\n  }\n  return out;\n}`,
    solutions: {
      javascript: `function mergeIntervals(intervals) {\n  if (intervals.length <= 1) return intervals.map((x) => [...x]);\n  const sorted = intervals.map((x) => [...x]).sort((a, b) => a[0] - b[0]);\n  const out = [sorted[0]];\n  for (let i = 1; i < sorted.length; i++) {\n    const last = out[out.length - 1];\n    if (sorted[i][0] <= last[1]) {\n      last[1] = Math.max(last[1], sorted[i][1]);\n    } else {\n      out.push(sorted[i]);\n    }\n  }\n  return out;\n}`,
      python: `def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    if not intervals:\n        return []\n    sorted_iv = sorted(intervals, key=lambda x: x[0])\n    merged = [sorted_iv[0][:]]\n    for s, e in sorted_iv[1:]:\n        if s <= merged[-1][1]:\n            merged[-1][1] = max(merged[-1][1], e)\n        else:\n            merged.append([s, e])\n    return merged`,
      java: `import java.util.*;\n\nclass Solution {\n    public int[][] mergeIntervals(int[][] intervals) {\n        Arrays.sort(intervals, Comparator.comparingInt(a -> a[0]));\n        List<int[]> out = new ArrayList<>();\n        for (int[] iv : intervals) {\n            if (out.isEmpty() || out.get(out.size() - 1)[1] < iv[0]) {\n                out.add(new int[] { iv[0], iv[1] });\n            } else {\n                out.get(out.size() - 1)[1] = Math.max(out.get(out.size() - 1)[1], iv[1]);\n            }\n        }\n        return out.toArray(new int[0][]);\n    }\n}`,
      cpp: `#include <algorithm>\n#include <vector>\nusing namespace std;\n\nvector<vector<int>> mergeIntervals(vector<vector<int>>& intervals) {\n    if (intervals.empty()) return {};\n    sort(intervals.begin(), intervals.end());\n    vector<vector<int>> out = {intervals[0]};\n    for (int i = 1; i < (int)intervals.size(); i++) {\n        if (intervals[i][0] <= out.back()[1]) {\n            out.back()[1] = max(out.back()[1], intervals[i][1]);\n        } else {\n            out.push_back(intervals[i]);\n        }\n    }\n    return out;\n}`,
    },
    testCases: [
      { id: 'mi-1', input: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]], label: 'Sample 1' },
      { id: 'mi-2', input: [[[1, 4], [4, 5]]], expected: [[1, 5]], label: 'Touching endpoints' },
      { id: 'mi-3', input: [[[5, 7], [1, 3], [2, 6]]], expected: [[1, 7]], hidden: true, label: 'Unsorted input' },
      { id: 'mi-4', input: [[[1, 10], [2, 3], [4, 8]]], expected: [[1, 10]], hidden: true, label: 'Fully contained' },
    ],
  },
  {
    id: 'cp-product-except-self',
    title: 'Product of Array Except Self',
    difficulty: 'Medium',
    companies: ['TCS', 'Infosys', 'Deloitte'],
    topic: 'Prefix & Suffix Product',
    functionName: 'productExceptSelf',
    description:
      'Given an integer array nums, return an array answer where answer[i] is the product of all elements of nums except nums[i]. Solve without using division.',
    constraints: ['2 <= nums.length <= 10^5', 'Do not use division (handle zeroes naturally)'],
    targetComplexity: 'O(n) time · O(1) extra space',
    hint: 'Store prefix products left-to-right in the output array, then multiply by running suffix products right-to-left.',
    approachSteps: [
      'Initialize answer array of length n with 1s.',
      'Pass left-to-right tracking prefix = 1: set answer[i] = prefix, then prefix *= nums[i].',
      'Pass right-to-left tracking suffix = 1: multiply answer[i] *= suffix, then suffix *= nums[i].',
      'Normalize -0 to 0 in JavaScript if multiplying by zero.',
    ],
    starterCode: `function productExceptSelf(nums) {\n  // Return array without using division\n  \n}`,
    referenceSolution: `function productExceptSelf(nums) {\n  const n = nums.length;\n  const ans = new Array(n).fill(1);\n  let prefix = 1;\n  for (let i = 0; i < n; i++) {\n    ans[i] = prefix;\n    prefix *= nums[i];\n  }\n  let suffix = 1;\n  for (let i = n - 1; i >= 0; i--) {\n    ans[i] = ans[i] * suffix;\n    if (Object.is(ans[i], -0)) ans[i] = 0;\n    suffix *= nums[i];\n  }\n  return ans;\n}`,
    solutions: {
      javascript: `function productExceptSelf(nums) {\n  const n = nums.length;\n  const ans = new Array(n).fill(1);\n  let prefix = 1;\n  for (let i = 0; i < n; i++) {\n    ans[i] = prefix;\n    prefix *= nums[i];\n  }\n  let suffix = 1;\n  for (let i = n - 1; i >= 0; i--) {\n    ans[i] = ans[i] * suffix;\n    if (Object.is(ans[i], -0)) ans[i] = 0;\n    suffix *= nums[i];\n  }\n  return ans;\n}`,
      python: `def product_except_self(nums: list[int]) -> list[int]:\n    n = len(nums)\n    ans = [1] * n\n    prefix = 1\n    for i in range(n):\n        ans[i] = prefix\n        prefix *= nums[i]\n    suffix = 1\n    for i in range(n - 1, -1, -1):\n        ans[i] *= suffix\n        suffix *= nums[i]\n    return ans`,
      java: `class Solution {\n    public int[] productExceptSelf(int[] nums) {\n        int n = nums.length;\n        int[] ans = new int[n];\n        int prefix = 1;\n        for (int i = 0; i < n; i++) {\n            ans[i] = prefix;\n            prefix *= nums[i];\n        }\n        int suffix = 1;\n        for (int i = n - 1; i >= 0; i--) {\n            ans[i] *= suffix;\n            suffix *= nums[i];\n        }\n        return ans;\n    }\n}`,
      cpp: `#include <vector>\nusing namespace std;\n\nvector<int> productExceptSelf(vector<int>& nums) {\n    int n = nums.size();\n    vector<int> ans(n, 1);\n    int prefix = 1;\n    for (int i = 0; i < n; i++) {\n        ans[i] = prefix;\n        prefix *= nums[i];\n    }\n    int suffix = 1;\n    for (int i = n - 1; i >= 0; i--) {\n        ans[i] *= suffix;\n        suffix *= nums[i];\n    }\n    return ans;\n}`,
    },
    testCases: [
      { id: 'pe-1', input: [[1, 2, 3, 4]], expected: [24, 12, 8, 6], label: 'Sample 1' },
      { id: 'pe-2', input: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0], label: 'Contains zero' },
      { id: 'pe-3', input: [[0, 0, 2]], expected: [0, 0, 0], hidden: true, label: 'Two zeroes' },
      { id: 'pe-4', input: [[2, 3]], expected: [3, 2], hidden: true, label: 'Two elements' },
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
    approachSteps: [
      'Create a DP array of size amount + 1 filled with Infinity (or amount + 1 as a sentinel).',
      'Set base case dp[0] = 0 because 0 coins are needed to form amount 0.',
      'For each amount a from 1 to target, try every coin c <= a and update dp[a] = min(dp[a], dp[a - c] + 1).',
      'If dp[amount] is still Infinity, return -1; otherwise return dp[amount].',
    ],
    starterCode: `function coinChange(coins, amount) {\n  // Return minimum coin count or -1\n  \n}`,
    referenceSolution: `function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(Infinity);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}`,
    solutions: {
      javascript: `function coinChange(coins, amount) {\n  const dp = new Array(amount + 1).fill(Infinity);\n  dp[0] = 0;\n  for (let a = 1; a <= amount; a++) {\n    for (const c of coins) {\n      if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n    }\n  }\n  return dp[amount] === Infinity ? -1 : dp[amount];\n}`,
      python: `def coin_change(coins: list[int], amount: int) -> int:\n    dp = [float("inf")] * (amount + 1)\n    dp[0] = 0\n    for a in range(1, amount + 1):\n        for c in coins:\n            if a >= c:\n                dp[a] = min(dp[a], dp[a - c] + 1)\n    return -1 if dp[amount] == float("inf") else dp[amount]`,
      java: `import java.util.Arrays;\n\nclass Solution {\n    public int coinChange(int[] coins, int amount) {\n        int[] dp = new int[amount + 1];\n        Arrays.fill(dp, amount + 1);\n        dp[0] = 0;\n        for (int a = 1; a <= amount; a++) {\n            for (int c : coins) {\n                if (a >= c) dp[a] = Math.min(dp[a], dp[a - c] + 1);\n            }\n        }\n        return dp[amount] > amount ? -1 : dp[amount];\n    }\n}`,
      cpp: `#include <algorithm>\n#include <vector>\nusing namespace std;\n\nint coinChange(vector<int>& coins, int amount) {\n    vector<int> dp(amount + 1, amount + 1);\n    dp[0] = 0;\n    for (int a = 1; a <= amount; a++) {\n        for (int c : coins) {\n            if (a >= c) dp[a] = min(dp[a], dp[a - c] + 1);\n        }\n    }\n    return dp[amount] > amount ? -1 : dp[amount];\n}`,
    },
    testCases: [
      { id: 'mc-1', input: [[1, 2, 5], 11], expected: 3, label: 'Sample 1' },
      { id: 'mc-2', input: [[2], 3], expected: -1, label: 'Impossible' },
      { id: 'mc-3', input: [[1, 3, 4], 6], expected: 2, hidden: true, label: 'Greedy trap (3+3 vs 4+1+1)' },
      { id: 'mc-4', input: [[1, 5, 10], 0], expected: 0, hidden: true, label: 'Zero amount' },
    ],
  },
]

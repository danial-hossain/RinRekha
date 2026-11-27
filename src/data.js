// All values below are SAMPLE DATA for the Round 1 static mockup.
// No model, database or API runs in this prototype.

export const CLASSES = {
  productive: { label: 'Productive borrowing', short: 'Productive', tone: 'good' },
  stretched: { label: 'Stretched: adjust terms', short: 'Stretched', tone: 'warn' },
  distress: { label: 'Distress-driven borrowing', short: 'Distress-driven', tone: 'bad' },
}

export const branch = {
  name: 'Kazipur Branch, Sirajganj',
  mfi: 'Sample MFI (demo)',
  officer: 'Md. Rafiqul Islam',
}

export const borrowers = {
  'RB-2041': {
    id: 'RB-2041',
    name: 'Rahima Begum',
    age: 35,
    village: 'Char Natuapara, Kazipur, Sirajganj',
    group: 'Women group 14',
    memberSince: 2019,
    household: 4,
    requested: 40000,
    requestedTenure: 12,
    purpose: 'Repay upcoming instalments to another lender',
    purposeFlag: true,
    income: {
      avg: 16000,
      low: 9000,
      high: 22000,
      sources: ['Husband: rickshaw pulling (daily, irregular)', 'Self: backyard poultry (seasonal)'],
    },
    expenses: [
      { k: 'Food', v: 5200 },
      { k: 'Healthcare', v: 700 },
      { k: "Children's education", v: 600 },
      { k: 'Housing & utilities', v: 800 },
      { k: 'Other essentials', v: 500 },
    ],
    loans: [
      { lender: 'Sample MFI (this branch)', type: 'MFI', outstanding: 21000, monthly: 2400, source: 'Branch ledger', verified: true },
      { lender: 'NGO B', type: 'MFI', outstanding: 16500, monthly: 1900, source: 'MF-CIB', verified: true },
      { lender: 'Village moneylender', type: 'Informal', outstanding: 9000, monthly: 1000, source: 'Self-declared', verified: false },
      { lender: 'Mobile nano loan', type: 'Digital', outstanding: 3500, monthly: 800, source: 'Consented MFS statement', verified: true },
    ],
    signals: [
      { k: 'Borrowing to repay', v: 'New loan taken within 10 days of an instalment due date, 2 times in the last 6 months', level: 'bad' },
      { k: 'Savings drawdown', v: 'Group savings balance down 60% in 3 months', level: 'bad' },
      { k: 'Asset sale', v: 'Goat sold in September (field note)', level: 'warn' },
      { k: 'Essential spending', v: 'Food spending reported 20% lower than last year', level: 'warn' },
      { k: 'Repayment record', v: '6 years of on-time instalments at this branch', level: 'good' },
    ],
    climate: {
      district: 'Sirajganj',
      exposure: 'High',
      note: 'Riverine char area; affected by 2024 floods',
      floodIncomeDrop: 0.35,
      floodMonths: 'Jul to Sep',
    },
    result: {
      cls: 'distress',
      prob: 0.78,
      base: 0.21,
      factors: [
        { k: 'Borrowing to repay detected', v: 0.21 },
        { k: 'Debt-service ratio would reach 61%', v: 0.16 },
        { k: '4 active lenders, incl. 1 informal', v: 0.12 },
        { k: 'Savings down 60% in 3 months', v: 0.09 },
        { k: 'High flood exposure (terms only)', v: 0.06 },
        { k: 'Asset sale reported', v: 0.05 },
        { k: '6-year on-time repayment history', v: -0.08 },
        { k: 'Second income source (poultry)', v: -0.04 },
      ],
      reasons: [
        'The household is already borrowing to repay existing loans: a new loan was taken shortly before an instalment was due, twice in six months.',
        'With the requested loan, 61% of average monthly income would go to instalments, leaving a deficit after essential expenses.',
        'Savings have fallen sharply and an asset was sold, which suggests on-time repayment is being maintained at the cost of household stability.',
      ],
      rec: {
        amount: 15000,
        tenure: 15,
        monthly: 1100,
        floodMonthly: 300,
        decision: 'Approve a reduced amount with conditions',
        schedule: 'Reduced instalments from July to September (flood season)',
        conditions: [
          'Loan purpose changed to poultry expansion (income-generating), not repayment of other lenders',
          'Field visit to verify the moneylender loan before disbursement',
          'Refer to financial counselling session at the branch',
          'Re-assess in 3 months',
        ],
      },
    },
    warnings: [
      'Moneylender loan is self-declared and not verifiable through MF-CIB. Verify during field visit.',
      'MF-CIB record last updated 34 days ago. Recent loans may be missing.',
    ],
  },

  'RB-2057': {
    id: 'RB-2057',
    name: 'Shahana Akter',
    age: 41,
    village: 'Bhabanipur, Kazipur, Sirajganj',
    group: 'Women group 9',
    memberSince: 2016,
    household: 5,
    requested: 25000,
    requestedTenure: 12,
    purpose: 'Buy a sewing machine for tailoring work',
    purposeFlag: false,
    income: {
      avg: 19000,
      low: 14000,
      high: 24000,
      sources: ['Husband: day labour (seasonal)', 'Self: tailoring (regular)'],
    },
    expenses: [
      { k: 'Food', v: 6200 },
      { k: 'Healthcare', v: 900 },
      { k: "Children's education", v: 1200 },
      { k: 'Housing & utilities', v: 900 },
      { k: 'Other essentials', v: 600 },
    ],
    loans: [
      { lender: 'Sample MFI (this branch)', type: 'MFI', outstanding: 12000, monthly: 1500, source: 'Branch ledger', verified: true },
      { lender: 'NGO C', type: 'MFI', outstanding: 14000, monthly: 1700, source: 'MF-CIB', verified: true },
    ],
    signals: [
      { k: 'Borrowing to repay', v: 'Not detected', level: 'good' },
      { k: 'Savings', v: 'Stable over 6 months', level: 'good' },
      { k: 'Income volatility', v: 'Husband’s income falls by about half in lean season', level: 'warn' },
      { k: 'Repayment record', v: '9 years at this branch, 2 late instalments', level: 'good' },
    ],
    climate: {
      district: 'Sirajganj',
      exposure: 'Medium',
      note: 'Mainland village; partial flooding in 2024',
      floodIncomeDrop: 0.2,
      floodMonths: 'Aug to Sep',
    },
    result: {
      cls: 'stretched',
      prob: 0.41,
      base: 0.21,
      factors: [
        { k: 'Debt-service ratio would reach 29%', v: 0.09 },
        { k: 'Seasonal income drop in lean months', v: 0.08 },
        { k: '2 active MFI lenders', v: 0.05 },
        { k: 'Medium flood exposure (terms only)', v: 0.03 },
        { k: 'Income-generating loan purpose', v: -0.03 },
        { k: 'Stable savings', v: -0.02 },
      ],
      reasons: [
        'The loan purpose is productive and savings are stable.',
        'Instalments at the requested tenure would squeeze the household in lean months, when the husband’s income falls by about half.',
      ],
      rec: {
        amount: 22000,
        tenure: 18,
        monthly: 1300,
        floodMonthly: 700,
        decision: 'Approve with adjusted terms',
        schedule: 'Lower instalments during lean season (Sep to Oct)',
        conditions: ['Longer tenure to keep instalments affordable in lean months'],
      },
    },
    warnings: ['Tailoring income is self-reported. Confirm with order book or neighbours.'],
  },

  'RB-2063': {
    id: 'RB-2063',
    name: 'Karim Mia',
    age: 38,
    village: 'Kazipur Bazar, Sirajganj',
    group: 'Mixed group 3',
    memberSince: 2018,
    household: 4,
    requested: 30000,
    requestedTenure: 12,
    purpose: 'Stock inventory for grocery shop before Eid',
    purposeFlag: false,
    income: {
      avg: 26000,
      low: 21000,
      high: 34000,
      sources: ['Self: grocery shop (daily sales)'],
    },
    expenses: [
      { k: 'Food', v: 7000 },
      { k: 'Healthcare', v: 800 },
      { k: "Children's education", v: 1500 },
      { k: 'Housing & utilities', v: 1700 },
      { k: 'Other essentials', v: 800 },
    ],
    loans: [
      { lender: 'Sample MFI (this branch)', type: 'MFI', outstanding: 9000, monthly: 1600, source: 'Branch ledger', verified: true },
    ],
    signals: [
      { k: 'Borrowing to repay', v: 'Not detected', level: 'good' },
      { k: 'Savings', v: 'Growing steadily', level: 'good' },
      { k: 'Cash flow', v: 'Daily sales recorded in a digital ledger app (consented)', level: 'good' },
      { k: 'Repayment record', v: '7 years, all on time', level: 'good' },
    ],
    climate: {
      district: 'Sirajganj',
      exposure: 'Low',
      note: 'Market town on raised ground',
      floodIncomeDrop: 0.1,
      floodMonths: 'Aug',
    },
    result: {
      cls: 'productive',
      prob: 0.11,
      base: 0.21,
      factors: [
        { k: 'Debt-service ratio would reach 17%', v: 0.02 },
        { k: 'Single lender', v: -0.03 },
        { k: 'Recorded daily sales', v: -0.04 },
        { k: 'Growing savings', v: -0.03 },
        { k: 'Income-generating loan purpose', v: -0.02 },
      ],
      reasons: [
        'The loan funds inventory that generates income, and the household has comfortable room in its budget for the new instalment.',
      ],
      rec: {
        amount: 30000,
        tenure: 12,
        monthly: 2800,
        floodMonthly: 2800,
        decision: 'Approve as requested',
        schedule: 'Standard monthly instalments',
        conditions: [],
      },
    },
    warnings: [],
  },
}

export const queue = [
  { id: 'RB-2041', date: '27 Nov 2026', status: 'Pending review' },
  { id: 'RB-2057', date: '27 Nov 2026', status: 'Pending review' },
  { id: 'RB-2063', date: '26 Nov 2026', status: 'Pending review' },
  { id: 'RB-2032', name: 'Morjina Khatun', village: 'Natuarpara', requested: 20000, cls: 'stretched', prob: 0.38, existing: 2600, newInst: 1500, limit: 4800, date: '25 Nov 2026', status: 'Approved (adjusted)' },
  { id: 'RB-2029', name: 'Abdul Halim', village: 'Kazipur Bazar', requested: 50000, cls: 'productive', prob: 0.14, existing: 2200, newInst: 4600, limit: 11500, date: '24 Nov 2026', status: 'Approved' },
  { id: 'RB-2018', name: 'Rokeya Begum', village: 'Char Girish', requested: 35000, cls: 'distress', prob: 0.71, existing: 5200, newInst: 3200, limit: 5600, date: '22 Nov 2026', status: 'Referred to counselling' },
]

export const sum = (arr) => arr.reduce((a, b) => a + b, 0)
export const tk = (n) => 'Tk ' + Math.round(n).toLocaleString('en-IN')
export const pct = (x) => Math.round(x * 100) + '%'

// Flat-rate style instalment used only for the mockup illustration.
export const instalment = (amount, months) => Math.round((amount * 1.1) / months / 100) * 100

// Safe limit for total monthly instalments: income minus essential expenses minus a Tk 1,000 cushion.
export const BUFFER = 1000
export const safeLimit = (income, essentials) => Math.max(0, income - essentials - BUFFER)

export const TYPE_COLOR = { MFI: 'var(--indigo-2)', Informal: 'var(--jute)', Digital: 'var(--digital)' }

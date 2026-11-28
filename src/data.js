// Fixed fictional fixtures; no model, live records, or financial analysis.
export const tk = (n) => "Tk " + n.toLocaleString("en-IN");
export const bnDigits = (v) => String(v).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
// Amount in the reader's language: "Tk 3,500" or "৳৩,৫০০".
export const money = (n, language = "en") =>
  language === "bn" ? "৳" + bnDigits(n.toLocaleString("en-IN")) : tk(n);
export const categoryBn = {
  Productive: "উৎপাদনশীল",
  Stretched: "চাপে আছে",
  "Distress-driven": "সংকট-চালিত",
  "Insufficient Data": "অপর্যাপ্ত তথ্য",
};
export const statusBn = {
  "Awaiting review": "পর্যালোচনার অপেক্ষায়",
  "Information needed": "তথ্য প্রয়োজন",
};
export const categories = [
  "Productive",
  "Stretched",
  "Distress-driven",
  "Insufficient Data",
];
export const scenarios = [
  {
    id: "original",
    name: "Original Request",
    amount: 40000,
    months: 12,
    monthly: 3333,
    total: 12333,
    within: 2000,
    over: 1333,
    remaining: -1333,
    explanation:
      "The requested instalment exceeds the household’s estimated monthly repayment capacity.",
  },
  {
    id: "smaller",
    name: "Smaller Loan",
    amount: 20000,
    months: 12,
    monthly: 1667,
    total: 10667,
    within: 1667,
    over: 0,
    remaining: 333,
    explanation:
      "This illustrative instalment stays below the Safe Line, with only Tk 333 remaining. Verify seasonal income and all obligations.",
  },
  {
    id: "longer",
    name: "Longer Repayment Period",
    amount: 40000,
    months: 24,
    monthly: 1667,
    total: 10667,
    within: 1667,
    over: 0,
    remaining: 333,
    explanation:
      "A longer period lowers monthly principal, but may increase total borrowing costs. Institutional checks still apply.",
  },
];
export const household = {
  income: 25000,
  essentials: 12000,
  existing: 9000,
  buffer: 2000,
  capacity: 11000,
  additional: 2000,
};
export const loans = [
  {
    name: "Shapla MFI",
    type: "Microfinance",
    balance: 32000,
    monthly: 3500,
    status: "Verified",
    purpose: "Shop inventory",
    source: "Fictional branch ledger",
  },
  {
    name: "Padma MFI",
    type: "Microfinance",
    balance: 26000,
    monthly: 2500,
    status: "Self-reported",
    purpose: "Household repairs",
    source: "Fictional borrower declaration",
  },
  {
    name: "Local lender",
    type: "Informal",
    balance: 18000,
    monthly: 2000,
    status: "Self-reported",
    purpose: "Family expenses",
    source: "Fictional borrower declaration",
  },
  {
    name: "Digital lender",
    type: "Digital",
    balance: 7000,
    monthly: 1000,
    status: "Unverified",
    purpose: "Emergency expenses",
    source: "Fictional sample statement",
  },
];
export const applications = [
  {
    id: "RB-2041",
    nameBn: "রহিমা বেগম",
    occupationBn: "ক্ষুদ্র ব্যবসায়ী",
    placeBn: "কাজীপুর, সিরাজগঞ্জ",
    noteBn: "চাওয়া কিস্তি দিলে সংসারের জরুরি খরচের জন্য খুব কম থাকে।",
    name: "Rahima Begum",
    initials: "RB",
    occupation: "Small business owner",
    place: "Kazipur, Sirajganj",
    amount: 40000,
    lenders: 4,
    category: "Distress-driven",
    status: "Awaiting review",
    existing: 9000,
    within: 2000,
    over: 1333,
    capacity: 11000,
    note: "Requested repayments leave too little room for essential household needs.",
  },
  {
    id: "RB-2057",
    nameBn: "শাহানা আক্তার",
    occupationBn: "দর্জি",
    placeBn: "কাজীপুর, সিরাজগঞ্জ",
    noteBn: "মৌসুমি আয় ও নিজের দেওয়া সেলাইয়ের আয় যাচাই করা প্রয়োজন।",
    name: "Shahana Akter",
    initials: "SA",
    occupation: "Tailor",
    place: "Kazipur, Sirajganj",
    amount: 25000,
    lenders: 2,
    category: "Stretched",
    status: "Awaiting review",
    existing: 4000,
    within: 1500,
    over: 583,
    capacity: 5500,
    note: "Seasonal income and self-reported tailoring earnings need verification.",
  },
  {
    id: "RB-2063",
    nameBn: "করিম মিয়া",
    occupationBn: "মুদি দোকানদার",
    placeBn: "কাজীপুর বাজার",
    noteBn:
      "নমুনা বাজেটে প্রস্তাবিত কিস্তির জায়গা আছে। তবু কর্মকর্তার পর্যালোচনা প্রয়োজন।",
    name: "Karim Mia",
    initials: "KM",
    occupation: "Grocery shop owner",
    place: "Kazipur Bazar",
    amount: 30000,
    lenders: 1,
    category: "Productive",
    status: "Awaiting review",
    existing: 1600,
    within: 2500,
    over: 0,
    capacity: 8000,
    note: "The fixed sample budget has room for the proposed principal instalment. Officer review is still required.",
  },
  {
    id: "RB-2068",
    nameBn: "নাসিমা খাতুন",
    occupationBn: "কৃষি শ্রমিক",
    placeBn: "চর গিরিশ",
    noteBn: "জরুরি খরচ ও বিদ্যমান ঋণের তথ্য নেই। সিদ্ধান্তের আগে যাচাই করুন।",
    name: "Nasima Khatun",
    initials: "NK",
    occupation: "Agricultural worker",
    place: "Char Girish",
    amount: 20000,
    lenders: null,
    category: "Insufficient Data",
    status: "Information needed",
    note: "Essential expenses and existing debt information are missing. Verify before deciding.",
  },
  {
    id: "RB-2070",
    nameBn: "আব্দুল হালিম",
    occupationBn: "বাজার ব্যবসায়ী",
    placeBn: "কাজীপুর বাজার",
    noteBn: "নমুনা আয় স্থিতিশীল; শর্ত বিবেচনার আগে নথি নিশ্চিত করুন।",
    name: "Abdul Halim",
    initials: "AH",
    occupation: "Market trader",
    place: "Kazipur Bazar",
    amount: 50000,
    lenders: 2,
    category: "Productive",
    status: "Awaiting review",
    existing: 2200,
    within: 4167,
    over: 0,
    capacity: 10000,
    note: "Sample income is stable; confirm records before considering terms.",
  },
  {
    id: "RB-2072",
    nameBn: "রোকেয়া বেগম",
    occupationBn: "হাঁস-মুরগি খামারি",
    placeBn: "নাটুয়ারপাড়া",
    noteBn: "নমুনা আবেদনটি মাসিক সামর্থ্যের চেয়ে বেশি।",
    name: "Rokeya Begum",
    initials: "RB",
    occupation: "Poultry farmer",
    place: "Natuarpara",
    amount: 35000,
    lenders: 3,
    category: "Stretched",
    status: "Awaiting review",
    existing: 5200,
    within: 1800,
    over: 1117,
    capacity: 7000,
    note: "The sample request exceeds the available monthly capacity.",
  },
  {
    id: "RB-2074",
    nameBn: "জামাল উদ্দিন",
    occupationBn: "রিকশাচালক",
    placeBn: "কাজীপুর",
    noteBn: "আয়ের নথি ও অনানুষ্ঠানিক ঋণের তথ্য যাচাই হয়নি।",
    name: "Jamal Uddin",
    initials: "JU",
    occupation: "Rickshaw driver",
    place: "Kazipur",
    amount: 15000,
    lenders: null,
    category: "Insufficient Data",
    status: "Information needed",
    note: "Income records and informal debt details remain unverified.",
  },
  {
    id: "RB-2076",
    nameBn: "মর্জিনা খাতুন",
    occupationBn: "তাঁতি",
    placeBn: "নাটুয়ারপাড়া",
    noteBn: "অপ্রত্যাশিত খরচের জন্য খুব কম জায়গা আছে।",
    name: "Morjina Khatun",
    initials: "MK",
    occupation: "Weaver",
    place: "Natuarpara",
    amount: 20000,
    lenders: 2,
    category: "Stretched",
    status: "Awaiting review",
    existing: 2600,
    within: 1667,
    over: 0,
    capacity: 4800,
    note: "There is limited room for unexpected household costs.",
  },
];
export const reasons = [
  [
    "Limited additional repayment capacity",
    "Fixed financial-rule example: Tk 25,000 income − Tk 12,000 essentials − Tk 2,000 buffer = Tk 11,000 total capacity. Existing instalments use Tk 9,000, leaving Tk 2,000.",
  ],
  [
    "Possible borrowing to repay existing debt",
    "Fictional interview note: part of the requested funds may cover another lender’s instalment. Verify purpose and dates; this is an indicator, not a conclusion.",
  ],
  [
    "Irregular household income",
    "Sample low / average / high monthly net income: Tk 18,000 / Tk 25,000 / Tk 30,000. A field review should confirm seasonal variation.",
  ],
  [
    "Declining emergency savings",
    "Fictional savings record: Tk 10,000 three months ago and Tk 4,000 today. Confirm the reason for the change.",
  ],
];
export const assessmentFields = [
  [
    ["name", "Borrower name / sample ID", "Rahima Begum"],
    ["occupation", "Occupation", "Small business owner"],
    ["district", "District", "Sirajganj"],
    ["upazila", "Upazila", "Kazipur"],
    ["size", "Household size", "4"],
  ],
  [
    [
      "low",
      "Low-income month (Tk)",
      "18000",
      "Income can change through the year.",
    ],
    [
      "income",
      "Average net income (Tk)",
      "25000",
      "After business costs; protects against double counting.",
    ],
    ["high", "High-income month (Tk)", "30000"],
    [
      "expenses",
      "Essential expenses (Tk)",
      "12000",
      "Food, housing, healthcare and education come first.",
    ],
    [
      "business",
      "Business expenses (Tk)",
      "3000",
      "Already excluded from net income above.",
    ],
    ["savings", "Savings (Tk)", "4000"],
    [
      "buffer",
      "Emergency monthly buffer (Tk)",
      "2000",
      "Money set aside for unexpected needs.",
    ],
  ],
  [],
  [
    ["amount", "Requested amount (Tk)", "40000"],
    ["purpose", "Loan purpose", "Shop inventory"],
    ["months", "Preferred period (months)", "12"],
    ["frequency", "Preferred instalment frequency", "Monthly"],
  ],
];
export const journey = [
  ["আবেদন জমা হয়েছে", "Application submitted"],
  ["তথ্য যাচাই চলছে", "Information being verified"],
  ["ঋণ কর্মকর্তা পর্যালোচনা করছেন", "Officer reviewing"],
  ["বিকল্প ঋণের শর্ত প্রস্তাব করা হয়েছে", "Alternative terms proposed"],
  ["সিদ্ধান্ত জানানো হয়েছে", "Decision communicated"],
];
export const sosReasons = [
  ["আয় কমে গেছে", "Income has fallen"],
  ["চিকিৎসার জরুরি খরচ", "Medical emergency"],
  ["বন্যা বা প্রাকৃতিক দুর্যোগ", "Flood or natural disaster"],
  ["অন্য ঋণের কিস্তির চাপ", "Other loan instalments"],
  ["অন্যান্য সমস্যা", "Another difficulty"],
];
export const restructuring = {
  id: "restructure",
  name: "Restructuring alternative",
  amount: 0,
  months: 3,
  monthly: 0,
  total: 7000,
  existing: 7000,
  within: 0,
  over: 0,
  remaining: 4000,
  terms:
    "No new borrowing · revised existing instalments Tk 7,000/month for 3 months",
  explanation:
    "A fixed discussion scenario: no new borrowing, one month of grace, then existing instalments revised to Tk 7,000/month for three months. Deferred amounts remain payable; each lender must agree. This is not an approved schedule.",
};
export const studioScenarios = [...scenarios, restructuring];
export const incomeAllocation = [
  {
    label: "Essential household needs",
    value: 12000,
    share: 48,
    tone: "essentials",
  },
  { label: "Existing instalments", value: 9000, share: 36, tone: "existing" },
  { label: "Emergency buffer", value: 2000, share: 8, tone: "buffer" },
  {
    label: "Additional repayment capacity",
    value: 2000,
    share: 8,
    tone: "available",
  },
];
// Hypothetical household shocks for the Financial Time Machine. Each applies
// a fixed income cut and/or extra monthly cost to Rahima's sample month
// (Tk 25,000 income; Tk 23,000 essentials + instalments + buffer). These are
// illustrations, not forecasts, and never an automatic rejection criterion.
export const shocks = [
  {
    id: "normal",
    group: "none",
    icon: "check",
    en: "Normal conditions",
    bn: "স্বাভাবিক অবস্থা",
    cut: 0,
    extra: 0,
    story:
      "In a normal month, household income covers essential costs, existing instalments and the emergency buffer — with little left over.",
  },
  {
    id: "flood",
    group: "natural",
    icon: "water",
    en: "Flood",
    bn: "বন্যা",
    cut: 0.25,
    extra: 0,
    story:
      "Suppose a flood reduces net income by 25%. Everyday costs and existing obligations do not automatically fall with it.",
    context:
      "Monsoon flooding on the Jamuna can stop work and trade in Sirajganj for weeks.",
  },
  {
    id: "cyclone",
    group: "natural",
    icon: "wind",
    en: "Cyclone",
    bn: "ঘূর্ণিঝড়",
    cut: 0.35,
    extra: 2000,
    extraLabel: "home repairs",
    story:
      "Suppose a cyclone cuts net income by 35% and adds Tk 2,000 a month for home repairs.",
    context:
      "Cyclones and storm surge hit coastal districts such as Khulna, Satkhira and Barguna, damaging homes, boats and crops.",
  },
  {
    id: "erosion",
    group: "natural",
    icon: "land",
    en: "Riverbank erosion",
    bn: "নদীভাঙন",
    cut: 0.4,
    extra: 3000,
    extraLabel: "relocation and rent",
    story:
      "Suppose riverbank erosion cuts net income by 40% and adds Tk 3,000 a month for relocation and rent.",
    context:
      "Char and riverbank households along the Jamuna in Sirajganj can lose land, homes and shops to erosion.",
  },
  {
    id: "drought",
    group: "natural",
    icon: "sun",
    en: "Drought & heatwave",
    bn: "খরা ও তাপপ্রবাহ",
    cut: 0.2,
    extra: 500,
    extraLabel: "water and irrigation",
    story:
      "Suppose a drought and heatwave cut net income by 20% and add Tk 500 a month for water and irrigation.",
    context:
      "Dry spells in the north-west Barind region reduce harvests and farm work.",
  },
  {
    id: "illness",
    group: "other",
    icon: "cross",
    en: "Health emergency",
    bn: "স্বাস্থ্য সংকট",
    cut: 0.3,
    extra: 4000,
    extraLabel: "medical costs",
    story:
      "Suppose the main earner falls ill: net income drops by 30% and medical costs add Tk 4,000 a month.",
    context:
      "Illness of the main earner is one of the most common reasons households fall behind.",
  },
  {
    id: "prices",
    group: "other",
    icon: "tag",
    en: "Price rise",
    bn: "দ্রব্যমূল্য বৃদ্ধি",
    cut: 0,
    extra: 3000,
    extraLabel: "costlier essentials (+25%)",
    story:
      "Suppose rice, oil and fuel prices rise: essentials cost 25% more (Tk 3,000) while income stays the same.",
    context:
      "Food and fuel price rises increase essential spending without increasing income.",
  },
  {
    id: "remittance",
    group: "other",
    icon: "send",
    en: "Lost remittance",
    bn: "রেমিট্যান্স বন্ধ",
    cut: 0.2,
    extra: 0,
    story:
      "Suppose a family member working abroad or in Dhaka loses work and stops sending money: net income falls by 20%.",
    context:
      "Many households rely on money sent home by family members working abroad or in cities.",
  },
  {
    id: "fire",
    group: "other",
    icon: "flame",
    en: "Market fire",
    bn: "বাজারে অগ্নিকাণ্ড",
    cut: 0.5,
    extra: 0,
    story:
      "Suppose a market fire destroys shop stock and stops trade: net income falls by 50%.",
    context:
      "Market and shop fires can destroy a small business's stock overnight.",
  },
];
export const shockMonth = (shock) => {
  const income = Math.round(25000 * (1 - shock.cut));
  const commitments = 23000 + shock.extra;
  return { income, commitments, outcome: income - commitments };
};

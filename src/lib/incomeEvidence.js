// Pure rule-based helper for optional borrower-shared income evidence (simulated, in-browser only).

export const EVIDENCE_SOURCES = [
  {
    id: "salesNotebook",
    titleBn: "হালখাতা / বিক্রির খাতার ছবি",
    titleEn: "Sales notebook / ledger photo",
    shortEn: "sales notebook",
    shortBn: "বিক্রির খাতা",
    resultBn: "৩ মাসের গড় দৈনিক বিক্রি ≈ ৳১,৪০০ (নমুনা)",
    resultEn: "3-month average daily sales ≈ Tk 1,400 (sample)",
  },
  {
    id: "mobileMoney",
    titleBn: "বিকাশ / নগদ লেনদেনের সারাংশ",
    titleEn: "bKash / Nagad transaction summary",
    shortEn: "mobile money",
    shortBn: "মোবাইল মানি",
    resultBn: "মাসে গড়ে ৳১৮,২০০ আসে, ৳১৫,৬০০ যায় (নমুনা)",
    resultEn: "Monthly average: Tk 18,200 in, Tk 15,600 out (sample)",
  },
  {
    id: "utilityBills",
    titleBn: "বিদ্যুৎ / মোবাইল বিল",
    titleEn: "Electricity / mobile bill",
    shortEn: "utility bills",
    shortBn: "বিদ্যুৎ ও মোবাইল বিল",
    resultBn: "শেষ ৬ মাসের বিল নিয়মিত (নমুনা)",
    resultEn: "Last 6 months of bills paid regularly (sample)",
  },
];

export const INITIAL_INCOME_EVIDENCE = {
  salesNotebook: { consented: false, fileName: "", previewUrl: "", shared: false },
  mobileMoney: { consented: false, shared: false },
  utilityBills: { consented: false, fileName: "", previewUrl: "", shared: false },
};

export function summarizeIncomeEvidence(evidenceState = INITIAL_INCOME_EVIDENCE) {
  const activeSources = EVIDENCE_SOURCES.filter((src) => {
    const item = evidenceState?.[src.id];
    return Boolean(item?.consented && item?.shared);
  });

  const sourceCount = activeSources.length;
  const hasEvidence = sourceCount > 0;
  const isMedium = sourceCount >= 3;

  const sourceNamesEn = activeSources.map((s) => s.shortEn).join(", ");
  const sourceNamesBn = activeSources.map((s) => s.shortBn).join(", ");

  const estimatedIncome = isMedium ? 18000 : 16000;
  const estimatedRangeEn = isMedium
    ? "Tk 18,000 – Tk 22,000 / month"
    : "Tk 16,000 – Tk 20,000 / month";
  const estimatedRangeBn = isMedium
    ? "৳১৮,০০০ – ৳২২,০০০ / মাস"
    : "৳১৬,০০০ – ৳২০,০০০ / মাস";

  const confidenceLabelEn = isMedium
    ? "Confidence: medium (3 sources)"
    : `Confidence: low (${sourceCount} ${sourceCount === 1 ? "source" : "sources"})`;
  const confidenceLabelBn = isMedium
    ? "আস্থা: মাঝারি (৩টি উৎস)"
    : `আস্থা: কম (${sourceCount}টি উৎস)`;

  return {
    activeSources,
    sourceCount,
    hasEvidence,
    confidence: isMedium ? "medium" : "low",
    confidenceLabelEn,
    confidenceLabelBn,
    estimatedIncome,
    estimatedRangeEn,
    estimatedRangeBn,
    recalculatedCategory: "Productive",
    sourceNamesEn,
    sourceNamesBn,
  };
}

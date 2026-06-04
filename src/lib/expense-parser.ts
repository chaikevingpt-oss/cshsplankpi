type BudgetLike = {
  id: string;
  subproject_id: string;
  name: string;
  keywords: string[];
};

export function parseExpenseInput(
  note: string,
  budgetItems: BudgetLike[],
  selectedSubprojectId: string
) {
  const scopedBudgetItems = budgetItems.filter((item) => item.subproject_id === selectedSubprojectId);
  const date = extractDate(note);
  const amount = extractAmount(note);
  const summary = buildSummary(note);
  const matchedBudget = matchBudget(note, scopedBudgetItems);

  return {
    date,
    amount,
    summary,
    budgetItemId: matchedBudget?.id ?? "",
    budgetItemName: matchedBudget?.name ?? "未分類",
    reason: matchedBudget?.reason ?? "未找到對應科目，建議人工確認。"
  };
}

function extractDate(text: string) {
  const dateMatch = text.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!dateMatch) {
    return new Date().toISOString().slice(0, 10);
  }

  const [, year, month, day] = dateMatch;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function extractAmount(text: string) {
  const totalMatch = text.match(/(?:共計|總計|合計|金額|支出|共)(\d[\d,]*)元/);
  if (totalMatch) {
    return normalizeNumber(totalMatch[1]);
  }

  const quantityPriceMatch = text.match(/(\d+)\s*(?:份|個|位|張|本|堂|小時).{0,20}?每(?:份|個|位|張|本|堂)?\D{0,4}(\d[\d,]*)元/);
  if (quantityPriceMatch) {
    return Number(quantityPriceMatch[1]) * normalizeNumber(quantityPriceMatch[2]);
  }

  const reverseMatch = text.match(/每(?:份|個|位|張|本|堂)?\D{0,4}(\d[\d,]*)元.{0,20}?(\d+)\s*(?:份|個|位|張|本|堂|小時)/);
  if (reverseMatch) {
    return normalizeNumber(reverseMatch[1]) * Number(reverseMatch[2]);
  }

  const looseAmounts = [...text.matchAll(/(\d[\d,]*)元/g)].map((match) => normalizeNumber(match[1]));
  return looseAmounts.length ? Math.max(...looseAmounts) : 0;
}

function normalizeNumber(value: string) {
  return Number(value.replaceAll(",", ""));
}

function buildSummary(text: string) {
  return text
    .replace(/\d{4}年\d{1,2}月\d{1,2}日/g, "")
    .replace(/[，。]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function matchBudget(text: string, budgetItems: BudgetLike[]) {
  const scored = budgetItems
    .map((budgetItem) => {
      const hits = budgetItem.keywords.filter((keyword) => keyword && text.includes(keyword));
      const nameHit = text.includes(budgetItem.name);
      const score = hits.length * 2 + (nameHit ? 3 : 0);

      return {
        ...budgetItem,
        score,
        reason: score > 0
          ? `依關鍵字 ${hits.length ? hits.join("、") : budgetItem.name} 判斷歸入 ${budgetItem.name}。`
          : ""
      };
    })
    .sort((a, b) => b.score - a.score);

  return !scored.length || scored[0].score === 0 ? null : scored[0];
}

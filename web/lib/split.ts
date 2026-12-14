// Turn a split mode + inputs into owed cents per person. Sum always equals the total exactly.
// Remainder cents go by largest fractional remainder, ties broken by the order of `people`
// (callers pass members in a stable order, so edits don't reshuffle the extra cent).

export type SplitMode = "equal" | "exact" | "percent" | "shares" | "adjust";

export type SplitInput =
  | { mode: "equal"; people: string[] }
  | { mode: "exact"; amounts: Record<string, number> } // cents
  | { mode: "percent"; percents: Record<string, number> } // e.g. 33.33
  | { mode: "shares"; shares: Record<string, number> } // e.g. 1, 2
  | { mode: "adjust"; people: string[]; adjustments: Record<string, number> }; // cents added on top of an equal split of the rest

export type SplitResult = { ok: true; owed: Record<string, number> } | { ok: false; error: string; diff?: number };

/** Allocate `total` proportionally to weights with exact integer cents (largest remainder). */
export function allocate(total: number, ids: string[], weights: number[]): Record<string, number> {
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sum);
  const floors = raw.map(Math.floor);
  let left = total - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - floors[i], i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k++, left--) floors[order[k % order.length][1]]++;
  return Object.fromEntries(ids.map((id, i) => [id, floors[i]]));
}

export function computeSplit(total: number, input: SplitInput): SplitResult {
  if (!Number.isSafeInteger(total) || total <= 0) return { ok: false, error: "Enter an amount above zero." };
  switch (input.mode) {
    case "equal": {
      if (!input.people.length) return { ok: false, error: "Pick at least one person to split with." };
      return { ok: true, owed: allocate(total, input.people, input.people.map(() => 1)) };
    }
    case "exact": {
      const owed = clean(input.amounts);
      const sum = Object.values(owed).reduce((a, b) => a + b, 0);
      if (Object.values(owed).some((v) => v < 0 || !Number.isInteger(v))) return { ok: false, error: "Amounts can't be negative." };
      if (sum !== total) return { ok: false, error: sum < total ? "The amounts add up to less than the total." : "The amounts add up to more than the total.", diff: total - sum };
      return { ok: true, owed };
    }
    case "percent": {
      const p = clean(input.percents);
      const sum = round2(Object.values(p).reduce((a, b) => a + b, 0));
      if (Object.values(p).some((v) => v < 0)) return { ok: false, error: "Percentages can't be negative." };
      if (sum !== 100) return { ok: false, error: `Percentages add up to ${sum}%, not 100%.`, diff: round2(100 - sum) };
      const ids = Object.keys(p);
      return { ok: true, owed: allocate(total, ids, ids.map((i) => p[i])) };
    }
    case "shares": {
      const s = clean(input.shares);
      const ids = Object.keys(s);
      if (Object.values(s).some((v) => v < 0)) return { ok: false, error: "Shares can't be negative." };
      if (!ids.length) return { ok: false, error: "Give at least one person a share." };
      return { ok: true, owed: allocate(total, ids, ids.map((i) => s[i])) };
    }
    case "adjust": {
      if (!input.people.length) return { ok: false, error: "Pick at least one person to split with." };
      const adj = Object.fromEntries(input.people.map((p) => [p, input.adjustments[p] ?? 0]));
      const adjSum = Object.values(adj).reduce((a, b) => a + b, 0);
      const rest = total - adjSum;
      if (rest < 0) return { ok: false, error: "Adjustments are bigger than the total.", diff: rest };
      const base = allocate(rest, input.people, input.people.map(() => 1));
      const owed = Object.fromEntries(input.people.map((p) => [p, base[p] + adj[p]]));
      if (Object.values(owed).some((v) => v < 0)) return { ok: false, error: "Someone would owe less than nothing." };
      return { ok: true, owed };
    }
  }
}

function clean(r: Record<string, number>) {
  return Object.fromEntries(Object.entries(r).filter(([, v]) => Number.isFinite(v) && v !== 0));
}
const round2 = (n: number) => Math.round(n * 100) / 100;

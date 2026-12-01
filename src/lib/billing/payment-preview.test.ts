import { describe, expect, it } from "vitest";
import { allocatePayment } from "./balances";
import { previewPayment, type UnpaidBill } from "./payment-preview";

const peso = (p: number) => p * 100;
const bills: UnpaidBill[] = [
  {
    id: "elec-oct",
    type: "electricity",
    description: "Electricity Oct 14",
    dueDate: "2026-10-14",
    owed: peso(945),
  },
  {
    id: "rent-nov",
    type: "rent",
    description: "Rent Nov 14",
    dueDate: "2026-11-14",
    owed: peso(2500),
  },
  {
    id: "key",
    type: "custom",
    description: "Replacement key",
    dueDate: "2026-11-20",
    owed: peso(150),
  },
];

describe("Bills I choose (allocatePayment with pick)", () => {
  it("pays only the checked bills, in the order given, never more than owed", () => {
    const charges = bills.map((b) => ({ id: b.id, dueDate: b.dueDate, amount: b.owed }));
    const plan = allocatePayment(peso(2600), charges, [], { pick: ["key", "rent-nov"] });
    expect(plan.allocations).toEqual([
      { chargeId: "key", amount: peso(150) },
      { chargeId: "rent-nov", amount: peso(2450) },
    ]);
    expect(plan.credit).toBe(0);
  });

  it("keeps anything beyond the checked bills as credit (the oldest bill stays unpaid)", () => {
    const charges = bills.map((b) => ({ id: b.id, dueDate: b.dueDate, amount: b.owed }));
    const plan = allocatePayment(peso(500), charges, [], { pick: ["key"] });
    expect(plan.allocations).toEqual([{ chargeId: "key", amount: peso(150) }]);
    expect(plan.credit).toBe(peso(350));
  });
});

describe("previewPayment", () => {
  it("oldest first: Oct electricity paid, Nov rent partly paid", () => {
    const p = previewPayment(peso(2500), bills, "oldest");
    expect(p).toEqual({
      ok: true,
      lines: [
        { bill: bills[0], pay: peso(945), left: 0 },
        { bill: bills[1], pay: peso(1555), left: peso(945) },
      ],
      credit: 0,
    });
  });

  it("bills I choose: checked bills are paid in list order (oldest first)", () => {
    // Checked: the key and the Nov rent. The rent comes first in the list, so ₱2,500
    // pays it fully and nothing is left for the key. The unchecked Oct bill is untouched.
    const p = previewPayment(peso(2500), bills, "pick", ["key", "rent-nov"]);
    expect(p.ok && p.lines.map((l) => [l.bill.id, l.pay, l.left])).toEqual([
      ["rent-nov", peso(2500), 0],
    ]);
    expect(p.ok && p.credit).toBe(0);
  });

  it("bills I choose: nothing checked is an error", () => {
    expect(previewPayment(peso(2500), bills, "pick", [])).toEqual({
      ok: false,
      error: "Check at least one bill.",
    });
  });

  it("keep as credit: no bill paid", () => {
    expect(previewPayment(peso(2500), bills, "credit")).toEqual({
      ok: true,
      lines: [],
      credit: peso(2500),
    });
  });

  it("more than owed: the rest becomes credit", () => {
    const p = previewPayment(peso(4000), bills, "oldest");
    expect(p.ok && p.lines.every((l) => l.left === 0)).toBe(true);
    expect(p.ok && p.credit).toBe(peso(4000 - 945 - 2500 - 150));
  });
});

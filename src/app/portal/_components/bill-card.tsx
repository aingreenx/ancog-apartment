import type { MyBill } from "@/lib/portal/data";
import { formatDate, formatPeso } from "@/lib/money";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { cardStyles } from "@/components/ui/card";

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  paid: { label: "Paid", tone: "success" },
  partial: { label: "Partly paid", tone: "warning" },
  unpaid: { label: "Unpaid", tone: "neutral" },
  overdue: { label: "Overdue", tone: "danger" },
};

/** One bill. Electricity bills show how the amount was computed. */
export function BillCard({ bill, action }: { bill: MyBill; action?: React.ReactNode }) {
  const status = STATUS[bill.status] ?? STATUS.unpaid;
  const e = bill.electricity;
  return (
    <li className={`${cardStyles} flex flex-col gap-2 p-4`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{bill.description}</p>
          <p className="text-sm text-zinc-500">
            Due {formatDate(bill.dueDate)}
            {bill.status === "overdue" &&
              ` · ${bill.daysOverdue} day${bill.daysOverdue === 1 ? "" : "s"} overdue`}
          </p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      {e && (
        <p className="rounded-md bg-zinc-50 px-3 py-2 text-sm tabular-nums dark:bg-zinc-950">
          {e.currKwh.toLocaleString()} − {e.prevKwh.toLocaleString()} ={" "}
          <strong>{e.kwhUsed.toLocaleString()} kWh</strong> × {formatPeso(e.rate)} ={" "}
          {formatPeso(bill.amount)}
        </p>
      )}

      <div className="flex items-end justify-between gap-3">
        <p className="text-sm tabular-nums">
          {formatPeso(bill.amount)}
          {bill.paid > 0 && bill.owed > 0 && (
            <span className="text-zinc-500"> · {formatPeso(bill.paid)} paid</span>
          )}
          {bill.owed > 0 && (
            <span className="block text-lg font-semibold">{formatPeso(bill.owed)} to pay</span>
          )}
        </p>
        {bill.owed > 0 && action}
      </div>
    </li>
  );
}

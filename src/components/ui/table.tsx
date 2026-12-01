import type { TdHTMLAttributes, ThHTMLAttributes } from "react";

/** A bordered table that scrolls sideways on small screens instead of the whole page. */
export function Table({
  label,
  minWidth,
  children,
}: {
  /** What the table lists, for screen readers. */
  label: string;
  /** e.g. "60rem" for wide tables. */
  minWidth?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className="overflow-x-auto rounded-card border border-zinc-200/70 bg-white shadow-card dark:border-zinc-800 dark:bg-zinc-900"
      // Focusable so keyboard users can scroll it sideways.
      tabIndex={0}
      role="region"
      aria-label={label}
    >
      <table className="w-full text-sm" style={minWidth ? { minWidth } : undefined}>
        {children}
      </table>
    </div>
  );
}

export function THead({ children }: { children: React.ReactNode }) {
  return (
    <thead className="bg-zinc-50 text-left text-zinc-600 dark:bg-zinc-950 dark:text-zinc-400">
      {children}
    </thead>
  );
}

export function TBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">{children}</tbody>;
}

export function Th({ className = "", ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return <th scope="col" className={`px-3 py-2 font-medium ${className}`} {...props} />;
}

export function Td({ className = "", ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={`px-3 py-2 ${className}`} {...props} />;
}

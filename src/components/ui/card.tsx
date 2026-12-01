export const cardStyles =
  "rounded-card border border-zinc-200/70 bg-white shadow-card dark:border-zinc-800 dark:bg-zinc-900";

/** A white panel on the paper background, with an optional heading row. */
export function Card({
  title,
  description,
  action,
  id,
  className = "",
  children,
}: {
  title?: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  id?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = title && id ? `${id}-title` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`${cardStyles} flex flex-col gap-4 p-4 ${className}`}
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3">
          <div>
            {title && (
              <h2 id={headingId} className="font-semibold">
                {title}
              </h2>
            )}
            {description && <p className="text-sm text-zinc-500">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

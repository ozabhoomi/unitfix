import Link from "next/link";

export function EmptyState({
  title,
  hint,
  linkHref,
  linkLabel,
}: {
  title: string;
  hint: string;
  linkHref?: string;
  linkLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-12 text-center">
      <p className="font-medium text-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted">{hint}</p>
      {linkHref && linkLabel && (
        <Link
          href={linkHref}
          className="mt-4 inline-block rounded-full bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-deep"
        >
          {linkLabel}
        </Link>
      )}
    </div>
  );
}

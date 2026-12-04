export function PageHeader({ title, eyebrow, description, children }: { title: string; eyebrow?: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-sm font-medium text-ink-3">{eyebrow}</p>}
        <h1 className="font-display text-4xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-2 max-w-3xl text-sm text-ink-2">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

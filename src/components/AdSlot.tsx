interface AdSlotProps {
  slotId: string;
  label: string;
}

export function AdSlot({ slotId, label }: AdSlotProps) {
  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className="flex min-h-[90px] w-full items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-subtle)]/60 px-4 py-3 text-xs text-[var(--text-muted)]"
    >
      <span>{label}</span>
    </aside>
  );
}

interface AdSlotProps {
  slotId: string;
  label: string;
}

export function AdSlot({ slotId, label }: AdSlotProps) {
  return (
    <aside
      aria-label={label}
      data-ad-slot={slotId}
      className="flex min-h-[90px] w-full items-center justify-center rounded-[16px] border border-dashed border-[var(--border-subtle)] bg-[var(--bg-whisper-low)] px-4 py-3 text-xs font-medium text-[var(--text-muted)]"
    >
      <span>{label}</span>
    </aside>
  );
}

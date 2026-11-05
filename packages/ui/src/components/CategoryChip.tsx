type CategoryChipProps = {
  label: string;
  selected?: boolean;
  onClick?: () => void;
};

export function CategoryChip({ label, selected = false, onClick }: CategoryChipProps) {
  return (
    <button type="button" className="vk-chip" aria-pressed={selected} onClick={onClick}>
      {label}
    </button>
  );
}

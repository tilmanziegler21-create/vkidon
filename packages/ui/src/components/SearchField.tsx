type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  clearLabel: string;
};

export function SearchField({ value, onChange, placeholder, label, clearLabel }: SearchFieldProps) {
  return (
    <div className="vk-search">
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
      {value.length > 0 ? (
        <button type="button" className="vk-icon-btn" aria-label={clearLabel} onClick={() => onChange("")}>
          ×
        </button>
      ) : null}
    </div>
  );
}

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
      <svg className="vk-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.8-3.8" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
      {value.length > 0 ? (
        <button type="button" className="vk-icon-btn vk-search-clear" aria-label={clearLabel} onClick={() => onChange("")}>
          ×
        </button>
      ) : null}
    </div>
  );
}

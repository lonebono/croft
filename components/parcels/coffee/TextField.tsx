type TextFieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export const TextField = ({ label, value, onChange }: TextFieldProps) => (
  <div className="flex items-center gap-2 border-b border-[var(--divider)] focus-within:border-[var(--accent)]">
    <input
      type="text"
      placeholder={label}
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="min-w-0 flex-1 border-0 bg-transparent py-1 text-sm text-[var(--text-primary)] outline-none"
    />
    {/* the placeholder disappears once there is a value */}
    {value && <span className="text-xs text-[var(--text-muted)]">{label}</span>}
  </div>
);

import React from "react";

interface BrandSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  disabled?: boolean;
  onAdd?: () => void;
}

export const BrandSelect: React.FC<BrandSelectProps> = ({ value, onChange, options, disabled, onAdd }) => (
  <div className="mb-4">
    <div className="mb-1 flex items-center justify-between">
      <label className="block text-sm font-medium">Brand</label>
      {onAdd && (
        <button type="button" onClick={onAdd} disabled={disabled} className="text-xs font-medium text-teal-700 hover:underline disabled:opacity-50">
          + Add brand
        </button>
      )}
    </div>
    <select
      className="form-select w-full"
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      title="Select a brand"
    >
      <option value="">Select a brand</option>
      {options.map(opt => (
        <option key={opt.id} value={opt.id}>{opt.name}</option>
      ))}
    </select>
  </div>
);

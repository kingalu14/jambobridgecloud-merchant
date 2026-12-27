import React from "react";

interface SubcategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  disabled?: boolean;
  onAdd?: () => void;
}

export const SubcategorySelect: React.FC<SubcategorySelectProps> = ({ value, onChange, options, disabled, onAdd }) => (
  <div className="mb-4">
    <div className="mb-1 flex items-center justify-between">
      <label className="block text-sm font-medium">Subcategory</label>
      {onAdd && (
        <button type="button" onClick={onAdd} disabled={disabled} className="text-xs font-medium text-teal-700 hover:underline disabled:opacity-50">
          + Add subcategory
        </button>
      )}
    </div>
    <select
      className="form-select w-full"
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      title="Select a subcategory"
    >
      <option value="">Select a subcategory</option>
      {options.map(opt => (
        <option key={opt.id} value={opt.id}>{opt.name}</option>
      ))}
    </select>
  </div>
);

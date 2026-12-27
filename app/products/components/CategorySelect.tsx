import React from "react";

interface CategorySelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  disabled?: boolean;
  onAdd?: () => void;
}

export const CategorySelect: React.FC<CategorySelectProps> = ({ value, onChange, options, disabled, onAdd }) => (
  <div className="mb-4">
    <div className="mb-1 flex items-center justify-between">
      <label className="block text-sm font-medium">Category</label>
      {onAdd && (
        <button type="button" onClick={onAdd} disabled={disabled} className="text-xs font-medium text-teal-700 hover:underline disabled:opacity-50">
          + Add category
        </button>
      )}
    </div>
    <select
      className="form-select w-full"
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
      title="Category selection"
    >
      <option value="">Select a category</option>
      {options.map(opt => (
        <option key={opt.id} value={opt.id}>{opt.name}</option>
      ))}
    </select>
  </div>
);

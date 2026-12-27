import React from "react";

interface StoreSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: { id: string; name: string }[];
  disabled?: boolean;
  onAdd?: () => void;
}

export const StoreSelect: React.FC<StoreSelectProps> = ({ value, onChange, options, disabled, onAdd }) => (
  <div className="mb-4">
    <div className="mb-1 flex items-center justify-between">
      <label htmlFor="store-select" className="block text-sm font-medium">Store</label>
      {onAdd && (
        <button type="button" onClick={onAdd} disabled={disabled} className="text-xs font-medium text-teal-700 hover:underline disabled:opacity-50">
          + Add store
        </button>
      )}
    </div>
    <select
      id="store-select"
      className="form-select w-full"
      value={value}
      onChange={e => onChange(e.target.value)}
      disabled={disabled}
    >
      <option value="">Select a store</option>
      {options.map(opt => (
        <option key={opt.id} value={opt.id}>{opt.name}</option>
      ))}
    </select>
  </div>
);

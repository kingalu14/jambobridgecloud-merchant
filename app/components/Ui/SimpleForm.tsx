"use client";
import { useState, type FormEvent } from "react";

export function SimpleForm({
  label,
  placeholder,
  disabled,
  helperText,
  onSave,
}: {
  label: string;
  placeholder?: string;
  disabled?: boolean;
  helperText?: string;
  onSave: (value: string) => void | Promise<void>;
}): React.JSX.Element {
  const [value, setValue] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(value.trim());
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : "Unable to save.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <label className="form-label">
        {label}
        <input
          type="text"
          className="form-input"
          placeholder={placeholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={disabled || saving}
          required
          minLength={2}
          autoFocus
        />
      </label>
      {helperText && <p className="text-sm text-gray-600 mt-2">{helperText}</p>}
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          className="btn-primary cursor-pointer"
          disabled={disabled || saving || !value.trim()}
        >
          {saving ? "Saving..." : "Save"}
        </button>
      </div>
    </form>
  );
}

import React, { useState, useEffect } from 'react';
import { STATIC_SOURCES, getCanonicalStaticSource } from '../../utils/sourceConstants';

export const CUSTOM_SOURCE_KEY = '__CUSTOM_SOURCE__';

export default function SourceSelect({
  value = '',
  onChange,
  disabled = false,
  required = false,
  placeholder = 'Select Source',
  customPlaceholder = 'Type custom source to add...',
  className = '',
  selectClassName = 'w-full p-2.5 border rounded-lg text-sm bg-gray-50 font-medium',
  inputClassName = 'w-full p-2.5 border border-blue-300 rounded-lg text-sm bg-white mt-1.5 focus:ring-2 ring-blue-500/20 outline-none',
  autoFocusCustom = true
}) {
  const canonical = getCanonicalStaticSource(value);
  const isCustomInitial = Boolean(value) && !canonical;

  const [isCustomMode, setIsCustomMode] = useState(isCustomInitial);
  const [customValue, setCustomValue] = useState(isCustomInitial ? value : '');

  // Keep state in sync with external value prop changes
  useEffect(() => {
    const matchedCanonical = getCanonicalStaticSource(value);
    if (value && !matchedCanonical) {
      setIsCustomMode(true);
      setCustomValue(value);
    } else if (!value) {
      // If external value is cleared (e.g. form reset)
      setIsCustomMode(false);
      setCustomValue('');
    } else {
      setIsCustomMode(false);
      setCustomValue('');
    }
  }, [value]);

  const handleSelectChange = (e) => {
    const selected = e.target.value;
    if (selected === CUSTOM_SOURCE_KEY) {
      setIsCustomMode(true);
      // Trigger onChange with existing customValue or empty
      onChange && onChange(customValue || '');
    } else {
      setIsCustomMode(false);
      setCustomValue('');
      onChange && onChange(selected);
    }
  };

  const handleCustomInputChange = (e) => {
    const text = e.target.value;
    setCustomValue(text);
    onChange && onChange(text);
  };

  const currentSelectValue = isCustomMode
    ? CUSTOM_SOURCE_KEY
    : (canonical || (value ? value : ''));

  return (
    <div className={`w-full ${className}`}>
      <select
        value={currentSelectValue}
        onChange={handleSelectChange}
        disabled={disabled}
        required={required && !isCustomMode}
        className={selectClassName}
      >
        <option value="">{placeholder}</option>
        {STATIC_SOURCES.map((src) => (
          <option key={src} value={src}>
            {src}
          </option>
        ))}
        <option value={CUSTOM_SOURCE_KEY}>
          Custom Source
        </option>
      </select>

      {isCustomMode && (
        <input
          type="text"
          value={customValue}
          onChange={handleCustomInputChange}
          placeholder={customPlaceholder}
          disabled={disabled}
          required={required}
          className={inputClassName}
          autoFocus={autoFocusCustom}
        />
      )}
    </div>
  );
}


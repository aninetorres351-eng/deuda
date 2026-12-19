import React, { useLayoutEffect, useRef } from 'react';
import { formatAmountInput } from '../utils/finance';

interface AmountInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'inputMode' | 'value' | 'onChange'> {
  value: string;
  onChange: (formattedValue: string) => void;
}

export function AmountInput({ value, onChange, ...rest }: AmountInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pendingCaretDigitsRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    const targetDigits = pendingCaretDigitsRef.current;
    const el = inputRef.current;
    if (targetDigits === null || !el) return;
    pendingCaretDigitsRef.current = null;

    if (document.activeElement !== el) return;

    // Restore cursor after the same count of non-comma characters
    let seen = 0;
    let nextPos = 0;
    for (let i = 0; i < value.length; i++) {
      if (seen >= targetDigits) break;
      if (value[i] !== ',') {
        seen += 1;
      }
      nextPos = i + 1;
    }
    el.setSelectionRange(nextPos, nextPos);
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const raw = el.value;
    const selectionStart = el.selectionStart ?? raw.length;

    // Count non-comma valid characters before the caret
    const beforeCaret = raw.slice(0, selectionStart);
    const nonCommaBeforeCaret = beforeCaret.replace(/[^\d.]/g, '').length;

    const formatted = formatAmountInput(raw);
    pendingCaretDigitsRef.current = nonCommaBeforeCaret;
    onChange(formatted);
  };

  return (
    <input
      {...rest}
      ref={inputRef}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={value}
      onChange={handleChange}
    />
  );
}

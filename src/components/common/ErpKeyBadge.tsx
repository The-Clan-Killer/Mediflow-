import React from 'react';

export interface ErpKeyBadgeProps {
  /** The key text to display, e.g. "F1", "F2", "C", "M", "S", "A", "P", "Esc" */
  keyLabel: string;
  /**
   * Modifier notation:
   * - 'none': Direct key press, no underline (e.g., F1, F2)
   * - 'alt': Single underline beneath key (e.g., F2 with single underline = Alt+F2)
   * - 'ctrl': Double underline beneath key (e.g., A with double underline = Ctrl+A)
   * - 'esc': Plain escape/exit key
   */
  modifier?: 'none' | 'alt' | 'ctrl' | 'esc';
  className?: string;
  size?: 'xs' | 'sm' | 'md';
}

export function ErpKeyBadge({
  keyLabel,
  modifier = 'none',
  className = '',
  size = 'xs'
}: ErpKeyBadgeProps) {
  let colorClasses = 'bg-teal-500/25 text-teal-300 border border-teal-500/40 group-hover:bg-teal-500/35 group-hover:text-teal-200';
  let underlineStyle: React.CSSProperties = {};

  if (modifier === 'alt') {
    // Single underline representing Alt+ modifier (Tally / Marg ERP convention)
    colorClasses = 'bg-amber-500/20 text-amber-300 border border-amber-500/40 group-hover:bg-amber-500/30 group-hover:text-amber-200';
    underlineStyle = {
      textDecorationLine: 'underline',
      textDecorationStyle: 'solid',
      textDecorationThickness: '1.5px',
      textUnderlineOffset: '2.5px',
      textDecorationColor: '#f59e0b'
    };
  } else if (modifier === 'ctrl') {
    // Double underline representing Ctrl+ modifier (Tally / Marg ERP convention)
    colorClasses = 'bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 group-hover:bg-cyan-500/30 group-hover:text-cyan-100';
    underlineStyle = {
      textDecorationLine: 'underline',
      textDecorationStyle: 'double',
      textDecorationThickness: '2px',
      textUnderlineOffset: '2.5px',
      textDecorationColor: '#38bdf8'
    };
  } else if (modifier === 'esc') {
    colorClasses = 'bg-rose-500/20 text-rose-300 border border-rose-500/40 group-hover:bg-rose-500/30 group-hover:text-rose-200';
  }

  const sizeClasses = 
    size === 'xs' ? 'text-[10px] px-1.5 py-0.2 leading-tight' :
    size === 'sm' ? 'text-[11px] px-2 py-0.5 leading-snug' :
    'text-xs px-2.5 py-1';

  return (
    <kbd
      className={`inline-flex items-center justify-center font-mono font-bold rounded shadow-xs transition-colors shrink-0 select-none ${sizeClasses} ${colorClasses} ${className}`}
      style={underlineStyle}
    >
      <span>{keyLabel}</span>
    </kbd>
  );
}

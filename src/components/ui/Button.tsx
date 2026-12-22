'use client';

import { forwardRef, type ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-[var(--nuna-espresso)] text-white hover:bg-stone-800 disabled:bg-stone-400 disabled:text-stone-100',
  secondary:
    'bg-[#F6EFE6] text-[var(--nuna-espresso)] border border-[var(--nuna-border)] hover:bg-[#E6D8C7] disabled:opacity-50',
  ghost: 'bg-transparent text-[var(--nuna-espresso)] hover:bg-stone-100 disabled:opacity-50',
  danger: 'bg-[var(--nuna-danger)] text-white hover:bg-red-800 disabled:opacity-50',
};

const SIZES: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3 text-base',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className = '', variant = 'primary', size = 'md', type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...props}
    />
  );
});

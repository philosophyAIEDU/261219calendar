import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const base =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-card)] px-3 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-on-accent hover:opacity-90',
  secondary: 'border border-line bg-surface text-text hover:bg-hover',
  ghost: 'text-text hover:bg-hover',
  danger: 'border border-holiday/40 bg-surface text-holiday hover:bg-holiday-bg',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export function Button({ variant = 'secondary', className = '', type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...rest} />;
}

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
  active?: boolean;
}

/** 아이콘만 있는 버튼. 클릭 영역 44×44px, aria-label 필수. */
export function IconButton({ label, children, active, className = '', type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-card)] text-text transition-colors hover:bg-hover ${
        active ? 'bg-accent-soft text-accent' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

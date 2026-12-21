import React from 'react';

const BADGE_VARIANTS = {
  forest: 'bg-forest-100 text-forest-900 border-forest-200',
  neutral: 'bg-slate-100 text-slate-800 border-slate-200',
  cream: 'bg-surface-muted text-ink-secondary border-line-strong',
  amber: 'bg-amber-100 text-amber-900 border-amber-200',
  danger: 'bg-rose-100 text-rose-900 border-rose-200',
  info: 'bg-sky-100 text-sky-900 border-sky-200',
  purple: 'bg-purple-100 text-purple-900 border-purple-200',
};

const BADGE_SHAPES = {
  pill: 'rounded-pill',
  tag: 'rounded-lg',
};

const BADGE_SIZES = {
  xs: 'px-2 py-0.5 text-[11px]',
  sm: 'px-2.5 py-0.5 text-xs',
  md: 'px-3 py-1 text-xs',
};

export const Badge = ({
  children,
  variant = 'forest',
  shape = 'pill',
  size = 'sm',
  icon: Icon,
  className = '',
  ...props
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-semibold border whitespace-nowrap ${
        BADGE_VARIANTS[variant] || BADGE_VARIANTS.forest
      } ${BADGE_SHAPES[shape] || BADGE_SHAPES.pill} ${
        BADGE_SIZES[size] || BADGE_SIZES.sm
      } ${className}`}
      {...props}
    >
      {Icon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      {children}
    </span>
  );
};

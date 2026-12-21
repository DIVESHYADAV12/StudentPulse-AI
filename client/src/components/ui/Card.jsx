import React from 'react';

const CARD_VARIANTS = {
  default: 'bg-surface border border-line text-ink-primary',
  tinted: 'bg-gradient-to-br from-surface to-surface-subtle border border-line text-ink-primary',
  forest: 'bg-gradient-to-br from-forest-50/70 to-surface border border-forest-200 text-ink-primary',
  dark: 'bg-gradient-to-br from-forest-900 to-navy-950 border border-forest-800 text-white',
};

export const Card = ({
  children,
  variant = 'default',
  interactive = false,
  padding = 'p-5 sm:p-6',
  className = '',
  as: Component = 'div',
  ...props
}) => {
  return (
    <Component
      className={`ui-card rounded-card shadow-card transition-all duration-150 ${
        CARD_VARIANTS[variant] || CARD_VARIANTS.default
      } ${interactive ? 'hover:shadow-premium hover:border-forest-300' : ''} ${padding} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};

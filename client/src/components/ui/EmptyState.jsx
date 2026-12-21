import React from 'react';

export const EmptyState = ({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  tone = 'neutral',
  className = '',
}) => {
  const toneStyles =
    tone === 'success'
      ? 'bg-forest-50/70 border-forest-200 text-forest-900'
      : 'bg-surface-subtle border-line-strong text-ink-primary';

  return (
    <div
      className={`rounded-card border border-dashed text-center flex flex-col items-center justify-center ${
        compact ? 'py-5 px-4' : 'py-10 px-6'
      } ${toneStyles} ${className}`}
    >
      {Icon && (
        <div
          className={`rounded-control flex items-center justify-center mb-2.5 ${
            compact ? 'w-8 h-8' : 'w-11 h-11'
          } ${
            tone === 'success'
              ? 'bg-forest-100 text-forest-800'
              : 'bg-surface-muted text-ink-muted'
          }`}
        >
          <Icon className={compact ? 'w-4 h-4' : 'w-5 h-5'} aria-hidden="true" />
        </div>
      )}
      <p className={`font-semibold ${compact ? 'text-xs' : 'text-sm'} text-ink-primary`}>
        {title}
      </p>
      {description && (
        <p className={`text-ink-muted mt-1 max-w-md ${compact ? 'text-[11px]' : 'text-xs'}`}>
          {description}
        </p>
      )}
      {action && <div className={compact ? 'mt-2.5' : 'mt-4'}>{action}</div>}
    </div>
  );
};

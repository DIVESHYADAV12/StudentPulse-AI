import React from 'react';

export const SectionTitle = ({
  icon: Icon,
  title,
  subtitle,
  rightSlot,
  as: Heading = 'h2',
  divided = true,
  className = '',
}) => {
  return (
    <div
      className={`flex items-start sm:items-center justify-between gap-3 ${
        divided ? 'pb-4 mb-5 border-b border-line' : ''
      } ${className}`}
    >
      <div className="flex items-start sm:items-center gap-2.5 min-w-0">
        {Icon && (
          <div className="w-8 h-8 rounded-control bg-forest-50 border border-forest-200 text-forest-800 flex items-center justify-center shrink-0">
            <Icon className="w-4 h-4" aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <Heading className="text-section-title text-ink-primary leading-snug">
            {title}
          </Heading>
          {subtitle && (
            <p className="text-xs text-ink-muted mt-0.5 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {rightSlot && <div className="shrink-0">{rightSlot}</div>}
    </div>
  );
};

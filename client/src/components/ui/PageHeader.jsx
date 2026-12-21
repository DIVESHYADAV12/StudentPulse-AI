import React from 'react';
import { Badge } from './Badge';

export const PageHeader = ({
  eyebrow,
  eyebrowIcon: EyebrowIcon,
  title,
  subtitle,
  action,
  className = '',
}) => {
  return (
    <div
      className={`page-heading flex flex-col md:flex-row md:items-end justify-between gap-5 pb-7 border-b border-line ${className}`}
    >
      <div className="min-w-0">
        {eyebrow && (
          <Badge variant="forest" size="sm" icon={EyebrowIcon} className="mb-2.5">
            {eyebrow}
          </Badge>
        )}
        <h1 className="text-2xl sm:text-3xl font-extrabold text-ink-primary tracking-tight leading-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-ink-secondary mt-1.5 max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      {action && (
        <div className="flex items-center gap-3 flex-wrap shrink-0">
          {action}
        </div>
      )}
    </div>
  );
};

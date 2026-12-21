import React, { useId } from 'react';

export const FormField = ({ label, htmlFor, error, hint, children, className = '' }) => (
  <div className={className}>
    {label && (
      <label
        htmlFor={htmlFor}
        className="block text-xs font-bold uppercase tracking-wider text-ink-primary mb-2"
      >
        {label}
      </label>
    )}
    {children}
    {error ? (
      <p className="text-xs font-medium text-rose-700 mt-1.5" role="alert">
        {error}
      </p>
    ) : hint ? (
      <p className="text-[11px] text-ink-muted mt-1.5">{hint}</p>
    ) : null}
  </div>
);

export const Input = React.forwardRef(
  ({ label, error, hint, icon: Icon, className = '', containerClassName = '', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <FormField label={label} htmlFor={inputId} error={error} hint={hint} className={containerClassName}>
        <div className="relative">
          {Icon && (
            <Icon
              className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={!!error}
            className={`w-full h-11 ${Icon ? 'pl-10 pr-4' : 'px-3.5'} rounded-control bg-surface-subtle border text-sm text-ink-primary placeholder:text-ink-muted/70 transition-all duration-150 focus:bg-surface focus:outline-none focus:ring-2 ${
              error
                ? 'border-rose-400 focus:ring-rose-500'
                : 'border-line-strong focus:border-forest-600 focus:ring-forest-600/30'
            } ${className}`}
            {...props}
          />
        </div>
      </FormField>
    );
  }
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef(
  ({ label, error, hint, className = '', containerClassName = '', id, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id || generatedId;

    return (
      <FormField label={label} htmlFor={inputId} error={error} hint={hint} className={containerClassName}>
        <textarea
          ref={ref}
          id={inputId}
          aria-invalid={!!error}
          className={`w-full p-3.5 rounded-control bg-surface-subtle border text-sm text-ink-primary placeholder:text-ink-muted/70 transition-all duration-150 focus:bg-surface focus:outline-none focus:ring-2 ${
            error
              ? 'border-rose-400 focus:ring-rose-500'
              : 'border-line-strong focus:border-forest-600 focus:ring-forest-600/30'
          } ${className}`}
          {...props}
        />
      </FormField>
    );
  }
);
Textarea.displayName = 'Textarea';

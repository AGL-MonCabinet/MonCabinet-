import React from 'react';

interface BaseProps {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement> & BaseProps>(
  ({ label, error, hint, className = '', id, ...rest }, ref) => {
    const inputId = id || rest.name;
    return (
      <div className="space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-xs font-medium text-ink-secondary">
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={`w-full h-10 px-3.5 rounded-xl bg-surface-card border text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 transition ${
            error
              ? 'border-status-danger focus:ring-status-danger/25'
              : 'border-surface-border focus:border-brand focus:ring-brand/20'
          } ${className}`}
          {...rest}
        />
        {error && <p className="text-xs text-status-danger">{error}</p>}
        {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & BaseProps
>(({ label, error, hint, children, className = '', id, ...rest }, ref) => {
  const selectId = id || rest.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={`w-full h-10 px-3 rounded-xl bg-surface-card border text-sm text-ink-primary focus:outline-none focus:ring-2 transition ${
          error
            ? 'border-status-danger focus:ring-status-danger/25'
            : 'border-surface-border focus:border-brand focus:ring-brand/20'
        } ${className}`}
        {...rest}
      >
        {children}
      </select>
      {error && <p className="text-xs text-status-danger">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
});
Select.displayName = 'Select';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & BaseProps
>(({ label, error, hint, className = '', id, rows = 3, ...rest }, ref) => {
  const textId = id || rest.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={textId} className="block text-xs font-medium text-ink-secondary">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        id={textId}
        rows={rows}
        className={`w-full px-3.5 py-2.5 rounded-xl bg-surface-card border text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 transition ${
          error
            ? 'border-status-danger focus:ring-status-danger/25'
            : 'border-surface-border focus:border-brand focus:ring-brand/20'
        } ${className}`}
        {...rest}
      />
      {error && <p className="text-xs text-status-danger">{error}</p>}
      {!error && hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
});
Textarea.displayName = 'Textarea';

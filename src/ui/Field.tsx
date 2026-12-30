import { type ReactNode, useId } from 'react';

interface FieldProps {
  label: ReactNode;
  /** Says what is wrong with the value; the field is marked then. */
  error?: string | null;
  className?: string;
  children(field: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }): ReactNode;
}

/** A label, its control and, when the value is no good, the reason under it. */
export function Field({ label, error, className, children }: FieldProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm text-soft">
        {label}
      </label>
      {children(error ? { id, 'aria-invalid': true, 'aria-describedby': `${id}-error` } : { id })}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-alarm">
          {error}
        </p>
      )}
    </div>
  );
}

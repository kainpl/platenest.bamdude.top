import { type ReactNode, useId } from 'react';

interface FieldProps {
  label: ReactNode;
  /** Says what is wrong with the value; the field is marked then. */
  error?: string | null;
  /** Said under the control while there is no error. */
  hint?: string;
  className?: string;
  children(field: { id: string; 'aria-invalid'?: true; 'aria-describedby'?: string }): ReactNode;
}

/** A label, its control, and under it a hint or what is wrong with the value. */
export function Field({ label, error, hint, className, children }: FieldProps) {
  const id = useId();
  const described = { id, 'aria-describedby': `${id}-text` };
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm text-soft">
        {label}
      </label>
      {children(error ? { ...described, 'aria-invalid': true } : hint ? described : { id })}
      {(error || hint) && (
        <p id={`${id}-text`} className={`mt-1 text-sm ${error ? 'text-alarm' : 'text-soft'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

import { Edit2 } from 'lucide-react';

export default function EditButton({ onClick, label = 'Editar', disabled = false }) {
  return <button type="button" onClick={onClick} disabled={disabled}
    className="nc-edit-button" title={label} aria-label={label}>
    <Edit2 className="w-3.5 h-3.5" aria-hidden="true" />
  </button>;
}

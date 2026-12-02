import { AlertTriangle, Check } from 'lucide-react';
import { Modal } from './Modal';

export function ConfirmActionModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirmar operación',
  description,
  details = [],
  confirmLabel = 'Confirmar',
  isProcessing = false
}) {
  const handleClose = () => {
    if (!isProcessing) onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} maxWidth="max-w-md">
      <div className="nc-confirm-action">
        <div className="nc-confirm-intro">
          <span className="nc-confirm-icon" aria-hidden="true">
            <AlertTriangle />
          </span>
          <p>{description}</p>
        </div>

        {details.length > 0 && (
          <dl className="nc-confirm-details">
            {details.map(({ label, value }) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}

        <p className="nc-confirm-note">
          Revise los datos antes de continuar. La operación quedará registrada en el sistema.
        </p>

        <div className="nc-confirm-actions">
          <button type="button" className="nc-confirm-cancel" onClick={handleClose} disabled={isProcessing}>
            Cancelar
          </button>
          <button type="button" className="nc-confirm-submit" onClick={onConfirm} disabled={isProcessing}>
            {!isProcessing && <Check aria-hidden="true" />}
            <span>{isProcessing ? 'Procesando…' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

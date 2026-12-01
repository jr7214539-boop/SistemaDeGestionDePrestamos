import { useNotice } from '../utils/noticeContext';

export default function ValidatedForm({ children, ...props }) {
  const notify = useNotice();
  return <form {...props} noValidate onSubmitCapture={event => {
    props.onSubmitCapture?.(event);
    if (event.defaultPrevented) return;
    const first = [...event.currentTarget.querySelectorAll('input,select,textarea')].find(field => field.willValidate && !field.validity.valid);
    if (!first) return;
    event.preventDefault();
    event.stopPropagation();
    first.focus();
    const message = first.validationMessage || 'Revise el dato antes de continuar.';
    notify(message.startsWith('Teléfono inválido:') ? 'Teléfono: 10 dígitos; use 809, 829 o 849.' : message, 'error');
  }}>{children}</form>;
}

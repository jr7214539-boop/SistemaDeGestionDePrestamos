import { useEffect, useId, useRef } from 'react';
import { fieldError, formatDocument, formatPhone, todayISO } from '../../shared/fieldValidation.js';
import { useNotice } from '../utils/noticeContext';

export default function ValidatedField({ as: Tag = 'input', rule = 'text', documentType, matchValue, externalError = '', children, ...props }) {
  const ref = useRef(null);
  const id = useId();
  const notify = useNotice();
  const maxLength = props.maxLength ?? (rule === 'email' ? 254 : ['name', 'username'].includes(rule) ? 100 : 1000);
  const options = { ...props, maxLength, documentType };
  const invalid = props.disabled || props.readOnly ? '' : (fieldError(props.value, rule, options) || (matchValue !== undefined && props.value && props.value !== matchValue ? 'Las contraseñas no coinciden.' : '') || externalError);
  const report = message => {
    if (!message) return;
    const brief = message.startsWith('Teléfono inválido:') ? 'Teléfono: 10 dígitos; use 809, 829 o 849.' : message;
    notify(brief, 'error');
  };
  useEffect(() => { ref.current?.setCustomValidity(invalid); }, [invalid]);
  useEffect(() => {
    const element = ref.current;
    let label = element.closest('label');
    for (let parent = element.parentElement, depth = 0; !label && parent && depth < 3; parent = parent.parentElement, depth++) {
      if (parent.querySelectorAll('input,select,textarea').length > 1) break;
      label = parent.querySelector('label');
    }
    if (label && !label.htmlFor && !label.contains(element)) label.htmlFor = element.id;
  }, []);
  const block = (event, message) => {
    event.target.value = props.value ?? '';
    report(message);
  };
  const handleChange = event => {
    const raw = event.target.value;
    const numericDocument = rule === 'document' && Number(documentType) !== 3;
    const limit = rule === 'phone' ? 10 : numericDocument ? 11 : null;
    if (limit && raw.replace(/\D/g, '').length > limit) return block(event, `Máximo ${limit} dígitos.`);
    if ((rule === 'phone' || numericDocument) && /[^\d-]/.test(raw)) return block(event, 'Solo números; los guiones son automáticos.');
    if (raw && ['name', 'username'].includes(rule)) {
      const error = fieldError(raw, rule, options);
      if (error) return block(event, error);
    }
    if (raw && ['money', 'number', 'integer', 'percent'].includes(rule)) {
      if (!/^\d+(\.\d+)?$/.test(raw)) return block(event, 'Ingrese un número válido, sin signos ni letras.');
      if (rule === 'integer' && !Number.isInteger(Number(raw))) return block(event, 'Ingrese una cantidad entera.');
      if (rule === 'money' && (raw.split('.')[1]?.length || 0) > 2) return block(event, 'Máximo dos decimales.');
    }
    if (rule === 'phone') event.target.value = formatPhone(raw);
    if (rule === 'document') event.target.value = formatDocument(raw, documentType);
    props.onChange?.(event);
  };
  const handleKey = event => {
    props.onKeyDown?.(event);
    if (event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) return;
    const numericDocument = rule === 'document' && Number(documentType) !== 3;
    const limit = rule === 'phone' ? 10 : numericDocument ? 11 : null;
    let message = '';
    if ((rule === 'phone' || numericDocument) && !/\d/.test(event.key)) message = 'Solo números; los guiones son automáticos.';
    if (limit && /\d/.test(event.key) && event.currentTarget.selectionStart === event.currentTarget.selectionEnd && String(props.value || '').replace(/\D/g, '').length >= limit) message = `Máximo ${limit} dígitos.`;
    if (['money', 'number', 'integer', 'percent'].includes(rule) && /[eE+-]/.test(event.key)) message = 'No se admiten signos ni notación exponencial.';
    if (rule === 'integer' && /[.,]/.test(event.key)) message = 'Ingrese una cantidad entera.';
    if (rule === 'name' && !/[\p{L}\p{M}\s.'’-]/u.test(event.key)) message = 'Este nombre no admite números ni símbolos.';
    if (message) { event.preventDefault(); report(message); }
  };
  return <Tag {...props} ref={ref} id={props.id || id}
    maxLength={['phone', 'document'].includes(rule) ? undefined : maxLength}
    max={rule === 'birthDate' ? todayISO() : props.max}
    step={props.type === 'number' ? (rule === 'integer' ? 1 : 'any') : props.step}
    aria-invalid={Boolean(invalid)} aria-errormessage={undefined}
    onChange={handleChange} onKeyDown={handleKey}
    onBlur={event => { report(invalid); props.onBlur?.(event); }}
    onInvalid={event => { event.preventDefault(); report(invalid || event.currentTarget.validationMessage); props.onInvalid?.(event); }}
    onPaste={event => {
      props.onPaste?.(event);
      if (['money', 'number', 'integer', 'percent'].includes(rule) && !/^\d+(\.\d+)?$/.test(event.clipboardData.getData('text').trim())) {
        event.preventDefault(); report('Pegue solo un número válido.');
      }
    }}>{children}</Tag>;
}

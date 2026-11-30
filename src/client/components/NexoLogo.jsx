import React from 'react';

/** Monograma Nexo: capital y cliente conectados por una diagonal ascendente. */
export default function NexoLogo({ size = 44, className = '', title = 'Nexo Crédito' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} role="img" aria-label={title}>
      <rect x="3" y="3" width="90" height="90" rx="24" fill="#183B32" />
      <path d="M25 69V27H37L59 58V27H71V69H59L37 38V69H25Z" fill="#D9F99D" />
      <circle cx="75" cy="21" r="6" fill="#F7F4EA" />
    </svg>
  );
}

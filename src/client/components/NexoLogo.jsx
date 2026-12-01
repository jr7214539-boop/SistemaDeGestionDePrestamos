import React from 'react';

/** Marca vectorial sin fondo; conserva la parte blanca en ambos temas. */
export default function NexoLogo({ size = 44, className = '', title = 'Nexo Crédito', wordmark = false }) {
  return (
    <svg width={wordmark ? size * 4.7 : size} height={size} viewBox={wordmark ? '0 0 470 100' : '0 0 100 100'} fill="none" xmlns="http://www.w3.org/2000/svg" className={`nexo-logo ${wordmark ? 'nexo-logo--full' : ''} ${className}`} role="img" aria-label={title}>
      <path d="M2 4 14 16V80L2 92Z" fill="currentColor" />
      <path d="M5 1H50L72 23 63 32 45 14H18Z" fill="#79D86B" />
      <path d="M23 53 32 44 44 56 84 16 78 10 99 4 93 29 87 23 44 68Z" fill="#79D86B" />
      <path d="M73 51 85 39V92H73Z" fill="#79D86B" />
      {wordmark && <>
        <text x="111" y="53" fontFamily="Arial, sans-serif" fontSize="41" fontWeight="800" letterSpacing="-1" fill="currentColor">NEXO</text>
        <text x="244" y="53" fontFamily="Arial, sans-serif" fontSize="41" fontWeight="800" letterSpacing="-1" fill="#79D86B">CRÉDITO</text>
        <text x="157" y="78" fontFamily="Arial, sans-serif" fontSize="20" fontWeight="500" fill="currentColor">GESTIÓN DE CARTERA</text>
      </>}
    </svg>
  );
}

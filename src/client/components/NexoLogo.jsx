import React from 'react';

/**
 * NexoLogo — Emblema Institucional Fintech Premium de Nexo Crédito
 *
 * Identidad visual:
 * - Entidad crediticia moderna, sólida y tecnológica.
 * - Escudo aerodinámico de protección y custodia en titanio, oro y zafiro.
 * - Monograma 'N' (Nexo) esculpido con planos 3D y biseles isométricos.
 * - Diagonal de crecimiento financiero ascendente en oro champán de 24K.
 * - Destello de solvencia central y estrella de calificación crediticia superior.
 */
export default function NexoLogo({ size = 52, className = '', title = 'Nexo Crédito' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Sombra de elevación y profundidad dimensional */}
        <filter id="nxShadow" x="-20%" y="-15%" width="140%" height="145%" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="5" stdDeviation="4.5" floodColor="#020617" floodOpacity="0.45" />
          <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#020617" floodOpacity="0.25" />
        </filter>

        {/* Oro 24K Pulido para Biseles Maestros */}
        <linearGradient id="nxGoldLit" x1="15" y1="10" x2="85" y2="80" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="20%" stopColor="#FDE68A" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="75%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>

        {/* Oro Sombra para Biseles Inferiores */}
        <linearGradient id="nxGoldShadow" x1="85" y1="20" x2="20" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="50%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Zafiro Imperial Faceta Izquierda (Luz Cenital) */}
        <linearGradient id="nxShieldLeft" x1="18" y1="20" x2="50" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E40AF" />
          <stop offset="40%" stopColor="#1E3A8A" />
          <stop offset="85%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#0A0F1D" />
        </linearGradient>

        {/* Zafiro Imperial Faceta Derecha (Sombra Profunda) */}
        <linearGradient id="nxShieldRight" x1="50" y1="20" x2="82" y2="90" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="45%" stopColor="#0F172A" />
          <stop offset="85%" stopColor="#0A0F1D" />
          <stop offset="100%" stopColor="#030712" />
        </linearGradient>

        {/* Pilar Izquierdo - Faceta de Luz (Plata / Platino Especular) */}
        <linearGradient id="nxPillarLit" x1="28" y1="28" x2="35" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor="#EEF2FF" />
          <stop offset="75%" stopColor="#C7D2FE" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>

        {/* Pilar - Faceta de Sombra (Índigo Profundo) */}
        <linearGradient id="nxPillarDark" x1="35" y1="28" x2="42" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="50%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>

        {/* Diagonal de Crecimiento - Faceta Superior de Oro Brillante */}
        <linearGradient id="nxDiagLit" x1="30" y1="72" x2="72" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="25%" stopColor="#FEF08A" />
          <stop offset="65%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>

        {/* Diagonal de Crecimiento - Faceta Inferior Biselada */}
        <linearGradient id="nxDiagDark" x1="34" y1="76" x2="74" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="40%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Destello Central Radiante */}
        <radialGradient id="nxDiamondGlint" cx="50" cy="50" r="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="30%" stopColor="#BAE6FD" stopOpacity="0.8" />
          <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g filter="url(#nxShadow)">
        {/* ========================================================
             1. MARCO EXTERIOR DEL ESCUDO ESCULPIDO (ORO FACETADO)
             ======================================================== */}
        {/* Mitad Derecha del Marco (Sombra) */}
        <path
          d="M 50,8 L 82,21 L 84,52 C 84,68 72,83 50,92 L 50,8 Z"
          fill="url(#nxGoldShadow)"
        />
        {/* Mitad Izquierda del Marco (Iluminada) */}
        <path
          d="M 50,8 L 18,21 L 16,52 C 16,68 28,83 50,92 L 50,8 Z"
          fill="url(#nxGoldLit)"
        />

        {/* ========================================================
             2. CUERPO INTERIOR DEL ESCUDO (ZAFIRO CON DOBLE FACETA 3D)
             ======================================================== */}
        {/* Mitad Izquierda (Luz Cenital Zafiro) */}
        <path
          d="M 50,12 L 21,23.5 L 19.5,50 C 19.5,64.5 30,78 50,86.5 Z"
          fill="url(#nxShieldLeft)"
        />
        {/* Mitad Derecha (Sombra Zafiro Medianoche) */}
        <path
          d="M 50,12 L 79,23.5 L 80.5,50 C 80.5,64.5 70,78 50,86.5 Z"
          fill="url(#nxShieldRight)"
        />

        {/* Pliegue central vertical de relieve */}
        <line x1="50" y1="12" x2="50" y2="86.5" stroke="#FFFFFF" strokeWidth="0.7" strokeOpacity="0.25" />

        {/* Arista de luz superior izquierda del escudo */}
        <path
          d="M 50,12 L 21,23.5 L 19.5,50"
          stroke="#FFFDF5"
          strokeWidth="0.8"
          strokeOpacity="0.6"
          fill="none"
        />

        {/* ========================================================
             3. SÍMBOLO MAESTRO: LA "N" DEL NEXO ESCULPIDA EN 3D
             ======================================================== */}

        {/* Sombra proyectada por la "N" sobre el esmalte azul */}
        <g opacity="0.42">
          <rect x="27" y="27" width="15" height="47" rx="1.5" fill="#000000" />
          <rect x="58" y="27" width="15" height="47" rx="1.5" fill="#000000" />
          <polygon points="27,74 41,74 73,27 59,27" fill="#000000" />
        </g>

        {/* --- PILAR IZQUIERDO (COLUMNA DE CAPITAL) --- */}
        <path d="M 28,27.5 L 34.5,27.5 L 34.5,72.5 L 28,72.5 Z" fill="url(#nxPillarLit)" />
        <path d="M 34.5,27.5 L 41,27.5 L 41,72.5 L 34.5,72.5 Z" fill="url(#nxPillarDark)" />
        <rect x="28" y="26" width="13" height="2" rx="0.6" fill="url(#nxGoldLit)" />
        <rect x="28" y="72" width="13" height="2" rx="0.6" fill="url(#nxGoldShadow)" />
        <line x1="28" y1="27" x2="28" y2="73" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.85" />

        {/* --- PILAR DERECHO (COLUMNA DE RESPALDO) --- */}
        <path d="M 59,27.5 L 65.5,27.5 L 65.5,72.5 L 59,72.5 Z" fill="url(#nxPillarLit)" />
        <path d="M 65.5,27.5 L 72,27.5 L 72,72.5 L 65.5,72.5 Z" fill="url(#nxPillarDark)" />
        <rect x="59" y="26" width="13" height="2" rx="0.6" fill="url(#nxGoldLit)" />
        <rect x="59" y="72" width="13" height="2" rx="0.6" fill="url(#nxGoldShadow)" />
        <line x1="59" y1="27" x2="59" y2="73" stroke="#FFFFFF" strokeWidth="0.75" strokeOpacity="0.75" />

        {/* --- DIAGONAL DINÁMICA DEL NEXO (PUENTE DE CRÉDITO Y CRECIMIENTO) --- */}
        {/* Sombra de la diagonal sobre el pilar izquierdo */}
        <polygon points="28,62 41,47 41,60 28,73" fill="#020617" opacity="0.45" />

        {/* Bisel Inferior de la Diagonal (Sombra Oro Oscuro) */}
        <polygon points="31,73.5 41,73.5 73,34 73,28" fill="url(#nxDiagDark)" />

        {/* Cuerpo Central / Faceta Superior de la Diagonal (Oro Iluminado) */}
        <polygon points="28,68 38,68 71,26.5 62,26.5" fill="url(#nxDiagLit)" />

        {/* Bisel Superior Iluminado */}
        <polygon points="28,68 33,68 67,26.5 62,26.5" fill="#FFFDF5" opacity="0.7" />

        {/* Arista Especular: Reflejo brillante de oro puro a lo largo de toda la diagonal */}
        <line x1="29" y1="67" x2="68" y2="27" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />

        {/* Punta de Flecha de Crecimiento en la cima de la diagonal */}
        <polygon points="69,24.5 74,27 70.5,32" fill="url(#nxGoldLit)" />
        <polygon points="69,24.5 74,27 71.5,27" fill="#FFFFFF" />

        {/* ========================================================
             4. DESTELLO DE SOLVENCIA (DIAMANTE CENTRAL)
             ======================================================== */}
        <circle cx="50" cy="50" r="9" fill="url(#nxDiamondGlint)" />
        <path d="M 50,42 L 51.2,48.8 L 58,50 L 51.2,51.2 L 50,58 L 48.8,51.2 L 42,50 L 48.8,48.8 Z" fill="#FFFFFF" opacity="0.95" />
        <circle cx="50" cy="50" r="1.4" fill="#FFFFFF" />

        {/* Estrella de Solvencia Superior en el Ápice del Escudo (Calificación AAA) */}
        <g transform="translate(50, 17) scale(0.7)">
          <polygon points="0,-6 1.8,-1.8 6,0 1.8,1.8 0,6 -1.8,1.8 -6,0 -1.8,-1.8" fill="url(#nxGoldLit)" />
          <polygon points="0,-6 0,0 6,0" fill="#FFFDF5" />
          <polygon points="0,6 0,0 -6,0" fill="#78350F" />
          <circle cx="0" cy="0" r="1" fill="#FFFFFF" />
        </g>

        {/* Reflejo especular en la esquina superior izquierda del marco */}
        <circle cx="21" cy="23.5" r="1.2" fill="#FFFFFF" opacity="0.9" />
      </g>
    </svg>
  );
}

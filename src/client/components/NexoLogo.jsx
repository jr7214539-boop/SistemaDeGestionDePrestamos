import React from 'react';

/**
 * NexoLogo — Emblema Heráldico Institucional de Nexo Crédito
 *
 * Diseño rico, dimensional y de alta prestancia:
 * - Escudo heráldico con biseles 3D y bordes de oro pulido 24K.
 * - Esmalte interior en azul zafiro imperial con iluminación cenital.
 * - Grabado de micro-seguridad bancaria y filigrana guilloché.
 * - Tres estrellas heráldicas de solvencia (Calificación crediticia AAA).
 * - Monograma central 'N': dos columnas de capital/confianza facetadas
 *   entrelazadas por una cinta diagonal ascendente que culmina en flecha
 *   de crecimiento patrimonial y destello de solvencia.
 * - Corona de hojas de laurel esculpidas en oro en los flancos.
 */
export default function NexoLogo({ size = 40, className = '', title = 'Nexo Crédito' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <defs>
        {/* Filtro de sombra profunda y relieve multicapa */}
        <filter id="nlCrestShadow" x="-15%" y="-10%" width="130%" height="135%" filterUnits="userSpaceOnUse">
          <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#020617" floodOpacity="0.5" />
          <feDropShadow dx="0" dy="1" stdDeviation="1" floodColor="#020617" floodOpacity="0.3" />
        </filter>

        {/* Oro Metálico Exterior (24K Gold) */}
        <linearGradient id="nlGoldRim" x1="15" y1="10" x2="105" y2="115" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="15%" stopColor="#FDE68A" />
          <stop offset="35%" stopColor="#F59E0B" />
          <stop offset="55%" stopColor="#92400E" />
          <stop offset="75%" stopColor="#FBBF24" />
          <stop offset="90%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Oro Bisel Interior */}
        <linearGradient id="nlGoldInner" x1="60" y1="16" x2="60" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="35%" stopColor="#F59E0B" />
          <stop offset="75%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>

        {/* Zafiro Profundo Imperial con Iluminación Radial Cenital */}
        <radialGradient id="nlSapphireEnamel" cx="60" cy="46" r="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563EB" />
          <stop offset="35%" stopColor="#1E3A8A" />
          <stop offset="70%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#07090E" />
        </radialGradient>

        {/* Oro Claro para Laureles y Estrellas */}
        <linearGradient id="nlGoldAccent" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="50%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="nlGoldAccentDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="70%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Facetas 3D de la 'N' - Columna Izquierda */}
        <linearGradient id="nlPillarLeftLight" x1="38" y1="36" x2="45" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#E0E7FF" />
          <stop offset="75%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id="nlPillarLeftDark" x1="45" y1="36" x2="52" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="55%" stopColor="#4338CA" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>

        {/* Facetas 3D de la 'N' - Columna Derecha */}
        <linearGradient id="nlPillarRightLight" x1="68" y1="36" x2="75" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="40%" stopColor="#C7D2FE" />
          <stop offset="85%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="nlPillarRightDark" x1="75" y1="36" x2="82" y2="84" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="60%" stopColor="#3730A3" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>

        {/* Diagonal de Nexo y Crecimiento Ascendente */}
        <linearGradient id="nlNexusDiagLight" x1="40" y1="84" x2="80" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="25%" stopColor="#FFFBEB" />
          <stop offset="60%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id="nlNexusDiagDark" x1="45" y1="87" x2="84" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="35%" stopColor="#D97706" />
          <stop offset="75%" stopColor="#1E40AF" />
          <stop offset="100%" stopColor="#172554" />
        </linearGradient>

        {/* Destello Central Radiante */}
        <radialGradient id="nlGlintCenter" cx="60" cy="59" r="12" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="30%" stopColor="#BAE6FD" stopOpacity="0.75" />
          <stop offset="60%" stopColor="#38BDF8" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g filter="url(#nlCrestShadow)">
        {/* 1. BASE Y BORDE EXTERIOR ESCULPIDO DEL ESCUDO (ORO 24K) */}
        <path
          d="M 60,13 C 75,17 90,17 97,25 C 99,44 98,67 89,86 C 81,101 69,111 60,117 C 51,111 39,101 31,86 C 22,67 21,44 23,25 C 30,17 45,17 60,13 Z"
          fill="url(#nlGoldRim)"
          stroke="#78350F"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Bisel de profundidad 3D en el borde del escudo */}
        <path
          d="M 60,14.5 C 74,18.3 88.5,18.3 95.5,26 C 97.5,44 96.5,65.5 88,84 C 80.5,98.5 68.5,108.5 60,114.5 C 51.5,108.5 39.5,98.5 32,84 C 23.5,65.5 22.5,44 24.5,26 C 31.5,18.3 46,18.3 60,14.5 Z"
          fill="none"
          stroke="#FFFBEB"
          strokeWidth="0.8"
          strokeOpacity="0.85"
        />

        {/* 2. BORDE INTERIOR DECORATIVO (CANALETE DE ORO) */}
        <path
          d="M 60,18 C 73,21.5 86,21.5 92,28.5 C 93.8,44 93,64 85,81 C 77.5,95 67,104 60,109.5 C 53,104 42.5,95 35,81 C 27,64 26.2,44 28,28.5 C 34,21.5 47,21.5 60,18 Z"
          fill="url(#nlGoldInner)"
        />

        {/* Micro-filete oscuro que separa el oro del esmalte */}
        <path
          d="M 60,20 C 72,23.3 84,23.3 89.5,29.8 C 91.2,44 90.5,62.5 83,78.5 C 76,91.8 66,100.5 60,105.8 C 54,100.5 44,91.8 37,78.5 C 29.5,62.5 28.8,44 30.5,29.8 C 36,23.3 48,23.3 60,20 Z"
          fill="none"
          stroke="#1E1B4B"
          strokeWidth="1"
        />

        {/* 3. CUERPO DEL ESCUDO: ESMALTE AZUL ZAFIRO IMPERIAL */}
        <path
          d="M 60,21 C 71.5,24 83,24 88.5,30.5 C 90,44 89.5,62 82,77.5 C 75,90.5 65.5,99 60,104 C 54.5,99 45,90.5 38,77.5 C 30.5,62 30,44 31.5,30.5 C 37,24 48.5,24 60,21 Z"
          fill="url(#nlSapphireEnamel)"
        />

        {/* 4. FILIGRANA BANCARIA GUILLOCHÉ / LÍNEAS DE MICRO-SEGURIDAD */}
        <g opacity="0.28" stroke="url(#nlGoldRim)" strokeWidth="0.55" fill="none">
          <path d="M 33,35 C 44,28 76,28 87,35 C 89,52 87,70 80,82 C 73,92 65,98 60,101 C 55,98 47,92 40,82 C 33,70 31,52 33,35 Z" />
          <path d="M 36,40 C 46,34 74,34 84,40 C 86,54 84,69 78,79 C 72,87 64,93 60,96 C 56,93 48,87 42,79 C 36,69 34,54 36,40 Z" strokeDasharray="1.5 1.5" />
          <path d="M 39,45 C 47,40 73,40 81,45 C 82,57 80,68 76,76 C 70,83 63,88 60,91 C 57,88 50,83 44,76 C 40,68 38,57 39,45 Z" />
          
          <circle cx="60" cy="58" r="32" strokeDasharray="2 3" opacity="0.35" />
          <circle cx="60" cy="58" r="26" strokeDasharray="1 2" opacity="0.45" />
          <circle cx="60" cy="58" r="20" opacity="0.3" />
          <circle cx="60" cy="58" r="14" strokeDasharray="3 1" opacity="0.4" />
          
          <line x1="60" y1="26" x2="60" y2="90" strokeOpacity="0.3" />
          <line x1="32" y1="58" x2="88" y2="58" strokeOpacity="0.3" />
          <line x1="40" y1="38" x2="80" y2="78" strokeOpacity="0.2" />
          <line x1="40" y1="78" x2="80" y2="38" strokeOpacity="0.2" />
        </g>

        {/* 5. GUIRNALDA DE LAURELES HERÁLDICOS EN EL CONTORNO (ORO ESCULPIDO) */}
        {/* Lado Izquierdo */}
        <g>
          <path d="M 57,112 C 51,108 47,103 45,98 C 48,99 53,103 57,112 Z" fill="url(#nlGoldAccent)" />
          <path d="M 57,112 C 54,107 50,101 45,98 C 47,103 52,108 57,112 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 46,101 C 40,96 35,90 33,83 C 37,85 42,91 46,101 Z" fill="url(#nlGoldAccent)" />
          <path d="M 46,101 C 42,95 38,88 33,83 C 36,88 41,95 46,101 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 35,86 C 29,80 25,72 23,64 C 27,67 31,75 35,86 Z" fill="url(#nlGoldAccent)" />
          <path d="M 35,86 C 31,79 28,71 23,64 C 27,70 31,79 35,86 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 25,67 C 20,60 17,52 17,44 C 21,47 23,56 25,67 Z" fill="url(#nlGoldAccent)" />
          <path d="M 25,67 C 22,59 20,51 17,44 C 20,50 23,59 25,67 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 18,48 C 15,40 14,33 16,27 C 19,31 20,39 18,48 Z" fill="url(#nlGoldAccent)" />
        </g>

        {/* Lado Derecho */}
        <g>
          <path d="M 63,112 C 69,108 73,103 75,98 C 72,99 67,103 63,112 Z" fill="url(#nlGoldAccent)" />
          <path d="M 63,112 C 66,107 70,101 75,98 C 73,103 68,108 63,112 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 74,101 C 80,96 85,90 87,83 C 83,85 78,91 74,101 Z" fill="url(#nlGoldAccent)" />
          <path d="M 74,101 C 78,95 82,88 87,83 C 84,88 79,95 74,101 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 85,86 C 91,80 95,72 97,64 C 93,67 89,75 85,86 Z" fill="url(#nlGoldAccent)" />
          <path d="M 85,86 C 89,79 92,71 97,64 C 93,70 89,79 85,86 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 95,67 C 100,60 103,52 103,44 C 99,47 97,56 95,67 Z" fill="url(#nlGoldAccent)" />
          <path d="M 95,67 C 98,59 100,51 103,44 C 100,50 97,59 95,67 Z" fill="url(#nlGoldAccentDark)" opacity="0.8" />
          <path d="M 102,48 C 105,40 106,33 104,27 C 101,31 100,39 102,48 Z" fill="url(#nlGoldAccent)" />
        </g>

        {/* 6. PERLAS DE CORONA DE ORO EN EL BORDE SUPERIOR */}
        <g fill="url(#nlGoldAccent)">
          <circle cx="34" cy="24" r="1.5" />
          <circle cx="42" cy="20" r="1.5" />
          <circle cx="51" cy="17" r="1.5" />
          <circle cx="69" cy="17" r="1.5" />
          <circle cx="78" cy="20" r="1.5" />
          <circle cx="86" cy="24" r="1.5" />
        </g>

        {/* 7. TRES ESTRELLAS HERÁLDICAS DE SOLVENCIA (CALIFICACIÓN AAA) */}
        {/* Estrella Izquierda */}
        <g transform="translate(43, 17) scale(0.65)">
          <polygon points="0,-7 2,-2 7,0 2,2 0,7 -2,2 -7,0 -2,-2" fill="url(#nlGoldAccent)" />
          <polygon points="0,-7 0,0 7,0" fill="#FFFBEB" />
          <polygon points="0,7 0,0 -7,0" fill="#B45309" />
        </g>
        {/* Estrella Central (Mayor) */}
        <g transform="translate(60, 11) scale(0.95)">
          <polygon points="0,-8 2.3,-2.3 8,0 2.3,2.3 0,8 -2.3,2.3 -8,0 -2.3,-2.3" fill="url(#nlGoldAccent)" />
          <polygon points="0,-8 0,0 8,0" fill="#FFFBEB" />
          <polygon points="0,8 0,0 -8,0" fill="#B45309" />
          <circle cx="0" cy="0" r="1.4" fill="#FFFFFF" />
        </g>
        {/* Estrella Derecha */}
        <g transform="translate(77, 17) scale(0.65)">
          <polygon points="0,-7 2,-2 7,0 2,2 0,7 -2,2 -7,0 -2,-2" fill="url(#nlGoldAccent)" />
          <polygon points="0,-7 0,0 7,0" fill="#FFFBEB" />
          <polygon points="0,7 0,0 -7,0" fill="#B45309" />
        </g>

        {/* 8. MONOGRAMA TRIDIMENSIONAL 'NEXO' ('N' 3D FACETADA) */}
        {/* Sombra de oclusión proyectada sobre el esmalte azul */}
        <g opacity="0.45">
          <path d="M 37,34 L 52,34 L 52,86 L 37,86 Z" fill="#000000" />
          <path d="M 68,34 L 83,34 L 83,86 L 68,86 Z" fill="#000000" />
          <polygon points="37,86 48,86 83,37 72,37" fill="#000000" />
        </g>

        {/* COLUMNA IZQUIERDA (Pilar de Solidez y Capital) */}
        <path d="M 36,83 L 53,83 L 51,86 L 38,86 Z" fill="url(#nlGoldAccentDark)" />
        <path d="M 37,82 L 52,82 L 52,83.5 L 37,83.5 Z" fill="url(#nlGoldAccent)" />
        
        {/* Fuste Facetado */}
        <polygon points="38,37 45,37 45,82 38,82" fill="url(#nlPillarLeftLight)" />
        <polygon points="45,37 51,37 51,82 45,82" fill="url(#nlPillarLeftDark)" />
        <line x1="38" y1="37" x2="38" y2="82" stroke="#FFFFFF" strokeWidth="0.7" strokeOpacity="0.8" />
        <line x1="45" y1="37" x2="45" y2="82" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.6" />
        
        {/* Capitel de Oro */}
        <path d="M 37,35.5 L 52,35.5 L 53,37 L 36,37 Z" fill="url(#nlGoldAccent)" />
        <rect x="38" y="34" width="13" height="1.8" rx="0.5" fill="url(#nlGoldRim)" />

        {/* COLUMNA DERECHA (Pilar de Confianza y Respaldo) */}
        <path d="M 67,83 L 84,83 L 82,86 L 69,86 Z" fill="url(#nlGoldAccentDark)" />
        <path d="M 68,82 L 83,82 L 83,83.5 L 68,83.5 Z" fill="url(#nlGoldAccent)" />
        
        {/* Fuste Facetado */}
        <polygon points="69,37 76,37 76,82 69,82" fill="url(#nlPillarRightLight)" />
        <polygon points="76,37 82,37 82,82 76,82" fill="url(#nlPillarRightDark)" />
        <line x1="69" y1="37" x2="69" y2="82" stroke="#FFFFFF" strokeWidth="0.7" strokeOpacity="0.8" />
        <line x1="76" y1="37" x2="76" y2="82" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.5" />
        
        {/* Capitel de Oro */}
        <path d="M 68,35.5 L 83,35.5 L 84,37 L 67,37 Z" fill="url(#nlGoldAccent)" />
        <rect x="69" y="34" width="13" height="1.8" rx="0.5" fill="url(#nlGoldRim)" />

        {/* 9. DIAGONAL DINÁMICA DEL NEXO (VÍNCULO EN RELIEVE + ASCENSO PATRIMONIAL) */}
        <polygon points="38,72 51,57 51,68 38,82" fill="#020617" opacity="0.45" />

        {/* Faceta Inferior de la Diagonal (Bisel de Sombra y Oro Oscuro) */}
        <polygon points="41,83 49,83 83,43 83,38" fill="url(#nlNexusDiagDark)" />
        
        {/* Faceta Superior de la Diagonal (Bisel Iluminado / Luz de Oro y Platino) */}
        <polygon points="38,78 46,78 80,35 73,35" fill="url(#nlNexusDiagLight)" />
        
        {/* Cuerpo Central de la Diagonal */}
        <polygon points="40,81 48,81 78,37 70,37" fill="url(#nlGoldRim)" />

        {/* Línea de Reflejo Especular */}
        <line x1="40" y1="80" x2="75" y2="36" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" />

        {/* 10. FLECHA DE EXPANSIÓN Y CRECIMIENTO EN LA CIMA DEL NEXO */}
        <polygon points="80,33 87,35 83,42" fill="url(#nlGoldAccent)" />
        <polygon points="80,33 87,35 84,35" fill="#FFFFFF" />

        {/* 11. DESTELLO RADIANTE CENTRAL (DIAMANTE DE SOLVENCIA) */}
        <circle cx="59.5" cy="58.5" r="9" fill="url(#nlGlintCenter)" />
        <path d="M 59.5,49 L 61,57.5 L 69.5,58.5 L 61,59.5 L 59.5,68 L 58,59.5 L 49.5,58.5 L 58,57.5 Z" fill="#FFFFFF" opacity="0.95" />
        <circle cx="59.5" cy="58.5" r="1.6" fill="#FFFFFF" />

        {/* 12. PLACA BASE CON INSCRIPCIÓN GRABADA 'NEXO' */}
        <g transform="translate(0, 1)">
          <path d="M 44,98 L 76,98 L 73,104 L 47,104 Z" fill="#000000" opacity="0.4" />
          <path d="M 43,97 L 77,97 L 74,103 L 46,103 Z" fill="url(#nlGoldRim)" stroke="#78350F" strokeWidth="0.5" />
          <line x1="44" y1="97.5" x2="76" y2="97.5" stroke="#FFFFFF" strokeWidth="0.6" strokeOpacity="0.9" />
          <text
            x="60"
            y="101.8"
            fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
            fontSize="4.2"
            fontWeight="900"
            letterSpacing="1.5"
            textAnchor="middle"
            fill="#451A03"
          >
            NEXO
          </text>
        </g>

        {/* Destello secundario en el bisel superior izquierdo del escudo */}
        <path d="M 27,24 L 28.5,27 L 31,27.5 L 28.5,28 L 27,31 L 26,28 L 23.5,27.5 L 26,27 Z" fill="#FFFFFF" opacity="0.85" />
      </g>
    </svg>
  );
}

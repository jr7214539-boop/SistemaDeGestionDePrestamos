import { NEXO_LOGO_LIGHT } from './NexoLogoAssets';
import { NEXO_LOGO_DARK } from './NexoLogoDarkAsset';

/** Logo original de Nexo Crédito, con recortes transparentes para ambos temas. */
export default function NexoLogo({ size = 44, className = '', title = 'Nexo Crédito', wordmark = false, theme }) {
  const lightImageRatio = 600 / 112;
  const lightMarkRatio = 1.03;
  const darkImageRatio = lightImageRatio;
  const darkMarkRatio = lightMarkRatio;

  return (
    <span
      style={{
        height: size,
        '--nexo-width-light': `${size * (wordmark ? lightImageRatio : lightMarkRatio)}px`,
        '--nexo-width-dark': `${size * (wordmark ? darkImageRatio : darkMarkRatio)}px`,
        '--nexo-image-width-light': `${size * lightImageRatio}px`,
        '--nexo-image-width-dark': `${size * darkImageRatio}px`,
      }}
      className={`nexo-logo ${wordmark ? 'nexo-logo--full' : ''} ${className}`}
      role="img"
      aria-label={title}
    >
      <img
        className="nexo-logo__image nexo-logo__image--light"
        src={NEXO_LOGO_LIGHT}
        alt=""
        draggable="false"
        style={theme ? { display: theme === 'dark' ? 'none' : 'block' } : undefined}
      />
      <img
        className="nexo-logo__image nexo-logo__image--dark"
        src={NEXO_LOGO_DARK}
        alt=""
        draggable="false"
        style={theme ? { display: theme === 'dark' ? 'block' : 'none' } : undefined}
      />
    </span>
  );
}

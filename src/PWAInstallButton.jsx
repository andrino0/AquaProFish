const APK_DOWNLOAD_URL = 'https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk';
const APP_VERSION = import.meta.env.VITE_APP_VERSION || '2.0.4';

export default function PWAInstallButton({ variant = 'default' }) {
  const buttonClass = variant === 'nav'
    ? 'app-download-nav pwa-install-button'
    : variant === 'footer'
      ? 'footer-download pwa-install-button'
      : variant === 'auth'
        ? 'app-download-button pwa-install-button'
        : 'primary-button pwa-install-button';

  return (
    <div className={'pwa-install-wrap pwa-install-' + variant}>
      <a className={buttonClass} href={APK_DOWNLOAD_URL} aria-label={`Baixar o aplicativo AquaProFish versão ${APP_VERSION}`}>
        <span>Baixe o APP aqui!!!</span>
      </a>
      <small style={{display:'block',marginTop:4,fontSize:11,lineHeight:1.3,textAlign:'center',opacity:0.78}}>
        Versão {APP_VERSION}
      </small>
    </div>
  );
}

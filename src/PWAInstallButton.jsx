const APK_DOWNLOAD_URL = 'https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk';
const APP_VERSION = import.meta.env.VITE_APP_VERSION || '2.0.7';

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
      <a className={buttonClass} href={APK_DOWNLOAD_URL} aria-label={`Baixar o aplicativo AquaProFish versão ${APP_VERSION}`} style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:2}}>
        <span style={{display:'block'}}>Baixe o APP aqui!!!</span>
        <small style={{display:'block',marginTop:2,fontSize:10,lineHeight:1.2,opacity:0.82,fontWeight:400}}>Versão {APP_VERSION}</small>
      </a>
    </div>
  );
}

const APK_DOWNLOAD_URL = 'https://github.com/andrino0/AquaProFish/releases/download/apk-latest/AquaProFish.apk';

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
      <a className={buttonClass} href={APK_DOWNLOAD_URL} aria-label="Baixar ou atualizar o AquaProFish em APK">
        <span aria-hidden="true">↓</span>
        <span>Baixar / atualizar aplicativo (APK)</span>
      </a>
    </div>
  );
}

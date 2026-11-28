import { useEffect, useState } from 'react';

export default function PWAInstallButton({ variant = 'default' }) {
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const isStandalone = () =>
      window.matchMedia?.('(display-mode: standalone)').matches ||
      navigator.standalone === true;

    setInstalled(isStandalone());

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleAppInstalled() {
      setInstalled(true);
      setInstallPrompt(null);
      setShowHelp(false);
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  async function installApp() {
    if (!installPrompt) {
      setShowHelp(current => !current);
      return;
    }

    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    setInstallPrompt(null);
    if (choice?.outcome === 'accepted') setShowHelp(false);
  }

  if (installed) return null;

  const buttonClass = variant === 'nav'
    ? 'app-download-nav pwa-install-button'
    : variant === 'footer'
      ? 'footer-download pwa-install-button'
      : variant === 'auth'
        ? 'app-download-button pwa-install-button'
        : 'primary-button pwa-install-button';

  return (
    <div className={'pwa-install-wrap pwa-install-' + variant}>
      <button type="button" className={buttonClass} onClick={installApp}>
        <span aria-hidden="true">↓</span>
        <span>Instalar aplicativo</span>
      </button>
      {showHelp && (
        <p className="pwa-install-help" role="status">
          No Android, abra o menu ⋮ do Chrome e toque em “Instalar app” ou “Adicionar à tela inicial”.
        </p>
      )}
    </div>
  );
}

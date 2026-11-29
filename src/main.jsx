import React from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import OneSignal from '@onesignal/capacitor-plugin';
import { StatusBar } from '@capacitor/status-bar';
import App from './App.jsx';
import './styles.css';

const ONESIGNAL_APP_ID = '1a72fe1c-2b6c-405a-b018-c0e9b1b9acba';

// Confirma que o app nativo iniciou corretamente para permitir rollback seguro do Capgo.
if (Capacitor.isNativePlatform()) {
  void CapacitorUpdater.notifyAppReady().catch(error => {
    console.warn('AquaProFish: não foi possível confirmar a inicialização ao Capgo:', error);
  });
}

// Mantém o conteúdo abaixo da barra de status do Android (hora, câmera e bateria).
// Esta configuração é global e deve permanecer em todas as atualizações do APK.
if (Capacitor.isNativePlatform()) {
  void StatusBar.setOverlaysWebView({ overlay: false }).catch(error => {
    console.warn('AquaProFish: não foi possível ajustar a área da barra de status:', error);
  });
  void StatusBar.setBackgroundColor({ color: '#081927' }).catch(() => {});
}

// Inicializa o OneSignal no APK e solicita autorização para receber notificações.
if (Capacitor.isNativePlatform()) {
  void (async () => {
    try {
      await OneSignal.initialize(ONESIGNAL_APP_ID);
      const permissionGranted = await OneSignal.Notifications.requestPermission(true);

      if (permissionGranted) {
        await OneSignal.User.pushSubscription.optIn();
        console.info('AquaProFish: notificações autorizadas e inscrição ativada.');
      } else {
        console.info('AquaProFish: permissão de notificações não concedida.');
      }
    } catch (error) {
      console.warn('AquaProFish: não foi possível ativar as notificações:', error);
    }
  })();
}

// Registra o service worker para permitir instalar o AquaProFish pelo navegador.
if ('serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error => {
      console.warn('AquaProFish: não foi possível registrar o modo instalável:', error);
    });
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

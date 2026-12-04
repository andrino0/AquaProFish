import React from 'react';
import { createRoot } from 'react-dom/client';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import OneSignal from '@onesignal/capacitor-plugin';
import { StatusBar } from '@capacitor/status-bar';
import App from './App.jsx';
import './styles.css';

const ONESIGNAL_APP_ID = '1a72fe1c-2b6c-405a-b018-c0e9b1b9acba';
const APP_VERSION = import.meta.env.VITE_APP_VERSION || '2.1.0';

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

// Registra o service worker para permitir instalar o AquaProFish pelo navegador.
if ('serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(error => {
      console.warn('AquaProFish: não foi possível registrar o modo instalável:', error);
    });
  });
}

// Inicializa o OneSignal antes de montar o React para evitar corrida
// entre o login do usuário e a inicialização do SDK.
async function startAquaProFish() {
  if (Capacitor.isNativePlatform()) {
    try {
      await OneSignal.initialize(ONESIGNAL_APP_ID);
      await OneSignal.User.addTag('app_version', APP_VERSION);
      console.info('AquaProFish: OneSignal inicializado; versão registrada:', APP_VERSION);

      // A interface já pode ser montada; a permissão é solicitada em seguida.
      createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

      try {
        const permissionGranted = await OneSignal.Notifications.requestPermission(true);
        if (permissionGranted) {
          await OneSignal.User.pushSubscription.optIn();
          const subscriptionId = await OneSignal.User.pushSubscription.getIdAsync();
          console.info('AquaProFish: inscrição push:', subscriptionId ? 'registrada' : 'aguardando token');
        } else {
          console.info('AquaProFish: permissão de notificações não concedida.');
        }
      } catch (error) {
        console.warn('AquaProFish: não foi possível ativar as notificações:', error);
      }
      return;
    } catch (error) {
      console.warn('AquaProFish: falha ao inicializar OneSignal:', error);
    }
  }

  createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

}

void startAquaProFish();

import {useEffect, useState} from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

export function usePWAInstall() {
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as {standalone?: boolean}).standalone)
    );
  });

  const isIOS =
    typeof navigator !== 'undefined' &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(window as unknown as {MSStream?: unknown}).MSStream;

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const triggerInstall = async (): Promise<'installed' | 'ios_guide' | 'dismissed'> => {
    if (installPrompt) {
      await installPrompt.prompt();
      const {outcome} = await installPrompt.userChoice;
      setInstallPrompt(null);
      if (outcome === 'accepted') {
        setIsInstalled(true);
        return 'installed';
      }
      return 'dismissed';
    }
    if (isIOS && !isInstalled) {
      return 'ios_guide';
    }
    return 'dismissed';
  };

  return {
    isInstallable: Boolean(installPrompt) || (isIOS && !isInstalled),
    hasNativePrompt: Boolean(installPrompt),
    isIOS,
    isInstalled,
    triggerInstall,
  };
}

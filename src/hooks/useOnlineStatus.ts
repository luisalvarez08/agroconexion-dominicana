import {useEffect, useState} from 'react';
import {Network} from '@capacitor/network';

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    let removeCapListener: (() => void) | undefined;

    Network.getStatus()
      .then((status) => setIsOnline(status.connected))
      .catch(() => {
        // Browser fallback already active
      });

    Network.addListener('networkStatusChange', (status) => {
      setIsOnline(status.connected);
    })
      .then((handle) => {
        removeCapListener = () => {
          handle.remove().catch(() => {});
        };
      })
      .catch(() => {
        // Not running in Capacitor native shell
      });

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      removeCapListener?.();
    };
  }, []);

  return isOnline;
}

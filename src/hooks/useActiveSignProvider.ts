import { useEffect, useState } from 'react';
import {
  getActiveSignProvider,
  SIGN_PROVIDER_CHANGED_EVENT,
  SIGN_PROVIDER_STORAGE_KEY,
  type SignProvider,
} from '@/utils/signLanguageConfig';

/**
 * Subscribe to the runtime sign-provider preference (localStorage-driven).
 * Updates when the user changes it in SouthAfricanSettings (same tab via
 * CustomEvent) or in another tab (via the storage event).
 */
export const useActiveSignProvider = (): SignProvider => {
  const [provider, setProvider] = useState<SignProvider>(() => getActiveSignProvider());

  useEffect(() => {
    const sync = () => setProvider(getActiveSignProvider());
    const onStorage = (e: StorageEvent) => {
      if (e.key === SIGN_PROVIDER_STORAGE_KEY) sync();
    };
    window.addEventListener(SIGN_PROVIDER_CHANGED_EVENT, sync);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SIGN_PROVIDER_CHANGED_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return provider;
};

import { useEffect, useState } from 'react';
import {
  getActiveSignProvider,
  setActiveSignProvider,
  SIGN_PROVIDER_CHANGED_EVENT,
  SIGN_PROVIDER_STORAGE_KEY,
  type SignProvider,
} from '@/utils/signLanguageConfig';
import { supabase } from '@/integrations/supabase/client';

const VALID: SignProvider[] = ['local', 'asl-bridge', 'sign-speak', 'signvrse', 'custom'];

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

    // Hydrate from the user's profile so the preference follows them across devices.
    let cancelled = false;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || cancelled) return;
      const { data } = await supabase
        .from('profiles')
        .select('sign_provider')
        .eq('id', user.id)
        .maybeSingle();
      const remote = (data as { sign_provider?: string | null } | null)?.sign_provider as SignProvider | null | undefined;
      if (cancelled || !remote || !VALID.includes(remote)) return;
      if (remote !== getActiveSignProvider()) setActiveSignProvider(remote);
    })();

    return () => {
      cancelled = true;
      window.removeEventListener(SIGN_PROVIDER_CHANGED_EVENT, sync);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return provider;
};

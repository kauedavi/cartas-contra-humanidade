import { useEffect, useSyncExternalStore } from 'react';
import { getAudioSettings, setMusicWanted, subscribeAudioSettings } from './audioEngine';
import type { AudioSettings } from './audioSettings';

/** Volumes atuais (re-renderiza quando o jogador muda). */
export function useAudioSettings(): AudioSettings {
  return useSyncExternalStore(subscribeAudioSettings, getAudioSettings);
}

/** Toca a música ambiente enquanto o componente estiver na tela (se o jogador não desligou). */
export function useBackgroundMusic(): void {
  useEffect(() => {
    setMusicWanted(true);
    return () => setMusicWanted(false);
  }, []);
}

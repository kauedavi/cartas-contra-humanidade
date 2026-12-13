import { useId } from 'react';
import { updateAudioSettings, useAudioSettings } from '@/shared/audio';
import styles from './SoundSettings.module.css';

const PERCENT = 100;

/** Volumes de música e efeitos, separados, e a música liga/desliga (RA-02). */
export function SoundSettings() {
  const settings = useAudioSettings();
  const ids = { effects: useId(), music: useId(), musicOn: useId() };

  return (
    <section className={styles.panel} aria-label="Som">
      <label className={styles.row} htmlFor={ids.effects}>
        <span>Efeitos</span>
        <input
          id={ids.effects}
          type="range"
          min={0}
          max={PERCENT}
          value={Math.round(settings.effects * PERCENT)}
          onChange={(event) =>
            updateAudioSettings({ effects: Number(event.target.value) / PERCENT })
          }
        />
      </label>
      <label className={styles.row} htmlFor={ids.musicOn}>
        <span>Música ambiente</span>
        <input
          id={ids.musicOn}
          type="checkbox"
          checked={settings.isMusicOn}
          onChange={(event) => updateAudioSettings({ isMusicOn: event.target.checked })}
        />
      </label>
      <label className={styles.row} htmlFor={ids.music}>
        <span>Volume da música</span>
        <input
          id={ids.music}
          type="range"
          min={0}
          max={PERCENT}
          disabled={!settings.isMusicOn}
          value={Math.round(settings.music * PERCENT)}
          onChange={(event) => updateAudioSettings({ music: Number(event.target.value) / PERCENT })}
        />
      </label>
    </section>
  );
}

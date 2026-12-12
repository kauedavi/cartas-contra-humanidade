import { useState, type ChangeEvent } from 'react';
import { Button } from '@/shared/ui';
import { PhotoCropper } from './PhotoCropper';
import { ACCEPTED_PHOTO_TYPES, loadPhotoFile, type PhotoLoadResult } from './photoFile';
import styles from './PhotoSection.module.css';

const LOAD_ERROR_TEXT: Record<Exclude<PhotoLoadResult, { ok: true }>['reason'], string> = {
  'wrong-type': 'Use uma imagem PNG, JPG ou WebP.',
  'too-big': 'Essa imagem é grande demais (máximo de 20 MB).',
  unreadable: 'Não foi possível abrir essa imagem.',
};

interface PhotoSectionProps {
  /** Foto atual (data URL) ou `null`. */
  photo: string | null;
  onChange: (photo: string | null) => void;
}

/** Enviar, recortar e remover a foto do rosto (RP-02). */
export function PhotoSection({ photo, onChange }: PhotoSectionProps) {
  const [cropping, setCropping] = useState<HTMLImageElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    const result = await loadPhotoFile(file);
    if (!result.ok) return setError(LOAD_ERROR_TEXT[result.reason]);
    setError(null);
    setCropping(result.image);
  }

  if (cropping) {
    return (
      <PhotoCropper
        image={cropping}
        onCancel={() => setCropping(null)}
        onApply={(dataUrl) => {
          onChange(dataUrl);
          setCropping(null);
        }}
      />
    );
  }

  return (
    <div className={styles.section}>
      {photo ? (
        <img className={styles.thumb} src={photo} alt="Sua foto no rosto do boneco" />
      ) : (
        <p className={styles.hint}>
          Coloque uma foto no rosto do boneco (ela é recortada em círculo).
        </p>
      )}
      <div className={styles.actions}>
        <label className={styles.upload}>
          {photo ? 'Trocar foto' : 'Enviar foto'}
          <input
            className={styles.fileInput}
            type="file"
            accept={ACCEPTED_PHOTO_TYPES.join(',')}
            onChange={handleFile}
          />
        </label>
        {photo && (
          <Button variant="secondary" onClick={() => onChange(null)}>
            Remover foto
          </Button>
        )}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

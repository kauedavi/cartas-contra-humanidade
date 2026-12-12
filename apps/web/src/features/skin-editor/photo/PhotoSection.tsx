import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Button } from '@/shared/ui';
import { PhotoCropper } from './PhotoCropper';
import { parseImageUrl } from './imageUrl';
import {
  ACCEPTED_PHOTO_TYPES,
  loadPhotoFile,
  loadPhotoUrl,
  type PhotoLoadResult,
} from './photoFile';
import styles from './PhotoSection.module.css';

const LOAD_ERROR_TEXT: Record<Exclude<PhotoLoadResult, { ok: true }>['reason'], string> = {
  'wrong-type': 'Use uma imagem PNG, JPG ou WebP.',
  'too-big': 'Essa imagem é grande demais (máximo de 20 MB).',
  unreadable: 'Não foi possível abrir essa imagem.',
  'download-failed':
    'Não deu para baixar essa imagem (alguns sites bloqueiam). Salve a imagem no computador e use "Enviar foto".',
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
  const [link, setLink] = useState('');
  const [isDownloading, setDownloading] = useState(false);

  function openResult(result: PhotoLoadResult) {
    if (!result.ok) return setError(LOAD_ERROR_TEXT[result.reason]);
    setError(null);
    setCropping(result.image);
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // permite escolher o mesmo arquivo de novo
    if (!file) return;
    openResult(await loadPhotoFile(file));
  }

  async function handleLink(event: FormEvent) {
    event.preventDefault();
    const url = parseImageUrl(link);
    if (!url) return setError('Cole um link de imagem começando com https://');
    setDownloading(true);
    const result = await loadPhotoUrl(url);
    setDownloading(false);
    if (result.ok) setLink('');
    openResult(result);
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
      <form className={styles.link} onSubmit={handleLink}>
        <input
          className={styles.linkInput}
          type="url"
          value={link}
          placeholder="ou cole o link de uma imagem"
          aria-label="Link da imagem"
          onChange={(event) => setLink(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={isDownloading}>
          {isDownloading ? 'Baixando…' : 'Usar link'}
        </Button>
      </form>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

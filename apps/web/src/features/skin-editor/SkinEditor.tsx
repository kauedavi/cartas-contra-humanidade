import { useEffect, useRef, useState } from 'react';
import { FACE_ACCESSORIES, HATS, type Skin } from '@cah/customization';
import { Button } from '@/shared/ui';
import { BodyPanel } from './BodyPanel';
import { ChoiceGrid } from './ChoiceGrid';
import { EditorTabs, panelId, tabId, type EditorTab } from './EditorTabs';
import { FacePanel } from './FacePanel';
import { SkinPreview } from './SkinPreview';
import { useSkinDraft } from './useSkinDraft';
import styles from './SkinEditor.module.css';

interface SkinEditorProps {
  /** Skin atual do jogador (ponto de partida do rascunho). */
  initialSkin: Skin;
  onSave: (skin: Skin) => void;
  onClose: () => void;
}

/**
 * Editor de skin (RP-01 a RP-08): janela com a pré-visualização 3D girando de um lado
 * e as abas de personalização do outro. Nada muda no jogo até clicar em "Salvar".
 */
export function SkinEditor({ initialSkin, onSave, onClose }: SkinEditorProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<EditorTab>('body');
  const { draft, update, randomize } = useSkinDraft(initialSkin);

  // O <dialog> nativo prende o foco dentro da janela e fecha com Esc.
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="skin-editor-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className={styles.header}>
        <h2 id="skin-editor-title">Personalize seu boneco</h2>
        <Button variant="secondary" onClick={randomize}>
          🎲 Surpreenda-me
        </Button>
      </header>

      <div className={styles.body}>
        <div className={styles.previewArea}>
          <SkinPreview skin={draft} expression={draft.face.defaultExpression} />
        </div>
        <div className={styles.controls}>
          <EditorTabs active={tab} onSelect={setTab} />
          <div
            id={panelId(tab)}
            role="tabpanel"
            aria-labelledby={tabId(tab)}
            className={styles.panel}
          >
            {tab === 'body' && <BodyPanel skin={draft} onChange={update} />}
            {tab === 'face' && <FacePanel skin={draft} onChange={update} />}
            {tab === 'hat' && (
              <ChoiceGrid
                legend="Chapéu"
                items={HATS}
                value={draft.hat}
                onChange={(hat) => update((skin) => ({ ...skin, hat }))}
              />
            )}
            {tab === 'accessory' && (
              <ChoiceGrid
                legend="Acessório de rosto"
                items={FACE_ACCESSORIES}
                value={draft.faceAccessory}
                onChange={(faceAccessory) => update((skin) => ({ ...skin, faceAccessory }))}
              />
            )}
          </div>
        </div>
      </div>

      <footer className={styles.footer}>
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={() => onSave(draft)}>Salvar</Button>
      </footer>
    </dialog>
  );
}

import { EXPRESSIONS, type Skin } from '@cah/customization';
import { ChoiceGrid } from './ChoiceGrid';
import { PhotoSection } from './photo/PhotoSection';
import { FACE_LAYERS, isLayerOn, setLayer, withPhoto, withoutPhoto } from './skinDraft';
import styles from './SkinEditor.module.css';

interface PanelProps {
  skin: Skin;
  onChange: (change: (skin: Skin) => Skin) => void;
}

/** Aba "Rosto": foto, camadas que aparecem (RP-03) e expressão padrão (RP-04). */
export function FacePanel({ skin, onChange }: PanelProps) {
  return (
    <div className={styles.panelContent}>
      <PhotoSection
        photo={skin.face.image}
        onChange={(photo) =>
          onChange((current) => (photo ? withPhoto(current, photo) : withoutPhoto(current)))
        }
      />

      <fieldset className={styles.layers}>
        <legend className={styles.legend}>O que aparece no rosto</legend>
        {FACE_LAYERS.map((layer) => (
          <label key={layer.id} className={styles.layer}>
            <input
              type="checkbox"
              checked={isLayerOn(skin, layer.id)}
              disabled={layer.id === 'image' && skin.face.image === null}
              onChange={(event) =>
                onChange((current) => setLayer(current, layer.id, event.target.checked))
              }
            />
            {layer.label}
          </label>
        ))}
      </fieldset>

      <ChoiceGrid
        legend="Expressão padrão"
        items={EXPRESSIONS}
        value={skin.face.defaultExpression}
        onChange={(defaultExpression) =>
          onChange((current) => ({ ...current, face: { ...current.face, defaultExpression } }))
        }
      />
    </div>
  );
}

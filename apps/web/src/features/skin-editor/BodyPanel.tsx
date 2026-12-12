import { BODY_COLORS, type Skin } from '@cah/customization';
import { Button } from '@/shared/ui';
import { ColorField } from './ColorField';
import { withMatchingHands } from './skinDraft';
import styles from './SkinEditor.module.css';

interface PanelProps {
  skin: Skin;
  onChange: (change: (skin: Skin) => Skin) => void;
}

/** Aba "Corpo": cor do peão e das mãos (RP-01). */
export function BodyPanel({ skin, onChange }: PanelProps) {
  return (
    <div className={styles.panelContent}>
      <ColorField
        legend="Cor do corpo"
        value={skin.bodyColor}
        palette={BODY_COLORS}
        onChange={(bodyColor) => onChange((current) => ({ ...current, bodyColor }))}
      />
      <ColorField
        legend="Cor das mãos"
        value={skin.handColor}
        palette={BODY_COLORS}
        onChange={(handColor) => onChange((current) => ({ ...current, handColor }))}
      >
        <Button variant="secondary" onClick={() => onChange(withMatchingHands)}>
          Igual ao corpo
        </Button>
      </ColorField>
    </div>
  );
}

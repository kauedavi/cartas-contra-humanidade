import { REBOOT_COST } from '@cah/engine';
import { Button } from '@/shared/ui';
import type { RebootControl } from '../useReboot';
import styles from './RebootControls.module.css';

/** Botão e confirmação do "Reiniciar o Universo" (RC-02), logo acima da mão. */
export function RebootControls({ reboot }: { reboot: RebootControl }) {
  if (!reboot.isActive) {
    return (
      <div className={styles.bar}>
        <Button
          variant="secondary"
          onClick={reboot.start}
          title={`Gaste ${REBOOT_COST} ponto para trocar quantas cartas quiser`}
        >
          ♻️ Reiniciar o Universo
        </Button>
      </div>
    );
  }

  const count = reboot.selected.length;
  return (
    <div className={styles.bar}>
      <p className={styles.text} role="status">
        Marque as cartas que quer trocar
      </p>
      <Button disabled={count === 0} onClick={reboot.confirm}>
        {count === 0
          ? 'Nenhuma marcada'
          : `Trocar ${count} ${count === 1 ? 'carta' : 'cartas'} (−${REBOOT_COST} ponto)`}
      </Button>
      <Button variant="secondary" onClick={reboot.cancel}>
        Cancelar
      </Button>
    </div>
  );
}

import { CARD_CREDITS, type CreditLink } from '@cah/cards';
import { Button, useModalDialog } from '@/shared/ui';
import { LIBRARY_CREDITS } from './credits';
import styles from './CreditsDialog.module.css';

interface CreditsDialogProps {
  onClose: () => void;
}

/** Link externo: abre em outra aba, sem dar à página aberta acesso a esta. */
function ExternalLink({ link }: { link: CreditLink }) {
  return (
    <a className={styles.link} href={link.url} target="_blank" rel="noopener noreferrer">
      {link.name}
    </a>
  );
}

/**
 * Créditos (RD-04): origem e licença das cartas, a origem das regras e do visual do SUN, a
 * natureza do projeto (fã, sem fins comerciais) e as bibliotecas usadas. Janela nativa: prende o foco e fecha com Esc.
 */
export function CreditsDialog({ onClose }: CreditsDialogProps) {
  const dialog = useModalDialog();

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="credits-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id="credits-title">Créditos</h2>

      <div className={styles.body}>
        <section className={styles.section} aria-labelledby="credits-cards">
          <h3 id="credits-cards">Cartas</h3>
          <p>
            As cartas vêm do jogo <ExternalLink link={CARD_CREDITS.game} />, distribuído sob a
            licença <ExternalLink link={CARD_CREDITS.license} />.
          </p>
          <p>
            Tradução e adaptação para o português: <ExternalLink link={CARD_CREDITS.translation} />,
            sob a mesma licença.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="credits-sun">
          <h3 id="credits-sun">SUN</h3>
          <p>
            Regras de jogos tradicionais de descarte, como o Mau-Mau e o Crazy Eights. O nome, as
            cartas e o visual foram criados para este projeto e são desenhados em código. Sem
            ligação com o UNO nem com a Mattel.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="credits-project">
          <h3 id="credits-project">Este jogo</h3>
          <p>
            Projeto de fãs, gratuito e sem fins comerciais, sem ligação com a Cards Against Humanity
            LLC. Pela licença das cartas, ele não pode ser vendido nem ter anúncios, e quem copiar
            ou adaptar precisa dar os créditos e manter a mesma licença.
          </p>
          <p>
            O quarto, os bonecos, os pôsteres, a música e os efeitos sonoros são feitos em código,
            sem arquivos de terceiros.
          </p>
        </section>

        <section className={styles.section} aria-labelledby="credits-tech">
          <h3 id="credits-tech">Tecnologia</h3>
          <ul className={styles.list}>
            {LIBRARY_CREDITS.map((library) => (
              <li key={library.name}>
                <ExternalLink link={library} /> — {library.role}{' '}
                <span className={styles.license}>({library.license})</span>
              </li>
            ))}
          </ul>
          <p className={styles.note}>
            Os servidores públicos e gratuitos do PeerJS ajudam os navegadores a se encontrarem; a
            partida em si roda no navegador do anfitrião.
          </p>
        </section>
      </div>

      <footer className={styles.footer}>
        <Button onClick={onClose}>Fechar</Button>
      </footer>
    </dialog>
  );
}

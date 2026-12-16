import { useDeferredValue, useMemo, useState } from 'react';
import { DECKS } from '@cah/cards';
import { buildCahCatalog, searchCards, type CahCardColor } from '../cardCatalog';
import styles from './CahCardList.module.css';

/** Quantas cartas a lista mostra de uma vez (são milhares: a busca afunila). */
const VISIBLE_CARDS = 120;

interface CahCardListProps {
  /** Dá para dar cartas agora (partida começada)? */
  isEnabled: boolean;
  /** Carta branca: vai para a mão de quem foi escolhido. */
  onGrant: (cardId: string, label: string) => void;
  /** Carta preta: vira a pergunta da próxima rodada. */
  onStackBlack: (cardId: string) => void;
}

/** Lista de todas as cartas do CAH (de todos os pacotes), com busca por texto ou pacote. */
export function CahCardList({ isEnabled, onGrant, onStackBlack }: CahCardListProps) {
  const catalog = useMemo(() => buildCahCatalog(DECKS), []);
  const [query, setQuery] = useState('');
  const [color, setColor] = useState<CahCardColor>('white');
  const deferredQuery = useDeferredValue(query);
  const result = useMemo(
    () => searchCards(catalog, deferredQuery, color, VISIBLE_CARDS),
    [catalog, deferredQuery, color],
  );

  return (
    <div className={styles.list}>
      <div className={styles.colors} role="group" aria-label="Cor das cartas">
        {(['white', 'black'] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={color === option}
            className={styles.colorButton}
            onClick={() => setColor(option)}
          >
            {option === 'white' ? '⬜ Brancas (respostas)' : '⬛ Pretas (perguntas)'}
          </button>
        ))}
      </div>

      <input
        type="search"
        className={styles.search}
        value={query}
        placeholder="Buscar por texto ou pacote…"
        aria-label="Buscar cartas"
        onChange={(event) => setQuery(event.target.value)}
      />
      <p className={styles.count}>
        {result.total > result.cards.length
          ? `Mostrando ${result.cards.length} de ${result.total}: refine a busca.`
          : `${result.total} carta(s).`}
        {color === 'black' && ' Clique para ser a próxima pergunta.'}
      </p>

      <ul className={styles.cards}>
        {result.cards.map((card) => (
          <li key={card.id}>
            <button
              type="button"
              className={card.color === 'white' ? styles.white : styles.black}
              disabled={!isEnabled}
              onClick={() =>
                card.color === 'white' ? onGrant(card.id, `“${card.text}”`) : onStackBlack(card.id)
              }
            >
              <span>{card.text}</span>
              <small className={styles.meta}>
                {card.deckName}
                {card.pick > 1 && ` · Escolha ${card.pick}`}
              </small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { useState } from 'react';

interface Choice {
  readonly round: number;
  readonly index: number | null;
}

/**
 * Resposta que o Czar marcou antes de confirmar. Fica aqui (e não no painel)
 * porque a mesa 3D e o painel 2D mostram e mudam a mesma escolha.
 * Pertence a uma rodada: na rodada seguinte volta a ficar vazia sozinha.
 */
export function useAnswerChoice(round: number) {
  const [choice, setChoice] = useState<Choice>({ round, index: null });
  return {
    chosen: choice.round === round ? choice.index : null,
    choose: (index: number) => setChoice({ round, index }),
  };
}

import { createContext, useContext, type ReactNode } from 'react';

/**
 * Espaço para botões extras na barra do topo (ex.: o menu "Admin" da sala de testes). Quem monta
 * a tela (o `App`) decide o que vai nele; as barras (partida e lobby) só desenham o que vier,
 * sem conhecer quem colocou.
 */
const ToolbarSlotContext = createContext<ReactNode>(null);

export function ToolbarSlotProvider({
  content,
  children,
}: {
  content: ReactNode;
  children: ReactNode;
}) {
  return <ToolbarSlotContext.Provider value={content}>{children}</ToolbarSlotContext.Provider>;
}

/** O que foi posto no espaço da barra do topo (`null` = nada). */
export function useToolbarSlot(): ReactNode {
  return useContext(ToolbarSlotContext);
}

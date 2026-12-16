import { useState, type ReactNode } from 'react';
import type { AdminRoom } from '@/shared/admin';
import { ToolbarSlotProvider } from '@/shared/ui';
import { AdminMenu } from './AdminMenu';
import { AdminPanel } from './AdminPanel';

const PANEL_ID = 'admin-panel';

interface AdminToolsProps {
  room: AdminRoom;
  /** As telas da sala (lobby e partida): o botão "Admin" entra na barra do topo delas. */
  children: ReactNode;
}

/**
 * Ferramentas da sala de admin em volta das telas da sala: o botão "Admin" vai para a barra do
 * topo e o painel fica aqui, fora das telas. Assim, trocar entre lobby e partida não fecha o
 * painel, e fechar só o esconde (a aba e a busca continuam onde estavam).
 */
export function AdminTools({ room, children }: AdminToolsProps) {
  const [isOpen, setOpen] = useState(false);

  return (
    <ToolbarSlotProvider
      content={<AdminMenu panelId={PANEL_ID} isOpen={isOpen} onToggle={() => setOpen(!isOpen)} />}
    >
      {children}
      <AdminPanel id={PANEL_ID} room={room} isOpen={isOpen} onClose={() => setOpen(false)} />
    </ToolbarSlotProvider>
  );
}

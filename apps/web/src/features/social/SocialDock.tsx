import { emoteById, type EmoteKind, type Skin } from '@cah/customization';
import type { PlayerId, PublicPlayer } from '@cah/engine';
import { FORWARD_AIM, type EmoteAim, type GameSession } from '@cah/protocol';
import { useEffect, useState } from 'react';
import { aimFromPointer } from '@/scene/lite';
import { useBackgroundMusic } from '@/shared/audio';
import { playerSkin } from '@/shared/skin';
import { useSocialActivity } from '@/shared/social';
import { freezeWindowPointer, isTypingTarget, useWindowKeys, useWindowPointer } from '@/shared/ui';
import { ChatPanel } from './ChatPanel';
import { EmoteWheel, emotesOf } from './EmoteWheel';
import { SettingsPanel } from './SettingsPanel';
import { SEND_PROBLEM_TEXT } from './socialText';
import { useChatPanel } from './useChatPanel';
import { useEmoteWheel } from './useEmoteWheel';
import { useNotice } from './useNotice';
import { useSocialSounds } from './useSocialSounds';
import styles from './SocialDock.module.css';

interface SocialDockProps {
  session: GameSession;
  playerId: PlayerId;
  players: readonly Pick<PublicPlayer, 'id' | 'name'>[];
  skins: Readonly<Record<PlayerId, Skin>>;
  /** Falso enquanto outra janela (ex.: editor de skin) está aberta: os atalhos param. */
  isActive: boolean;
  /**
   * Os emotes miram onde o mouse estava ao abrir a roda (na mesa em primeira pessoa).
   * Falso no lobby, onde os bonecos estão de frente para quem olha.
   */
  aimsWithPointer: boolean;
  /** Abre os créditos (botão no painel de ajustes). */
  onShowCredits: () => void;
}

/**
 * Canto social da tela (etapa 6): chat lateral retrátil, roda de emotes e ajustes (som e gráficos).
 * Atalhos: Enter abre o chat, segurar E abre a roda de emotes.
 */
export function SocialDock({
  session,
  playerId,
  players,
  skins,
  isActive,
  aimsWithPointer,
  onShowCredits,
}: SocialDockProps) {
  const chat = useChatPanel(session, playerId);
  const [isSettingsOpen, setSettingsOpen] = useState(false);
  const { notice, show } = useNotice();
  const wheel = useEmoteWheel(sendEmote, isActive);
  const pointer = useWindowPointer();

  // Com a roda aberta, mexer o mouse para escolher não vira a câmera nem estraga a mira.
  useEffect(() => {
    freezeWindowPointer(wheel.state.isOpen);
    return () => freezeWindowPointer(false);
  }, [wheel.state.isOpen]);

  /** Para onde mirar: o que estava debaixo do mouse quando a tecla E abriu a roda. */
  function currentAim(): EmoteAim {
    if (!aimsWithPointer || wheel.state.openedBy === 'button') return FORWARD_AIM;
    return aimFromPointer(pointer.current, window.innerWidth / Math.max(1, window.innerHeight));
  }
  const { emotes } = useSocialActivity(session);
  useSocialSounds(session, playerId);
  useBackgroundMusic();

  function sendEmote(page: EmoteKind, index: number) {
    const emote = emotesOf(page)[index];
    if (!emote) return;
    const result = session.sendEmote(emote.id, currentAim());
    if (result !== 'sent') show(SEND_PROBLEM_TEXT[result]);
  }

  function nameOf(id: PlayerId): string {
    if (id === playerId) return 'Você';
    return players.find((player) => player.id === id)?.name ?? 'Alguém';
  }

  function colorOf(id: PlayerId): string | null {
    const index = players.findIndex((player) => player.id === id);
    return index < 0 ? null : playerSkin(skins, id, index).bodyColor;
  }

  useWindowKeys(
    {
      onKeyDown(event) {
        if (event.key !== 'Enter' || chat.isOpen || wheel.state.isOpen) return;
        // Enter num botão ou campo continua fazendo o que faz ali.
        if (isTypingTarget(event.target) || event.target instanceof HTMLButtonElement) return;
        event.preventDefault();
        chat.open();
      },
    },
    isActive,
  );

  return (
    <>
      <aside className={styles.dock} aria-label="Chat, emotes e ajustes">
        {chat.isOpen && (
          <ChatPanel
            messages={chat.messages}
            playerId={playerId}
            colorOf={colorOf}
            onSend={(text) => session.sendChat(text)}
            onClose={chat.close}
          />
        )}
        {isSettingsOpen && <SettingsPanel onShowCredits={onShowCredits} />}
        {/* Emotes em andamento: o próprio jogador não vê o seu boneco, e no 2D ninguém vê. */}
        <ul className={styles.feed} aria-live="polite" aria-label="Emotes">
          {Object.entries(emotes).map(([id, { key, emote }]) => (
            <li key={key} className={styles.chip}>
              <span className={styles.chipIcon} aria-hidden="true">
                {emoteById(emote).icon}
              </span>
              {nameOf(id)}: {emoteById(emote).label}
            </li>
          ))}
        </ul>
        {notice && (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        )}
        <div className={styles.buttons}>
          <button
            type="button"
            className={styles.button}
            aria-label="Ajustes de som e gráficos"
            aria-expanded={isSettingsOpen}
            onClick={() => setSettingsOpen(!isSettingsOpen)}
          >
            ⚙
          </button>
          <button
            type="button"
            className={styles.button}
            aria-expanded={wheel.state.isOpen}
            onClick={wheel.toggle}
          >
            😀 Emotes <kbd className={styles.key}>E</kbd>
          </button>
          <button
            type="button"
            className={styles.button}
            aria-expanded={chat.isOpen}
            onClick={chat.isOpen ? chat.close : chat.open}
          >
            💬 Chat <kbd className={styles.key}>Enter</kbd>
            {chat.unread > 0 && (
              <span className={styles.badge} aria-label={`${chat.unread} mensagens novas`}>
                {chat.unread}
              </span>
            )}
          </button>
        </div>
      </aside>
      {wheel.state.isOpen && (
        <EmoteWheel
          state={wheel.state}
          onPick={wheel.pick}
          onHighlight={wheel.highlight}
          onPageChange={wheel.setPage}
          onClose={wheel.close}
        />
      )}
    </>
  );
}

import type { KeyboardEvent } from 'react';
import styles from './SkinEditor.module.css';

export const EDITOR_TABS = [
  { id: 'body', label: 'Corpo' },
  { id: 'face', label: 'Rosto' },
  { id: 'hat', label: 'Chapéu' },
  { id: 'accessory', label: 'Acessório' },
] as const;

export type EditorTab = (typeof EDITOR_TABS)[number]['id'];

export const tabId = (tab: EditorTab) => `skin-tab-${tab}`;
export const panelId = (tab: EditorTab) => `skin-panel-${tab}`;

interface EditorTabsProps {
  active: EditorTab;
  onSelect: (tab: EditorTab) => void;
}

/** Abas do editor, no padrão de acessibilidade "tablist" (setas trocam de aba). */
export function EditorTabs({ active, onSelect }: EditorTabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const index = EDITOR_TABS.findIndex((tab) => tab.id === active);
    const next = EDITOR_TABS[(index + step + EDITOR_TABS.length) % EDITOR_TABS.length];
    if (!next) return;
    onSelect(next.id);
    document.getElementById(tabId(next.id))?.focus();
  }

  return (
    <div
      className={styles.tabs}
      role="tablist"
      aria-label="Partes do boneco"
      onKeyDown={handleKeyDown}
    >
      {EDITOR_TABS.map((tab) => (
        <button
          key={tab.id}
          id={tabId(tab.id)}
          type="button"
          role="tab"
          className={styles.tab}
          aria-selected={tab.id === active}
          aria-controls={panelId(tab.id)}
          tabIndex={tab.id === active ? 0 : -1}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Motor do SUN (jogo de descarte). Exportações com o prefixo `Uno`/`UNO_` para não colidirem
 * com as do motor do CAH quando os dois são importados no mesmo arquivo (protocol, host).
 */
export type { UnoAction, UnoActionType } from './actions';
export {
  ACTION_CARD_POINTS,
  DRAW_FOUR_AMOUNT,
  MAX_CARD_VALUE,
  ROTATE_HANDS_VALUE,
  SWAP_HANDS_VALUE,
  UNO_ACTION_KINDS,
  UNO_BASE_ACTION_KINDS,
  UNO_BASE_WILD_KINDS,
  UNO_COLORS,
  UNO_PACKS,
  UNO_PACK_ACTION_KINDS,
  UNO_PACK_WILD_KINDS,
  UNO_WILD_KINDS,
  WILD_CARD_POINTS,
  cardPoints,
  drawAmount,
  drawAmountOf,
  isSameFace,
  isWild,
  packOf,
  type UnoActionCard,
  type UnoActionKind,
  type UnoCard,
  type UnoCardId,
  type UnoCardKind,
  type UnoColor,
  type UnoNumberCard,
  type UnoPackId,
  type UnoWildCard,
  type UnoWildKind,
} from './cards';
export {
  findEffect,
  type UnoEffect,
  type UnoEffectKind,
  type UnoEffectOf,
  type UnoPublicEffect,
} from './effects';
export { applyUnoAction } from './game';
export * from './packRules';
export {
  NO_PACKS,
  UNO_DECK_SIZE,
  UNO_MAX_DECK_SIZE,
  createUnoDeck,
  hasAnyPack,
  packSize,
  unoDeckSize,
  type UnoPacks,
} from './packs';
export {
  canFollowInPlay,
  canPlayCard,
  isDrawCard,
  isIdenticalCard,
  stackRuleOf,
  type PlayContext,
  type StackRule,
} from './playable';
export { playContextOf, playContextOfView } from './playContext';
export { canPlayTogether } from './rules/chain';
export { playEffectKinds } from './rules/echo';
export { giftCountFor } from './rules/prepare';
export { nextEffectExpiry } from './rules/expire';
export { restoreUnoGame } from './rules/restore';
export { exchangeCardOf, needsSwapTarget } from './rules/sevenZero';
export {
  canBeTarget,
  isTargetedKind,
  targetNeedOf,
  type TargetCandidate,
  type TargetNeed,
} from './rules/targets';
export type { UnoPlayer, UnoPlayerStatus } from './players';
export { UNO_ERRORS, type UnoActionResult, type UnoError } from './result';
export {
  CHALLENGE_FAIL_PENALTY,
  DEFAULT_UNO_SETTINGS,
  DISCONNECTED_TURN_GRACE_MS,
  LAST_CARD_PENALTY,
  UNO_HAND_SIZE,
  UNO_HOUSE_RULES,
  UNO_MAX_PLAYERS,
  UNO_MIN_PLAYERS,
  UNO_SCORING_MODES,
  UNO_SETTINGS_LIMITS,
  isValidUnoSettings,
  type UnoHouseRules,
  type UnoScoring,
  type UnoSettings,
} from './settings';
export {
  createUnoGame,
  type DrawFourChallenge,
  type DuelFlip,
  type LastPlay,
  type UnoDirection,
  type UnoGameState,
  type UnoHandResult,
  type UnoMiss,
  type UnoPhase,
  type UnoPhaseKind,
  type UnoPlayNote,
  type UnoTurn,
} from './state';
export {
  getUnoPlayerView,
  type UnoPeekView,
  type UnoPhaseView,
  type UnoPlayerView,
  type UnoPublicPlayer,
  type UnoRevealedHand,
} from './views';

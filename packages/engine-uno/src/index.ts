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
  UNO_COLORS,
  UNO_DECK_SIZE,
  UNO_WILD_KINDS,
  WILD_CARD_POINTS,
  cardPoints,
  createUnoDeck,
  drawAmount,
  isSameFace,
  isWild,
  type UnoActionCard,
  type UnoActionKind,
  type UnoCard,
  type UnoCardId,
  type UnoCardKind,
  type UnoColor,
  type UnoNumberCard,
  type UnoWildCard,
  type UnoWildKind,
} from './cards';
export { applyUnoAction } from './game';
export {
  canFollowInPlay,
  isDrawCard,
  isIdenticalCard,
  isPlayable,
  stackRuleOf,
  type StackRule,
} from './playable';
export { restoreUnoGame } from './rules/restore';
export { exchangeCardOf, needsSwapTarget } from './rules/sevenZero';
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
  type LastPlay,
  type UnoDirection,
  type UnoGameState,
  type UnoPhase,
  type UnoPhaseKind,
  type UnoTurn,
} from './state';
export {
  getUnoPlayerView,
  type UnoPhaseView,
  type UnoPlayerView,
  type UnoPublicPlayer,
  type UnoRevealedHand,
} from './views';

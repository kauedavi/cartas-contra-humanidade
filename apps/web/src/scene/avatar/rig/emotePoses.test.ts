import { HAND_EMOTES } from '@cah/customization';
import { describe, expect, it } from 'vitest';
import { createAvatarRig } from './avatarRig';
import { fingerCurls, handAnchor } from './hands';
import { rigTargets, type RigInput } from './rigTargets';
import { distanceBetween } from './vec3';

const HOLDING: RigInput = {
  place: 'table',
  isCelebrating: false,
  live: { lookX: 0, lookY: 0, hands: 'holding', hover: null },
  hasCards: true,
  isFidgeting: false,
  time: 1,
  seed: 1,
};
/** Sem braços, a mão não pode "descolar" do boneco. */
const MAX_REACH = 0.6;

const midway = (id: (typeof HAND_EMOTES)[number]['id']): RigInput => ({
  ...HOLDING,
  emote: { id, progress: 0.5 },
});

describe('emotes de mão', () => {
  it.each(HAND_EMOTES.map((emote) => emote.id))('%s: as mãos ficam ao alcance do corpo', (id) => {
    const pose = rigTargets(midway(id));
    expect(distanceBetween(pose.left.wrist, handAnchor(1))).toBeLessThan(MAX_REACH);
    expect(distanceBetween(pose.right.wrist, handAnchor(-1))).toBeLessThan(MAX_REACH);
  });

  it('larga as cartas na mesa durante o emote (RE-07)', () => {
    expect(rigTargets(HOLDING).cardsInHand).toBe(1);
    expect(rigTargets(midway('clap')).cardsInHand).toBe(0);
  });

  it('o dedo do meio levanta só o dedo do meio', () => {
    const rig = createAvatarRig(rigTargets(midway('middle-finger')));
    const curls = fingerCurls(rig.hand(-1).gesture);
    expect(curls.middle).toBe(0);
    expect(curls.index).toBe(1);
    expect(rig.hand(-1).fingers[1]).toBeGreaterThan(0.8); // apontando para cima
  });

  it('no joinha o polegar fica esticado e os outros dedos fechados', () => {
    const curls = fingerCurls(createAvatarRig(rigTargets(midway('thumbs-up'))).hand(-1).gesture);
    expect(curls.thumb).toBeLessThan(0);
    expect(curls.index).toBe(1);
  });

  it('entra e sai suavemente: no começo e no fim vale a pose normal', () => {
    const start = rigTargets({ ...HOLDING, emote: { id: 'wave', progress: 0 } });
    const end = rigTargets({ ...HOLDING, emote: { id: 'wave', progress: 1 } });
    const wave = rigTargets(midway('wave'));
    expect(start.right.wrist).toEqual(end.right.wrist);
    expect(wave.right.wrist[1]).toBeGreaterThan(start.right.wrist[1] + 0.2);
  });

  it('o emote vale mais que a comemoração', () => {
    const celebrating = { ...midway('facepalm'), isCelebrating: true };
    expect(rigTargets(celebrating).headPitch).toBeGreaterThan(0.3); // cabeça baixa
  });
});

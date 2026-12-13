import { HAND_EMOTES } from '@cah/customization';
import { describe, expect, it } from 'vitest';
import { createAvatarRig } from './avatarRig';
import { slamShake } from './emotePoses';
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
const FORWARD = { yaw: 0, pitch: 0 };
/** Sem braços, a mão não pode "descolar" do boneco. */
const MAX_REACH = 0.6;

const midway = (id: (typeof HAND_EMOTES)[number]['id']): RigInput => ({
  ...HOLDING,
  emote: { id, progress: 0.5, aim: FORWARD },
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
    const start = rigTargets({ ...HOLDING, emote: { id: 'wave', progress: 0, aim: FORWARD } });
    const end = rigTargets({ ...HOLDING, emote: { id: 'wave', progress: 1, aim: FORWARD } });
    const wave = rigTargets(midway('wave'));
    expect(start.right.wrist).toEqual(end.right.wrist);
    expect(wave.right.wrist[1]).toBeGreaterThan(start.right.wrist[1] + 0.2);
  });

  it('o emote vale mais que a comemoração', () => {
    const celebrating = { ...midway('facepalm'), isCelebrating: true };
    expect(rigTargets(celebrating).headPitch).toBeGreaterThan(0.3); // cabeça baixa
  });

  it('vira o corpo, a cabeça e o gesto para onde o jogador mirou', () => {
    const aimed = (yaw: number, pitch = 0): RigInput => ({
      ...HOLDING,
      emote: { id: 'point', progress: 0.5, aim: { yaw, pitch } },
    });
    const ahead = rigTargets(aimed(0));
    const left = rigTargets(aimed(1));
    expect(left.bodyYaw).toBeGreaterThan(0.8);
    expect(left.headYaw).toBeGreaterThan(ahead.headYaw + 0.8);
    // O dedo que apontava para a frente (+Z) agora aponta para a esquerda (+X).
    expect(left.right.fingers?.[0]).toBeGreaterThan(0.5);
    expect(rigTargets(aimed(-1)).right.fingers?.[0]).toBeLessThan(-0.5);
  });

  it('mirar para cima levanta a mão que aponta', () => {
    const point = (pitch: number) =>
      rigTargets({ ...HOLDING, emote: { id: 'point', progress: 0.5, aim: { yaw: 0, pitch } } });
    expect(point(0.6).right.wrist[1]).toBeGreaterThan(point(0).right.wrist[1] + 0.1);
    expect(point(0.6).right.fingers?.[1]).toBeGreaterThan(0.4);
  });

  it('gestos que não apontam só giram, sem inclinar', () => {
    const clap = (pitch: number) =>
      rigTargets({ ...HOLDING, emote: { id: 'clap', progress: 0.5, aim: { yaw: 0, pitch } } });
    expect(clap(0.8).right.wrist[1]).toBeCloseTo(clap(0).right.wrist[1]);
  });

  it('o soco na mesa treme logo depois da batida e acalma antes da próxima', () => {
    // Os punhos-alvo tocam a mesa quando sin(6t) passa por zero; o desenho chega um pouco depois.
    const impact = Math.PI / 6 + 0.08;
    expect(slamShake(impact + 0.01)).toBeGreaterThan(0.8);
    expect(slamShake(impact + 0.45)).toBeLessThan(0.1);
  });

  it('só o soco na mesa faz o boneco tremer', () => {
    const impact = Math.PI / 6 + 0.1;
    const at = (id: (typeof HAND_EMOTES)[number]['id']) =>
      rigTargets({ ...midway(id), time: impact }).shake;
    expect(at('slam')).toBeGreaterThan(0.5);
    for (const { id } of HAND_EMOTES.filter((emote) => emote.id !== 'slam')) {
      expect(at(id)).toBe(0);
    }
  });
});

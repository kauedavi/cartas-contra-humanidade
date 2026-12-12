import type { FaceAccessoryId } from '@cah/customization';
import { FACE_DECALS, type FaceDecal } from '../face/faceDecals';
import type { PartsModelSpec } from '../parts';
import { EYEWEAR } from './eyewear';
import { FACE_PROPS } from './faceProps';

/** Um acessório é um modelo 3D, um desenho no rosto, ou os dois. */
export interface AccessoryLook {
  readonly model?: PartsModelSpec;
  readonly decal?: FaceDecal;
}

const model = (spec: PartsModelSpec): AccessoryLook => ({ model: spec });
const decal = (spec: FaceDecal): AccessoryLook => ({ decal: spec });

/**
 * Desenho de cada acessório do catálogo. O tipo obriga a ter TODOS:
 * se alguém incluir um no `@cah/customization` e esquecer o desenho, o TypeScript avisa.
 */
export const ACCESSORY_LOOKS: Record<Exclude<FaceAccessoryId, 'none'>, AccessoryLook> = {
  'mustache-classic': model(FACE_PROPS['mustache-classic']),
  'mustache-handlebar': model(FACE_PROPS['mustache-handlebar']),
  'mustache-pencil': model(FACE_PROPS['mustache-pencil']),
  beard: model(FACE_PROPS.beard),
  monocle: model(EYEWEAR.monocle),
  binoculars: model(EYEWEAR.binoculars),
  sunglasses: model(EYEWEAR.sunglasses),
  'nerd-glasses': model(EYEWEAR['nerd-glasses']),
  'heart-glasses': model(EYEWEAR['heart-glasses']),
  '3d-glasses': model(EYEWEAR['3d-glasses']),
  'clown-nose': model(FACE_PROPS['clown-nose']),
  pipe: model(FACE_PROPS.pipe),
  cigar: model(FACE_PROPS.cigar),
  pacifier: model(FACE_PROPS.pacifier),
  'eye-patch': decal(FACE_DECALS['eye-patch']),
  'ninja-mask': decal(FACE_DECALS['ninja-mask']),
  'surgical-mask': decal(FACE_DECALS['surgical-mask']),
  'band-aid': decal(FACE_DECALS['band-aid']),
  piercing: model(FACE_PROPS.piercing),
  'gold-tooth': decal(FACE_DECALS['gold-tooth']),
  lipstick: decal(FACE_DECALS.lipstick),
};

/** Visual do acessório escolhido (`null` = nenhum). */
export function accessoryLook(id: FaceAccessoryId): AccessoryLook | null {
  return id === 'none' ? null : ACCESSORY_LOOKS[id];
}

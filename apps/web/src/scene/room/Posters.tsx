import { Block } from './kit';
import { POSTER_ASPECT, posterTexture } from './posterArt';
import { posterById } from './posterCatalog';
import { WALL_SPOTS, type WallSpot } from './roomLayout';

const POSTER_HEIGHT = 0.95;
const POSTER_WIDTH = POSTER_HEIGHT * POSTER_ASPECT;
const TAPE_COLOR = '#f3ecd2';

/** Qual pôster vai em cada parede, e quão torto ele foi colado. */
const HUNG_POSTERS: readonly { spot: WallSpot; posterId: string; tilt: number }[] = [
  { spot: WALL_SPOTS.posterNorthLeft, posterId: 'boleto', tilt: 0.04 },
  { spot: WALL_SPOTS.posterNorthRight, posterId: 'pizza', tilt: -0.03 },
  { spot: WALL_SPOTS.posterWestA, posterId: 'sindico', tilt: -0.05 },
  { spot: WALL_SPOTS.posterWestB, posterId: 'familia', tilt: 0.02 },
  { spot: WALL_SPOTS.posterEast, posterId: 'sofa', tilt: 0.06 },
  { spot: WALL_SPOTS.posterSouth, posterId: 'louca', tilt: -0.02 },
];

/** Pôsteres paródia colados com fita nas paredes (RV-05). */
export function Posters() {
  return (
    <group>
      {HUNG_POSTERS.map(({ spot, posterId, tilt }) => (
        <group key={posterId} position={spot.position} rotation={[0, spot.rotationY, tilt]}>
          <mesh position-z={0.005} receiveShadow>
            <planeGeometry args={[POSTER_WIDTH, POSTER_HEIGHT]} />
            <meshStandardMaterial map={posterTexture(posterById(posterId))} roughness={0.6} />
          </mesh>
          {/* Fita crepe nos quatro cantos. */}
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sy) => (
              <Block
                key={`${sx}${sy}`}
                size={[0.1, 0.035, 0.004]}
                position={[(sx * POSTER_WIDTH) / 2, (sy * POSTER_HEIGHT) / 2, 0.008]}
                rotation={[0, 0, sx * sy * 0.7]}
                color={TAPE_COLOR}
              />
            )),
          )}
        </group>
      ))}
    </group>
  );
}

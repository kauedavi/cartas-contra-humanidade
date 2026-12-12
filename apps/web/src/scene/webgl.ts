/**
 * O navegador consegue desenhar 3D? Sem WebGL (driver antigo, aceleração desligada),
 * a partida usa a interface 2D.
 */
export function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return canvas.getContext('webgl2') !== null || canvas.getContext('webgl') !== null;
  } catch {
    return false;
  }
}

/** Resultado do teste, guardado: a resposta não muda enquanto a página está aberta. */
let hasWebGL: boolean | null = null;

/**
 * O navegador consegue desenhar 3D? Sem WebGL (driver antigo, aceleração desligada),
 * a partida usa a interface 2D.
 */
export function isWebGLAvailable(): boolean {
  hasWebGL ??= probeWebGL();
  return hasWebGL;
}

function probeWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    // O teste só precisa saber se o contexto existe. Libera na hora: o navegador limita quantos
    // contextos 3D ficam ativos, e passando do limite ele derruba o mais antigo.
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return context !== null;
  } catch {
    return false;
  }
}

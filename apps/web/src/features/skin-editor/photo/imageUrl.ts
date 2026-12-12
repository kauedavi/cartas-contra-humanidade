/**
 * Link de imagem digitado pelo jogador. Só aceita endereços web comuns (http/https):
 * nada de `javascript:`, `file:` ou `data:` colados à mão.
 */
export function parseImageUrl(text: string): URL | null {
  const trimmed = text.trim();
  if (trimmed === '') return null;
  try {
    const url = new URL(trimmed);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

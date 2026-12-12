/**
 * Lê um token de `shared/styles/tokens.css` (ex.: `--color-accent`) para usar na cena 3D.
 * Assim as cores do 3D e da interface 2D têm uma fonte só.
 */
export function readCssToken(name: `--${string}`, fallback: string): string {
  if (typeof document === 'undefined') return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

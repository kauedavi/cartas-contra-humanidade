import { describe, expect, it } from 'vitest';
import { parseImageUrl } from './imageUrl';

describe('link de imagem', () => {
  it('aceita endereços http e https, ignorando espaços em volta', () => {
    expect(parseImageUrl('  https://exemplo.com/gato.png ')?.href).toBe(
      'https://exemplo.com/gato.png',
    );
    expect(parseImageUrl('http://192.168.0.10/foto.jpg')).not.toBeNull();
  });

  it('recusa texto que não é link', () => {
    expect(parseImageUrl('')).toBeNull();
    expect(parseImageUrl('gato.png')).toBeNull();
  });

  it('recusa outros tipos de endereço', () => {
    expect(parseImageUrl('javascript:alert(1)')).toBeNull();
    expect(parseImageUrl('file:///C:/foto.png')).toBeNull();
    expect(parseImageUrl('data:image/png;base64,AAAA')).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { parsePackText } from './packText';

describe('leitura dos arquivos de pacote', () => {
  it('separa pretas e brancas pelos cabeçalhos e ignora linhas vazias', () => {
    const content = '# pretas\r\nPergunta ___.\n\n# brancas\n  Resposta 1  \nResposta 2\n';
    expect(parsePackText(content)).toEqual({
      black: ['Pergunta ___.'],
      white: ['Resposta 1', 'Resposta 2'],
    });
  });

  it('aceita pacote só com brancas', () => {
    expect(parsePackText('# brancas\nResposta')).toEqual({ black: [], white: ['Resposta'] });
  });

  it('recusa carta antes de qualquer cabeçalho', () => {
    expect(() => parsePackText('Carta solta\n# brancas\nResposta')).toThrow('fora de uma seção');
  });
});

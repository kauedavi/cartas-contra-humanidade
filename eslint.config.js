// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Bibliotecas de interface/3D/rede que NÃO podem entrar nos pacotes de lógica. */
const UI_AND_IO_LIBS = ['react', 'react-dom', 'three', '@react-three/*', 'peerjs', 'howler'];

/** Importar pacotes só pela "porta da frente" (index.ts), nunca arquivos internos. */
const DEEP_IMPORTS = {
  group: ['@cah/*/src/*', '@cah/*/scripts/*'],
  message: 'Importe pelo pacote: "@cah/nome".',
};

/** Cria uma regra que proíbe importações, com mensagem explicando o motivo. */
const forbid = (patterns, message) => ({
  'no-restricted-imports': [
    'error',
    { patterns: [DEEP_IMPORTS, ...(patterns.length ? [{ group: patterns, message }] : [])] },
  ],
});

export default tseslint.config(
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },

  js.configs.recommended,
  ...tseslint.configs.strict,
  ...tseslint.configs.stylistic,

  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      eqeqeq: ['error', 'always'],
      'prefer-const': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      ...forbid([], ''),
    },
  },

  // --- Fronteiras da arquitetura ---------------------------------------------
  {
    files: ['packages/game-kit/**'],
    rules: forbid(
      ['@cah/*', ...UI_AND_IO_LIBS],
      'game-kit é a base dos motores: não depende de outros pacotes, de interface nem de rede.',
    ),
  },
  {
    // Os motores de cada jogo só usam as peças comuns do game-kit (e nunca um ao outro).
    files: ['packages/engine/**', 'packages/engine-uno/**'],
    rules: forbid(
      ['@cah/*', '!@cah/game-kit', ...UI_AND_IO_LIBS],
      'Os motores (engine, engine-uno) são o núcleo: só dependem do @cah/game-kit, sem interface nem rede.',
    ),
  },
  {
    files: ['packages/protocol/**', 'packages/customization/**', 'packages/cards/**'],
    rules: forbid(
      ['@cah/host', '@cah/net', '@cah/web', ...UI_AND_IO_LIBS],
      'Pacotes de dados/contratos não dependem de interface nem de rede.',
    ),
  },
  {
    files: ['packages/host/**'],
    rules: forbid(
      ['@cah/web', '@cah/client', '@cah/cards', 'react', 'react-dom', 'three', '@react-three/*'],
      'host não conhece a interface, o lado do jogador nem baralhos específicos (recebe por parâmetro).',
    ),
  },
  {
    // Os testes de integração do host usam o client como "jogador de verdade".
    files: ['packages/host/**/*.test.ts', 'packages/host/src/testing/**'],
    rules: forbid(['@cah/web', 'react', 'react-dom'], 'Testes do host não usam a interface.'),
  },
  {
    files: ['packages/client/**'],
    rules: forbid(
      ['@cah/web', '@cah/host', '@cah/cards', 'react', 'react-dom', 'three', '@react-three/*'],
      'client só conversa com o anfitrião pela rede.',
    ),
  },
  {
    // Os bots são jogadores: só conhecem a sessão (GameSession), as visões e as regras públicas.
    files: ['packages/bots/**'],
    rules: forbid(
      ['@cah/web', '@cah/host', '@cah/net', '@cah/client', '@cah/cards', ...UI_AND_IO_LIBS],
      'bots só decidem jogadas pela visão e as enviam pela sessão, como um jogador.',
    ),
  },
  {
    // As partidas de teste dos bots montam uma sala de verdade (anfitrião + rede em memória).
    files: ['packages/bots/**/*.test.ts'],
    rules: forbid(['@cah/web', 'react', 'react-dom'], 'Testes dos bots não usam a interface.'),
  },
  {
    files: ['packages/net/**'],
    rules: forbid(
      ['@cah/*', 'react', 'react-dom', 'three', '@react-three/*'],
      'net só transporta dados.',
    ),
  },

  // --- Front-end ---------------------------------------------------------------
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: reactHooks.configs.recommended.rules,
  },

  // --- Scripts e testes: console liberado --------------------------------------
  {
    files: ['**/scripts/**', '**/*.test.ts', '**/*.test.tsx'],
    rules: { 'no-console': 'off' },
  },
  // Nos testes, `valor!` é aceitável: se a premissa falhar, o teste quebra na hora (o que queremos).
  {
    files: ['**/*.test.ts', '**/*.test.tsx', '**/testing/**'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'off' },
  },

  // Desliga regras de formatação (quem cuida disso é o Prettier).
  prettier,
);

/** Uma biblioteca usada pelo jogo, com o papel dela e a licença. */
export interface LibraryCredit {
  readonly name: string;
  readonly url: string;
  /** O que ela faz no jogo, em poucas palavras. */
  readonly role: string;
  readonly license: string;
}

/**
 * Bibliotecas que vão para o navegador do jogador, mais as ferramentas que montam o site.
 * Ao adicionar uma dependência ao jogo, registre aqui (e no README) para os créditos não ficarem velhos.
 */
export const LIBRARY_CREDITS: readonly LibraryCredit[] = [
  { name: 'React', url: 'https://react.dev', role: 'interface', license: 'MIT' },
  { name: 'Three.js', url: 'https://threejs.org', role: 'cena 3D', license: 'MIT' },
  {
    name: 'React Three Fiber',
    url: 'https://r3f.docs.pmnd.rs',
    role: 'cena 3D com React',
    license: 'MIT',
  },
  {
    name: 'PeerJS',
    url: 'https://peerjs.com',
    role: 'conexão direta entre os navegadores',
    license: 'MIT',
  },
  { name: 'Zod', url: 'https://zod.dev', role: 'validação das mensagens', license: 'MIT' },
  { name: 'Vite', url: 'https://vite.dev', role: 'montagem do site', license: 'MIT' },
  {
    name: 'TypeScript',
    url: 'https://www.typescriptlang.org',
    role: 'linguagem do código',
    license: 'Apache 2.0',
  },
];

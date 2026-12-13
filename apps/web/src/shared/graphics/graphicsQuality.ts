/**
 * Qualidade gráfica da cena 3D (RV-06): baixa, média ou alta.
 * Cada nível vira um "perfil" com o que a cena deve ligar ou desligar.
 */
export type GraphicsQuality = 'low' | 'medium' | 'high';

export const GRAPHICS_QUALITIES: readonly GraphicsQuality[] = ['low', 'medium', 'high'];

/** Nome e explicação de cada nível, para a tela de ajustes. */
export const GRAPHICS_QUALITY_TEXT: Readonly<
  Record<GraphicsQuality, { label: string; hint: string }>
> = {
  low: { label: 'Baixa', hint: 'Sem sombras nem luzes coloridas. Para PCs mais fracos.' },
  medium: { label: 'Média', hint: 'Sombras simples e as luzes do quarto.' },
  high: { label: 'Alta', hint: 'Sombras suaves, luar e imagem mais nítida.' },
};

/** O que a cena faz em cada nível. */
export interface GraphicsProfile {
  /** Densidade máxima de pixels (telas "retina" passam de 1; mais pixels = mais trabalho). */
  readonly maxDpr: number;
  /** Resolução do mapa de sombras da luminária; `null` = sem sombras. */
  readonly shadowMapSize: number | null;
  /** Objetos pequenos do quarto (latas, controles, bonecos da prateleira...). */
  readonly hasClutter: boolean;
  /** Luzes coloridas extras (RGB, abajur, luar). Sem elas, só o brilho das peças. */
  readonly hasAccentLights: boolean;
  /** Luar entrando pela janela (a luz mais cara). */
  readonly hasMoonlight: boolean;
}

const PROFILES: Readonly<Record<GraphicsQuality, GraphicsProfile>> = {
  low: {
    maxDpr: 1,
    shadowMapSize: null,
    hasClutter: false,
    hasAccentLights: false,
    hasMoonlight: false,
  },
  medium: {
    maxDpr: 1.5,
    shadowMapSize: 1024,
    hasClutter: true,
    hasAccentLights: true,
    hasMoonlight: false,
  },
  high: {
    maxDpr: 2,
    shadowMapSize: 2048,
    hasClutter: true,
    hasAccentLights: true,
    hasMoonlight: true,
  },
};

/** Perfil de um nível de qualidade. */
export function graphicsProfile(quality: GraphicsQuality): GraphicsProfile {
  return PROFILES[quality];
}

/** Valida o que veio do localStorage: qualquer coisa estranha vira `null` (sem escolha salva). */
export function parseGraphicsQuality(data: unknown): GraphicsQuality | null {
  return GRAPHICS_QUALITIES.find((quality) => quality === data) ?? null;
}

/** Dicas do navegador sobre o PC (podem faltar: nem todo navegador informa). */
export interface DeviceHints {
  /** Núcleos do processador (`navigator.hardwareConcurrency`). */
  readonly cores?: number;
  /** Memória em GB, arredondada (`navigator.deviceMemory`, só no Chrome/Edge). */
  readonly memoryGb?: number;
}

const WEAK_DEVICE_CORES = 4;
const WEAK_DEVICE_MEMORY_GB = 4;

/**
 * Nível inicial, enquanto o jogador não escolhe: média, ou baixa se o PC parece fraco.
 * Nunca sugere a alta: o navegador não diz nada sobre a placa de vídeo, então ela é só manual.
 */
export function suggestedQuality(hints: DeviceHints): GraphicsQuality {
  const isWeakCpu = hints.cores !== undefined && hints.cores <= WEAK_DEVICE_CORES;
  const isLowMemory = hints.memoryGb !== undefined && hints.memoryGb <= WEAK_DEVICE_MEMORY_GB;
  return isWeakCpu || isLowMemory ? 'low' : 'medium';
}

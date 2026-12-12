interface SkinMaterialProps {
  color: string;
  opacity: number;
  roughness?: number;
}

/** Material fosco das partes do boneco (meio transparente quando o jogador cai). */
export function SkinMaterial({ color, opacity, roughness = 0.45 }: SkinMaterialProps) {
  return (
    <meshStandardMaterial
      color={color}
      roughness={roughness}
      transparent={opacity < 1}
      opacity={opacity}
    />
  );
}

import type { IUniform } from 'three';

/**
 * Uniform de shader com tipo: `uniform(0)` é um `IUniform<number>`. Assim o efeito mexe em
 * `uniforms.uTime.value` com o tipo certo, sem passar pelo `any` do `ShaderMaterial`.
 */
export function uniform<T>(value: T): IUniform<T> {
  return { value };
}

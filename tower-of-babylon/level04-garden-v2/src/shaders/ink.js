import * as T from 'three'
import { createInkPass } from '../../../atelier/ink.mjs'

// Keep the garden module's public entry point for hosts using their own renderer.
export function inkPass(renderer, uniforms) {
  return createInkPass(T, renderer, uniforms)
}

import { cubeTechnologyNames } from '@/data/cube-context'
import { cubeLogoAssets } from '@/data/cube-logo-assets'

export type CubeTechnology = {
  name: string
  characters: Uint8Array
  kind: 'asset' | 'wordmark' | 'fallback'
}
const edge = 100
const logoEdge = 92
const sourceEdge = 256
const alphaThreshold = 100
let cached: Promise<CubeTechnology[]> | undefined

function drawFittedLogo(ctx: CanvasRenderingContext2D, image: HTMLImageElement) {
  const source = document.createElement('canvas')
  const scale = sourceEdge / Math.max(image.naturalWidth, image.naturalHeight)
  source.width = Math.max(1, Math.round(image.naturalWidth * scale))
  source.height = Math.max(1, Math.round(image.naturalHeight * scale))
  const sample = source.getContext('2d', { willReadFrequently: true })!
  sample.drawImage(image, 0, 0, source.width, source.height)
  const { data } = sample.getImageData(0, 0, source.width, source.height)

  // Fit the painted region. Some SVGs leave extra space around their artwork.
  let left = source.width, right = -1, top = source.height, bottom = -1
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      if (data[(y * source.width + x) * 4 + 3] <= alphaThreshold) continue
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < 0) throw new Error('Empty cube logo')

  const sourceWidth = right - left + 1
  const sourceHeight = bottom - top + 1
  const fit = logoEdge / Math.max(sourceWidth, sourceHeight)
  const width = sourceWidth * fit
  const height = sourceHeight * fit
  ctx.drawImage(source, left, top, sourceWidth, sourceHeight,
    (edge - width) / 2, (edge - height) / 2, width, height)
}

/** Sample transparent monochrome glyphs once, preserving holes/negative space.
 * Legacy colored tiles cannot be flattened into a binary mask: JS/TS letters
 * would disappear into their backgrounds. All cube-specific SVGs use alpha. */
export function loadCubeTechnologies() {
  return (cached ??= Promise.all(
    cubeTechnologyNames.map(async name => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = edge
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!
      let kind: CubeTechnology['kind'] =
        name === 'Home Manager' ? 'wordmark' : 'asset'
      try {
        const image = new Image()
        image.src = `/logo/cube/${cubeLogoAssets[name]}.svg`
        await image.decode()
        drawFittedLogo(ctx, image)
      } catch {
        // Keep a readable identifier if an asset ever fails, never a blank face.
        kind = 'fallback'
        console.warn('Cube logo unavailable:', name)
        ctx.fillStyle = '#000'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 16px monospace'
        ctx.fillText(name, edge / 2, edge / 2, logoEdge)
      }
      const pixels = ctx.getImageData(0, 0, edge, edge).data
      return {
        name,
        kind,
        characters: Uint8Array.from({ length: edge * edge }, (_, i) =>
          pixels[i * 4 + 3] > alphaThreshold ? 35 : 46
        )
      }
    })
  ))
}

/** Orient UVs so text-bearing logos read correctly on each outward-facing side. */
export function faceTechnology(texture: CubeTechnology, face: number) {
  const characters = new Uint8Array(edge * edge),
    colors = new Uint32Array(edge * edge)
  for (let y = 0; y < edge; y++)
    for (let x = 0; x < edge; x++) {
      const u = face === 2 ? 99 - y : face === 3 ? y : face === 4 ? 99 - x : x
      const v = face === 1 ? 99 - y : face === 2 || face === 3 ? x : y
      const index = y * edge + x
      characters[index] = texture.characters[v * edge + u]
      colors[index] = 0x100001 + face + (characters[index] === 46 ? 0x100 : 0)
    }
  return { characters, colors }
}

declare module 'three' {
  export const AdditiveBlending: number

  export class Scene {
    add(object: object): void
  }

  export class OrthographicCamera {
    constructor(left: number, right: number, top: number, bottom: number, near: number, far: number)
    position: { z: number }
    left: number
    right: number
    top: number
    bottom: number
    updateProjectionMatrix(): void
  }

  export class WebGLRenderer {
    constructor(parameters?: { alpha?: boolean; antialias?: boolean })
    domElement: HTMLCanvasElement
    setClearColor(color: number, alpha?: number): void
    setPixelRatio(value: number): void
    setSize(width: number, height: number): void
    render(scene: Scene, camera: OrthographicCamera): void
    dispose(): void
  }

  export class BufferAttribute {
    constructor(array: Float32Array, itemSize: number)
    needsUpdate: boolean
  }

  export class BufferGeometry {
    setAttribute(name: string, attribute: BufferAttribute): void
    getAttribute(name: string): BufferAttribute
    dispose(): void
  }

  export class PointsMaterial {
    constructor(parameters?: {
      color?: number
      size?: number
      transparent?: boolean
      opacity?: number
      depthWrite?: boolean
      blending?: number
    })
    dispose(): void
  }

  export class Points {
    constructor(geometry: BufferGeometry, material: PointsMaterial)
    rotation: { z: number }
  }

  export class Vector2 {
    constructor(x?: number, y?: number)
    x: number
    y: number
  }
}

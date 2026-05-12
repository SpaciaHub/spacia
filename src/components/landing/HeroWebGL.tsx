'use client'

import { useEffect, useRef } from 'react'

const vertexShaderSource = `
  attribute vec2 a_position;

  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

const fragmentShaderSource = `
  precision mediump float;

  uniform vec2 u_resolution;
  uniform float u_time;

  float line(float value, float width) {
    return smoothstep(width, 0.0, abs(value));
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 p = uv * 2.0 - 1.0;
    p.x *= u_resolution.x / u_resolution.y;

    float t = u_time * 0.22;
    float waveA = sin((p.x * 3.4 + p.y * 2.0) + t * 2.1);
    float waveB = sin((p.x * -2.5 + p.y * 4.4) - t * 1.7);
    float contours = line(waveA + waveB, 0.045);

    vec2 gridUv = uv * vec2(18.0, 11.0);
    vec2 grid = abs(fract(gridUv - 0.5) - 0.5) / fwidth(gridUv);
    float gridLine = 1.0 - min(min(grid.x, grid.y), 1.0);

    vec2 nodeA = vec2(0.28 + sin(t) * 0.04, 0.34 + cos(t * 0.8) * 0.03);
    vec2 nodeB = vec2(0.72 + cos(t * 0.9) * 0.04, 0.62 + sin(t * 1.1) * 0.03);
    float pulseA = 0.02 / distance(uv, nodeA);
    float pulseB = 0.018 / distance(uv, nodeB);

    float route = line(distance(uv, mix(nodeA, nodeB, clamp((uv.x - nodeA.x) / (nodeB.x - nodeA.x), 0.0, 1.0))) - 0.02, 0.01);
    float glow = contours * 0.26 + gridLine * 0.055 + pulseA * 0.11 + pulseB * 0.1 + route * 0.14;

    vec3 indigo = vec3(0.39, 0.40, 0.95);
    vec3 emerald = vec3(0.06, 0.72, 0.51);
    vec3 color = mix(indigo, emerald, smoothstep(-0.35, 0.65, p.x + p.y * 0.3));
    float vignette = smoothstep(1.45, 0.18, length(p));

    gl_FragColor = vec4(color * glow * vignette, glow * 0.72 * vignette);
  }
`

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }

  return shader
}

function createProgram(gl: WebGLRenderingContext) {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource)
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource)
  if (!vertexShader || !fragmentShader) return null

  const program = gl.createProgram()
  if (!program) return null

  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }

  return program
}

export default function HeroWebGL() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvasElement = canvasRef.current
    const glContext = canvasElement?.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    })

    if (!canvasElement || !glContext) return

    const canvas = canvasElement
    const gl = glContext
    const program = createProgram(gl)
    if (!program) return

    const positionLocation = gl.getAttribLocation(program, 'a_position')
    const resolutionLocation = gl.getUniformLocation(program, 'u_resolution')
    const timeLocation = gl.getUniformLocation(program, 'u_time')
    const buffer = gl.createBuffer()
    let frame = 0
    const start = performance.now()

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const width = Math.floor(canvas.clientWidth * dpr)
      const height = Math.floor(canvas.clientHeight * dpr)

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }
    }

    function render(now: number) {
      resize()
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.useProgram(program)

      gl.enableVertexAttribArray(positionLocation)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0)

      gl.uniform2f(resolutionLocation, canvas.width, canvas.height)
      gl.uniform1f(timeLocation, (now - start) / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 6)

      frame = requestAnimationFrame(render)
    }

    frame = requestAnimationFrame(render)
    window.addEventListener('resize', resize)

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', resize)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full opacity-80" />
}

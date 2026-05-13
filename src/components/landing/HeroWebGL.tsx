'use client'

import { useEffect, useRef } from 'react'

const vertexShaderSource = `
  attribute vec2 a_position;

  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

const fragmentShaderSource = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_time;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float beam(vec2 p, float slope, float offset, float width) {
    float d = p.y - p.x * slope - offset;
    return smoothstep(width, 0.0, abs(d));
  }

  float orb(vec2 p, vec2 c, float radius, float softness) {
    return smoothstep(radius, radius - softness, distance(p, c));
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / u_resolution.xy;
    vec2 p = uv * 2.0 - 1.0;
    p.x *= u_resolution.x / u_resolution.y;

    float t = u_time * 0.26;
    float field = noise(p * 2.1 + vec2(t, -t * 0.7));
    field += 0.5 * noise(p * 4.4 + vec2(-t * 1.6, t));
    field += 0.22 * noise(p * 9.0 + vec2(t * 2.3, t * 0.8));

    float ribbonA = beam(p, 0.34 + sin(t) * 0.08, -0.26 + sin(t * 0.9) * 0.12, 0.055);
    float ribbonB = beam(p, -0.28 + cos(t * 0.8) * 0.06, 0.18 + cos(t * 0.7) * 0.10, 0.045);
    float ribbonC = beam(p, 0.08, 0.02 + sin(t * 1.5) * 0.08, 0.035);

    vec2 homeA = vec2(-0.62 + sin(t * 1.1) * 0.10, -0.12 + cos(t) * 0.08);
    vec2 homeB = vec2(0.58 + cos(t * 0.9) * 0.10, 0.18 + sin(t * 1.2) * 0.08);
    vec2 homeC = vec2(0.12 + sin(t * 1.4) * 0.08, -0.52 + cos(t * 0.9) * 0.05);

    float glowA = orb(p, homeA, 0.16, 0.32);
    float glowB = orb(p, homeB, 0.18, 0.36);
    float glowC = orb(p, homeC, 0.12, 0.28);
    float nodeA = 0.012 / max(distance(p, homeA), 0.012);
    float nodeB = 0.012 / max(distance(p, homeB), 0.012);
    float nodeC = 0.009 / max(distance(p, homeC), 0.012);

    float energy = (ribbonA + ribbonB * 0.82 + ribbonC * 0.55) * (0.55 + field * 0.5);
    energy += glowA * 0.3 + glowB * 0.34 + glowC * 0.25 + nodeA * 0.22 + nodeB * 0.2 + nodeC * 0.14;

    vec3 violet = vec3(0.58, 0.36, 1.0);
    vec3 blue = vec3(0.22, 0.54, 1.0);
    vec3 mint = vec3(0.08, 0.86, 0.64);
    vec3 color = mix(violet, blue, smoothstep(-0.65, 0.55, p.x + field * 0.35));
    color = mix(color, mint, smoothstep(0.15, 0.95, p.y + p.x * 0.25 + field * 0.25));

    float vignette = smoothstep(1.65, 0.18, length(p));
    float alpha = clamp(energy * 0.74 * vignette, 0.0, 0.88);

    gl_FragColor = vec4(color * energy * vignette, alpha);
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

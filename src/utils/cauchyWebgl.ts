/**
 * Single-Pass WebGL2 Optical Cauchy Shader Composer & Backdrop Engine
 * Evaluates n(lambda) = A + B / lambda^2 at Fraunhofer RGB wavelengths
 * directly on the GPU — Zero textures/assets for UI glassmorphism backdrop
 * and single-pass texSubImage2D optical dispersion for live broadcast video.
 */

const VERTEX_SHADER_SOURCE = `#version 300 es
in vec2 aPosition;
out vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SOURCE = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTextureMap;
uniform float uCauchyA;
uniform float uCauchyB;
uniform float uIntensity;
uniform float uTime;
uniform float uBlochPhase;
uniform float uCurlEnergy;
uniform float uWeberGain;

float computeCauchyRefraction(float lambdaNm) {
  float lambdaMicrons = lambdaNm / 1000.0;
  return uCauchyA + (uCauchyB / (lambdaMicrons * lambdaMicrons));
}

void main() {
  float nR = computeCauchyRefraction(700.0);
  float nG = computeCauchyRefraction(546.1);
  float nB = computeCauchyRefraction(435.8);

  vec2 centered = vUv - 0.5;
  float dist = length(centered);
  // Keep central broadcast subject & lower-third text razor-sharp while edges refract optically
  float edgeMask = smoothstep(0.24, 0.78, dist);
  float scale = uIntensity * edgeMask;

  vec2 offsetR = centered * (nR - uCauchyA) * scale;
  vec2 offsetG = centered * (nG - uCauchyA) * scale;
  vec2 offsetB = centered * (nB - uCauchyA) * scale;

  float colR = texture(uTextureMap, clamp(vUv + offsetR, 0.0, 1.0)).r;
  float colG = texture(uTextureMap, clamp(vUv + offsetG, 0.0, 1.0)).g;
  float colB = texture(uTextureMap, clamp(vUv + offsetB, 0.0, 1.0)).b;

  vec3 refracted = vec3(colR, colG, colB);
  float luma = dot(refracted, vec3(0.299, 0.587, 0.114));

  // Weber-Fechner logarithmic micro-contrast & Kelvin-Voigt warm optical balance
  vec3 contrasted = mix(vec3(luma), refracted, clamp(uWeberGain, 1.0, 1.08));
  vec3 sssTint = vec3(1.018, 0.994, 0.972) * contrasted + vec3(0.012, 0.005, 0.0) * (1.0 - luma);

  // Bloch SU(2) harmonic rim + Golden Angle caustic sheen at outer optical lens bezel
  float angle = atan(centered.y, centered.x);
  float goldenHarmonic = 0.5 + 0.5 * cos(angle * 2.3999632 + uBlochPhase);
  float curlBoost = 1.0 + clamp(uCurlEnergy * 0.06, 0.0, 0.35);
  float fresnel = pow(smoothstep(0.36, 0.80, dist), 2.4) * (0.042 + 0.022 * goldenHarmonic) * uIntensity * curlBoost;

  vec3 rimColor = mix(vec3(0.973, 0.694, 0.200), vec3(0.22, 0.74, 0.96), goldenHarmonic * 0.35);
  vec3 outRgb = mix(refracted, sssTint, 0.32 * uIntensity) + rimColor * fresnel;

  fragColor = vec4(clamp(outRgb, 0.0, 1.0), 1.0);
}
`;

const BACKDROP_VERTEX_SHADER = `#version 300 es
in vec2 aPosition;
out vec2 vUv;

void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

const BACKDROP_FRAGMENT_SHADER = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 fragColor;

uniform float uTime;
uniform vec2 uResolution;
uniform float uCauchyA;
uniform float uCauchyB;

float cauchyN(float lambdaNm) {
  float um = lambdaNm / 1000.0;
  return uCauchyA + (uCauchyB / (um * um));
}

float glassField(vec2 p, float t) {
  float w1 = sin(p.x * 2.4 + t * 0.35) * cos(p.y * 1.9 - t * 0.25);
  float w2 = sin((p.x + p.y) * 3.1 - t * 0.28) * 0.5;
  float w3 = cos(length(p - vec2(0.18, -0.12)) * 4.2 - t * 0.42) * 0.35;
  return (w1 + w2 + w3) * 0.5 + 0.5;
}

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect;

  float nR = cauchyN(700.0);
  float nG = cauchyN(546.1);
  float nB = cauchyN(435.8);

  // Analytical refraction offsets derived directly from Cauchy dispersion
  float fR = glassField(p + p * (nR - uCauchyA) * 0.14, uTime);
  float fG = glassField(p + p * (nG - uCauchyA) * 0.14, uTime);
  float fB = glassField(p + p * (nB - uCauchyA) * 0.14, uTime);

  // Base deep navy corporate glass field (#071624 -> #123550)
  vec3 deepNavy = vec3(0.027, 0.086, 0.141);
  vec3 midNavy = vec3(0.071, 0.208, 0.314);
  vec3 goldCaustic = vec3(0.973, 0.694, 0.200);
  vec3 cyanGlass = vec3(0.16, 0.52, 0.72);

  float grad = smoothstep(-0.7, 0.85, p.y * 0.7 - p.x * 0.35);
  vec3 base = mix(deepNavy, midNavy, grad * 0.85);

  // Specular Cauchy glass caustics & Schlick Fresnel sheen
  float caustic = pow(clamp(fG, 0.0, 1.0), 3.0);
  vec3 chromaticSheen = vec3(fR * 0.10, fG * 0.14, fB * 0.22);
  float fresnel = pow(clamp(1.0 - abs(fR - fB) * 3.5, 0.0, 1.0), 4.0);

  vec3 color = base
    + cyanGlass * caustic * 0.22
    + goldCaustic * pow(fR, 4.0) * 0.14
    + chromaticSheen * 0.38
    + vec3(0.92, 0.96, 1.0) * (1.0 - fresnel) * 0.04;

  fragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export class CauchyWebGLProcessor {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private uCauchyALoc: WebGLUniformLocation | null = null;
  private uCauchyBLoc: WebGLUniformLocation | null = null;
  private uIntensityLoc: WebGLUniformLocation | null = null;
  private uTimeLoc: WebGLUniformLocation | null = null;
  private uBlochPhaseLoc: WebGLUniformLocation | null = null;
  private uCurlEnergyLoc: WebGLUniformLocation | null = null;
  private uWeberGainLoc: WebGLUniformLocation | null = null;
  private texWidth = 0;
  private texHeight = 0;
  private initialized = false;

  public init(targetCanvas: HTMLCanvasElement, preserveDrawingBuffer = true): boolean {
    if (this.initialized && this.gl) return true;
    const gl = targetCanvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer,
      powerPreference: 'high-performance',
    });
    if (!gl) return false;

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    const quad = new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);

    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.vbo = vbo;
    this.texture = texture;
    this.uCauchyALoc = gl.getUniformLocation(program, 'uCauchyA');
    this.uCauchyBLoc = gl.getUniformLocation(program, 'uCauchyB');
    this.uIntensityLoc = gl.getUniformLocation(program, 'uIntensity');
    this.uTimeLoc = gl.getUniformLocation(program, 'uTime');
    this.uBlochPhaseLoc = gl.getUniformLocation(program, 'uBlochPhase');
    this.uCurlEnergyLoc = gl.getUniformLocation(program, 'uCurlEnergy');
    this.uWeberGainLoc = gl.getUniformLocation(program, 'uWeberGain');
    this.texWidth = 0;
    this.texHeight = 0;
    this.initialized = true;
    return true;
  }

  private compileShader(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  public renderFrame(
    source: HTMLCanvasElement | HTMLVideoElement,
    cauchyA = 1.458,
    cauchyB = 0.00354,
    intensity = 0.28,
    helixUniforms?: {
      timeSec?: number;
      blochPhase?: number;
      curlEnergy?: number;
      weberGain?: number;
    }
  ): boolean {
    if (!this.initialized || !this.gl || !this.program || !this.texture || !this.vao) {
      return false;
    }
    const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
    const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.height;
    if (srcW <= 0 || srcH <= 0) return false;

    const gl = this.gl;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    if (this.texWidth !== srcW || this.texHeight !== srcH) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      this.texWidth = srcW;
      this.texHeight = srcH;
    } else {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
    }

    if (this.uCauchyALoc) gl.uniform1f(this.uCauchyALoc, cauchyA);
    if (this.uCauchyBLoc) gl.uniform1f(this.uCauchyBLoc, cauchyB);
    if (this.uIntensityLoc) gl.uniform1f(this.uIntensityLoc, intensity);
    if (this.uTimeLoc) gl.uniform1f(this.uTimeLoc, helixUniforms?.timeSec ?? 0);
    if (this.uBlochPhaseLoc) gl.uniform1f(this.uBlochPhaseLoc, helixUniforms?.blochPhase ?? 0);
    if (this.uCurlEnergyLoc) gl.uniform1f(this.uCurlEnergyLoc, helixUniforms?.curlEnergy ?? 0.5);
    if (this.uWeberGainLoc) gl.uniform1f(this.uWeberGainLoc, helixUniforms?.weberGain ?? 1.03);

    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
    return true;
  }

  public dispose(): void {
    if (!this.gl) return;
    if (this.texture) this.gl.deleteTexture(this.texture);
    if (this.vbo) this.gl.deleteBuffer(this.vbo);
    if (this.vao) this.gl.deleteVertexArray(this.vao);
    if (this.program) this.gl.deleteProgram(this.program);
    this.gl = null;
    this.initialized = false;
  }
}

export class CauchyGlassBackdropEngine {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private vbo: WebGLBuffer | null = null;
  private uTimeLoc: WebGLUniformLocation | null = null;
  private uResLoc: WebGLUniformLocation | null = null;
  private uALoc: WebGLUniformLocation | null = null;
  private uBLoc: WebGLUniformLocation | null = null;

  public init(canvas: HTMLCanvasElement): boolean {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'low-power',
    });
    if (!gl) return false;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, BACKDROP_VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, BACKDROP_FRAGMENT_SHADER);
    if (!vs || !fs) return false;

    const program = gl.createProgram();
    if (!program) return false;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'aPosition');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    this.gl = gl;
    this.program = program;
    this.vao = vao;
    this.vbo = vbo;
    this.uTimeLoc = gl.getUniformLocation(program, 'uTime');
    this.uResLoc = gl.getUniformLocation(program, 'uResolution');
    this.uALoc = gl.getUniformLocation(program, 'uCauchyA');
    this.uBLoc = gl.getUniformLocation(program, 'uCauchyB');
    return true;
  }

  public render(timeSec: number, width: number, height: number, cauchyA = 1.458, cauchyB = 0.00354): void {
    const gl = this.gl;
    if (!gl || !this.program || !this.vao) return;
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    if (this.uTimeLoc) gl.uniform1f(this.uTimeLoc, timeSec);
    if (this.uResLoc) gl.uniform2f(this.uResLoc, width, height);
    if (this.uALoc) gl.uniform1f(this.uALoc, cauchyA);
    if (this.uBLoc) gl.uniform1f(this.uBLoc, cauchyB);
    gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    gl.bindVertexArray(null);
  }

  public dispose(): void {
    if (!this.gl) return;
    if (this.vbo) this.gl.deleteBuffer(this.vbo);
    if (this.vao) this.gl.deleteVertexArray(this.vao);
    if (this.program) this.gl.deleteProgram(this.program);
    this.gl = null;
    this.program = null;
  }
}

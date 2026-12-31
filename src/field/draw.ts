import { PER_POINT } from "./module";

const VERTEX = `#version 300 es
layout(location = 0) in vec3 point;
uniform vec2 page;
uniform float ratio;
uniform float shown;
uniform vec4 words;
uniform vec3 faint;
uniform vec3 accent;
uniform vec3 line;
out vec4 color;

void main() {
  vec2 at = point.xy;
  float glow = point.z;
  gl_Position = vec4(at / page * vec2(2.0, -2.0) + vec2(-1.0, 1.0), 0.0, 1.0);
  gl_PointSize = mix(1.6, 2.9, glow * glow) * ratio;

  // Behind the words a point has the palette's line colour and nothing brighter. The text keeps
  // its contrast on that colour, so it does so however many points pass there.
  vec2 away = max(abs(at - words.xy) - words.zw, 0.0);
  float quiet = 1.0 - smoothstep(0.0, 90.0, length(away));
  vec3 lit = mix(faint, accent, smoothstep(0.2, 0.75, glow));
  float alpha = mix(0.6, 1.0, glow) * clamp((shown - float(gl_VertexID)) / 200.0, 0.0, 1.0);
  color = vec4(mix(lit, line, quiet), alpha);
}`;

const FRAGMENT = `#version 300 es
precision mediump float;
in vec4 color;
out vec4 pixel;

void main() {
  float edge = length(gl_PointCoord - 0.5);
  float alpha = color.a * (1.0 - smoothstep(0.28, 0.5, edge));
  pixel = vec4(color.rgb * alpha, alpha);
}`;

type Color = readonly [number, number, number];
interface Colors { faint: Color; accent: Color; line: Color }

const rgb = (hex: number): Color => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];

// "Vein", as in style.css. Faint points lie between its line and its accent.
const DARK: Colors = { faint: rgb(0x7a4049), accent: rgb(0xe83a50), line: rgb(0x321c22) };
const LIGHT: Colors = { faint: rgb(0xc99a98), accent: rgb(0xb3152f), line: rgb(0xdfcbc7) };

export interface Painter {
  resize(width: number, height: number, ratio: number): void;
  /** Where the words are, in CSS pixels. */
  quiet(box: DOMRect): void;
  /** Draws `count` points, of which those from `shown` on have faded out. `light` goes from 0 (dark) to 1. */
  paint(points: Float32Array<ArrayBuffer>, count: number, shown: number, light: number): void;
}

/** Resolves to nothing when this browser cannot draw the field. */
export async function createPainter(canvas: HTMLCanvasElement): Promise<Painter | undefined> {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: false,
    depth: false,
    powerPreference: "low-power",
  });
  if (!gl) return;

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  // The first visit compiles the shaders. Asking for the result too early would block the page.
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const page = uniform("page");
  const ratioAt = uniform("ratio");
  const shownAt = uniform("shown");
  const words = uniform("words");
  const faint = uniform("faint");
  const accent = uniform("accent");
  const line = uniform("line");

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, PER_POINT, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  // Plain "over", never additive: overlapping points cannot get brighter than their own colour.
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let room = 0;
  const blend = (at: WebGLUniformLocation | null, a: Color, b: Color, t: number) =>
    gl.uniform3f(at, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);

  return {
    resize(width, height, ratio) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(page, width, height);
      gl.uniform1f(ratioAt, ratio);
    },
    quiet(box) {
      const edge = 14;
      gl.uniform4f(words, box.x + box.width / 2, box.y + box.height / 2, box.width / 2 + edge, box.height / 2 + edge);
    },
    paint(points, count, shown, light) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (points.byteLength !== room) {
        room = points.byteLength;
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
      } else {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, points);
      }
      gl.uniform1f(shownAt, shown);
      blend(faint, DARK.faint, LIGHT.faint, light);
      blend(accent, DARK.accent, LIGHT.accent, light);
      blend(line, DARK.line, LIGHT.line, light);
      gl.drawArrays(gl.POINTS, 0, Math.min(Math.ceil(shown), count));
    },
  };
}

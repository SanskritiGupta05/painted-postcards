// Painted Postcards, part 2: laying the planned strokes on paper with WebGL2.
// Brush marks and paper shading are adapted from Painted World (MIT, Painted World contributors).
(function () {
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 873306470); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y = 0, z = 0) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = [x - i, y - j, z - k].map((t) => t * t * (3 - 2 * t)); let s = 0; for (let c = 0; c < 8; c++) { const a = c & 1, b = (c >> 1) & 1, d = c >> 2; s += h3(i + a, j + b, k + d) * (a ? f[0] : 1 - f[0]) * (b ? f[1] : 1 - f[1]) * (d ? f[2] : 1 - f[2]); } return s * 2 - 1; };
  // eight brush marks: 0 broad 1 flat 2 worn 3 round 4 dab 5 blade 6 leaf 7 dry. R = paint, G = ridge height
  function brushes() {
    const W = 64, H = 256, L = 8, d = new Uint8Array(W * H * L * 2);
    for (let l = 0; l < L; l++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = (x + 0.5) / W * 2 - 1, v = (y + 0.5) / H, a = Math.abs(u), S = l * 31.7, hair = noise(u * 22 + S, v * 1.6, S) * 0.6 + noise(u * 47 + S, v * 2.6, S + 9) * 0.4, lump = noise(u * 5 + S, v * 3, S + 4); let m, h;
      if (l < 3 || l === 7) {
        const s = 0.03 + 0.07 * (0.5 + 0.5 * noise(u * 7, S)) + 0.02 * (0.5 + 0.5 * hair) + 0.05 * u * u, e = 0.97 - (l === 7 ? 0.4 : [0.12, 0.07, 0.24][l]) * (0.5 + 0.5 * noise(u * 9, S + 5)) - 0.09 * (0.5 + 0.5 * noise(u * 26, S + 8)) - 0.05 * u * u, wob = 0.93 + 0.06 * noise(v * 4, S + (u > 0 ? 3 : 7));
        m = clamp(Math.min((v - s) / 0.05, (e - v) / 0.1, (wob - a) / 0.12)); m *= 1 - (l === 7 ? 0.75 : [0.34, 0.2, 0.5][l]) * smooth(0, 0.75, hair * 0.75 + (v - 0.45) * 0.9 + lump * 0.25); h = 0.5 + 0.38 * hair + 0.2 * smooth(0.62, 0.86, a) - 0.12 * v;
      } else if (l < 5) {
        const R = l === 3 ? 0.86 : 0.8, vv = v * 2 - 1, g = Math.atan2(vv, u), rr = Math.hypot(u, vv) / (R + 0.12 * noise(Math.cos(g) * 1.8 + S, Math.sin(g) * 1.8)); m = clamp((1 - rr) / 0.2) * (1 - 0.25 * smooth(0.1, 0.8, hair)); h = 0.5 + 0.3 * hair + 0.2 * smooth(0.5, 0.85, rr);
      } else if (l === 5) { const w = 0.82 * Math.pow(1 - v, 0.62) * smooth(-0.05, 0.12, v) + 0.03; m = clamp((w - a) / 0.16) * clamp((1 - v) / 0.02); h = 0.5 + 0.25 * hair + 0.2 * (1 - a);
      } else { const w = 0.9 * Math.pow(Math.sin(Math.PI * Math.pow(clamp(v), 0.8)), 0.85); m = clamp((w - a) / 0.16) * (1 - 0.12 * smooth(0.2, 0.9, hair)); h = 0.55 + 0.2 * hair - 0.25 * Math.exp(-a * a * 160) + 0.12 * a; }
      const k = (l * H * W + y * W + x) * 2; d[k] = clamp(m) * 255; d[k + 1] = clamp(h) * 255;
    }
    return { W, H, L, d };
  }
  const HEAD = '#version 300 es\nprecision highp float;precision highp sampler2DArray;\n';
  const VS_FULL = HEAD + 'out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
  // uFit: photo units -> card pixels (scale, offset x, offset y)
  const FS_UNDER = HEAD + `in vec2 uv;layout(location=0) out vec4 c;layout(location=1) out vec4 h;uniform sampler2D uTex;uniform vec3 uFit;uniform vec2 uCard,uSize;
void main(){vec2 p=(vec2(uv.x,1.-uv.y)*uCard-uFit.yz)/uFit.x/uSize;if(p.x<0.||p.y<0.||p.x>1.||p.y>1.)discard;vec4 t=texture(uTex,p);if(t.a<.6)discard;c=vec4(t.rgb,1.);h=vec4(.2,1.,0.,1.);}`;
  const VS_STROKE = HEAD + `layout(location=0) in vec4 aE;layout(location=1) in vec4 aM;layout(location=2) in vec4 aC;uniform vec3 uFit;uniform vec2 uCard;uniform float uWide;flat out vec3 vC;flat out vec2 vK;out vec2 vUV;
void main(){float t=float(gl_VertexID>>1)/8.,s=float(gl_VertexID&1)*2.-1.,i=1.-t;vec2 q=aE.xy*i*i+aM.xy*2.*t*i+aE.zw*t*t,d=normalize((aM.xy-aE.xy)*i+(aE.zw-aM.xy)*t+vec2(1e-5,0));
 d=normalize(aE.zw-aE.xy+vec2(1e-5,0))*.25+d;d=normalize(d);vec2 e=aE.zw-aE.xy;q+=e*(t-.5)*.09;q+=vec2(-d.y,d.x)*s*aM.z*uWide*.5;vec2 n=(q*uFit.x+uFit.yz)/uCard;gl_Position=vec4(n.x*2.-1.,1.-n.y*2.,0.,1.);vUV=vec2(s*.5+.5,t);vC=aC.rgb;vK=vec2(aC.w,aM.w);}`;
  const FS_STROKE = HEAD + `uniform sampler2DArray uBrush;flat in vec3 vC;flat in vec2 vK;in vec2 vUV;layout(location=0) out vec4 c;layout(location=1) out vec4 h;
void main(){vec2 uv=vUV;if(fract(vK.y*37.)>.5)uv.x=1.-uv.x;if(fract(vK.y*71.)>.5)uv.y=1.-uv.y;vec2 m=texture(uBrush,vec3(uv,vK.x)).rg;if(m.r<.42)discard;c=vec4(vC,1.);h=vec4(clamp(m.g*.62+fract(vK.y*13.)*.38,0.,1.),1.,0.,1.);}`;
  const FS_PAPER = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D uC,uH;uniform vec2 uRes;uniform float uSS,uRelief,uUnit;uniform vec3 uPaper;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*17.13);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 px=uv*uRes;ivec2 b=ivec2(floor(px)*uSS);int n=int(uSS+.5),k=max(1,int(uSS*uUnit*.5+.5));vec2 g=px/uUnit;
 float grain=(vn(g*.55)-.5)*.5+(vn(g*1.4+40.)-.5)*.5+(vn(g*vec2(.09,.5)+9.)-.5)*.35;vec3 paper=uPaper*(1.+grain*.024),s=vec3(0);
 for(int y=0;y<n;y++)for(int x=0;x<n;x++){ivec2 q=b+ivec2(x,y);vec4 c=texelFetch(uC,q,0);float a=texelFetch(uH,q+ivec2(-k,k),0).r,d=texelFetch(uH,q+ivec2(k,-k),0).r,r=clamp(a-d,-.6,.6)*uRelief;s+=mix(paper,c.rgb*(1.+r+grain*.03),c.a);}
 o=vec4(clamp(s/float(n*n),0.,1.),1.);}`;

  class PostcardRenderer {
    constructor(canvas) {
      this.cv = canvas; const gl = (this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true })); if (!gl) throw new Error('This browser has no WebGL2, which the painting needs.');
      this.pU = this.prog(VS_FULL, FS_UNDER); this.pS = this.prog(VS_STROKE, FS_STROKE); this.pP = this.prog(VS_FULL, FS_PAPER); this.vE = gl.createVertexArray();
      const b = brushes(), t = (this.brush = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8, b.W, b.H, b.L, 0, gl.RG, gl.UNSIGNED_BYTE, b.d); gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      const p = (k, v) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); p(gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); p(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); p(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return new Proxy({ p }, { get: (o, k) => (k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k))) }); }
    tex(w, h, int, fmt, filt, data = null) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, gl.UNSIGNED_BYTE, data); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filt], [gl.TEXTURE_MAG_FILTER, filt], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
    load(plan) {
      const gl = this.gl; if (this.under) { gl.deleteTexture(this.under); gl.deleteBuffer(this.buf); gl.deleteVertexArray(this.vS); }
      this.plan = plan; this.under = this.tex(plan.W, plan.H, gl.RGBA8, gl.RGBA, gl.LINEAR, new Uint8Array(plan.under.buffer)); this.vS = gl.createVertexArray(); gl.bindVertexArray(this.vS); this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, plan.strokes, gl.STATIC_DRAW);
      for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(i, 1); } gl.bindVertexArray(null);
    }
    // card pixels. bleed = extra pixels on every side. Islands are centred on the card, full pictures fill it
    fit(w, h, bleed, edge) {
      const P = this.plan, cw = w - bleed * 2, ch = h - bleed * 2; if (edge === 'full') { const s = Math.max(w / P.W, h / P.H); return [s, (w - P.W * s) / 2, (h - P.H * s) / 2]; }
      const m = 0.065 * Math.min(cw, ch), [x0, y0, x1, y1] = P.box, base = cw / P.W, s = edge === 'torn' ? base : Math.min((cw - m * 2) / (x1 - x0), (ch - m * 2) / (y1 - y0), base * 1.3); return [s, w / 2 - (x0 + x1) / 2 * s, h / 2 - (y0 + y1) / 2 * s];
    }
    draw(w, h, { ss = 2, share = 1, bleed = 0, edge = 'island', paper = [0.945, 0.918, 0.859], under = true, long = 0, blank = false, wide = 1 } = {}) {
      const gl = this.gl, W = w * ss, H = h * ss; if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
      if (this.tw !== W || this.th !== H) { if (this.fb) { gl.deleteFramebuffer(this.fb); gl.deleteTexture(this.tC); gl.deleteTexture(this.tH); } this.tw = W; this.th = H; this.tC = this.tex(W, H, gl.RGBA8, gl.RGBA, gl.NEAREST); this.tH = this.tex(W, H, gl.RG8, gl.RG, gl.NEAREST); this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tC, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.tH, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); }
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      if (this.plan && !blank) {
        const f = this.fit(w, h, bleed, edge); this.lastFit = f; gl.activeTexture(gl.TEXTURE0);
        if (under && share > 0.12) { gl.useProgram(this.pU.p); gl.bindVertexArray(this.vE); gl.bindTexture(gl.TEXTURE_2D, this.under); gl.uniform1i(this.pU.uTex, 0); gl.uniform3fv(this.pU.uFit, f); gl.uniform2f(this.pU.uCard, w, h); gl.uniform2f(this.pU.uSize, this.plan.W, this.plan.H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
        gl.useProgram(this.pS.p); gl.bindVertexArray(this.vS); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.brush); gl.uniform1i(this.pS.uBrush, 0); gl.uniform3fv(this.pS.uFit, f); gl.uniform2f(this.pS.uCard, w, h); gl.uniform1f(this.pS.uWide, wide); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 18, Math.floor(this.plan.count * share));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.useProgram(this.pP.p); gl.bindVertexArray(this.vE); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tC); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tH); gl.uniform1i(this.pP.uC, 0); gl.uniform1i(this.pP.uH, 1);
      gl.uniform2f(this.pP.uRes, w, h); gl.uniform1f(this.pP.uSS, ss); gl.uniform1f(this.pP.uRelief, 0.2); gl.uniform1f(this.pP.uUnit, (long || Math.max(w, h)) / 1300); gl.uniform3fv(this.pP.uPaper, paper); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
      const e = gl.getError(); if (e) throw new Error('WebGL error ' + e);
    }
  }
  window.PostcardRenderer = PostcardRenderer;
})();

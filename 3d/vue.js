/* Georama : maquette en 3D pour le client. Le fichier est chiffré ; la clé est dans le lien, après le « # ».
   Fabriqué par Georama Production (georama_prod/partage3d.py) : changer les deux ensemble. */
(function () {
  "use strict";
  const $ = i => document.getElementById(i);
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const FICHIERS = LOCAL ? "/3d/essai/" : "https://raw.githubusercontent.com/georama-ca/georama-outil/maquettes-3d/m/";
  const mobile = matchMedia("(pointer: coarse)").matches;

  class Souci extends Error {}
  function arreter(texte) {
    $("message").textContent = texte; $("barre").hidden = true; $("attente").hidden = false; $("outils").hidden = true; $("aide").hidden = true;
  }

  // ------------------------------------------------------------ recevoir, déchiffrer, décomprimer
  async function telecharger(url) {
    let r;
    try { r = await fetch(url, { cache: "no-cache", credentials: "omit" }); }
    catch (e) { throw new Souci("La connexion a échoué. Vérifiez votre réseau, puis rechargez la page."); }
    if (r.status === 404) throw new Souci("Cette maquette n’est plus en ligne. Écrivez-nous à info@georama.ca pour recevoir un nouveau lien.");
    if (!r.ok) throw new Souci("La maquette ne répond pas pour le moment. Réessayez dans quelques minutes.");
    const total = Number(r.headers.get("content-length")) || 0;
    if (!r.body || !total) return new Uint8Array(await r.arrayBuffer());
    const lec = r.body.getReader(), morceaux = []; let n = 0;
    for (;;) {
      const { done, value } = await lec.read(); if (done) break;
      morceaux.push(value); n += value.length; $("avance").style.width = Math.min(100, 100 * n / total) + "%";
    }
    const tout = new Uint8Array(n); let k = 0;
    for (const m of morceaux) { tout.set(m, k); k += m.length; }
    return tout;
  }
  async function ouvrir(code, cle64) {
    const o = await telecharger(FICHIERS + code + ".bin");
    let clair;
    try {
      const brut = Uint8Array.from(atob(cle64.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
      const cle = await crypto.subtle.importKey("raw", brut, "AES-GCM", false, ["decrypt"]);
      clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: o.subarray(0, 12) }, cle, o.subarray(12));
    } catch (e) { throw new Souci("Le lien semble incomplet. Copiez-le au complet depuis le courriel, ou écrivez-nous à info@georama.ca."); }
    if (!window.DecompressionStream) throw new Souci("Votre navigateur est trop ancien pour la 3D. Mettez-le à jour ou essayez avec un autre appareil.");
    return new Uint8Array(await new Response(new Blob([clair]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  }

  // ------------------------------------------------------------ lire le fichier
  function lire(u8) {
    const n = new DataView(u8.buffer).getUint32(6, true);
    const d = JSON.parse(new TextDecoder().decode(u8.subarray(10, 10 + n)));
    let k = 10 + n;
    const u16 = m => { const a = new Uint16Array(m); for (let i = 0; i < m; i++) a[i] = u8[k + i] | u8[k + m + i] << 8; k += 2 * m; return a; };
    const u32 = m => { const a = new Uint32Array(m); for (let i = 0; i < m; i++) a[i] = (u8[k + i] | u8[k + m + i] << 8 | u8[k + 2 * m + i] << 16 | u8[k + 3 * m + i] << 24) >>> 0; k += 4 * m; return a; };
    const oct = m => { const a = u8.subarray(k, k + m); k += m; return a; };
    const t = d.terrain, z = u16(t.nx * t.ny);
    for (let j = 0; j < t.ny; j++) for (let i = 1, p = j * t.nx + 1; i < t.nx; i++, p++) z[p] += z[p - 1];
    t.z = z; t.c = oct(t.nx * t.ny);
    if (d.arbres) { const a = d.arbres; d.ar = { x: u16(a), y: u16(a), z: u16(a), r: u16(a), h: u16(a), c: oct(a), p: oct(a) }; }
    for (const m of d.maillages) {
      const v = u16(m.nv * 3); m.v = new Uint16Array(m.nv * 4);
      for (let a = 0; a < 3; a++) for (let i = 0, s = 0; i < m.nv; i++) { s = s + v[a * m.nv + i] & 65535; m.v[i * 4 + a] = s; }
      const f = u32(m.nf * 3); let s = 0;
      for (let i = 0; i < f.length; i++) { s += f[i] >>> 1 ^ -(f[i] & 1); f[i] = s; }
      m.f = f;
    }
    return d;
  }

  // ------------------------------------------------------------ dessin (WebGL 2)
  const LUM = `vec3 eclairer(vec3 n, vec3 c) { float d = max(dot(n, normalize(vec3(-0.45, 0.55, 0.85))), 0.0);
    return c * (0.62 + 0.5 * d) * (0.9 + 0.1 * n.z); }`;
  const TETE = "#version 300 es\nprecision highp float; precision highp int;\n";
  const PROG = {
    terrain: [TETE + `layout(location=0) in float aZ; layout(location=1) in vec3 aN; layout(location=2) in vec3 aC;
      uniform mat4 uM; uniform int uNx; uniform vec2 uPas; uniform vec2 uDemi; out vec3 vN; out vec3 vC;
      void main() { int i = gl_VertexID % uNx, j = gl_VertexID / uNx; vN = aN; vC = aC;
        gl_Position = uM * vec4(min(vec2(i, j) * uPas - uDemi, uDemi), aZ * 0.01, 1.0); }`,
    TETE + LUM + `in vec3 vN; in vec3 vC; out vec4 o; void main() { o = vec4(eclairer(normalize(vN), vC), 1.0); }`],
    objet: [TETE + `layout(location=0) in vec3 aP; uniform mat4 uM; uniform vec3 uO; uniform vec3 uE; out vec3 vP;
      void main() { vP = uO + aP * uE; gl_Position = uM * vec4(vP, 1.0); }`,
    TETE + LUM + `in vec3 vP; uniform vec3 uC; out vec4 o;
      void main() { o = vec4(eclairer(normalize(cross(dFdx(vP), dFdy(vP))), uC), 1.0); }`],
    arbre: [TETE + `layout(location=0) in vec4 aF; layout(location=1) in vec3 aP; layout(location=2) in vec2 aT; layout(location=3) in vec4 aC;
      uniform mat4 uM; uniform vec2 uDemi; uniform float uEa; uniform float uHiver; out vec3 vN; out vec3 vC;
      void main() { float r = mix(aF.z, aF.w, step(0.5, aC.w)); vec3 b = aP * uEa - vec3(uDemi, 0.0);
        vN = vec3(aF.xy * 0.8, r > 0.0 ? 0.6 : 1.0); vC = aC.rgb;
        float h = floor(float(gl_VertexID) / 6.0), t = aC.w > 0.5 ? h * 0.35 : (h > 1.5 ? 0.75 : h * 0.35); if (h > 2.5) t = 1.0;
        if (uHiver > 0.5) vC = aC.w > 0.5 ? mix(aC.rgb, vec3(0.93, 0.95, 0.97), h > 1.5 ? 0.75 : 0.12) : vec3(0.60, 0.56, 0.52);
        gl_Position = uM * vec4(b + vec3(aF.xy * r * aT.x * uEa, t * aT.y * uEa), 1.0); }`,
    TETE + LUM + `in vec3 vN; in vec3 vC; out vec4 o; void main() { o = vec4(eclairer(normalize(vN), vC), 1.0); }`]
  };

  function Vue(cv, d) {
    const gl = cv.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Souci("Votre navigateur n’affiche pas la 3D. Essayez avec un autre navigateur ou un autre appareil.");
    this.gl = gl; this.cv = cv; this.d = d; this.demi = [d.W / 2, d.H / 2];
    this.P = {};
    for (const nom in PROG) {
      const p = gl.createProgram();
      PROG[nom].forEach((src, i) => { const s = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(nom, gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(nom, gl.getProgramInfoLog(p)); throw new Souci("La 3D n’a pas pu démarrer sur cet appareil."); }
      this.P[nom] = { p, u: n => gl.getUniformLocation(p, n) };
    }
    this.zmax = 1;
    this._terrain(); this._objets(); this._arbres();
  }
  Vue.prototype._tampon = function (data, cible) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(cible || gl.ARRAY_BUFFER, b); gl.bufferData(cible || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  Vue.prototype._terrain = function () {
    const gl = this.gl, d = this.d, t = d.terrain, { nx, ny, z, c } = t, n = nx * ny;
    // 12 octets par point : hauteur (2 + 2 vides), direction (4), couleur (4)
    const buf = new ArrayBuffer(n * 12), H = new Uint16Array(buf), N = new Int8Array(buf), C = new Uint8Array(buf);
    let zm = 0;
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      const zx = (z[k + (i < nx - 1 ? 1 : 0)] - z[k - (i ? 1 : 0)]) / (200 * t.px), zy = (z[k + (j < ny - 1 ? nx : 0)] - z[k - (j ? nx : 0)]) / (200 * t.py);
      const l = 127 / Math.hypot(zx, zy, 1), p = (this.teintes || d.palette)[c[k]] || [205, 205, 205];
      H[k * 6] = z[k]; if (z[k] > zm) zm = z[k];
      N[k * 12 + 4] = -zx * l; N[k * 12 + 5] = -zy * l; N[k * 12 + 6] = l;
      C[k * 12 + 8] = p[0]; C[k * 12 + 9] = p[1]; C[k * 12 + 10] = p[2];
    }
    this.zmax = zm / 100;
    let vide = false; for (let k = 0; k < n; k++) if (c[k] === 255) { vide = true; break; }
    const plein = (i, j) => { if (i < 0 || j < 0 || i >= nx - 1 || j >= ny - 1) return false; if (!vide) return true; const a = j * nx + i; return c[a] !== 255 && c[a + 1] !== 255 && c[a + nx] !== 255 && c[a + nx + 1] !== 255; };
    const F = new Uint32Array((nx - 1) * (ny - 1) * 6); let q = 0;
    const murs = [], X = i => Math.min(i * t.px, d.W) - d.W / 2, Y = j => Math.min(j * t.py, d.H) - d.H / 2;
    const mur = (i, j, i2, j2) => { const z1 = z[j * nx + i] / 100, z2 = z[j2 * nx + i2] / 100, x1 = X(i), y1 = Y(j), x2 = X(i2), y2 = Y(j2);
      murs.push(x1, y1, z1, x1, y1, 0, x2, y2, 0, x1, y1, z1, x2, y2, 0, x2, y2, z2); };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      if (!plein(i, j)) continue;
      const a = j * nx + i;
      F[q++] = a; F[q++] = a + 1; F[q++] = a + nx + 1; F[q++] = a; F[q++] = a + nx + 1; F[q++] = a + nx;
      if (!plein(i, j - 1)) mur(i, j, i + 1, j);
      if (!plein(i + 1, j)) mur(i + 1, j, i + 1, j + 1);
      if (!plein(i, j + 1)) mur(i + 1, j + 1, i, j + 1);
      if (!plein(i - 1, j)) mur(i, j + 1, i, j);
    }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); this._tampon(buf);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 1, gl.UNSIGNED_SHORT, false, 12, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 4);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 12, 8);
    this._tampon(F.subarray(0, q), gl.ELEMENT_ARRAY_BUFFER);
    this.ter = { va, n: q };
    const vm = gl.createVertexArray(); gl.bindVertexArray(vm); this._tampon(new Float32Array(murs));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    this.mur = { va: vm, n: murs.length / 3, c: (d.palette[d.socle] || [40, 40, 40]).map(v => v / 255) };
    gl.bindVertexArray(null);
  };
  Vue.prototype._objets = function () {
    const gl = this.gl;
    this.obj = this.d.maillages.map(m => {
      const va = gl.createVertexArray(); gl.bindVertexArray(va); this._tampon(m.v);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, false, 8, 0);
      this._tampon(m.f, gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
      this.zmax = Math.max(this.zmax, m.o[2] + 65535 * m.e[2]);
      const r = { va, n: m.f.length, o: m.o, e: m.e, c: m.rgb.map(v => v / 255) }; m.v = m.f = null; return r;
    });
  };
  Vue.prototype._arbres = function () {
    const a = this.d.ar; if (!a) return;
    const gl = this.gl, n = Math.min(this.d.arbres, mobile ? 45000 : 120000), S = 6;
    // une forme de 19 points (3 anneaux et la cime) ; rayon pour feuillu (z) et conifère (w)
    const f = [], I = [], pr = [[0.8, 1], [1, 0.62], [0.7, 0.28]];
    for (let r = 0; r < 3; r++) for (let q = 0; q < S; q++) f.push(Math.cos(q * Math.PI / 3), Math.sin(q * Math.PI / 3), pr[r][0], pr[r][1]);
    f.push(0, 0, 0, 0);
    for (let r = 0; r < 2; r++) for (let q = 0; q < S; q++) { const u = r * S + q, v = r * S + (q + 1) % S; I.push(u, v, v + S, u, v + S, u + S); }
    for (let q = 0; q < S; q++) I.push(12 + q, 12 + (q + 1) % S, 18);
    const buf = new ArrayBuffer(n * 16), U = new Uint16Array(buf), C = new Uint8Array(buf);
    for (let k = 0; k < n; k++) {
      const p = this.d.palette[a.c[k]] || [30, 80, 50];
      U[k * 8] = a.x[k]; U[k * 8 + 1] = a.y[k]; U[k * 8 + 2] = a.z[k]; U[k * 8 + 4] = a.r[k]; U[k * 8 + 5] = a.h[k];
      C[k * 16 + 12] = p[0]; C[k * 16 + 13] = p[1]; C[k * 16 + 14] = p[2]; C[k * 16 + 15] = a.p[k] ? 255 : 0;
    }
    const va = gl.createVertexArray(); gl.bindVertexArray(va); this._tampon(new Float32Array(f));
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    this._tampon(buf);
    [[1, 3, gl.UNSIGNED_SHORT, false, 0], [2, 2, gl.UNSIGNED_SHORT, false, 8], [3, 4, gl.UNSIGNED_BYTE, true, 12]].forEach(([l, t, ty, nor, o]) => {
      gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, ty, nor, 16, o); gl.vertexAttribDivisor(l, 1); });
    this._tampon(new Uint16Array(I), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null);
    this.arb = { va, n: I.length, combien: n };
    this.d.ar = null;
  };

  // ------------------------------------------------------------ caméra
  const FOV = 0.62;
  Vue.prototype.repere = function (c) {
    const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
    return { z: [cp * sy, -cp * cy, sp], x: [cy, sy, 0], y: [-sp * sy, sp * cy, cp] };       // vers l'œil, droite, haut
  };
  Vue.prototype.ajuster = function (yaw, pitch) {                // recule juste assez pour voir toute la maquette
    const b = this.repere({ yaw, pitch }), t = Math.tan(FOV / 2), asp = this.cv.clientWidth / Math.max(1, this.cv.clientHeight);
    const cible = [0, 0, this.zmax * 0.4], [a, h] = this.demi; let dist = 10;
    for (const x of [-a, a]) for (const y of [-h, h]) for (const z of [0, this.zmax]) {
      const v = [x, y, z - cible[2]], p = q => v[0] * q[0] + v[1] * q[1] + v[2] * q[2];
      dist = Math.max(dist, p(b.z) + Math.abs(p(b.x)) / (t * asp), p(b.z) + Math.abs(p(b.y)) / t);
    }
    return { yaw, pitch, dist: dist * 1.05, cible };
  };
  Vue.prototype.dessiner = function (c) {
    const gl = this.gl, cv = this.cv, r = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(cv.clientWidth * r)), h = Math.max(1, Math.round(cv.clientHeight * r));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0.953, 0.953, 0.937, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const b = this.repere(c), e = [0, 1, 2].map(i => c.cible[i] + c.dist * b.z[i]), dot = q => -(q[0] * e[0] + q[1] * e[1] + q[2] * e[2]);
    const f = 1 / Math.tan(FOV / 2), g = f * h / w, taille = Math.hypot(this.d.W, this.d.H, this.zmax);
    const n = Math.max(1, c.dist * 0.03), l = c.dist + taille * 1.5, A = (l + n) / (n - l), B = 2 * l * n / (n - l);
    const M = new Float32Array([0, 1, 2].flatMap(i => [g * b.x[i], f * b.y[i], A * b.z[i], -b.z[i]]).concat([g * dot(b.x), f * dot(b.y), A * dot(b.z) + B, -dot(b.z)]));
    const t = this.d.terrain; let P = this.P.terrain;
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u("uM"), false, M); gl.uniform1i(P.u("uNx"), t.nx); gl.uniform2f(P.u("uPas"), t.px, t.py); gl.uniform2fv(P.u("uDemi"), this.demi);
    gl.bindVertexArray(this.ter.va); gl.drawElements(gl.TRIANGLES, this.ter.n, gl.UNSIGNED_INT, 0);
    P = this.P.objet; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u("uM"), false, M);
    const uO = P.u("uO"), uE = P.u("uE"), uC = P.u("uC");
    gl.uniform3f(uO, 0, 0, 0); gl.uniform3f(uE, 1, 1, 1); gl.uniform3fv(uC, this.mur.c); gl.bindVertexArray(this.mur.va); gl.drawArrays(gl.TRIANGLES, 0, this.mur.n);
    for (const o of this.obj) { gl.uniform3fv(uO, o.o); gl.uniform3fv(uE, o.e); gl.uniform3fv(uC, o.c); gl.bindVertexArray(o.va); gl.drawElements(gl.TRIANGLES, o.n, gl.UNSIGNED_INT, 0); }
    if (this.arb) { P = this.P.arbre; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u("uM"), false, M); gl.uniform2fv(P.u("uDemi"), this.demi); gl.uniform1f(P.u("uEa"), this.d.ea); gl.uniform1f(P.u("uHiver"), this.hiver ? 1 : 0); gl.bindVertexArray(this.arb.va); gl.drawElementsInstanced(gl.TRIANGLES, this.arb.n, gl.UNSIGNED_SHORT, 0, this.arb.combien); }
    gl.bindVertexArray(null);
    if (this.apres) this.apres(c);
  };
  Vue.prototype.sol = function (x, y) {
    const t = this.d.terrain, i = Math.round((x + this.demi[0]) / t.px), j = Math.round((y + this.demi[1]) / t.py);
    return i < 0 || j < 0 || i >= t.nx || j >= t.ny || t.c[j * t.nx + i] === 255 ? null : t.z[j * t.nx + i] / 100;
  };
  Vue.prototype.sous = function (c, px, py) {                    // point de la maquette sous le doigt ou le curseur
    const w = this.cv.clientWidth, h = this.cv.clientHeight, t = Math.tan(FOV / 2), b = this.repere(c), u = (2 * px / w - 1) * t * w / h, v = (1 - 2 * py / h) * t;
    const e = [0, 1, 2].map(i => c.cible[i] + c.dist * b.z[i]), r = [0, 1, 2].map(i => u * b.x[i] + v * b.y[i] - b.z[i]);
    const pas = Math.max(0.4, c.dist / 1200), fin = c.dist + 2 * Math.hypot(this.d.W, this.d.H);
    for (let s = Math.max(0, (e[2] - this.zmax) / Math.max(1e-6, -r[2])); s < fin; s += pas) {
      const p = [0, 1, 2].map(i => e[i] + r[i] * s); if (p[2] < 0) return null;
      const z = this.sol(p[0], p[1]); if (z !== null && p[2] <= z) return [p[0], p[1], z];
    }
    return null;
  };

  // ------------------------------------------------------------ gestes
  function brancher(vue, sens) {
    const cv = vue.cv, doux = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const yaw0 = sens * Math.PI / 180, ISO = [yaw0 - 0.35, 0.8];
    let c = vue.ajuster(...ISO), attend = false, anim = 0, libre = true;
    const borne = (v, a, b) => Math.max(a, Math.min(b, v)), max = () => vue.ajuster(0, 0.8).dist * 2.2;
    const peindre = () => { if (!attend) { attend = true; requestAnimationFrame(() => { attend = false; vue.dessiner(c); }); } };
    const tenir = () => { c.pitch = borne(c.pitch, 0.1, Math.PI / 2); c.dist = borne(c.dist, 30, max()); c.cible[0] = borne(c.cible[0], -vue.demi[0], vue.demi[0]); c.cible[1] = borne(c.cible[1], -vue.demi[1], vue.demi[1]); };
    const toucher = () => { cancelAnimationFrame(anim); libre = false; $("aide").classList.add("parti"); };
    function aller(v) {
      cancelAnimationFrame(anim);
      const a = { yaw: c.yaw, pitch: c.pitch, dist: c.dist, cible: c.cible.slice() }, t0 = performance.now(), tour = Math.atan2(Math.sin(v.yaw - a.yaw), Math.cos(v.yaw - a.yaw));
      const pas = t => {
        const k = doux ? borne((t - t0) / 550, 0, 1) : 1, s = k * k * (3 - 2 * k);
        c = { yaw: a.yaw + tour * s, pitch: a.pitch + (v.pitch - a.pitch) * s, dist: Math.exp(Math.log(a.dist) + (Math.log(v.dist) - Math.log(a.dist)) * s), cible: a.cible.map((q, i) => q + (v.cible[i] - q) * s) };
        peindre(); if (k < 1) anim = requestAnimationFrame(pas);
      };
      pas(performance.now());
    }
    const glisser = (dx, dy) => { const b = vue.repere(c), k = 2 * Math.tan(FOV / 2) * c.dist / cv.clientHeight, s = Math.max(0.35, Math.sin(c.pitch)), l = Math.hypot(b.y[0], b.y[1]) || 1;
      for (let i = 0; i < 2; i++) c.cible[i] += (-dx * b.x[i] + dy / s * b.y[i] / l) * k; };
    const zoomer = (f, px, py) => {
      const d0 = c.dist, p = f < 1 && px !== undefined ? vue.sous(c, px, py) : null;
      c.dist = borne(d0 * f, 30, max());
      if (p) { const k = 1 - c.dist / d0; for (let i = 0; i < 3; i++) c.cible[i] += (p[i] - c.cible[i]) * k; }
    };
    const doigts = new Map(), pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let deux = null, tap = null, dernier = null;
    const paire = () => { const [a, b] = [...doigts.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]), a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; };
    const viser = (x, y) => { const p = vue.sous(c, x, y); if (p) aller({ yaw: c.yaw, pitch: c.pitch, dist: borne(c.dist * 0.45, 30, max()), cible: p }); };
    cv.addEventListener("contextmenu", e => e.preventDefault());
    cv.addEventListener("pointerdown", e => {
      cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, pos(e)); toucher(); cv.classList.add("prise");
      tap = doigts.size === 1 ? { p: pos(e), t: performance.now() } : null; deux = doigts.size === 2 ? paire() : null;
    });
    cv.addEventListener("pointermove", e => {
      const a = doigts.get(e.pointerId); if (!a) return;
      const b = pos(e); doigts.set(e.pointerId, b);
      if (tap && Math.hypot(b[0] - tap.p[0], b[1] - tap.p[1]) > 8) tap = null;
      if (doigts.size === 2 && deux) {
        const p = paire(); if (p.d > 10 && deux.d > 10) zoomer(deux.d / p.d, p.x, p.y);
        let r = p.a - deux.a; r = Math.atan2(Math.sin(r), Math.cos(r)); c.yaw += r;
        glisser(p.x - deux.x, p.y - deux.y); deux = p;
      } else if (doigts.size === 1) {
        if (e.pointerType === "mouse" && (e.buttons & 6 || e.shiftKey)) glisser(b[0] - a[0], b[1] - a[1]);
        else { c.yaw -= (b[0] - a[0]) * 0.007; c.pitch += (b[1] - a[1]) * 0.007; }
      }
      tenir(); peindre();
    });
    const lever = e => {
      if (!doigts.delete(e.pointerId)) return;
      deux = null; if (!doigts.size) cv.classList.remove("prise");
      if (tap && e.type === "pointerup" && performance.now() - tap.t < 350) {
        if (dernier && performance.now() - dernier.t < 350 && Math.hypot(tap.p[0] - dernier.p[0], tap.p[1] - dernier.p[1]) < 30) { viser(...tap.p); dernier = null; }
        else { dernier = { p: tap.p, t: performance.now() }; if (vue.touche) vue.touche(); }
      }
      tap = null;
    };
    cv.addEventListener("pointerup", lever); cv.addEventListener("pointercancel", lever);
    cv.addEventListener("wheel", e => { e.preventDefault(); toucher(); zoomer(Math.exp(borne(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) * 0.0012), ...pos(e)); tenir(); peindre(); }, { passive: false });
    cv.addEventListener("keydown", e => {
      const k = e.key, t = { ArrowLeft: [0.08, 0], ArrowRight: [-0.08, 0], ArrowUp: [0, 0.06], ArrowDown: [0, -0.06] }[k];
      if (e.ctrlKey || e.metaKey) return;
      if (t && e.shiftKey) glisser(t[0] * 400, t[1] * 500); else if (t) { c.yaw += t[0]; c.pitch += t[1]; }
      else if (k === "+" || k === "=") zoomer(0.85); else if (k === "-") zoomer(1.18); else return;
      e.preventDefault(); toucher(); tenir(); peindre();
    });
    const dist = f => aller({ yaw: c.yaw, pitch: c.pitch, cible: c.cible.slice(), dist: borne(c.dist * f, 30, max()) });
    $("ensemble").onclick = () => { aller(vue.ajuster(...ISO)); libre = true; };
    $("dessus").onclick = () => { aller(vue.ajuster(yaw0, Math.PI / 2)); libre = false; };
    $("plus").onclick = () => { toucher(); dist(0.65); }; $("moins").onclick = () => { toucher(); dist(1.5); };
    const pl = $("plein");
    if (document.fullscreenEnabled) { pl.hidden = false; pl.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.querySelector("main").requestFullscreen();
      document.addEventListener("fullscreenchange", () => { pl.textContent = document.fullscreenElement ? "Quitter le plein écran" : "Plein écran"; }); }
    new ResizeObserver(() => { if (libre) c = vue.ajuster(...ISO); peindre(); }).observe(cv);
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); arreter("L’affichage 3D s’est arrêté. Rechargez la page pour continuer."); });
    if (LOCAL) window.essai = { vue, voir: v => { c = Object.assign({}, c, v); libre = false; peindre(); }, cam: () => c };
    peindre();
    return { aller, peindre, cam: () => c, fige: () => { libre = false; } };
  }

  // ------------------------------------------------------------ durée du lien et filigrane (Production 5.94)
  const JOURS = 14, FINI = "Cette maquette virtuelle n’est plus disponible : le lien était valide deux semaines. Écrivez-nous à info@georama.ca pour la revoir.";
  function finDe(infos) {                              // liens d'avant la 5.94 : deux semaines après la date de la maquette
    if (infos.expire) return infos.expire * 1000;
    return infos.date ? new Date(infos.date + "T23:59:59").getTime() + JOURS * 864e5 : 0;
  }
  function filigrane() {
    const f = $("filigrane"), pas = mobile ? 210 : 300;
    const mot = (x, y) => `<g transform="translate(${x} ${y}) rotate(-28)"><text text-anchor="middle">GEORAMA</text><text y="17" text-anchor="middle" font-size="12" letter-spacing="1">georama.ca</text></g>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${pas}" height="${pas * 0.8}" font-family="Montserrat,Segoe UI,Arial,sans-serif" font-weight="700" font-size="${mobile ? 24 : 32}" letter-spacing="5" fill="#fff" fill-opacity=".42" stroke="#10201a" stroke-opacity=".30" stroke-width=".9">${[-1, 0, 1].map(i => [-1, 0, 1].map(k => mot(pas * (0.25 + i), pas * (0.22 + 0.8 * k)) + mot(pas * (0.75 + i), pas * (0.62 + 0.8 * k))).join("")).join("")}</svg>`;
    f.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  }
  function filigraneLa() {
    const f = $("filigrane"); if (!f) return false;
    const s = getComputedStyle(f);
    return s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0.9 && s.backgroundImage !== "none" && f.offsetWidth > 0;
  }
  function minuterie(fin) {
    const bloc = $("duree"), deux = n => String(n).padStart(2, "0");
    $("fin").textContent = new Date(fin).toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });
    const battre = () => {
      const s = Math.floor((fin - Date.now()) / 1000);
      if ((fin && s <= 0) || !filigraneLa()) {
        clearInterval(t); bloc.hidden = true; $("vue").remove();
        arreter(fin && s <= 0 ? FINI : "L’affichage s’est arrêté. Rechargez la page pour continuer."); return;
      }
      if (!fin) return;
      const j = Math.floor(s / 86400);
      $("reste").textContent = `${j ? j + " j " : ""}${deux(Math.floor(s / 3600) % 24)} h ${deux(Math.floor(s / 60) % 60)} min ${deux(s % 60)} s`;
      bloc.classList.toggle("bientot", s < 2 * 86400); bloc.hidden = false;
    };
    const t = setInterval(battre, 1000); battre();
  }

  async function demarrer() {
    const m = /^#([0-9a-f]{16})\.([\w-]{43})$/.exec(location.hash);
    if (!m) throw new Souci("Le lien semble incomplet. Copiez-le au complet depuis le courriel, ou écrivez-nous à info@georama.ca.");
    const u8 = await ouvrir(m[1], m[2]);
    $("message").textContent = "Préparation de la 3D…"; await new Promise(r => setTimeout(r, 30));
    const d = lire(u8), t = d.infos.titre, fin = finDe(d.infos);
    if (fin && Date.now() >= fin) throw new Souci(FINI);
    filigrane();
    if (t) { $("titre").textContent = t; document.title = t + " · Maquette 3D Georama"; }
    if (d.infos.date) $("sous").textContent = "Version du " + new Date(d.infos.date + "T12:00:00").toLocaleDateString("fr-CA", { day: "numeric", month: "long", year: "numeric" });
    const e = $("ecrire"); e.href = "mailto:info@georama.ca?subject=" + encodeURIComponent("Commentaire sur la maquette 3D" + (t ? " : " + t : "")); e.hidden = false;
    brancher(new Vue($("vue"), d), d.infos.sens || 0);
    $("attente").hidden = true; $("outils").hidden = false; minuterie(fin);
    const a = $("aide"); a.hidden = false;
    a.textContent = mobile ? "Un doigt pour tourner, deux doigts pour zoomer et déplacer" : "Glissez pour tourner, molette pour zoomer, clic droit pour déplacer";
    setTimeout(() => a.classList.add("parti"), 9000);
  }
  // La visite 3D (3d/visite/) se sert du même moteur, avec sa propre page.
  if (window.Georama3D) { Object.assign(window.Georama3D, { ouvrir, lire, Vue, brancher, arreter, Souci, LOCAL, mobile, FOV }); return; }
  window.addEventListener("hashchange", () => location.reload());
  demarrer().catch(e => { console.error(e); arreter(e instanceof Souci ? e.message : "La maquette n’a pas pu s’ouvrir. Rechargez la page ou écrivez-nous à info@georama.ca."); });
})();

/**
 * El sonido del pase final, sintetizado en el navegador (Web Audio): una banda de pueblo con
 * ritmo de sanjuanito, el murmullo del público, el chisporroteo de la chamiza, los cohetes del
 * castillo y de la vaca loca, y una campanita cuando un personaje se une a la comparsa.
 *
 * La banda es una grabación real (public/audio/banda-pueblo.mp3, 57 s en bucle, de «Marching band
 * passing by» de kevp888, CC BY 4.0, atribuida en /sobre); si no carga, suena la banda sintetizada. El resto
 * (público, chamiza, cohetes) sigue sintetizado. La mezcla
 * por cercanía (`actualizar`) sigue igual. Solo arranca tras un gesto del usuario (botón).
 */

export interface MezclaPase {
  /** 0..1 cercanía a la banda (y la plaza en fiesta). */
  banda: number;
  /** 0..1 cuánta gente alrededor (sube en la plaza). */
  publico: number;
  chamiza: number;
  castillo: number;
  vaca: number;
}

const BPM = 132;
/** Duración de una semicorchea (s). */
const SEMI = 60 / BPM / 4;
const PASOS = 32; // 4 compases de 2/4 en semicorcheas

// Melodía en La menor pentatónica (sanjuanito): [paso, nota MIDI, duración en semicorcheas].
const MELODIA: [number, number, number][] = [
  [0, 69, 2], [2, 69, 1], [3, 72, 1], [4, 76, 2], [6, 74, 2],
  [8, 72, 2], [10, 72, 1], [11, 74, 1], [12, 76, 2], [14, 79, 2],
  [16, 76, 2], [18, 74, 1], [19, 72, 1], [20, 74, 2], [22, 72, 2],
  [24, 69, 3], [27, 67, 1], [28, 69, 4],
];
// Bajo (tuba): fundamental y quinta por compás — Lam | Do | Sol | Lam.
const BAJO: [number, number][] = [
  [0, 45], [4, 40], [8, 48], [12, 43], [16, 43], [20, 50], [24, 45], [28, 40],
];
// Batería: bombo en los tiempos y en la "corta-corta" del sanjuanito, platillo a contratiempo.
const BOMBO = new Set([0, 3, 4]);
const PLATILLO = new Set([2, 6, 7]);
/** Escala de La menor natural, para armonizar la melodía una tercera abajo. */
const ESCALA = [57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];

function hz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function terceraAbajo(midi: number): number {
  const i = ESCALA.indexOf(midi);
  return i >= 2 ? ESCALA[i - 2]! : midi - 3;
}

export class SonidoPase {
  private ctx: AudioContext;
  private maestro: GainNode;
  private busBanda: GainNode;
  private busPublico: GainNode;
  private busChamiza: GainNode;
  private busEfectos: GainNode;
  private ruido: AudioBuffer;
  private siguiente = 0;
  private paso = 0;
  private reloj: number | null = null;
  private mezcla: MezclaPase = { banda: 0, publico: 0, chamiza: 0, castillo: 0, vaca: 0 };
  private proximoCohete = 0;
  private proximaChispa = 0;
  /** Grabación real de la banda (CC BY 4.0, ver /sobre). Mientras no cargue, suena la sintetizada. */
  private grabacion: AudioBuffer | null = null;
  private fuente: AudioBufferSourceNode | null = null;

  constructor() {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    const c = this.ctx;
    this.maestro = c.createGain();
    this.maestro.gain.value = 0;
    // Un compresor suave junta la mezcla y evita picos con los cohetes.
    const compresor = c.createDynamicsCompressor();
    compresor.threshold.value = -16;
    compresor.ratio.value = 3;
    this.maestro.connect(compresor).connect(c.destination);

    this.busBanda = this.bus(0);
    this.busPublico = this.bus(0);
    this.busChamiza = this.bus(0);
    this.busEfectos = this.bus(0.9);

    // Ruido blanco de 2 s, reutilizado por el público, la batería y los efectos.
    this.ruido = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const datos = this.ruido.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

    this.murmullo();
    void this.cargarGrabacion();
  }

  private async cargarGrabacion() {
    try {
      const r = await fetch("/audio/banda-pueblo.mp3");
      if (!r.ok) return;
      this.grabacion = await this.ctx.decodeAudioData(await r.arrayBuffer());
      if (this.reloj !== null) this.sonarGrabacion();
    } catch {
      // Sin la grabación queda la banda sintetizada.
    }
  }

  private sonarGrabacion() {
    if (!this.grabacion || this.fuente) return;
    const f = this.ctx.createBufferSource();
    f.buffer = this.grabacion;
    f.loop = true;
    f.connect(this.busBanda);
    f.start();
    this.fuente = f;
  }

  private bus(valor: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = valor;
    g.connect(this.maestro);
    return g;
  }

  /** Arranca (o reanuda) con un fundido de entrada. Llamar desde un gesto del usuario. */
  async encender() {
    if (this.ctx.state !== "running") await this.ctx.resume();
    const ahora = this.ctx.currentTime;
    this.maestro.gain.cancelScheduledValues(ahora);
    this.maestro.gain.setTargetAtTime(0.85, ahora, 0.4);
    if (this.reloj === null) {
      this.siguiente = ahora + 0.1;
      this.reloj = window.setInterval(() => this.programar(), 25);
    }
    this.sonarGrabacion();
  }

  /** Fundido de salida y pausa. */
  apagar() {
    const ahora = this.ctx.currentTime;
    this.maestro.gain.cancelScheduledValues(ahora);
    this.maestro.gain.setTargetAtTime(0, ahora, 0.15);
    if (this.reloj !== null) {
      window.clearInterval(this.reloj);
      this.reloj = null;
    }
    window.setTimeout(() => {
      if (this.reloj === null && this.ctx.state === "running") void this.ctx.suspend();
    }, 600);
  }

  cerrar() {
    try {
      this.fuente?.stop();
    } catch {
      // ya detenida
    }
    this.fuente = null;
    if (this.reloj !== null) window.clearInterval(this.reloj);
    this.reloj = null;
    void this.ctx.close();
  }

  /** Ajusta la mezcla según dónde está la cámara (se llama en cada cuadro). */
  actualizar(m: MezclaPase) {
    this.mezcla = m;
    const t = this.ctx.currentTime;
    this.busBanda.gain.setTargetAtTime(0.1 + 0.55 * m.banda, t, 0.3);
    this.busPublico.gain.setTargetAtTime(0.05 + 0.2 * m.publico, t, 0.5);
    this.busChamiza.gain.setTargetAtTime(0.5 * m.chamiza, t, 0.3);
  }

  // ───────────── Programación (mira 120 ms adelante, como un secuenciador) ─────────────

  private programar() {
    const c = this.ctx;
    while (this.siguiente < c.currentTime + 0.12) {
      this.tocarPaso(this.paso, this.siguiente);
      this.efectos(this.siguiente);
      this.siguiente += SEMI;
      this.paso = (this.paso + 1) % PASOS;
    }
  }

  private tocarPaso(paso: number, t: number) {
    if (this.fuente) return; // suena la banda real
    const enCompas = paso % 8;
    if (BOMBO.has(enCompas)) this.bombo(t, enCompas === 0 ? 1 : 0.7);
    if (PLATILLO.has(enCompas)) this.platillo(t);
    for (const [p, nota, dur] of MELODIA) {
      if (p !== paso) continue;
      this.trompeta(t, nota, dur * SEMI, 0.16);
      this.trompeta(t, terceraAbajo(nota), dur * SEMI, 0.09);
    }
    for (const [p, nota] of BAJO) if (p === paso) this.tuba(t, nota, SEMI * 3.5);
  }

  /** Cohetes y chispas: aparecen al azar con una frecuencia según la cercanía. */
  private efectos(t: number) {
    const { castillo, vaca, chamiza } = this.mezcla;
    const cohetes = castillo * 1.6 + vaca * 1.2;
    if (cohetes > 0.05 && t >= this.proximoCohete) {
      this.cohete(t, Math.min(1, castillo + vaca), castillo > vaca ? 0.4 : -0.2);
      this.proximoCohete = t + (0.35 + Math.random() * 1.2) / cohetes;
    }
    if (chamiza > 0.05 && t >= this.proximaChispa) {
      this.chispa(t);
      this.proximaChispa = t + (0.02 + Math.random() * 0.12) / chamiza;
    }
  }

  // ───────────── Voces ─────────────

  private envolvente(g: GainNode, t: number, pico: number, ataque: number, dur: number, salida: number) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(pico, t + ataque);
    g.gain.setValueAtTime(pico * 0.8, t + Math.max(ataque, dur - salida));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + salida);
  }

  private trompeta(t: number, nota: number, dur: number, vol: number) {
    const c = this.ctx;
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.Q.value = 1.2;
    filtro.frequency.setValueAtTime(900, t);
    filtro.frequency.linearRampToValueAtTime(2600, t + 0.05);
    filtro.frequency.linearRampToValueAtTime(1500, t + dur);
    const g = c.createGain();
    this.envolvente(g, t, vol, 0.03, dur, 0.06);
    filtro.connect(g).connect(this.busBanda);
    for (const desafine of [-7, 6]) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = hz(nota);
      o.detune.value = desafine;
      o.connect(filtro);
      o.start(t);
      o.stop(t + dur + 0.1);
    }
  }

  private tuba(t: number, nota: number, dur: number) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = "triangle";
    o.frequency.value = hz(nota);
    const filtro = c.createBiquadFilter();
    filtro.type = "lowpass";
    filtro.frequency.value = 500;
    const g = c.createGain();
    this.envolvente(g, t, 0.32, 0.02, dur, 0.08);
    o.connect(filtro).connect(g).connect(this.busBanda);
    o.start(t);
    o.stop(t + dur + 0.12);
  }

  private bombo(t: number, fuerza: number) {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(120, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    const g = c.createGain();
    g.gain.setValueAtTime(0.55 * fuerza, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);
    o.connect(g).connect(this.busBanda);
    o.start(t);
    o.stop(t + 0.4);
  }

  private ruidoFiltrado(t: number, tipo: BiquadFilterType, frecuencia: number, vol: number, dur: number, destino: AudioNode, pan = 0) {
    const c = this.ctx;
    const fuente = c.createBufferSource();
    fuente.buffer = this.ruido;
    const filtro = c.createBiquadFilter();
    filtro.type = tipo;
    filtro.frequency.value = frecuencia;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const panner = c.createStereoPanner();
    panner.pan.value = pan;
    fuente.connect(filtro).connect(g).connect(panner).connect(destino);
    fuente.start(t, Math.random() * 1.5, dur + 0.05);
    return { filtro, g };
  }

  private platillo(t: number) {
    this.ruidoFiltrado(t, "highpass", 6500, 0.09, 0.12, this.busBanda);
  }

  private chispa(t: number) {
    this.ruidoFiltrado(t, "highpass", 2500 + Math.random() * 3000, 0.05 + Math.random() * 0.12, 0.015 + Math.random() * 0.03, this.busChamiza, 0.3);
  }

  /** Silbido que sube + estallido grave. */
  private cohete(t: number, fuerza: number, pan: number) {
    const c = this.ctx;
    const subida = 0.35 + Math.random() * 0.4;
    const o = c.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(700, t);
    o.frequency.exponentialRampToValueAtTime(2200 + Math.random() * 800, t + subida);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03 * fuerza, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + subida);
    const panner = c.createStereoPanner();
    panner.pan.value = pan;
    o.connect(g).connect(panner).connect(this.busEfectos);
    o.start(t);
    o.stop(t + subida + 0.05);
    const { filtro } = this.ruidoFiltrado(t + subida, "lowpass", 1400, 0.5 * fuerza, 0.7, this.busEfectos, pan);
    filtro.frequency.setValueAtTime(1400, t + subida);
    filtro.frequency.exponentialRampToValueAtTime(180, t + subida + 0.6);
  }

  /** Murmullo continuo del público: ruido filtrado que ondula despacio. */
  private murmullo() {
    const c = this.ctx;
    const fuente = c.createBufferSource();
    fuente.buffer = this.ruido;
    fuente.loop = true;
    const filtro = c.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = 650;
    filtro.Q.value = 0.7;
    const ondula = c.createGain();
    ondula.gain.value = 0.7;
    const lfo = c.createOscillator();
    lfo.frequency.value = 0.23;
    const prof = c.createGain();
    prof.gain.value = 0.3;
    lfo.connect(prof).connect(ondula.gain);
    fuente.connect(filtro).connect(ondula).connect(this.busPublico);
    fuente.start();
    lfo.start();
  }

  /** Campanita: un personaje se une a la comparsa. */
  campana() {
    const c = this.ctx;
    if (c.state !== "running") return;
    const t = c.currentTime + 0.02;
    [76, 83, 88].forEach((nota, i) => {
      const o = c.createOscillator();
      o.type = "triangle";
      o.frequency.value = hz(nota);
      const g = c.createGain();
      const ti = t + i * 0.09;
      g.gain.setValueAtTime(0.0001, ti);
      g.gain.exponentialRampToValueAtTime(0.12, ti + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ti + 1.4);
      o.connect(g).connect(this.busEfectos);
      o.start(ti);
      o.stop(ti + 1.5);
    });
  }

  /** Fanfarria corta al llegar a la plaza. */
  fanfarria() {
    const c = this.ctx;
    if (c.state !== "running") return;
    const t = c.currentTime + 0.05;
    [69, 72, 76, 81].forEach((nota, i) => this.trompeta(t + i * 0.14, nota, i === 3 ? 0.9 : 0.13, 0.2));
    this.bombo(t, 1);
    this.bombo(t + 0.42, 1);
  }
}

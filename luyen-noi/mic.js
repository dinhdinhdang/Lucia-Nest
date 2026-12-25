// Chạy trong AudioWorklet: gom tiếng từ mic, đổi về 16 kHz, 16-bit, mỗi gói 40 ms.
class Mic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / 16000; this.need = this.step; this.sum = 0; this.n = 0;
    this.out = new Int16Array(640); this.i = 0;
  }
  process(inputs) {
    const ch = inputs[0][0];
    if (!ch) return true;
    for (let k = 0; k < ch.length; k++) {
      this.sum += ch[k]; this.n++;
      if (--this.need > 0) continue;
      this.need += this.step;
      const v = Math.max(-1, Math.min(1, this.sum / this.n));
      this.sum = this.n = 0;
      this.out[this.i++] = v < 0 ? v * 32768 : v * 32767;
      if (this.i === 640) { this.port.postMessage(this.out.buffer, [this.out.buffer]); this.out = new Int16Array(640); this.i = 0; }
    }
    return true;
  }
}
registerProcessor('mic', Mic);

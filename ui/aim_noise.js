const TWO_PI = Math.PI * 2;

function normalRandom() {
  const u = Math.max(Number.EPSILON, Math.random());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TWO_PI * Math.random());
}

/** Smooth, time-evolving aim error driven by two Vasicek frequency processes. */
export class AimNoise {
  constructor(config) {
    this.config = config;
    this.reset();
  }

  reset(now = null) {
    this.startedAt = now;
    this.lastAt = now;
    const mean = this.config.frequencyProcess.meanHz;
    this.frequency = [mean, mean];
    this.phase = [Math.random() * TWO_PI, Math.random() * TWO_PI];
  }

  sample(pointer, origin, precision = 1, fixedDistance = null, now = performance.now()) {
    if (this.startedAt === null) this.reset(now);
    const dt = Math.max(0, Math.min(0.1, (now - this.lastAt) / 1000));
    this.lastAt = now;

    const process = this.config.frequencyProcess;
    for (let axis = 0; axis < 2; axis++) {
      const drift = process.meanReversion * (process.meanHz - this.frequency[axis]) * dt;
      const diffusion = process.volatility * Math.sqrt(dt) * normalRandom();
      this.frequency[axis] = Math.max(
        process.minHz,
        Math.min(process.maxHz, this.frequency[axis] + drift + diffusion),
      );
      this.phase[axis] += TWO_PI * this.frequency[axis] * dt;
    }

    const distance = fixedDistance ?? Math.hypot(pointer.x - origin.x, pointer.y - origin.y);
    const safePrecision = Math.max(0.1, Number(precision) || 1);
    const elapsed = Math.max(0, (now - this.startedAt) / 1000);
    const halfLife = Math.max(0.01, this.config.decayHalfLifeSeconds);
    const amplitude = this.config.amplitude * distance / safePrecision * 2 ** (-elapsed / halfLife);
    return {
      x: pointer.x + amplitude * Math.sin(this.phase[0]),
      y: pointer.y + amplitude * Math.sin(this.phase[1]),
    };
  }
}

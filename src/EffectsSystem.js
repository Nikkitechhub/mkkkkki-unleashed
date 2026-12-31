
export class EffectsSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.particles = [];
    this.time = 0;
  }

  update(physics, terrainData, jumpData, delta) {
    this.time += delta;

    if (Math.abs(physics.speed) > 40 && physics.onGround) {
      if (Math.random() > 0.75) {
        this.addDust(physics.x, physics.y + 30);
      }
    }

    if (jumpData?.landed) {
      this.createLandingEffect(
        physics.x,
        physics.y + 30
      );
    }

    for (const particle of this.particles) {
      particle.x += particle.vx * delta;
      particle.y += particle.vy * delta;
      particle.vy += 250 * delta;
      particle.life -= delta;
    }

    this.particles = this.particles.filter(
      particle => particle.life > 0
    );
  }

  addDust(x, y) {
    this.particles.push({
      x,
      y,
      vx: -20 - Math.random() * 30,
      vy: -20 - Math.random() * 30,
      size: 3 + Math.random() * 5,
      life: 0.5 + Math.random() * 0.3,
      maxLife: 0.8,
      type: "dust"
    });
  }

  createLandingEffect(x, y) {
    for (let i = 0; i < 10; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 180,
        vy: -Math.random() * 130,
        size: 3 + Math.random() * 4,
        life: 0.6,
        maxLife: 0.6,
        type: "landing"
      });
    }
  }

  getParticles() {
    return this.particles;
  }
}

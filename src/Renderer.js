
export class Renderer {
  constructor(container) {
    this.container = container;
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d");

    this.container.appendChild(this.canvas);

    this.width = 800;
    this.height = 450;

    this.cameraX = 0;
    this.cameraY = 0;

    this.resize();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();

    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  render({ state, physics, terrain, obstacles, effects }) {
    const ctx = this.ctx;

    this.cameraX = physics.x - this.width * 0.3;
    this.cameraY = physics.y - this.height * 0.55;

    this.drawSky();
    this.drawMountains();
    this.drawTerrain(terrain);
    this.drawCoins(obstacles);
    this.drawObstacles(obstacles);
    this.drawVehicle(physics);
    this.drawParticles(effects);

    this.drawSpeed(state);
  }

  drawSky() {
    const ctx = this.ctx;

    const gradient = ctx.createLinearGradient(0, 0, 0, this.height);

    gradient.addColorStop(0, "#4c91bd");
    gradient.addColorStop(0.65, "#b7d8dc");
    gradient.addColorStop(1, "#f2c38b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.fillStyle = "#ffe7a3";
    ctx.beginPath();
    ctx.arc(this.width * 0.78, this.height * 0.2, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  drawMountains() {
    const ctx = this.ctx;

    ctx.fillStyle = "#698b83";
    ctx.beginPath();
    ctx.moveTo(0, this.height * 0.65);

    for (let x = 0; x <= this.width; x += 80) {
      const y = this.height * 0.48 +
        Math.sin((x + this.cameraX * 0.15) * 0.008) * 40;

      ctx.lineTo(x, y);
    }

    ctx.lineTo(this.width, this.height);
    ctx.lineTo(0, this.height);
    ctx.closePath();
    ctx.fill();
  }

  drawTerrain(terrain) {
    const ctx = this.ctx;
    const points = terrain.getPoints();

    if (!points.length) return;

    ctx.beginPath();

    points.forEach((point, index) => {
      const x = point.x - this.cameraX;
      const y = point.y - this.cameraY;

      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.lineTo(this.width + 100, this.height + 100);
    ctx.lineTo(-100, this.height + 100);
    ctx.closePath();

    const ground = ctx.createLinearGradient(0, 200, 0, this.height);
    ground.addColorStop(0, "#7e663e");
    ground.addColorStop(1, "#34291f");

    ctx.fillStyle = ground;
    ctx.fill();

    ctx.beginPath();

    points.forEach((point, index) => {
      const x = point.x - this.cameraX;
      const y = point.y - this.cameraY;

      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = "#b5a16b";
    ctx.lineWidth = 5;
    ctx.stroke();
  }

  drawVehicle(vehicle) {
    const ctx = this.ctx;

    const x = vehicle.x - this.cameraX;
    const y = vehicle.y - this.cameraY;

    ctx.save();

    ctx.translate(x, y);
    ctx.rotate(vehicle.angle);

    ctx.fillStyle = "#e87524";
    ctx.strokeStyle = "#292b2b";
    ctx.lineWidth = 5;

    ctx.beginPath();
    ctx.moveTo(-48, -20);
    ctx.lineTo(-33, -45);
    ctx.lineTo(25, -45);
    ctx.lineTo(48, -18);
    ctx.lineTo(48, 10);
    ctx.lineTo(-48, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#a9d4e4";
    ctx.beginPath();
    ctx.moveTo(-25, -39);
    ctx.lineTo(-13, -39);
    ctx.lineTo(-13, -21);
    ctx.lineTo(-38, -21);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-8, -39);
    ctx.lineTo(20, -39);
    ctx.lineTo(37, -21);
    ctx.lineTo(-8, -21);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ffe8a3";
    ctx.fillRect(40, -12, 8, 8);

    this.drawWheel(-29, 16);
    this.drawWheel(30, 16);

    ctx.restore();
  }

  drawWheel(x, y) {
    const ctx = this.ctx;

    ctx.fillStyle = "#16191d";
    ctx.beginPath();
    ctx.arc(x, y, 21, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#6c7479";
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = "#aeb8bd";
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  drawCoins(obstacles) {
    const ctx = this.ctx;

    for (const item of obstacles.getItems()) {
      if (item.type !== "coin" || item.collected) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -30 || x > this.width + 30) continue;

      ctx.fillStyle = "#ffd34d";
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#a66c17";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  drawObstacles(obstacles) {
    const ctx = this.ctx;

    for (const item of obstacles.getItems()) {
      if (item.type !== "rock" || item.collected) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -50 || x > this.width + 50) continue;

      ctx.fillStyle = "#62696c";
      ctx.beginPath();
      ctx.moveTo(x - 18, y);
      ctx.lineTo(x - 10, y - 24);
      ctx.lineTo(x + 12, y - 30);
      ctx.lineTo(x + 23, y - 5);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawParticles(effects) {
    const ctx = this.ctx;

    for (const particle of effects.getParticles()) {
      const x = particle.x - this.cameraX;
      const y = particle.y - this.cameraY;

      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      ctx.fillStyle = particle.type === "landing"
        ? "#e9d5a4"
        : "#b6a18a";

      ctx.beginPath();
      ctx.arc(x, y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  drawSpeed(state) {
    // HUD is managed by HTML, so canvas HUD stays minimal.
  }

  destroy() {
    this.canvas.remove();
  }
}

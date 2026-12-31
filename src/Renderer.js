
export class Renderer {
  constructor(container) {
    this.container = container;
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d", {
      alpha: false
    });

    this.canvas.style.cssText = `
      display:block;
      width:100%;
      height:100%;
    `;

    this.container.appendChild(this.canvas);

    this.width = 800;
    this.height = 450;
    this.dpr = 1;

    this.cameraX = 0;
    this.cameraY = 0;
    this.shake = 0;
    this.time = 0;
    this.wheelRotation = 0;
    this.lastVehicleX = 0;

    this.resize();

    this.resizeObserver = new ResizeObserver(() => {
      this.resize();
    });

    this.resizeObserver.observe(this.container);

    this.onResize = () => this.resize();
    window.addEventListener("resize", this.onResize);
  }

  resize() {
    const rect = this.container.getBoundingClientRect();

    if (rect.width < 2 || rect.height < 2) return;

    this.width = rect.width;
    this.height = rect.height;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.ctx.setTransform(
      this.dpr, 0, 0, this.dpr, 0, 0
    );
  }

  render({ state, physics, terrain, obstacles, effects }) {
    if (!physics || !terrain) return;

    const rect = this.container.getBoundingClientRect();

    if (rect.width < 2 || rect.height < 2) return;

    if (
      Math.abs(rect.width - this.width) > 1 ||
      Math.abs(rect.height - this.height) > 1
    ) {
      this.resize();
    }

    this.time += 0.016;

    const speed = Math.abs(physics.speed || 0);

    this.wheelRotation +=
      (physics.speed || 0) * 0.016 / 25;

    this.cameraX = physics.x - this.width * 0.30;

    const targetCameraY =
      physics.y - this.height * 0.55;

    this.cameraY +=
      (targetCameraY - this.cameraY) * 0.08;

    this.shake *= 0.88;

    const ctx = this.ctx;

    ctx.save();

    if (this.shake > 0.2) {
      ctx.translate(
        (Math.random() - 0.5) * this.shake,
        (Math.random() - 0.5) * this.shake
      );
    }

    this.drawSky();
    this.drawSun();
    this.drawClouds();
    this.drawFarMountains();
    this.drawNearMountains();
    this.drawTerrain(terrain);
    this.drawTerrainDetails(terrain);
    this.drawDecorations(terrain);
    this.drawCoins(obstacles);
    this.drawObstacles(obstacles);
    this.drawDustTrail(physics, effects);
    this.drawVehicle(physics);
    this.drawParticles(effects);
    this.drawSpeedLines(speed);

    ctx.restore();

    this.lastVehicleX = physics.x;
  }

  // SKY
  drawSky() {
    const ctx = this.ctx;

    const gradient = ctx.createLinearGradient(
      0, 0, 0, this.height
    );

    gradient.addColorStop(0, "#172d53");
    gradient.addColorStop(0.35, "#397ca1");
    gradient.addColorStop(0.72, "#b8b6a0");
    gradient.addColorStop(1, "#f0b47b");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    const haze = ctx.createLinearGradient(
      0, this.height * 0.35,
      0, this.height * 0.8
    );

    haze.addColorStop(0, "rgba(255,220,165,0)");
    haze.addColorStop(1, "rgba(255,220,165,0.25)");

    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawSun() {
    const ctx = this.ctx;

    const x = this.width * 0.78;
    const y = this.height * 0.20;

    const glow = ctx.createRadialGradient(
      x, y, 5, x, y, 90
    );

    glow.addColorStop(0, "rgba(255,240,190,0.8)");
    glow.addColorStop(0.35, "rgba(255,207,130,0.25)");
    glow.addColorStop(1, "rgba(255,207,130,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(x - 100, y - 100, 200, 200);

    ctx.fillStyle = "#ffe5ad";
    ctx.beginPath();
    ctx.arc(x, y, 27, 0, Math.PI * 2);
    ctx.fill();
  }

  drawClouds() {
    const ctx = this.ctx;

    for (let i = 0; i < 5; i++) {
      const speed = 0.08;
      let x = (
        i * 260 -
        this.cameraX * speed +
        this.time * 5
      ) % (this.width + 300);

      if (x < -150) x += this.width + 300;

      const y = 55 + (i % 3) * 48;

      ctx.fillStyle = "rgba(255,255,255,0.13)";

      ctx.beginPath();
      ctx.ellipse(x, y, 43, 14, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 25, y - 8, 30, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 52, y, 38, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawFarMountains() {
    this.drawMountainLayer(
      0.10, 0.43, 65, "#526d7b"
    );

    this.drawMountainLayer(
      0.18, 0.53, 42, "#465f5c"
    );
  }

  drawNearMountains() {
    this.drawMountainLayer(
      0.30, 0.64, 28, "#52664e"
    );
  }

  drawMountainLayer(parallax, base, amplitude, color) {
    const ctx = this.ctx;

    ctx.fillStyle = color;
    ctx.beginPath();

    ctx.moveTo(0, this.height);

    for (let x = -50; x <= this.width + 50; x += 25) {
      const world = x + this.cameraX * parallax;

      const y =
        this.height * base +
        Math.sin(world * 0.003) * amplitude +
        Math.sin(world * 0.008) * amplitude * 0.3;

      ctx.lineTo(x, y);
    }

    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
  }

  // TERRAIN
  drawTerrain(terrain) {
    const ctx = this.ctx;
    const points = terrain.getPoints();

    if (!points || points.length < 2) return;

    ctx.beginPath();

    points.forEach((point, index) => {
      const x = point.x - this.cameraX;
      const y = point.y - this.cameraY;

      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.lineTo(this.width + 100, this.height + 200);
    ctx.lineTo(-100, this.height + 200);
    ctx.closePath();

    const dirt = ctx.createLinearGradient(
      0, this.height * 0.35,
      0, this.height
    );

    dirt.addColorStop(0, "#967047");
    dirt.addColorStop(0.25, "#75502e");
    dirt.addColorStop(1, "#30251d");

    ctx.fillStyle = dirt;
    ctx.fill();

    // Terrain top edge
    ctx.beginPath();

    points.forEach((point, index) => {
      const x = point.x - this.cameraX;
      const y = point.y - this.cameraY;

      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });

    ctx.strokeStyle = "#d0ad69";
    ctx.lineWidth = 7;
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.strokeStyle = "#66783b";
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  drawTerrainDetails(terrain) {
    const ctx = this.ctx;
    const points = terrain.getPoints();

    for (let i = 0; i < points.length; i += 2) {
      const point = points[i];

      const x = point.x - this.cameraX;
      const y = point.y - this.cameraY;

      if (x < -30 || x > this.width + 30) continue;

      // Grass blades
      ctx.strokeStyle = "#81934d";
      ctx.lineWidth = 2;

      for (let j = 0; j < 4; j++) {
        ctx.beginPath();
        ctx.moveTo(x + j * 4, y - 2);
        ctx.lineTo(x + j * 4 - 3, y - 9 - (j % 2) * 4);
        ctx.stroke();
      }

      // Small dirt stones
      ctx.fillStyle = "#483a2b";

      ctx.beginPath();
      ctx.ellipse(
        x + 18, y + 20, 5, 2, 0.2, 0, Math.PI * 2
      );
      ctx.fill();
    }

    // Ground texture
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = "#d9bd91";
    ctx.lineWidth = 1;

    for (let i = 0; i < 45; i++) {
      const x = (i * 83 - this.cameraX * 0.7) %
        (this.width + 100);

      const y = this.height * 0.72 + (i * 37) % 120;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 9, y + 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  // ENVIRONMENT DECORATION
  drawDecorations(terrain) {
    const ctx = this.ctx;

    for (let worldX = Math.floor(this.cameraX / 260) * 260;
         worldX < this.cameraX + this.width + 260;
         worldX += 260) {

      const x = worldX - this.cameraX;
      const ground = terrain.getHeight(worldX) - this.cameraY;

      if (Math.abs(Math.sin(worldX * 0.07)) > 0.75) {
        this.drawRock(x, ground);
      } else {
        this.drawSmallBush(x, ground);
      }
    }
  }

  drawRock(x, y) {
    const ctx = this.ctx;

    ctx.fillStyle = "#4b514d";
    ctx.beginPath();
    ctx.moveTo(x - 15, y);
    ctx.lineTo(x - 12, y - 18);
    ctx.lineTo(x + 2, y - 27);
    ctx.lineTo(x + 20, y - 12);
    ctx.lineTo(x + 23, y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = "#747d74";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawSmallBush(x, y) {
    const ctx = this.ctx;

    ctx.fillStyle = "#394e31";

    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(
        x + i * 9,
        y - 8 - (i % 2) * 4,
        10,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // COINS
  drawCoins(obstacles) {
    if (!obstacles) return;

    const ctx = this.ctx;

    for (const item of obstacles.getItems()) {
      if (item.type !== "coin" || item.collected) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -30 || x > this.width + 30) continue;

      ctx.save();
      ctx.translate(x, y);

      const rotation = Math.abs(Math.cos(this.time * 4));
      ctx.scale(Math.max(0.25, rotation), 1);

      ctx.shadowColor = "#ffc928";
      ctx.shadowBlur = 15;

      ctx.fillStyle = "#ffc83d";
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;

      ctx.strokeStyle = "#fff0a2";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#a36b13";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, 1);

      ctx.restore();
    }
  }

  drawObstacles(obstacles) {
    if (!obstacles) return;

    const ctx = this.ctx;

    for (const item of obstacles.getItems()) {
      if (item.type !== "rock" || item.collected) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -60 || x > this.width + 60) continue;

      this.drawRock(x, y);
    }
  }

  // VEHICLE
  drawVehicle(vehicle) {
    const ctx = this.ctx;

    const x = vehicle.x - this.cameraX;
    const y = vehicle.y - this.cameraY;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(vehicle.angle);

    // Ground shadow
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.ellipse(0, 32, 65, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rear suspension
    ctx.strokeStyle = "#aaaeb1";
    ctx.lineWidth = 6;

    ctx.beginPath();
    ctx.moveTo(-30, 2);
    ctx.lineTo(-29, 17);
    ctx.moveTo(30, 2);
    ctx.lineTo(30, 17);
    ctx.stroke();

    // Wheels behind chassis
    this.drawWheel(-30, 17, 24);
    this.drawWheel(31, 17, 24);

    // Chassis
    ctx.fillStyle = "#22282d";
    ctx.fillRect(-48, -12, 96, 19);

    // Main body gradient
    const body = ctx.createLinearGradient(0, -50, 0, 15);

    body.addColorStop(0, "#ffb13b");
    body.addColorStop(0.35, "#ed751f");
    body.addColorStop(1, "#a83e14");

    ctx.fillStyle = body;
    ctx.strokeStyle = "#24272a";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(-51, -16);
    ctx.lineTo(-43, -43);
    ctx.lineTo(-27, -54);
    ctx.lineTo(23, -54);
    ctx.lineTo(43, -37);
    ctx.lineTo(53, -14);
    ctx.lineTo(49, 8);
    ctx.lineTo(-49, 8);
    ctx.closePath();

    ctx.fill();
    ctx.stroke();

    // Cabin windows
    ctx.fillStyle = "#142f42";

    ctx.beginPath();
    ctx.moveTo(-25, -47);
    ctx.lineTo(-18, -50);
    ctx.lineTo(-18, -24);
    ctx.lineTo(-38, -24);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-11, -50);
    ctx.lineTo(20, -50);
    ctx.lineTo(37, -27);
    ctx.lineTo(-11, -27);
    ctx.closePath();
    ctx.fill();

    // Window shine
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(-20, -46);
    ctx.lineTo(-20, -30);
    ctx.moveTo(-5, -46);
    ctx.lineTo(12, -46);
    ctx.stroke();

    // Roof
    ctx.fillStyle = "#292e32";
    ctx.fillRect(-25, -58, 53, 7);

    // Front grill
    ctx.fillStyle = "#25282b";
    ctx.fillRect(43, -12, 8, 16);

    ctx.strokeStyle = "#a5adb0";
    ctx.lineWidth = 1.5;

    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(45 + i * 2, -10);
      ctx.lineTo(45 + i * 2, 2);
      ctx.stroke();
    }

    // Headlight glow
    ctx.shadowColor = "#fff1a5";
    ctx.shadowBlur = 15;
    ctx.fillStyle = "#fff2b1";
    ctx.fillRect(47, -22, 8, 7);
    ctx.shadowBlur = 0;

    // Door panel
    ctx.strokeStyle = "#823c1d";
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -23, 28, 27);

    // Door handle
    ctx.fillStyle = "#d9d4c5";
    ctx.fillRect(10, -17, 7, 2);

    // Side logo
    ctx.fillStyle = "#fff1c2";
    ctx.font = "bold 9px Arial";
    ctx.textAlign = "center";
    ctx.fillText("MAYHEM", 5, -3);

    // Front bumper
    ctx.fillStyle = "#282d31";
    ctx.fillRect(42, 5, 18, 7);

    // Nitro exhaust flame
    if (vehicle.nitro > 0 && vehicle.speed > 300) {
      this.drawNitroFlame(-53, -5);
    }

    ctx.restore();
  }

  drawWheel(x, y, radius) {
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.wheelRotation);

    // Tyre shadow
    ctx.fillStyle = "#101315";
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Tyre outer ring
    ctx.strokeStyle = "#42494b";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Tread blocks
    ctx.strokeStyle = "#697174";
    ctx.lineWidth = 4;

    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;

      ctx.beginPath();
      ctx.moveTo(
        Math.cos(angle) * (radius - 2),
        Math.sin(angle) * (radius - 2)
      );

      ctx.lineTo(
        Math.cos(angle) * (radius + 1),
        Math.sin(angle) * (radius + 1)
      );

      ctx.stroke();
    }

    // Rim
    const rim = ctx.createRadialGradient(
      -5, -5, 2, 0, 0, 16
    );

    rim.addColorStop(0, "#dce1e2");
    rim.addColorStop(0.45, "#7d8a91");
    rim.addColorStop(1, "#333b42");

    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#c3cbd0";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Wheel spokes
    ctx.strokeStyle = "#e0e5e6";
    ctx.lineWidth = 2;

    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(
        Math.cos(angle) * 11,
        Math.sin(angle) * 11
      );
      ctx.stroke();
    }

    ctx.fillStyle = "#20272d";
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawNitroFlame(x, y) {
    const ctx = this.ctx;

    const length = 22 + Math.random() * 15;

    const flame = ctx.createLinearGradient(
      x, y, x - length, y
    );

    flame.addColorStop(0, "#ffffff");
    flame.addColorStop(0.3, "#5eeaff");
    flame.addColorStop(0.7, "#287bff");
    flame.addColorStop(1, "rgba(35,75,255,0)");

    ctx.fillStyle = flame;

    ctx.beginPath();
    ctx.moveTo(x, y - 6);
    ctx.lineTo(x - length, y);
    ctx.lineTo(x, y + 6);
    ctx.closePath();
    ctx.fill();
  }

  // DUST AND PARTICLES
  drawDustTrail(physics, effects) {
    if (!effects) return;

    const particles = effects.getParticles();
    const ctx = this.ctx;

    for (const particle of particles) {
      if (particle.type !== "dust") continue;

      const x = particle.x - this.cameraX;
      const y = particle.y - this.cameraY;

      ctx.globalAlpha = Math.max(
        0,
        particle.life / particle.maxLife
      ) * 0.35;

      ctx.fillStyle = "#c9b08d";

      ctx.beginPath();
      ctx.arc(
        x, y,
        particle.size * 1.8,
        0, Math.PI * 2
      );
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  drawParticles(effects) {
    if (!effects) return;

    const ctx = this.ctx;

    for (const particle of effects.getParticles()) {
      const x = particle.x - this.cameraX;
      const y = particle.y - this.cameraY;

      ctx.globalAlpha = Math.max(
        0,
        particle.life / particle.maxLife
      );

      ctx.fillStyle =
        particle.type === "landing"
          ? "#e9d5a4"
          : "#b6a18a";

      ctx.beginPath();
      ctx.arc(x, y, particle.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
  }

  // SPEED EFFECTS
  drawSpeedLines(speed) {
    if (speed < 300) return;

    const ctx = this.ctx;

    ctx.globalAlpha = Math.min(
      0.4,
      (speed - 300) / 1000
    );

    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;

    for (let i = 0; i < 8; i++) {
      const x = (i * 137 + this.time * 450) %
        this.width;

      const y = (i * 71) % this.height;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 25, y);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }

    window.removeEventListener("resize", this.onResize);

    this.canvas.remove();
  }
}

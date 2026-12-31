
export class Renderer {
  constructor(container) {
    this.container = container;

    this.canvas = document.createElement("canvas");
    this.canvas.className = "mayhem-game-canvas";

    this.ctx = this.canvas.getContext("2d", {
      alpha: false,
      desynchronized: true
    });

    this.container.appendChild(this.canvas);

    this.width = 800;
    this.height = 450;
    this.dpr = 1;

    this.cameraX = 0;
    this.cameraY = 0;
    this.targetCameraX = 0;
    this.targetCameraY = 0;

    this.shake = 0;
    this.time = 0;
    this.lastRenderTime = 0;

    this.stars = Array.from({ length: 65 }, (_, i) => ({
      x: (i * 173.7) % 1200,
      y: (i * 67.3) % 230,
      size: 0.5 + (i % 4) * 0.45,
      alpha: 0.3 + (i % 5) * 0.12
    }));

    this.clouds = Array.from({ length: 9 }, (_, i) => ({
      x: i * 190,
      y: 45 + (i % 4) * 35,
      size: 0.7 + (i % 3) * 0.3
    }));

    this.resizeObserver = null;

    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";

    if ("ResizeObserver" in window) {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });

      this.resizeObserver.observe(this.container);
    }

    this.resize();
  }

  // ---------------------------------
  // RESIZE AND CANVAS SETUP
  // ---------------------------------

  resize() {
    const rect = this.container.getBoundingClientRect();

    if (rect.width <= 0 || rect.height <= 0) {
      return;
    }

    this.width = rect.width;
    this.height = rect.height;

    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);

    this.ctx.setTransform(
      this.dpr, 0, 0, this.dpr, 0, 0
    );

    this.ctx.imageSmoothingEnabled = true;
  }

  // ---------------------------------
  // MAIN RENDER LOOP
  // ---------------------------------

  render({ state, physics, terrain, obstacles, effects }) {
    const ctx = this.ctx;

    if (!ctx || !physics || !terrain) return;

    const now = performance.now();
    const delta = this.lastRenderTime
      ? Math.min((now - this.lastRenderTime) / 1000, 0.05)
      : 0;

    this.lastRenderTime = now;
    this.time += delta;

    const rect = this.container.getBoundingClientRect();

    if (
      rect.width > 0 &&
      rect.height > 0 &&
      (
        Math.abs(rect.width - this.width) > 1 ||
        Math.abs(rect.height - this.height) > 1
      )
    ) {
      this.resize();
    }

    const speed = Math.abs(physics.speed || 0);

    this.targetCameraX = (physics.x || 0) - this.width * 0.32;
    this.targetCameraY = (physics.y || 0) - this.height * 0.52;

    const cameraSmooth = 1 - Math.exp(-5 * delta);

    this.cameraX +=
      (this.targetCameraX - this.cameraX) * cameraSmooth;

    this.cameraY +=
      (this.targetCameraY - this.cameraY) * cameraSmooth;

    this.cameraX = Math.max(0, this.cameraX);

    this.shake *= Math.pow(0.035, delta);

    const shakeX = this.shake
      ? (Math.random() - 0.5) * this.shake
      : 0;

    const shakeY = this.shake
      ? (Math.random() - 0.5) * this.shake
      : 0;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    this.drawSky();
    this.drawStars();
    this.drawClouds();
    this.drawMountains();
    this.drawFarHills();
    this.drawTerrain(terrain);
    this.drawTerrainDetails(terrain);

    this.drawCoins(obstacles);
    this.drawObstacles(obstacles);

    this.drawVehicle(physics, speed);
    this.drawParticles(effects);

    this.drawSpeedLines(speed);
    this.drawVignette();

    ctx.restore();

    this.drawScreenHUD(state);
  }

  // ---------------------------------
  // SKY AND ATMOSPHERE
  // ---------------------------------

  drawSky() {
    const ctx = this.ctx;

    const gradient = ctx.createLinearGradient(
      0, 0, 0, this.height
    );

    gradient.addColorStop(0, "#10233f");
    gradient.addColorStop(0.42, "#315d85");
    gradient.addColorStop(0.78, "#e08a62");
    gradient.addColorStop(1, "#f4c58a");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);

    const sunX = this.width * 0.78;
    const sunY = this.height * 0.2;

    const glow = ctx.createRadialGradient(
      sunX, sunY, 5,
      sunX, sunY, this.height * 0.28
    );

    glow.addColorStop(0, "rgba(255,235,180,0.36)");
    glow.addColorStop(0.35, "rgba(255,180,110,0.12)");
    glow.addColorStop(1, "rgba(255,180,110,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.width, this.height * 0.65);

    ctx.beginPath();
    ctx.arc(sunX, sunY, 32, 0, Math.PI * 2);
    ctx.fillStyle = "#ffe5ae";
    ctx.shadowColor = "#ffc77b";
    ctx.shadowBlur = 45;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  drawStars() {
    const ctx = this.ctx;

    ctx.save();

    for (const star of this.stars) {
      const x = (
        star.x - this.cameraX * 0.025 + 1200
      ) % (this.width + 200);

      ctx.globalAlpha =
        star.alpha * (0.55 + Math.sin(this.time * 1.5 + star.x) * 0.2);

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawClouds() {
    const ctx = this.ctx;

    ctx.save();

    for (const cloud of this.clouds) {
      const x = (
        cloud.x - this.cameraX * 0.12 + 2000
      ) % (this.width + 250);

      const y = cloud.y;
      const s = cloud.size;

      ctx.fillStyle = "rgba(255,230,215,0.15)";

      ctx.beginPath();
      ctx.ellipse(x, y, 42 * s, 13 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 25 * s, y - 8 * s, 25 * s, 18 * s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 22 * s, y - 4 * s, 25 * s, 15 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ---------------------------------
  // PARALLAX MOUNTAINS
  // ---------------------------------

  drawMountains() {
    const ctx = this.ctx;

    const layers = [
      {
        factor: 0.08,
        color: "#344d68",
        base: this.height * 0.68,
        height: 150
      },
      {
        factor: 0.16,
        color: "#263e56",
        base: this.height * 0.76,
        height: 115
      },
      {
        factor: 0.25,
        color: "#1c3347",
        base: this.height * 0.83,
        height: 90
      }
    ];

    for (let layerIndex = 0; layerIndex < layers.length; layerIndex++) {
      const layer = layers[layerIndex];
      const offset = this.cameraX * layer.factor;

      ctx.beginPath();
      ctx.moveTo(0, this.height);

      for (let i = -2; i < 12; i++) {
        const x = i * 180 - (offset % 180);
        const peak = layer.base - (
          layer.height * (0.55 + Math.sin(i * 2.4) * 0.35)
        );

        ctx.lineTo(x, layer.base);
        ctx.lineTo(x + 90, peak);
        ctx.lineTo(x + 180, layer.base);
      }

      ctx.lineTo(this.width, this.height);
      ctx.closePath();

      ctx.fillStyle = layer.color;
      ctx.fill();
    }
  }

  drawFarHills() {
    const ctx = this.ctx;

    ctx.save();

    ctx.beginPath();
    ctx.moveTo(0, this.height);

    for (let x = 0; x <= this.width + 20; x += 20) {
      const worldX = x + this.cameraX * 0.4;

      const y =
        this.height * 0.79 +
        Math.sin(worldX * 0.003) * 18 +
        Math.sin(worldX * 0.009) * 8;

      ctx.lineTo(x, y);
    }

    ctx.lineTo(this.width, this.height);
    ctx.closePath();

    const gradient = ctx.createLinearGradient(
      0, this.height * 0.7,
      0, this.height
    );

    gradient.addColorStop(0, "#344e48");
    gradient.addColorStop(1, "#192e30");

    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.restore();
  }

  // ---------------------------------
  // TERRAIN RENDERING
  // ---------------------------------

  getTerrainPoints(terrain) {
    if (!terrain || typeof terrain.getPoints !== "function") {
      return [];
    }

    const points = terrain.getPoints();

    return Array.isArray(points) ? points : [];
  }

  drawTerrain(terrain) {
    const ctx = this.ctx;
    const points = this.getTerrainPoints(terrain);

    if (points.length < 2) return;

    const first = points[0];

    ctx.beginPath();
    ctx.moveTo(
      first.x - this.cameraX,
      first.y - this.cameraY
    );

    for (let i = 1; i < points.length; i++) {
      const point = points[i];

      ctx.lineTo(
        point.x - this.cameraX,
        point.y - this.cameraY
      );
    }

    const last = points[points.length - 1];

    ctx.lineTo(
      last.x - this.cameraX,
      this.height + 100
    );

    ctx.lineTo(-100, this.height + 100);
    ctx.closePath();

    const ground = ctx.createLinearGradient(
      0, this.height * 0.4,
      0, this.height
    );

    ground.addColorStop(0, "#a86a3d");
    ground.addColorStop(0.16, "#75452d");
    ground.addColorStop(0.55, "#493027");
    ground.addColorStop(1, "#211d22");

    ctx.fillStyle = ground;
    ctx.fill();

    // Terrain surface highlight
    ctx.beginPath();

    for (let i = 0; i < points.length; i++) {
      const point = points[i];

      if (i === 0) {
        ctx.moveTo(
          point.x - this.cameraX,
          point.y - this.cameraY
        );
      } else {
        ctx.lineTo(
          point.x - this.cameraX,
          point.y - this.cameraY
        );
      }
    }

    ctx.strokeStyle = "#e3a45f";
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,225,165,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  drawTerrainDetails(terrain) {
    const ctx = this.ctx;
    const points = this.getTerrainPoints(terrain);

    if (points.length < 2) return;

    ctx.save();

    for (let i = 0; i < points.length; i += 2) {
      const p = points[i];
      const screenX = p.x - this.cameraX;
      const screenY = p.y - this.cameraY;

      if (
        screenX < -20 ||
        screenX > this.width + 20 ||
        screenY < -20 ||
        screenY > this.height + 30
      ) continue;

      // Small rocks
      ctx.fillStyle = i % 4 === 0 ? "#c08a5c" : "#654432";

      ctx.beginPath();
      ctx.ellipse(
        screenX,
        screenY + 9,
        3 + (i % 4),
        2,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();

      // Grass details
      if (i % 6 === 0) {
        ctx.strokeStyle = "#9ca66b";
        ctx.lineWidth = 1.4;

        ctx.beginPath();
        ctx.moveTo(screenX, screenY + 1);
        ctx.lineTo(screenX - 3, screenY - 5);
        ctx.moveTo(screenX, screenY + 1);
        ctx.lineTo(screenX + 3, screenY - 6);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // ---------------------------------
  // VEHICLE RENDERING
  // ---------------------------------

  drawVehicle(physics, speed) {
    const ctx = this.ctx;

    const x = (physics.x || 0) - this.cameraX;
    const y = (physics.y || 0) - this.cameraY;

    const angle = physics.angle || 0;

    const wheelRadius = physics.wheelRadius || 17;
    const wheelBase = physics.wheelBase || 68;

    const rotation = physics.wheelRotation ||
      (physics.x || 0) / wheelRadius;

    ctx.save();
    ctx.translate(x, y);

    // Vehicle shadow
    ctx.save();
    ctx.rotate(angle);

    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(0, wheelRadius + 13, 57, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Suspension lines
    this.drawSuspension(wheelBase, wheelRadius);

    // Wheels
    this.drawWheel(
      -wheelBase / 2,
      wheelRadius,
      wheelRadius,
      rotation
    );

    this.drawWheel(
      wheelBase / 2,
      wheelRadius,
      wheelRadius,
      rotation
    );

    // Body
    ctx.rotate(angle);

    const bodyGradient = ctx.createLinearGradient(
      -42, -30, 38, 18
    );

    bodyGradient.addColorStop(0, "#ffdb72");
    bodyGradient.addColorStop(0.28, "#ff922e");
    bodyGradient.addColorStop(0.7, "#db4328");
    bodyGradient.addColorStop(1, "#781f24");

    ctx.fillStyle = bodyGradient;
    ctx.strokeStyle = "#381b1c";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-43, -8);
    ctx.lineTo(-35, -28);
    ctx.lineTo(-17, -34);
    ctx.lineTo(18, -33);
    ctx.lineTo(35, -17);
    ctx.lineTo(43, -5);
    ctx.lineTo(40, 8);
    ctx.lineTo(-40, 8);
    ctx.closePath();

    ctx.fill();
    ctx.stroke();

    // Cabin
    ctx.fillStyle = "#182d42";

    ctx.beginPath();
    ctx.moveTo(-15, -32);
    ctx.lineTo(-7, -49);
    ctx.lineTo(15, -48);
    ctx.lineTo(29, -28);
    ctx.closePath();

    ctx.fill();

    ctx.strokeStyle = "#e7b46a";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Window reflection
    ctx.fillStyle = "rgba(120,210,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(-7, -45);
    ctx.lineTo(12, -44);
    ctx.lineTo(23, -30);
    ctx.lineTo(-14, -30);
    ctx.closePath();
    ctx.fill();

    // Vehicle stripe
    ctx.fillStyle = "#ffe18a";
    ctx.fillRect(-33, -12, 65, 5);

    // Headlight
    ctx.fillStyle = "#fff3a6";
    ctx.shadowColor = "#ffe5a0";
    ctx.shadowBlur = 14;

    ctx.beginPath();
    ctx.arc(38, -10, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;

    // Front bumper
    ctx.fillStyle = "#303a43";
    ctx.fillRect(34, 3, 15, 6);

    // Roof light
    ctx.fillStyle = "#ffcf4a";
    ctx.fillRect(-3, -53, 15, 4);

    // Vehicle label
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 9px Arial";
    ctx.textAlign = "center";
    ctx.fillText("MAYHEM", -1, -17);

    ctx.restore();

    // Motion dust below vehicle
    if (speed > 5) {
      this.drawVehicleDust(x, y, speed);
    }
  }

  drawSuspension(wheelBase, radius) {
    const ctx = this.ctx;

    ctx.strokeStyle = "#b8c0c8";
    ctx.lineWidth = 4;

    for (const side of [-1, 1]) {
      const wheelX = side * wheelBase / 2;

      ctx.beginPath();
      ctx.moveTo(wheelX, radius - 3);
      ctx.lineTo(wheelX * 0.75, 3);
      ctx.stroke();

      ctx.strokeStyle = "#5b6670";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(wheelX + 4, radius - 4);
      ctx.lineTo(wheelX * 0.75 + 4, 3);
      ctx.stroke();

      ctx.strokeStyle = "#b8c0c8";
      ctx.lineWidth = 4;
    }
  }

  drawWheel(x, y, radius, rotation = 0) {
    const ctx = this.ctx;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);

    // Tire outer shadow
    ctx.fillStyle = "#101419";
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.fill();

    // Tire
    const tire = ctx.createRadialGradient(
      -5, -6, 2, 0, 0, radius + 1
    );

    tire.addColorStop(0, "#535c64");
    tire.addColorStop(0.55, "#252b31");
    tire.addColorStop(1, "#090c10");

    ctx.fillStyle = tire;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Tire tread
    ctx.strokeStyle = "#737b80";
    ctx.lineWidth = 2;

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(
        Math.cos(a) * (radius - 2),
        Math.sin(a) * (radius - 2)
      );

      ctx.lineTo(
        Math.cos(a) * (radius + 1),
        Math.sin(a) * (radius + 1)
      );

      ctx.stroke();
    }

    // Rim
    const rim = ctx.createRadialGradient(
      -4, -4, 1, 0, 0, radius * 0.65
    );

    rim.addColorStop(0, "#f2d59b");
    rim.addColorStop(0.4, "#9aa7b0");
    rim.addColorStop(1, "#384550");

    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.57, 0, Math.PI * 2);
    ctx.fill();

    // Wheel hub
    ctx.fillStyle = "#202b34";
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Spokes
    ctx.strokeStyle = "#e1e6e9";
    ctx.lineWidth = 2;

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(
        Math.cos(a) * radius * 0.47,
        Math.sin(a) * radius * 0.47
      );
      ctx.stroke();
    }

    ctx.restore();
  }

  drawVehicleDust(x, y, speed) {
    const ctx = this.ctx;

    ctx.save();

    const alpha = Math.min(speed / 35, 0.25);

    ctx.fillStyle = `rgba(210,170,125,${alpha})`;

    for (let i = 0; i < 3; i++) {
      const drift = (this.time * 35 + i * 18) % 35;

      ctx.beginPath();
      ctx.arc(
        x - 30 - drift,
        y + 23 + i * 3,
        3 + drift * 0.12,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    ctx.restore();
  }

  // ---------------------------------
  // COINS AND OBSTACLES
  // ---------------------------------

  getObstacleItems(obstacles) {
    if (!obstacles || typeof obstacles.getItems !== "function") {
      return [];
    }

    const items = obstacles.getItems();

    return Array.isArray(items) ? items : [];
  }

  drawCoins(obstacles) {
    const ctx = this.ctx;
    const items = this.getObstacleItems(obstacles);

    for (const item of items) {
      if (
        item.type !== "coin" &&
        item.type !== "gold" &&
        !item.isCoin
      ) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -50 || x > this.width + 50) continue;

      const pulse = 1 + Math.sin(this.time * 5 + x) * 0.1;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, 1);

      ctx.shadowColor = "#ffd447";
      ctx.shadowBlur = 16;

      ctx.fillStyle = "#ffc928";
      ctx.strokeStyle = "#fff1a4";
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;

      ctx.fillStyle = "#9b6415";
      ctx.font = "bold 12px Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("$", 0, 1);

      ctx.restore();
    }
  }

  drawObstacles(obstacles) {
    const ctx = this.ctx;
    const items = this.getObstacleItems(obstacles);

    for (const item of items) {
      if (
        item.type === "coin" ||
        item.type === "gold" ||
        item.isCoin
      ) continue;

      const x = item.x - this.cameraX;
      const y = item.y - this.cameraY;

      if (x < -100 || x > this.width + 100) continue;

      const w = item.width || 30;
      const h = item.height || 30;

      ctx.save();
      ctx.translate(x, y);

      if (
        item.type === "rock" ||
        item.type === "boulder"
      ) {
        ctx.fillStyle = "#51565c";
        ctx.strokeStyle = "#242b31";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(-w / 2, h / 2);
        ctx.lineTo(-w / 2 + 5, -h / 3);
        ctx.lineTo(0, -h / 2);
        ctx.lineTo(w / 2 - 4, -h / 4);
        ctx.lineTo(w / 2, h / 2);
        ctx.closePath();

        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = "#8d5932";
        ctx.fillRect(-w / 2, -h / 2, w, h);

        ctx.strokeStyle = "#d49a5b";
        ctx.lineWidth = 2;
        ctx.strokeRect(-w / 2, -h / 2, w, h);

        ctx.strokeStyle = "#493020";
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2);
        ctx.lineTo(w / 2, h / 2);
        ctx.moveTo(w / 2, -h / 2);
        ctx.lineTo(-w / 2, h / 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ---------------------------------
  // PARTICLES AND EFFECTS
  // ---------------------------------

  getEffectParticles(effects) {
    if (!effects || typeof effects.getParticles !== "function") {
      return [];
    }

    const particles = effects.getParticles();

    return Array.isArray(particles) ? particles : [];
  }

  drawParticles(effects) {
    const ctx = this.ctx;
    const particles = this.getEffectParticles(effects);

    ctx.save();

    for (const particle of particles) {
      const x = particle.x - this.cameraX;
      const y = particle.y - this.cameraY;

      const size = Math.max(1, particle.size || 4);
      const alpha = Math.max(
        0,
        Math.min(1, particle.alpha ?? particle.life ?? 0.7)
      );

      if (
        x < -50 ||
        x > this.width + 50 ||
        y < -50 ||
        y > this.height + 50
      ) continue;

      const color = particle.color ||
        (particle.type === "spark" ? "#ffcb69" : "#c6a17b");

      ctx.globalAlpha = alpha;

      if (
        particle.type === "spark" ||
        particle.type === "fire"
      ) {
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
      }

      ctx.fillStyle = color;

      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  // ---------------------------------
  // SPEED EFFECTS
  // ---------------------------------

  drawSpeedLines(speed) {
    if (speed < 22) return;

    const ctx = this.ctx;
    const intensity = Math.min((speed - 22) / 50, 0.3);

    ctx.save();

    ctx.globalAlpha = intensity;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;

    for (let i = 0; i < 9; i++) {
      const y = (i * 57 + this.time * 100) % this.height;
      const x = (i * 137 + this.time * 250) % this.width;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 20 - speed * 0.4, y);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawVignette() {
    const ctx = this.ctx;

    const gradient = ctx.createRadialGradient(
      this.width / 2,
      this.height / 2,
      this.height * 0.2,
      this.width / 2,
      this.height / 2,
      this.width * 0.72
    );

    gradient.addColorStop(0, "rgba(0,0,0,0)");
    gradient.addColorStop(1, "rgba(0,0,0,0.32)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  // ---------------------------------
  // SCREEN HUD
  // ---------------------------------

  drawScreenHUD(state = {}) {
    const ctx = this.ctx;

    const speed = state.speed || 0;
    const distance = state.distance || 0;

    ctx.save();

    // Top-left speed panel
    ctx.fillStyle = "rgba(10,18,28,0.72)";
    this.roundRect(ctx, 16, 16, 118, 64, 12);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 25px Arial";
    ctx.textAlign = "left";
    ctx.fillText(String(speed), 29, 48);

    ctx.font = "10px Arial";
    ctx.fillStyle = "#9fb8c9";
    ctx.fillText("KM/H", 31, 66);

    // Distance panel
    ctx.fillStyle = "rgba(10,18,28,0.72)";
    this.roundRect(ctx, 145, 16, 135, 64, 12);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 19px Arial";
    ctx.fillText(String(distance), 158, 47);

    ctx.font = "10px Arial";
    ctx.fillStyle = "#9fb8c9";
    ctx.fillText("DISTANCE", 159, 66);

    // Nitro panel
    const nitro = Math.max(0, Math.min(100, state.nitro ?? 100));

    ctx.fillStyle = "rgba(10,18,28,0.72)";
    this.roundRect(ctx, this.width - 154, 16, 138, 52, 10);
    ctx.fill();

    ctx.fillStyle = "#a9dfff";
    ctx.font = "bold 11px Arial";
    ctx.textAlign = "left";
    ctx.fillText("NITRO", this.width - 140, 34);

    ctx.fillStyle = "#263c50";
    this.roundRect(ctx, this.width - 140, 43, 110, 9, 5);
    ctx.fill();

    ctx.fillStyle = "#31caff";
    this.roundRect(
      ctx,
      this.width - 140,
      43,
      110 * nitro / 100,
      9,
      5
    );
    ctx.fill();

    ctx.restore();
  }

  roundRect(ctx, x, y, width, height, radius) {
    const r = Math.min(radius, width / 2, height / 2);

    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + width - r, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + r);
    ctx.lineTo(x + width, y + height - r);
    ctx.quadraticCurveTo(
      x + width, y + height,
      x + width - r, y + height
    );
    ctx.lineTo(x + r, y + height);
    ctx.quadraticCurveTo(
      x, y + height,
      x, y + height - r
    );
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // ---------------------------------
  // CAMERA EFFECTS
  // ---------------------------------

  triggerShake(amount = 8) {
    this.shake = Math.max(this.shake, amount);
  }

  destroy() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    this.canvas.remove();
  }
}

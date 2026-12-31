
export class ObstacleManager {
  constructor(terrain = null) {
    this.terrain = terrain;
    this.reset();
  }

  reset() {
    this.items = [];

    this.nextSpawnX = 500;
    this.coinsCollected = 0;
    this.lastVehicleX = 0;

    this.seed = 12345;
  }

  random() {
    this.seed =
      (this.seed * 1664525 + 1013904223) %
      4294967296;

    return this.seed / 4294967296;
  }

  getGroundY(x) {
    if (this.terrain?.getHeight) {
      return this.terrain.getHeight(x);
    }

    return 390;
  }

  update(physics, delta) {
    const collected = {
      coins: 0,
      collision: false
    };

    // Spawn obstacles ahead of the vehicle.
    while (this.nextSpawnX < physics.x + 1400) {
      this.spawn(this.nextSpawnX);

      this.nextSpawnX +=
        220 + this.random() * 180;
    }

    for (const item of this.items) {
      if (item.collected) {
        continue;
      }

      const dx = item.x - physics.x;
      const dy = item.y - physics.y;

      // Ignore objects that are far away.
      if (Math.abs(dx) > 100) {
        continue;
      }

      if (item.type === "coin") {
        const coinDistance = Math.hypot(dx, dy);

        if (coinDistance < 48) {
          item.collected = true;

          collected.coins += 1;
          this.coinsCollected++;
        }
      }

      if (item.type === "rock") {
        const horizontalHit = Math.abs(dx) < 48;
        const verticalHit = Math.abs(dy) < 55;

        if (
          horizontalHit &&
          verticalHit &&
          !item.hit
        ) {
          item.hit = true;
          item.collected = true;

          collected.collision = true;

          if (typeof physics.applyCollision === "function") {
            physics.applyCollision(3);
          }
        }
      }
    }

    // Remove collected and old objects.
    this.items = this.items.filter(item => {
      return (
        !item.collected &&
        item.x > physics.x - 250
      );
    });

    this.lastVehicleX = physics.x;

    return collected;
  }

  spawn(x) {
    const coinCount =
      3 + Math.floor(this.random() * 3);

    const groundY = this.getGroundY(x);

    // Spawn a coin trail above the terrain.
    for (let i = 0; i < coinCount; i++) {
      const coinX = x + i * 38;

      const arcHeight =
        Math.sin(
          (i / Math.max(1, coinCount - 1)) * Math.PI
        ) * 45;

      this.items.push({
        type: "coin",
        x: coinX,
        y: groundY - 115 - arcHeight,
        collected: false
      });
    }

    // Occasionally spawn a rock.
    if (this.random() > 0.65) {
      const rockX = x + 220;

      this.items.push({
        type: "rock",
        x: rockX,
        y: this.getGroundY(rockX) - 18,
        collected: false,
        hit: false
      });
    }
  }

  getItems() {
    return this.items;
  }

  getCoinsCollected() {
    return this.coinsCollected;
  }

  destroy() {
    this.items = [];
  }
}

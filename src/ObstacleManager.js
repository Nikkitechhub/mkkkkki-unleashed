
export class ObstacleManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.items = [];
    this.nextSpawnX = 500;
    this.coinsCollected = 0;
    this.lastVehicleX = 0;
  }

  update(physics, delta) {
    const collected = {
      coins: 0,
      collision: false
    };

    while (this.nextSpawnX < physics.x + 1400) {
      this.spawn(this.nextSpawnX);
      this.nextSpawnX += 220 + Math.random() * 180;
    }

    for (const item of this.items) {
      if (item.collected) continue;

      const dx = item.x - physics.x;
      const dy = item.y - physics.y;

      if (Math.abs(dx) < 45 && Math.abs(dy) < 65) {
        if (item.type === "coin") {
          item.collected = true;
          collected.coins += 1;
          this.coinsCollected++;
        } else {
          item.collected = true;
          collected.collision = true;
          physics.applyCollision(3);
        }
      }
    }

    this.items = this.items.filter(
      item => !item.collected && item.x > physics.x - 200
    );

    this.lastVehicleX = physics.x;

    return collected;
  }

  spawn(x) {
    const coinCount = 3 + Math.floor(Math.random() * 3);

    for (let i = 0; i < coinCount; i++) {
      this.items.push({
        type: "coin",
        x: x + i * 38,
        y: 260 - Math.sin(i / coinCount * Math.PI) * 45,
        collected: false
      });
    }

    if (Math.random() > 0.65) {
      this.items.push({
        type: "rock",
        x: x + 220,
        y: 350,
        collected: false
      });
    }
  }

  getItems() {
    return this.items;
  }

  getCoinsCollected() {
    return this.coinsCollected;
  }
}

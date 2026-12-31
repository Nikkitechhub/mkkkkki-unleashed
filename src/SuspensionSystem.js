
export class SuspensionSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.restLength = 35;
    this.springStrength = 0.25;
    this.damping = 0.7;

    this.leftWheelY = 0;
    this.rightWheelY = 0;

    this.compression = 0;
    this.grounded = false;
  }

  update(physics, terrainData, delta) {
    const wheelOffset = 35;

    const leftGround = terrainData.points
      ? this.getGroundHeight(physics.x - wheelOffset, terrainData.points)
      : terrainData.height;

    const rightGround = terrainData.points
      ? this.getGroundHeight(physics.x + wheelOffset, terrainData.points)
      : terrainData.height;

    const ground = (leftGround + rightGround) / 2;

    const targetY = ground - 50;

    const difference = targetY - physics.y;

    this.compression += (
      difference * this.springStrength -
      this.compression * this.damping
    ) * delta;

    const grounded = physics.y >= targetY - 8;

    if (grounded && physics.verticalSpeed > 0) {
      physics.y = targetY;
      physics.verticalSpeed = 0;
      this.compression = 0;
    }

    this.leftWheelY = leftGround;
    this.rightWheelY = rightGround;
    this.grounded = grounded;

    physics.setGrounded(grounded);

    return {
      grounded,
      ground,
      leftWheelY: leftGround,
      rightWheelY: rightGround,
      compression: this.compression
    };
  }

  getGroundHeight(x, points) {
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];

      if (x >= a.x && x <= b.x) {
        const t = (x - a.x) / (b.x - a.x);
        return a.y + (b.y - a.y) * t;
      }
    }

    return 390;
  }
}

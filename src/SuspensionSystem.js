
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

    this.previousGround = null;
    this.groundVelocity = 0;
  }

  update(physics, terrainData, delta) {
    const wheelOffset = 35;

    const points = terrainData?.points || [];

    const leftGround = points.length > 1
      ? this.getGroundHeight(
          physics.x - wheelOffset,
          points
        )
      : (terrainData?.height ?? 390);

    const rightGround = points.length > 1
      ? this.getGroundHeight(
          physics.x + wheelOffset,
          points
        )
      : (terrainData?.height ?? 390);

    const ground = (leftGround + rightGround) / 2;

    // Vehicle's target body position above terrain.
    const targetY = ground - 50;

    const previousY = physics.y;

    const verticalSpeed = physics.verticalSpeed || 0;

    const distanceToGround = targetY - physics.y;

    // Ground contact is only allowed when the vehicle
    // is close to the surface and moving towards it.
    const touchingGround =
      distanceToGround <= 8 &&
      verticalSpeed >= -5;

    if (touchingGround) {
      physics.y = targetY;

      if (physics.verticalSpeed > 0) {
        physics.verticalSpeed = 0;
      }

      this.grounded = true;
      this.compression = 0;
    } else {
      this.grounded = false;

      // Suspension smoothly follows terrain without
      // pulling an airborne vehicle back to the ground.
      const compressionTarget = this.clamp(
        -distanceToGround,
        -20,
        20
      );

      const springForce =
        (compressionTarget - this.compression) *
        this.springStrength;

      const dampingForce =
        this.compression * this.damping;

      this.compression +=
        (springForce - dampingForce) *
        Math.max(delta, 0);
    }

    // Track ground movement for terrain transitions.
    if (
      this.previousGround !== null &&
      delta > 0
    ) {
      this.groundVelocity =
        (ground - this.previousGround) / delta;
    }

    this.previousGround = ground;

    this.leftWheelY = leftGround;
    this.rightWheelY = rightGround;

    if (typeof physics.setGrounded === "function") {
      physics.setGrounded(this.grounded);
    } else {
      physics.onGround = this.grounded;
    }

    return {
      grounded: this.grounded,
      ground,
      targetY,
      leftWheelY: leftGround,
      rightWheelY: rightGround,
      compression: this.compression,
      groundVelocity: this.groundVelocity
    };
  }

  getGroundHeight(x, points) {
    if (!points || points.length === 0) {
      return 390;
    }

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];

      if (x >= a.x && x <= b.x) {
        const segmentWidth = b.x - a.x;

        if (segmentWidth === 0) {
          return a.y;
        }

        const t = (x - a.x) / segmentWidth;

        return a.y + (b.y - a.y) * t;
      }
    }

    if (x < points[0].x) {
      return points[0].y;
    }

    return points[points.length - 1].y;
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }
}

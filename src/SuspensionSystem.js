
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

    this.contactTolerance = 8;
    this.wheelOffset = 35;
    this.bodyOffset = 50;
  }

  update(physics, terrainData, delta) {
    const dt = Math.max(0, delta || 0);

    const points = terrainData?.points || [];

    const leftGround = points.length > 1
      ? this.getGroundHeight(
          physics.x - this.wheelOffset,
          points
        )
      : (terrainData?.height ?? 390);

    const rightGround = points.length > 1
      ? this.getGroundHeight(
          physics.x + this.wheelOffset,
          points
        )
      : (terrainData?.height ?? 390);

    const ground =
      (leftGround + rightGround) / 2;

    const targetY = ground - this.bodyOffset;

    const distanceToGround =
      targetY - physics.y;

    const verticalSpeed =
      physics.verticalSpeed || 0;

    // Do not snap the vehicle to the ground
    // while it is travelling upward.
    const movingUpward = verticalSpeed < -5;

    // Contact is possible only when close to ground
    // and not moving upward.
    const touchingGround =
      !movingUpward &&
      distanceToGround <= this.contactTolerance &&
      physics.y <= targetY + this.contactTolerance;

    if (touchingGround) {
      const wasAirborne = physics.airborne;

      physics.y = targetY;

      if (physics.verticalSpeed > 0) {
        physics.verticalSpeed = 0;
      }

      this.grounded = true;
      this.compression = 0;

      // Preserve landing impact before vertical speed
      // gets reset by the contact resolution.
      if (wasAirborne) {
        physics.landingForce = Math.max(
          physics.landingForce || 0,
          Math.abs(verticalSpeed)
        );
      }
    } else {
      this.grounded = false;

      // Spring visual compression only.
      // It must not pull the vehicle toward terrain.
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
        (springForce - dampingForce) * dt;
    }

    // Track terrain movement.
    if (
      this.previousGround !== null &&
      dt > 0
    ) {
      this.groundVelocity =
        (ground - this.previousGround) / dt;
    }

    this.previousGround = ground;

    this.leftWheelY = leftGround;
    this.rightWheelY = rightGround;

    // Keep physics grounded state synchronized.
    // setGrounded handles landing transition.
    if (
      typeof physics.setGrounded === "function"
    ) {
      physics.setGrounded(this.grounded);
    } else {
      physics.onGround = this.grounded;
      physics.airborne = !this.grounded;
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
        const width = b.x - a.x;

        if (width === 0) {
          return a.y;
        }

        const t = (x - a.x) / width;

        return a.y + (b.y - a.y) * t;
      }
    }

    if (x < points[0].x) {
      return points[0].y;
    }

    return points[points.length - 1].y;
  }

  clamp(value, min, max) {
    return Math.max(
      min,
      Math.min(max, value)
    );
  }
}

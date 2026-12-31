
export class JumpSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.airborne = false;

    this.jumpStartY = 0;
    this.jumpHeight = 0;
    this.airTime = 0;

    this.bestJump = 0;

    this.previousGrounded = true;
    this.landed = false;

    this.landingForce = 0;
  }

  update(physics, terrainData, suspensionData, delta) {
    const grounded = Boolean(suspensionData?.grounded);

    this.landed = false;

    // --------------------------------
    // 1. Detect takeoff
    // --------------------------------

    if (!grounded && this.previousGrounded) {
      this.airborne = true;

      this.jumpStartY = physics.y;
      this.jumpHeight = 0;
      this.airTime = 0;

      this.landingForce = 0;
    }

    // --------------------------------
    // 2. Update airborne movement
    // --------------------------------

    if (this.airborne && !grounded) {
      this.airTime += delta;

      this.jumpHeight = Math.max(
        0,
        this.jumpStartY - physics.y
      );

      this.bestJump = Math.max(
        this.bestJump,
        this.jumpHeight
      );
    }

    // --------------------------------
    // 3. Detect landing
    // --------------------------------

    if (grounded && this.airborne) {
      this.landingForce = Math.abs(
        physics.verticalSpeed || 0
      );

      this.bestJump = Math.max(
        this.bestJump,
        this.jumpHeight
      );

      if (typeof physics.applyLandingDamage === "function") {
        physics.applyLandingDamage(this.landingForce);
      }

      this.airborne = false;
      this.landed = true;

      this.airTime = Math.max(0, this.airTime);
    }

    // --------------------------------
    // 4. Synchronize physics state
    // --------------------------------

    physics.airborne = this.airborne;

    this.previousGrounded = grounded;

    // --------------------------------
    // 5. Return jump information
    // --------------------------------

    return {
      airborne: this.airborne,
      jumpHeight: this.jumpHeight,
      airTime: this.airTime,
      bestJump: this.bestJump,
      landingForce: this.landingForce,
      landed: this.landed
    };
  }

  getStats() {
    return {
      airborne: this.airborne,
      jumpHeight: this.jumpHeight,
      airTime: this.airTime,
      bestJump: this.bestJump
    };
  }
}

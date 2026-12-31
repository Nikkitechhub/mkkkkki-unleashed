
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
  }

  update(physics, terrainData, suspensionData, delta) {
    const grounded = suspensionData.grounded;

    if (!grounded && this.previousGrounded) {
      this.airborne = true;
      this.jumpStartY = physics.y;
      this.jumpHeight = 0;
      this.airTime = 0;
    }

    if (this.airborne) {
      this.airTime += delta;

      this.jumpHeight = Math.max(
        0,
        (this.jumpStartY - physics.y)
      );
    }

    if (grounded && this.airborne) {
      this.bestJump = Math.max(
        this.bestJump,
        this.jumpHeight
      );

      physics.applyLandingDamage(
        Math.abs(physics.verticalSpeed)
      );

      this.airborne = false;
    }

    this.previousGrounded = grounded;

    return {
      airborne: this.airborne,
      jumpHeight: this.jumpHeight,
      airTime: this.airTime,
      bestJump: this.bestJump,
      landed: grounded && !this.airborne
    };
  }
}

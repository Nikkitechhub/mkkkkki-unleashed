
export class VehiclePhysics {
  constructor(suspension) {
    this.suspension = suspension;

    this.gravity = 1200;
    this.acceleration = 480;
    this.brakePower = 650;
    this.maxSpeed = 550;
    this.rotationSpeed = 2.5;

    this.reset();
  }

  reset() {
    this.x = 100;
    this.y = 250;

    this.speed = 0;
    this.verticalSpeed = 0;

    this.angle = 0;
    this.angularVelocity = 0;

    this.fuel = 100;
    this.condition = 100;
    this.nitro = 100;

    this.airborne = false;
    this.onGround = false;

    this.wheelRadius = 30;
    this.vehicleWidth = 100;
    this.vehicleHeight = 42;

    this.distanceTravelled = 0;
  }

  update(controls, terrainData, suspensionData, delta) {
    if (!this.onGround) {
      this.verticalSpeed += this.gravity * delta;
    }

    if (controls.gas && this.fuel > 0) {
      this.speed += this.acceleration * delta;
      this.fuel -= 1.8 * delta;
    }

    if (controls.brake) {
      this.speed -= this.brakePower * delta;
    }

    if (controls.nitro && this.nitro > 0 && this.fuel > 0) {
      this.speed += 350 * delta;
      this.nitro -= 22 * delta;
      this.fuel -= 0.8 * delta;
    } else {
      this.nitro += 5 * delta;
    }

    this.speed *= Math.pow(0.985, delta * 60);

    this.speed = Math.max(
      -120,
      Math.min(this.maxSpeed, this.speed)
    );

    if (controls.leanForward) {
      this.angularVelocity += this.rotationSpeed * delta;
    }

    if (controls.leanBack) {
      this.angularVelocity -= this.rotationSpeed * delta;
    }

    this.angularVelocity *= Math.pow(0.94, delta * 60);

    this.angle += this.angularVelocity * delta;

    if (this.onGround) {
      const targetAngle = terrainData.slope;

      this.angle += (
        targetAngle - this.angle
      ) * Math.min(1, delta * 5);
    }

    const oldX = this.x;

    this.x += this.speed * delta;

    this.y += this.verticalSpeed * delta;

    this.fuel = this.clamp(this.fuel, 0, 100);
    this.nitro = this.clamp(this.nitro, 0, 100);
    this.condition = this.clamp(this.condition, 0, 100);

    this.distanceTravelled += Math.max(0, this.x - oldX);

    if (this.condition <= 0 || this.fuel <= 0) {
      this.speed *= Math.pow(0.92, delta * 60);
    }

    return {
      finished: this.condition <= 0 || this.fuel <= 0,
      distance: this.distanceTravelled
    };
  }

  applyLandingDamage(force) {
    const damage = Math.max(0, (force - 450) * 0.025);

    this.condition = this.clamp(
      this.condition - damage,
      0,
      100
    );
  }

  applyCollision(damage = 5) {
    this.condition = this.clamp(
      this.condition - damage,
      0,
      100
    );
  }

  setGrounded(grounded) {
    this.onGround = grounded;
    this.airborne = !grounded;
  }

  clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  getPosition() {
    return {
      x: this.x,
      y: this.y,
      angle: this.angle
    };
  }
}

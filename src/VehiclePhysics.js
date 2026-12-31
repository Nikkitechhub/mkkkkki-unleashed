
export class VehiclePhysics {
  constructor(suspension) {
    this.suspension = suspension;

    this.gravity = 1200;
    this.acceleration = 480;
    this.brakePower = 650;
    this.maxSpeed = 550;
    this.rotationSpeed = 2.5;

    this.airControl = 1.4;

    // Lower takeoff threshold.
    this.takeoffSpeed = 35;

    // Negative slope means an upward ramp
    // in this game's canvas coordinate system.
    this.rampThreshold = -0.12;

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

    this.previousGround = null;
    this.landingForce = 0;
    this.takeoffCount = 0;
  }

  update(controls, terrainData, suspensionData, delta) {
    const dt = Math.min(
      Math.max(delta, 0),
      1 / 30
    );

    // --------------------------------
    // 1. Acceleration and braking
    // --------------------------------

    if (
      controls.gas &&
      this.fuel > 0 &&
      this.condition > 0
    ) {
      this.speed += this.acceleration * dt;
      this.fuel -= 1.8 * dt;
    }

    if (controls.brake) {
      this.speed -= this.brakePower * dt;
    }

    // --------------------------------
    // 2. Nitro
    // --------------------------------

    if (
      controls.nitro &&
      this.nitro > 0 &&
      this.fuel > 0 &&
      this.condition > 0
    ) {
      this.speed += 350 * dt;
      this.nitro -= 22 * dt;
      this.fuel -= 0.8 * dt;
    } else {
      this.nitro += 5 * dt;
    }

    this.nitro = this.clamp(
      this.nitro,
      0,
      100
    );

    // --------------------------------
    // 3. Speed resistance
    // --------------------------------

    this.speed *= Math.pow(
      0.985,
      dt * 60
    );

    this.speed = this.clamp(
      this.speed,
      -120,
      this.maxSpeed
    );

    // --------------------------------
    // 4. Vehicle rotation
    // --------------------------------

    const rotationMultiplier = this.onGround
      ? 1
      : this.airControl;

    if (controls.leanForward) {
      this.angularVelocity +=
        this.rotationSpeed *
        rotationMultiplier *
        dt;
    }

    if (controls.leanBack) {
      this.angularVelocity -=
        this.rotationSpeed *
        rotationMultiplier *
        dt;
    }

    this.angularVelocity *= Math.pow(
      0.94,
      dt * 60
    );

    this.angle += this.angularVelocity * dt;

    // --------------------------------
    // 5. Detect ramp ahead of vehicle
    // --------------------------------

    const currentSlope =
      terrainData?.slope || 0;

    const frontSlope = this.getSlopeAt(
      this.x + this.vehicleWidth * 0.4,
      terrainData
    );

    const rampSlope = Math.min(
      currentSlope,
      frontSlope
    );

    // --------------------------------
    // 6. Ramp takeoff
    // --------------------------------

    const canTakeoff =
      this.onGround &&
      this.speed >= this.takeoffSpeed &&
      rampSlope <= this.rampThreshold;

    if (canTakeoff) {
      this.onGround = false;
      this.airborne = true;

      const launchPower =
        Math.abs(rampSlope) *
        this.speed *
        1.8;

      this.verticalSpeed = -this.clamp(
        launchPower,
        220,
        520
      );

      this.angularVelocity +=
        rampSlope * 0.5;

      this.takeoffCount++;
    }

    // --------------------------------
    // 7. Gravity
    // --------------------------------

    if (!this.onGround) {
      this.verticalSpeed +=
        this.gravity * dt;

      this.verticalSpeed = Math.min(
        this.verticalSpeed,
        1000
      );
    } else {
      this.verticalSpeed = 0;
    }

    // --------------------------------
    // 8. Vehicle movement
    // --------------------------------

    const oldX = this.x;

    this.x += this.speed * dt;
    this.y += this.verticalSpeed * dt;

    // --------------------------------
    // 9. Terrain alignment
    // --------------------------------

    if (this.onGround && terrainData) {
      const targetAngle =
        terrainData.slope || 0;

      this.angle += (
        targetAngle - this.angle
      ) * Math.min(1, dt * 5);
    }

    // --------------------------------
    // 10. Resource management
    // --------------------------------

    this.fuel = this.clamp(
      this.fuel,
      0,
      100
    );

    this.condition = this.clamp(
      this.condition,
      0,
      100
    );

    this.distanceTravelled += Math.max(
      0,
      this.x - oldX
    );

    if (
      this.condition <= 0 ||
      this.fuel <= 0
    ) {
      this.speed *= Math.pow(
        0.92,
        dt * 60
      );
    }

    return {
      finished:
        this.condition <= 0 ||
        this.fuel <= 0,

      distance: this.distanceTravelled,
      airborne: this.airborne,
      verticalSpeed: this.verticalSpeed,
      speed: this.speed,
      takeoffCount: this.takeoffCount
    };
  }

  // Calculate terrain slope at a given world position.
  getSlopeAt(x, terrainData) {
    const points = terrainData?.points;

    if (!points || points.length < 2) {
      return terrainData?.slope || 0;
    }

    const sample = 20;

    const left = this.getGroundHeight(
      x - sample,
      points
    );

    const right = this.getGroundHeight(
      x + sample,
      points
    );

    return Math.atan2(
      right - left,
      sample * 2
    );
  }

  getGroundHeight(x, points) {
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

    return points.length
      ? points[points.length - 1].y
      : 390;
  }

  setGrounded(grounded) {
    const wasAirborne = this.airborne;

    this.onGround = Boolean(grounded);
    this.airborne = !this.onGround;

    if (this.onGround) {
      if (wasAirborne) {
        this.landingForce = Math.abs(
          this.verticalSpeed
        );
      }

      this.verticalSpeed = 0;
    }
  }

  applyLandingDamage(force) {
    const damage = Math.max(
      0,
      (force - 450) * 0.025
    );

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

  getPosition() {
    return {
      x: this.x,
      y: this.y,
      angle: this.angle
    };
  }

  clamp(value, min, max) {
    return Math.max(
      min,
      Math.min(max, value)
    );
  }
}

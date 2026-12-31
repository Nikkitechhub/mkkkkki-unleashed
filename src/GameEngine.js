
export class GameEngine {
  constructor({
    physics,
    terrain,
    suspension,
    jumpSystem,
    obstacles,
    effects,
    renderer,
    input,
    onUpdate = () => {},
    onFinish = () => {}
  }) {
    this.physics = physics;
    this.terrain = terrain;
    this.suspension = suspension;
    this.jumpSystem = jumpSystem;
    this.obstacles = obstacles;
    this.effects = effects;
    this.renderer = renderer;
    this.input = input;

    this.onUpdate = onUpdate;
    this.onFinish = onFinish;

    this.running = false;
    this.paused = false;
    this.finished = false;

    this.animationId = null;
    this.lastTime = 0;
    this.elapsedTime = 0;

    this.maxRaceTime = 180;
    this.maxDelta = 1 / 30;

    this.state = this.createInitialState();

    this.boundLoop = (timestamp) => this.loop(timestamp);
  }

  createInitialState() {
    return {
      distance: 0,
      coins: 0,
      speed: 0,
      fuel: 100,
      condition: 100,
      nitro: 100,
      bestJump: 0,
      airborne: false
    };
  }

  // --------------------------------
  // START RACE
  // --------------------------------

  start() {
    this.stopLoop();

    this.resetState();

    this.running = true;
    this.paused = false;
    this.finished = false;

    this.lastTime = 0;
    this.elapsedTime = 0;

    this.physics.reset();
    this.terrain.reset();
    this.suspension.reset();
    this.jumpSystem.reset();
    this.obstacles.reset();
    this.effects.reset();

    // Generate initial terrain.
    const initialTerrain = this.terrain.update(
      this.physics.x,
      0
    );

    // Place vehicle directly on the terrain.
    this.physics.y =
      initialTerrain.height - 50;

    // Establish initial ground contact.
    this.suspension.update(
      this.physics,
      initialTerrain,
      0
    );

    this.jumpSystem.previousGrounded =
      this.physics.onGround;

    this.input.enable();

    this.draw();
    this.onUpdate(this.getState());

    this.animationId = requestAnimationFrame(
      this.boundLoop
    );
  }

  resetState() {
    this.state = this.createInitialState();
  }

  // --------------------------------
  // GAME LOOP
  // --------------------------------

  loop(timestamp) {
    if (
      !this.running ||
      this.paused ||
      this.finished
    ) {
      return;
    }

    if (this.lastTime === 0) {
      this.lastTime = timestamp;
    }

    const rawDelta =
      (timestamp - this.lastTime) / 1000;

    const delta = Math.min(
      Math.max(rawDelta, 0),
      this.maxDelta
    );

    this.lastTime = timestamp;
    this.elapsedTime += delta;

    this.update(delta);

    if (this.finished) {
      return;
    }

    this.draw();

    this.onUpdate(this.getState());

    if (this.shouldFinish()) {
      this.finish();
      return;
    }

    this.animationId = requestAnimationFrame(
      this.boundLoop
    );
  }

  // --------------------------------
  // MAIN UPDATE
  // --------------------------------

  update(delta) {
    const controls = this.input.getControls();

    // 1. Update terrain.
    const terrainData = this.terrain.update(
      this.physics.x,
      delta
    );

    // 2. Detect current ground contact BEFORE physics.
    const initialSuspension =
      this.suspension.update(
        this.physics,
        terrainData,
        delta
      );

    // 3. Update vehicle physics.
    const physicsData = this.physics.update(
      controls,
      terrainData,
      initialSuspension,
      delta
    );

    // 4. Detect landing only when descending or grounded.
    let suspensionData;

    if (
      this.physics.airborne &&
      this.physics.verticalSpeed < 0
    ) {
      // Vehicle is moving upward.
      // Do not allow suspension to cancel takeoff.
      suspensionData = {
        grounded: false,
        ground: terrainData.height,
        leftWheelY: terrainData.height,
        rightWheelY: terrainData.height,
        compression: 0
      };
    } else {
      // Vehicle is grounded or moving downward.
      // Landing detection is allowed.
      suspensionData = this.suspension.update(
        this.physics,
        terrainData,
        delta
      );
    }

    // 5. Update jump detection.
    const jumpData = this.jumpSystem.update(
      this.physics,
      terrainData,
      suspensionData,
      delta
    );

    // Synchronize airborne state.
    this.physics.airborne =
      Boolean(jumpData.airborne);

    // 6. Update obstacles.
    const obstacleData = this.obstacles.update(
      this.physics,
      delta
    );

    // 7. Update visual effects.
    this.effects.update(
      this.physics,
      terrainData,
      jumpData,
      delta
    );

    // 8. Update HUD.
    this.updateState(
      physicsData,
      obstacleData
    );

    if (physicsData?.finished) {
      this.finish();
    }
  }

  // --------------------------------
  // HUD STATE
  // --------------------------------

  updateState(physicsData, obstacleData) {
    this.state.distance = Math.max(
      this.state.distance,
      Math.floor(this.physics.x / 10)
    );

    this.state.speed = Math.abs(
      Math.round(this.physics.speed * 3.6)
    );

    this.state.fuel = this.clamp(
      this.physics.fuel,
      0,
      100
    );

    this.state.condition = this.clamp(
      this.physics.condition,
      0,
      100
    );

    this.state.nitro = this.clamp(
      this.physics.nitro,
      0,
      100
    );

    this.state.airborne =
      Boolean(this.jumpSystem.airborne);

    this.state.bestJump = Math.max(
      this.state.bestJump,
      this.jumpSystem.bestJump || 0
    );

    if (obstacleData?.coins) {
      this.state.coins += obstacleData.coins;
    }
  }

  // --------------------------------
  // RENDER
  // --------------------------------

  draw() {
    this.renderer.render({
      state: this.state,
      physics: this.physics,
      terrain: this.terrain,
      suspension: this.suspension,
      jumpSystem: this.jumpSystem,
      obstacles: this.obstacles,
      effects: this.effects
    });
  }

  // --------------------------------
  // PAUSE
  // --------------------------------

  pause() {
    if (
      !this.running ||
      this.paused ||
      this.finished
    ) {
      return;
    }

    this.paused = true;

    this.input.disable();
    this.stopLoop();
  }

  // --------------------------------
  // RESUME
  // --------------------------------

  resume() {
    if (
      !this.running ||
      !this.paused ||
      this.finished
    ) {
      return;
    }

    this.paused = false;
    this.lastTime = 0;

    this.input.enable();

    this.animationId = requestAnimationFrame(
      this.boundLoop
    );
  }

  // --------------------------------
  // RESTART
  // --------------------------------

  restart() {
    this.start();
  }

  // --------------------------------
  // STOP
  // --------------------------------

  stop() {
    this.running = false;
    this.paused = false;
    this.finished = false;

    this.input.disable();
    this.stopLoop();
  }

  stopLoop() {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  // --------------------------------
  // FINISH CONDITIONS
  // --------------------------------

  shouldFinish() {
    return (
      this.state.fuel <= 0 ||
      this.state.condition <= 0 ||
      this.elapsedTime >= this.maxRaceTime
    );
  }

  finish() {
    if (this.finished) {
      return;
    }

    this.finished = true;
    this.running = false;
    this.paused = false;

    this.input.disable();
    this.stopLoop();

    const result = {
      distance: this.state.distance,
      coins: this.state.coins,
      bestJump: Math.round(
        this.state.bestJump
      ),
      speed: this.state.speed,
      fuel: this.state.fuel,
      condition: this.state.condition,
      elapsedTime: this.elapsedTime
    };

    this.onFinish(result);
  }

  // --------------------------------
  // UTILITIES
  // --------------------------------

  getState() {
    return { ...this.state };
  }

  isRunning() {
    return (
      this.running &&
      !this.paused &&
      !this.finished
    );
  }

  clamp(value, min, max) {
    return Math.max(
      min,
      Math.min(max, value)
    );
  }

  destroy() {
    this.stop();
  }
}

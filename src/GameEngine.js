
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

    this.input.enable();

    this.draw();
    this.onUpdate(this.getState());

    this.animationId = requestAnimationFrame(this.boundLoop);
  }

  resetState() {
    this.state = this.createInitialState();
  }

  loop(timestamp) {
    if (!this.running || this.paused || this.finished) {
      return;
    }

    if (this.lastTime === 0) {
      this.lastTime = timestamp;
    }

    const rawDelta = (timestamp - this.lastTime) / 1000;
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

    this.animationId = requestAnimationFrame(this.boundLoop);
  }

  update(delta) {
    const controls = this.input.getControls();

    const terrainData = this.terrain.update(
      this.physics.x,
      delta
    );

    const suspensionData = this.suspension.update(
      this.physics,
      terrainData,
      delta
    );

    const jumpData = this.jumpSystem.update(
      this.physics,
      terrainData,
      suspensionData,
      delta
    );

    const physicsData = this.physics.update(
      controls,
      terrainData,
      suspensionData,
      delta
    );

    const obstacleData = this.obstacles.update(
      this.physics,
      delta
    );

    this.effects.update(
      this.physics,
      terrainData,
      jumpData,
      delta
    );

    this.updateState(
      physicsData,
      obstacleData
    );

    if (physicsData?.finished) {
      this.finish();
    }
  }

  updateState(physicsData, obstacleData) {
    this.state.distance = Math.max(
      this.state.distance,
      Math.floor(this.physics.x / 10)
    );

    this.state.speed = Math.abs(
      Math.round(this.physics.speed * 3.6)
    );

    this.state.fuel = this.clamp(this.physics.fuel, 0, 100);
    this.state.condition = this.clamp(this.physics.condition, 0, 100);
    this.state.nitro = this.clamp(this.physics.nitro, 0, 100);

    this.state.airborne = Boolean(this.physics.airborne);

    this.state.bestJump = Math.max(
      this.state.bestJump,
      this.jumpSystem.bestJump || 0
    );

    if (obstacleData?.coins) {
      this.state.coins += obstacleData.coins;
    }
  }

  draw() {
    this.renderer.render({
      state: this.state,
      physics: this.physics,
      terrain: this.terrain,
      obstacles: this.obstacles,
      effects: this.effects
    });
  }

  pause() {
    if (!this.running || this.paused || this.finished) {
      return;
    }

    this.paused = true;

    this.input.disable();
    this.stopLoop();
  }

  resume() {
    if (!this.running || !this.paused || this.finished) {
      return;
    }

    this.paused = false;
    this.lastTime = 0;

    this.input.enable();

    this.animationId = requestAnimationFrame(
      this.boundLoop
    );
  }

  restart() {
    this.start();
  }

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
      bestJump: Math.round(this.state.bestJump),
      speed: this.state.speed,
      fuel: this.state.fuel,
      condition: this.state.condition,
      elapsedTime: this.elapsedTime
    };

    this.onFinish(result);
  }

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
    return Math.max(min, Math.min(max, value));
  }

  destroy() {
    this.stop();
  }
}

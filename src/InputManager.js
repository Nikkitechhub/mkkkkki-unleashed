
export class InputManager {
  constructor() {
    this.controls = {
      gas: false,
      brake: false,
      leanForward: false,
      leanBack: false,
      nitro: false
    };

    this.enabled = false;
    this.listeners = [];

    this.bindings = [
      ["raceGas", "gas"],
      ["raceBrake", "brake"],
      ["raceLeanForward", "leanForward"],
      ["raceLeanBack", "leanBack"],
      ["raceNitro", "nitro"]
    ];

    this.keyMap = {
      ArrowUp: "gas",
      KeyW: "gas",
      ArrowDown: "brake",
      KeyS: "brake",
      ArrowLeft: "leanBack",
      KeyA: "leanBack",
      ArrowRight: "leanForward",
      KeyD: "leanForward",
      ShiftLeft: "nitro",
      ShiftRight: "nitro",
      Space: "nitro"
    };

    this.onKeyDown = (e) => this.handleKey(e, true);
    this.onKeyUp = (e) => this.handleKey(e, false);
    this.onBlur = () => this.resetControls();

    this.attachEvents();
  }

  attachEvents() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);

    for (const [id, control] of this.bindings) {
      const button = document.getElementById(id);
      if (!button) continue;

      const down = (e) => {
        e.preventDefault();
        if (this.enabled) this.controls[control] = true;
      };

      const up = (e) => {
        e.preventDefault();
        this.controls[control] = false;
      };

      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("lostpointercapture", up);
      button.addEventListener("contextmenu", e => e.preventDefault());

      this.listeners.push(() => {
        button.removeEventListener("pointerdown", down);
        button.removeEventListener("pointerup", up);
        button.removeEventListener("pointercancel", up);
        button.removeEventListener("lostpointercapture", up);
      });
    }
  }

  handleKey(event, pressed) {
    const control = this.keyMap[event.code];

    if (!control) return;

    event.preventDefault();

    if (!this.enabled) return;

    this.controls[control] = pressed;
  }

  enable() {
    this.enabled = true;
    this.resetControls();
  }

  disable() {
    this.enabled = false;
    this.resetControls();
  }

  resetControls() {
    for (const key of Object.keys(this.controls)) {
      this.controls[key] = false;
    }
  }

  getControls() {
    return { ...this.controls };
  }

  destroy() {
    this.disable();

    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);

    this.listeners.forEach(remove => remove());
    this.listeners = [];
  }
}

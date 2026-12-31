
import { GameEngine } from "./GameEngine.js";
import { InputManager } from "./InputManager.js";
import { TerrainGenerator } from "./TerrainGenerator.js";
import { VehiclePhysics } from "./VehiclePhysics.js";
import { SuspensionSystem } from "./SuspensionSystem.js";
import { JumpSystem } from "./JumpSystem.js";
import { ObstacleManager } from "./ObstacleManager.js";
import { EffectsSystem } from "./EffectsSystem.js";
import { Renderer } from "./Renderer.js";

const $ = (id) => document.getElementById(id);

class MayhemUnleashed {
  constructor() {
    this.coins = this.loadNumber("mayhemCoins", 500);
    this.premium = this.loadNumber("mayhemPremium", 10);
    this.bestDistance = this.loadNumber("mayhemBest", 0);
    this.racesPlayed = this.loadNumber("mayhemRaces", 0);
    this.missionsCompleted = this.loadNumber("mayhemMissions", 0);

    this.selectedVehicle = 0;
    this.selectedWorld = "forest";

    this.vehicleNames = [
      "Mud Crusher",
      "Rock Beast",
      "Thunder X",
      "Desert Fang"
    ];

    this.vehicleIcons = ["🚙", "🛻", "🚚", "🏎️"];

    this.upgrades = {
      engine: 1,
      suspension: 1,
      tires: 1,
      jump: 1,
      armor: 1
    };

    this.raceActive = false;
    this.soundEnabled = true;
    this.musicEnabled = true;
    this.shakeEnabled = true;

    this.engine = null;
    this.input = null;
    this.renderer = null;

    this.init();
  }

  loadNumber(key, fallback) {
    const value = Number(localStorage.getItem(key));
    return Number.isFinite(value) ? value : fallback;
  }

  save() {
    localStorage.setItem("mayhemCoins", this.coins);
    localStorage.setItem("mayhemPremium", this.premium);
    localStorage.setItem("mayhemBest", this.bestDistance);
    localStorage.setItem("mayhemRaces", this.racesPlayed);
    localStorage.setItem("mayhemMissions", this.missionsCompleted);
  }

  init() {
    this.createModules();
    this.setupButtons();
    this.setupSettings();
    this.updateWallet();
    this.updateStats();
    this.updateGarage();
    this.updateProfile();

    this.showScreen("mainMenu");
    this.hideLoading();
  }

  createModules() {
    const container = $("raceGameContainer");

    if (!container) {
      console.error("Missing #raceGameContainer in index.html");
      return;
    }

    this.terrain = new TerrainGenerator();
    this.suspension = new SuspensionSystem();
    this.physics = new VehiclePhysics(this.suspension);
    this.jumpSystem = new JumpSystem();
    this.obstacles = new ObstacleManager();
    this.effects = new EffectsSystem();

    this.renderer = new Renderer(container);
    this.input = new InputManager();

    this.engine = new GameEngine({
      physics: this.physics,
      terrain: this.terrain,
      suspension: this.suspension,
      jumpSystem: this.jumpSystem,
      obstacles: this.obstacles,
      effects: this.effects,
      renderer: this.renderer,
      input: this.input,

      onUpdate: (state) => {
        this.updateRaceHUD(state);
      },

      onFinish: (result) => {
        this.finishRace(result);
      }
    });
  }

  setupButtons() {
    this.bind("enterArenaButton", "click", () => {
      this.showScreen("worldScreen");
    });

    this.bind("openGarageButton", "click", () => {
      this.showScreen("garageScreen");
      this.updateGarage();
    });

    this.bind("profileButton", "click", () => {
      this.showScreen("profileScreen");
      this.updateProfile();
    });

    this.bind("previousVehicle", "click", () => {
      this.changeVehicle(-1);
    });

    this.bind("nextVehicle", "click", () => {
      this.changeVehicle(1);
    });

    this.bind("startRaceButton", "click", () => {
      this.startRace();
    });

    this.bind("pauseRaceButton", "click", () => {
      this.pauseRace();
    });

    this.bind("resumeRace", "click", () => {
      this.resumeRace();
    });

    this.bind("restartRace", "click", () => {
      this.hideModal("pauseScreen");
      this.startRace();
    });

    this.bind("quitRace", "click", () => {
      this.engine.stop();
      this.raceActive = false;
      this.hideModal("pauseScreen");
      this.showScreen("mainMenu");
    });

    this.bind("continueButton", "click", () => {
      this.hideModal("resultsScreen");
      this.showScreen("worldScreen");
    });

    this.bind("resultGarageButton", "click", () => {
      this.hideModal("resultsScreen");
      this.showScreen("garageScreen");
      this.updateGarage();
    });

    this.bind("upgradeEngine", "click", () => {
      this.upgrade("engine");
    });

    this.bind("upgradeSuspension", "click", () => {
      this.upgrade("suspension");
    });

    this.bind("upgradeTires", "click", () => {
      this.upgrade("tires");
    });

    this.bind("upgradeJump", "click", () => {
      this.upgrade("jump");
    });

    this.bind("upgradeArmor", "click", () => {
      this.upgrade("armor");
    });

    this.bind("repairVehicle", "click", () => {
      this.repairVehicle();
    });

    this.bind("paintVehicle", "click", () => {
      this.notify("Paint Shop", "More paint styles coming soon!");
    });

    this.bind("soundToggle", "change", (e) => {
      this.soundEnabled = e.target.checked;
    });

    this.bind("musicToggle", "change", (e) => {
      this.musicEnabled = e.target.checked;
    });

    this.bind("shakeToggle", "change", (e) => {
      this.shakeEnabled = e.target.checked;
    });

    document.querySelectorAll(".vehicle-card").forEach((card, index) => {
      card.addEventListener("click", () => {
        if (card.classList.contains("locked")) {
          this.notify("Vehicle Locked", "This vehicle is locked.");
          return;
        }

        this.selectedVehicle = index % this.vehicleNames.length;
        this.updateGarage();
      });
    });

    document.querySelectorAll(".world-card").forEach((card) => {
      card.addEventListener("click", () => {
        if (card.classList.contains("locked")) {
          this.notify("World Locked", "This world is currently locked.");
          return;
        }

        document.querySelectorAll(".world-card").forEach(item => {
          item.classList.remove("selected");
        });

        card.classList.add("selected");
        this.selectedWorld = card.dataset.world || "forest";

        const name = card.querySelector("h2")?.textContent || "Forest Run";

        if ($("selectedWorldName")) {
          $("selectedWorldName").textContent = name;
        }
      });
    });

    this.bind("playerName", "change", (e) => {
      localStorage.setItem("mayhemPlayerName", e.target.value);
      this.updateProfile();
    });
  }

  bind(id, event, callback) {
    const element = $(id);

    if (element) {
      element.addEventListener(event, callback);
    }
  }

  showScreen(id) {
    document.querySelectorAll(".screen").forEach(screen => {
      screen.classList.remove("active");
    });

    const target = $(id);

    if (target) {
      target.classList.add("active");
    }

    if ($("mainFooter")) {
      $("mainFooter").style.display =
        id === "raceScreen" ? "none" : "";
    }
  }

  showModal(id) {
    const modal = $(id);
    if (modal) modal.classList.add("active");
  }

  hideModal(id) {
    const modal = $(id);
    if (modal) modal.classList.remove("active");
  }

  hideLoading() {
    const loading = $("loadingScreen");

    if (loading) {
      loading.classList.remove("active");
      loading.style.display = "none";
    }
  }

  updateWallet() {
    if ($("coinBalance")) {
      $("coinBalance").textContent = this.coins;
    }

    if ($("premiumBalance")) {
      $("premiumBalance").textContent = this.premium;
    }
  }

  updateStats() {
    if ($("bestDistance")) {
      $("bestDistance").textContent = this.bestDistance;
    }

    if ($("racesPlayed")) {
      $("racesPlayed").textContent = this.racesPlayed;
    }

    if ($("missionsCompleted")) {
      $("missionsCompleted").textContent = this.missionsCompleted;
    }
  }

  changeVehicle(direction) {
    this.selectedVehicle =
      (this.selectedVehicle + direction + this.vehicleNames.length) %
      this.vehicleNames.length;

    this.updateGarage();
  }

  updateGarage() {
    const name = this.vehicleNames[this.selectedVehicle];
    const icon = this.vehicleIcons[this.selectedVehicle];

    if ($("garageVehicleName")) {
      $("garageVehicleName").textContent = name;
    }

    if ($("garageVehiclePreview")) {
      $("garageVehiclePreview").textContent = icon;
    }

    document.querySelectorAll(".vehicle-card").forEach((card, index) => {
      card.classList.toggle(
        "selected",
        index === this.selectedVehicle
      );
    });

    this.updateUpgradeDisplay();
  }

  upgrade(type) {
    const level = this.upgrades[type] || 1;
    const cost = level * 100;

    if (level >= 10) {
      this.notify("MAX LEVEL", "This upgrade is already maxed out.");
      return;
    }

    if (this.coins < cost) {
      this.notify("Not Enough Coins", "Earn more coins by racing.");
      return;
    }

    this.coins -= cost;
    this.upgrades[type]++;

    this.save();
    this.updateWallet();
    this.updateUpgradeDisplay();

    this.notify("Upgrade Complete", `${type} upgraded to level ${this.upgrades[type]}.`);
  }

  updateUpgradeDisplay() {
    const mapping = {
      engine: "upgradeEngine",
      suspension: "upgradeSuspension",
      tires: "upgradeTires",
      jump: "upgradeJump",
      armor: "upgradeArmor"
    };

    for (const [type, id] of Object.entries(mapping)) {
      const button = $(id);
      if (!button) continue;

      const level = this.upgrades[type];
      const cost = level * 100;

      button.textContent =
        level >= 10 ? "MAX LEVEL" : `UPGRADE - ${cost} COINS`;

      const item = button.closest(".upgrade-item");
      const fill = item?.querySelector(".progress-fill");

      if (fill) {
        fill.style.width = `${level * 10}%`;
      }

      const info = item?.querySelector(".upgrade-info strong");

      if (info) {
        info.textContent = `LEVEL ${level}`;
      }
    }
  }

  repairVehicle() {
    if (this.coins < 100) {
      this.notify("Not Enough Coins", "Repair costs 100 coins.");
      return;
    }

    this.coins -= 100;
    this.save();
    this.updateWallet();

    this.notify("Vehicle Repaired", "Your vehicle is ready for racing.");
  }

  startRace() {
    if (!this.engine) return;

    this.hideModal("pauseScreen");
    this.hideModal("resultsScreen");

    this.showScreen("raceScreen");

    this.raceActive = true;

    this.engine.start();

    this.notify("Race Started", "Good luck, driver!");
  }

  pauseRace() {
    if (!this.engine || !this.engine.isRunning()) return;

    this.engine.pause();
    this.showModal("pauseScreen");
  }

  resumeRace() {
    this.hideModal("pauseScreen");

    if (this.engine) {
      this.engine.resume();
    }
  }

  updateRaceHUD(state) {
    this.setText("raceSpeed", state.speed);
    this.setText("raceDistance", state.distance);
    this.setText("raceCoins", state.coins);

    this.setBar("fuelBar", state.fuel);
    this.setBar("conditionBar", state.condition);
    this.setBar("nitroBar", state.nitro);
  }

  setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  setBar(id, value) {
    const element = $(id);
    if (!element) return;

    const percentage = Math.max(0, Math.min(100, value));
    element.style.width = `${percentage}%`;
  }

  finishRace(result) {
    this.raceActive = false;

    this.racesPlayed++;

    this.coins += result.coins;

    this.bestDistance = Math.max(
      this.bestDistance,
      result.distance
    );

    if (result.distance >= 1000) {
      this.missionsCompleted++;
    }

    this.save();
    this.updateWallet();
    this.updateStats();
    this.updateProfile();

    this.setText("resultDistance", result.distance);
    this.setText("resultCoins", result.coins);
    this.setText("resultJump", result.bestJump);

    this.setText(
      "resultTitle",
      result.distance >= 1000 ? "GREAT RACE!" : "RACE COMPLETE"
    );

    this.showModal("resultsScreen");
  }

  updateProfile() {
    const name =
      localStorage.getItem("mayhemPlayerName") || "Rookie Driver";

    if ($("playerName") && document.activeElement !== $("playerName")) {
      $("playerName").value = name;
    }

    this.setText("profileRaces", this.racesPlayed);
    this.setText("profileDistance", this.bestDistance);
    this.setText("profileCoins", this.coins);
  }

  setupSettings() {
    const sound = $("soundToggle");
    const music = $("musicToggle");
    const shake = $("shakeToggle");

    if (sound) sound.checked = this.soundEnabled;
    if (music) music.checked = this.musicEnabled;
    if (shake) shake.checked = this.shakeEnabled;
  }

  notify(title, message) {
    const container = $("notificationContainer");
    if (!container) return;

    const notification = $("gameNotification");

    if (!notification) return;

    this.setText("notificationTitle", title);
    this.setText("notificationMessage", message);

    notification.classList.add("show");

    clearTimeout(this.notifyTimer);

    this.notifyTimer = setTimeout(() => {
      notification.classList.remove("show");
    }, 2500);
  }

  destroy() {
    if (this.engine) this.engine.destroy();
    if (this.input) this.input.destroy();
    if (this.renderer) this.renderer.destroy();

    clearTimeout(this.notifyTimer);
  }
}

window.addEventListener("DOMContentLoaded", () => {
  window.mayhemGame = new MayhemUnleashed();
});

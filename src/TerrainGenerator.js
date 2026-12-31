
export class TerrainGenerator {
  constructor() {
    this.segmentSize = 100;
    this.seed = 42;
    this.reset();
  }

  reset() {
    this.seed = 42;
    this.offset = 0;
    this.lastX = -100;
    this.points = [];

    for (let x = -200; x <= 1500; x += 50) {
      this.points.push({
        x,
        y: this.generateHeight(x)
      });
    }
  }

  random() {
    this.seed = (this.seed * 1664525 + 1013904223) % 4294967296;
    return this.seed / 4294967296;
  }

  generateHeight(x) {
    const wave1 = Math.sin(x * 0.002) * 75;
    const wave2 = Math.sin(x * 0.006) * 24;
    const wave3 = Math.sin(x * 0.012) * 9;

    return 390 + wave1 + wave2 + wave3;
  }

  update(vehicleX, delta) {
    this.offset = vehicleX;

    const requiredX = vehicleX + 1200;

    while (this.lastX < requiredX) {
      this.lastX += 50;

      this.points.push({
        x: this.lastX,
        y: this.generateHeight(this.lastX)
      });
    }

    while (
      this.points.length > 0 &&
      this.points[0].x < vehicleX - 1000
    ) {
      this.points.shift();
    }

    const current = this.getHeight(vehicleX);

    return {
      height: current,
      slope: this.getSlope(vehicleX),
      points: this.points,
      worldX: vehicleX,
      delta
    };
  }

  getHeight(x) {
    const index = this.findSegment(x);

    if (index < 0 || index >= this.points.length - 1) {
      return this.generateHeight(x);
    }

    const a = this.points[index];
    const b = this.points[index + 1];

    const t = (x - a.x) / (b.x - a.x);

    return a.y + (b.y - a.y) * t;
  }

  findSegment(x) {
    for (let i = 0; i < this.points.length - 1; i++) {
      if (
        x >= this.points[i].x &&
        x <= this.points[i + 1].x
      ) {
        return i;
      }
    }

    return -1;
  }

  getSlope(x) {
    const difference = this.getHeight(x + 5) - this.getHeight(x - 5);
    return Math.atan2(difference, 10);
  }

  getGround(x) {
    return this.getHeight(x);
  }

  getPoints() {
    return this.points;
  }

  getSegmentAt(x) {
    const index = this.findSegment(x);

    if (index < 0) return null;

    return {
      start: this.points[index],
      end: this.points[index + 1]
    };
  }
}


export class TerrainGenerator {
  constructor() {
    this.segmentSize = 50;
    this.seed = 42;

    this.rampPeriod = 1800;
    this.rampHeight = 110;

    this.reset();
  }

  reset() {
    this.seed = 42;
    this.offset = 0;
    this.points = [];

    for (
      let x = -200;
      x <= 1500;
      x += this.segmentSize
    ) {
      this.points.push({
        x,
        y: this.generateHeight(x)
      });
    }

    // IMPORTANT: Continue from the last existing point.
    this.lastX = this.points[this.points.length - 1].x;
  }

  random() {
    this.seed =
      (this.seed * 1664525 + 1013904223) %
      4294967296;

    return this.seed / 4294967296;
  }

  smoothStep(t) {
    t = Math.max(0, Math.min(1, t));

    return t * t * (3 - 2 * t);
  }

  // Repeating ramp profile.
  // Canvas Y increases downward, so negative height
  // creates an elevated ramp.
  rampShape(x) {
    const period = this.rampPeriod;

    const position =
      ((x % period) + period) % period;

    const height = this.rampHeight;

    // Flat approach.
    if (position < 300) {
      return 0;
    }

    // Upward ramp.
    if (position < 650) {
      const t = (position - 300) / 350;

      return -height * this.smoothStep(t);
    }

    // Ramp top.
    if (position < 780) {
      return -height;
    }

    // Downward landing slope.
    if (position < 1130) {
      const t = (position - 780) / 350;

      return -height * (
        1 - this.smoothStep(t)
      );
    }

    // Flat terrain after landing.
    return 0;
  }

  generateHeight(x) {
    const wave1 = Math.sin(x * 0.0018) * 65;
    const wave2 = Math.sin(x * 0.0045) * 22;
    const wave3 = Math.sin(x * 0.009) * 8;

    const ramp = this.rampShape(x);

    return (
      390 +
      wave1 +
      wave2 +
      wave3 +
      ramp
    );
  }

  update(vehicleX, delta) {
    this.offset = vehicleX;

    const requiredX = vehicleX + 1400;

    // Generate new points in correct order.
    while (this.lastX < requiredX) {
      this.lastX += this.segmentSize;

      this.points.push({
        x: this.lastX,
        y: this.generateHeight(this.lastX)
      });
    }

    // Keep enough terrain behind the vehicle.
    while (
      this.points.length > 2 &&
      this.points[1].x < vehicleX - 1000
    ) {
      this.points.shift();
    }

    return {
      height: this.getHeight(vehicleX),
      slope: this.getSlope(vehicleX),
      points: this.points,
      worldX: vehicleX,
      delta
    };
  }

  getHeight(x) {
    const index = this.findSegment(x);

    if (index < 0) {
      return this.generateHeight(x);
    }

    const a = this.points[index];
    const b = this.points[index + 1];

    const width = b.x - a.x;

    if (width === 0) {
      return a.y;
    }

    const t = (x - a.x) / width;

    return a.y + (b.y - a.y) * t;
  }

  findSegment(x) {
    if (
      this.points.length < 2 ||
      x < this.points[0].x ||
      x > this.points[this.points.length - 1].x
    ) {
      return -1;
    }

    let low = 0;
    let high = this.points.length - 1;

    while (low < high - 1) {
      const middle = Math.floor((low + high) / 2);

      if (this.points[middle].x <= x) {
        low = middle;
      } else {
        high = middle;
      }
    }

    return low;
  }

  getSlope(x) {
    const sampleDistance = 20;

    const left = this.getHeight(
      x - sampleDistance
    );

    const right = this.getHeight(
      x + sampleDistance
    );

    const slopeValue =
      (right - left) / (sampleDistance * 2);

    return Math.atan(slopeValue);
  }

  getGround(x) {
    return this.getHeight(x);
  }

  getPoints() {
    return this.points;
  }

  getSegmentAt(x) {
    const index = this.findSegment(x);

    if (index < 0) {
      return null;
    }

    return {
      start: this.points[index],
      end: this.points[index + 1]
    };
  }

  getTerrainInfo(x) {
    return {
      height: this.getHeight(x),
      slope: this.getSlope(x),
      segment: this.getSegmentAt(x)
    };
  }
}

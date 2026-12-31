
export class TerrainGenerator {
  constructor() {
    this.segmentSize = 50;
    this.seed = 42;
    this.reset();
  }

  reset() {
    this.seed = 42;
    this.offset = 0;
    this.lastX = -100;
    this.points = [];

    for (let x = -200; x <= 1500; x += this.segmentSize) {
      this.points.push({
        x,
        y: this.generateHeight(x)
      });
    }
  }

  random() {
    this.seed =
      (this.seed * 1664525 + 1013904223) %
      4294967296;

    return this.seed / 4294967296;
  }

  // Smooth terrain with hills, valleys and ramps.
  generateHeight(x) {
    const wave1 = Math.sin(x * 0.0018) * 75;
    const wave2 = Math.sin(x * 0.0045) * 28;
    const wave3 = Math.sin(x * 0.009) * 12;

    // Occasional smooth ramp sections.
    const ramp1 = this.rampShape(x, 1800, 500, 65);
    const ramp2 = this.rampShape(x, 4200, 600, 85);
    const ramp3 = this.rampShape(x, 7200, 550, 70);

    return (
      390 +
      wave1 +
      wave2 +
      wave3 +
      ramp1 +
      ramp2 +
      ramp3
    );
  }

  rampShape(x, center, width, height) {
    const distance = Math.abs(x - center);

    if (distance >= width) {
      return 0;
    }

    const progress = distance / width;

    // Smooth raised ramp profile.
    return height * Math.pow(
      1 - progress * progress,
      2
    );
  }

  update(vehicleX, delta) {
    this.offset = vehicleX;

    const requiredX = vehicleX + 1400;

    while (this.lastX < requiredX) {
      this.lastX += this.segmentSize;

      this.points.push({
        x: this.lastX,
        y: this.generateHeight(this.lastX)
      });
    }

    // Remove terrain far behind the vehicle.
    while (
      this.points.length > 0 &&
      this.points[0].x < vehicleX - 1000
    ) {
      this.points.shift();
    }

    const currentHeight = this.getHeight(vehicleX);

    return {
      height: currentHeight,
      slope: this.getSlope(vehicleX),
      points: this.points,
      worldX: vehicleX,
      delta
    };
  }

  getHeight(x) {
    const index = this.findSegment(x);

    if (
      index < 0 ||
      index >= this.points.length - 1
    ) {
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

    if (
      this.points.length < 2 ||
      x < this.points[0].x ||
      x > this.points[this.points.length - 1].x
    ) {
      return -1;
    }

    return low;
  }

  getSlope(x) {
    const sampleDistance = 10;

    const left = this.getHeight(x - sampleDistance);
    const right = this.getHeight(x + sampleDistance);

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

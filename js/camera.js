// Axonometric projection. The same basis drives drawing, controls and picking.
export class Camera {
  constructor() {
    this.x = this.y = 0;
    this.zoom = 1;
    this.setLens(true);
  }

  setLens(outdoor) {
    const a = (outdoor ? 29 : 23) * Math.PI / 180;
    this.c = Math.cos(a);
    this.s = Math.sin(a);
    this.pitch = outdoor ? .63 : .69;
    this.zoom = 1;
    this.entry = 1;
  }

  screen(dx, dy) {
    return { x: dx*this.c - dy*this.s, y: (dx*this.s + dy*this.c)*this.pitch };
  }

  world(x, y) {
    return { x: this.c*x + this.s*y/this.pitch, y: -this.s*x + this.c*y/this.pitch };
  }

  direction(v) {
    const offset = this.world(v.x, v.y);
    const mag = Math.hypot(v.x,v.y) / (Math.hypot(offset.x,offset.y) || 1);
    return {x:offset.x*mag, y:offset.y*mag};
  }
}

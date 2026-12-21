
export class Player {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.z = 0;
    this.yaw = 0;

    this.radius = 0.45;
    this.height = 1.8;

    this.speed = 6.5;
    this.sprintMultiplier = 1.55;
    this.jumpForce = 7.5;
    this.gravity = -20;

    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.isSprinting = false;

    this.state = 'onFoot';
    this.vehicle = null;
  }

  setPosition(x, y, z) {
    this.x = x;
    this.y = y;
    this.z = z;
  }

  updateOnFoot(input, collisionWorld, delta) {
    if (this.state !== 'onFoot') return;

    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);

    let dx = input.moveX * cos + input.moveZ * sin;
    let dz = -input.moveX * sin + input.moveZ * cos;

    const len = Math.hypot(dx, dz);

    if (len > 1) {
      dx /= len;
      dz /= len;
    }

    this.isSprinting = input.sprint && len > 0.1;

    const currentSpeed = this.speed *
      (this.isSprinting ? this.sprintMultiplier : 1);

    const nextX = this.x + dx * currentSpeed * delta;
    const nextZ = this.z + dz * currentSpeed * delta;

    const resolved = collisionWorld.resolvePlayer(
      nextX,
      nextZ,
      this.radius
    );

    this.x = resolved.x;
    this.z = resolved.z;

    if (input.consumeJump() && this.isGrounded) {
      this.verticalVelocity = this.jumpForce;
      this.isGrounded = false;
    }

    this.verticalVelocity += this.gravity * delta;
    this.y += this.verticalVelocity * delta;

    if (this.y <= resolved.groundHeight) {
      this.y = resolved.groundHeight;
      this.verticalVelocity = 0;
      this.isGrounded = true;
    }
  }

  enterVehicle(vehicle) {
    this.state = 'inVehicle';
    this.vehicle = vehicle;
  }

  exitVehicle() {
    if (!this.vehicle) return;

    this.state = 'onFoot';

    this.x = this.vehicle.x +
      Math.cos(this.vehicle.yaw) * 2.2;

    this.z = this.vehicle.z +
      Math.sin(this.vehicle.yaw) * 2.2;

    this.vehicle = null;
  }
}

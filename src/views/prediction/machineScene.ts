/** 摇奖机穹顶球群的 Canvas 2D 轻量伪物理；仅视觉展示，不参与号码计算。 */

interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
}

export interface MachineScene {
  resize(): void;
  frame(dtMs: number, mixing: boolean): void;
  draw(): void;
  dispose(): void;
}

const RED_COUNT = 33;
const BLUE_COUNT = 16;
const BALL_COUNT = RED_COUNT + BLUE_COUNT;
const MAX_SPEED = 460;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

export function createMachineScene(canvas: HTMLCanvasElement): MachineScene {
  const context = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;
  let balls: Ball[] = [];
  let redColor = '#d4553a';
  let blueColor = '#00d4ff';
  let clock = 0;

  function readColors(): void {
    const styles = getComputedStyle(canvas);
    const red = styles.getPropertyValue('--color-ball-red').trim();
    const blue = styles.getPropertyValue('--color-ball-blue').trim();
    if (red !== '') redColor = red;
    if (blue !== '') blueColor = blue;
  }

  function layout(): void {
    const rect = canvas.getBoundingClientRect();
    const nextWidth = Math.max(1, Math.round(rect.width));
    const nextHeight = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const bitmapWidth = Math.max(1, Math.round(nextWidth * dpr));
    const bitmapHeight = Math.max(1, Math.round(nextHeight * dpr));
    if (nextWidth === width && nextHeight === height && bitmapWidth === canvas.width) return;

    width = nextWidth;
    height = nextHeight;
    canvas.width = bitmapWidth;
    canvas.height = bitmapHeight;
    context?.setTransform(dpr, 0, 0, dpr, 0, 0);

    const centerX = width / 2;
    const centerY = height / 2;
    const limit = Math.max(8, Math.min(width, height) / 2 - 2);
    const radius = Math.max(4.5, Math.min(8.5, limit * 0.085));
    balls = Array.from({ length: BALL_COUNT }, (_, index) => {
      const ring = Math.sqrt((index + 0.5) / BALL_COUNT) * Math.max(1, limit - radius * 2);
      const angle = index * GOLDEN_ANGLE;
      return {
        x: centerX + Math.cos(angle) * ring,
        y: centerY + Math.sin(angle) * ring,
        vx: 0,
        vy: 0,
        radius,
        color: index < RED_COUNT ? redColor : blueColor,
      };
    });
    clock = 0;
  }

  function frame(dtMs: number, mixing: boolean): void {
    if (balls.length === 0) return;
    const dt = Math.min(Math.max(dtMs, 0), 40) / 1000;
    if (dt === 0) return;
    const centerX = width / 2;
    const centerY = height / 2;
    const limit = Math.max(8, Math.min(width, height) / 2 - 2);

    if (mixing) {
      clock += dt;
      for (let index = 0; index < balls.length; index += 1) {
        const ball = balls[index] as Ball;
        const swirl = Math.sin(clock * 5 + index * 0.7) * 300;
        ball.vx += (swirl + (centerX - ball.x) * 0.6) * dt;
        ball.vy += (-520 + (centerY - ball.y) * 0.5 + Math.cos(clock * 4 + index) * 120) * dt;
        ball.vx *= 0.99;
        ball.vy *= 0.99;
      }
    } else {
      for (const ball of balls) {
        ball.vx *= 0.985;
        ball.vy += 820 * dt;
      }
    }

    for (const ball of balls) {
      const speed = Math.hypot(ball.vx, ball.vy);
      if (speed > MAX_SPEED) {
        ball.vx = (ball.vx / speed) * MAX_SPEED;
        ball.vy = (ball.vy / speed) * MAX_SPEED;
      }
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
    }

    for (let i = 0; i < balls.length; i += 1) {
      const a = balls[i] as Ball;
      for (let j = i + 1; j < balls.length; j += 1) {
        const b = balls[j] as Ball;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distance = Math.hypot(dx, dy);
        const minimum = a.radius + b.radius;
        if (distance === 0 || distance >= minimum) continue;
        const nx = dx / distance;
        const ny = dy / distance;
        const overlap = (minimum - distance) / 2;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;
        const relative = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (relative < 0) continue;
        const impulse = relative * 0.9;
        a.vx += nx * impulse;
        a.vy += ny * impulse;
        b.vx -= nx * impulse;
        b.vy -= ny * impulse;
      }
    }

    for (const ball of balls) {
      const dx = ball.x - centerX;
      const dy = ball.y - centerY;
      const distance = Math.hypot(dx, dy);
      const maximum = limit - ball.radius;
      if (distance <= maximum || distance === 0) continue;
      const nx = dx / distance;
      const ny = dy / distance;
      ball.x = centerX + nx * maximum;
      ball.y = centerY + ny * maximum;
      const normalSpeed = ball.vx * nx + ball.vy * ny;
      if (normalSpeed > 0) {
        ball.vx -= 1.75 * normalSpeed * nx;
        ball.vy -= 1.75 * normalSpeed * ny;
        ball.vx *= 0.85;
        ball.vy *= 0.85;
      }
    }
  }

  function draw(): void {
    if (context === null || width === 0) return;
    context.clearRect(0, 0, width, height);
    for (const ball of balls) {
      context.beginPath();
      context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      context.fillStyle = ball.color;
      context.fill();
      context.beginPath();
      context.arc(
        ball.x - ball.radius * 0.3,
        ball.y - ball.radius * 0.35,
        ball.radius * 0.32,
        0,
        Math.PI * 2,
      );
      context.fillStyle = 'rgba(255, 255, 255, 0.35)';
      context.fill();
    }
  }

  function resize(): void {
    readColors();
    layout();
  }

  function dispose(): void {
    balls = [];
  }

  return { resize, frame, draw, dispose };
}

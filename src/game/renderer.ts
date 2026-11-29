import {
  BACKDROP_PATHS,
  BASKET_ROW_Y,
  BEAM_HOOK_Y,
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from './levels';
import {
  BackdropTheme,
  FallingItem,
  FloatingText,
  GroundSplat,
  OverheadBasket,
  Particle,
  PlayerState,
} from './types';

export interface RenderContextState {
  backdrop: BackdropTheme;
  baskets: OverheadBasket[];
  items: FallingItem[];
  player: PlayerState;
  particles: Particle[];
  splats: GroundSplat[];
  floatingTexts: FloatingText[];
  shakeX: number;
  shakeY: number;
  damageFlash: number;
  time: number;
  showDangerHint: boolean;
}

export class GameRenderer {
  private morningImg: HTMLImageElement | null = null;
  private sunsetImg: HTMLImageElement | null = null;
  private morningReady = false;
  private sunsetReady = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.morningImg = new Image();
      this.morningImg.onload = () => {
        this.morningReady = true;
      };
      this.morningImg.src = BACKDROP_PATHS.morning;

      this.sunsetImg = new Image();
      this.sunsetImg.onload = () => {
        this.sunsetReady = true;
      };
      this.sunsetImg.src = BACKDROP_PATHS.sunset;
    }
  }

  public render(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
    ctx.save();
    ctx.translate(state.shakeX, state.shakeY);

    // 1. Backdrop
    this.drawBackdrop(ctx, state.backdrop, state.time);

    // 2. Ground splats (yolk & scorch marks)
    this.drawGroundSplats(ctx, state.splats);

    // 3. Top beam & 5 hanging wicker baskets
    this.drawOverheadRig(ctx, state.baskets, state.time);

    // 4. Falling items
    for (const item of state.items) {
      this.drawFallingItem(ctx, item, state.time);
    }

    // 5. Boy with wicker basket
    this.drawPlayer(ctx, state.player, state.items, state.time);

    // 6. Particles (sparks, shells, smoke, stars)
    this.drawParticles(ctx, state.particles);

    // 7. Floating score & feedback texts
    this.drawFloatingTexts(ctx, state.floatingTexts);

    // 8. Brief crimson edge flash when hit by a bomb
    if (state.damageFlash > 0.01) {
      const grad = ctx.createRadialGradient(
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2,
        LOGICAL_WIDTH * 0.28,
        LOGICAL_WIDTH / 2,
        LOGICAL_HEIGHT / 2,
        LOGICAL_WIDTH * 0.65
      );
      grad.addColorStop(0, 'rgba(220, 38, 38, 0)');
      grad.addColorStop(1, `rgba(220, 38, 38, ${Math.min(0.45, state.damageFlash * 0.45)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    ctx.restore();
  }

  private drawBackdrop(
    ctx: CanvasRenderingContext2D,
    theme: BackdropTheme,
    time: number
  ): void {
    const useSunset = theme === 'sunset' || theme === 'twilight';
    const img = useSunset ? this.sunsetImg : this.morningImg;
    const ready = useSunset ? this.sunsetReady : this.morningReady;

    if (img && ready && img.naturalWidth > 0) {
      // Subtle 1.03x full-bleed zoom so the countryside hills and porch feel even larger and closer
      const zoom = 1.03;
      const dw = LOGICAL_WIDTH * zoom;
      const dh = LOGICAL_HEIGHT * zoom;
      const dx = (LOGICAL_WIDTH - dw) / 2;
      const dy = (LOGICAL_HEIGHT - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    } else {
      // Fallback painted farmyard backdrop if image is still loading
      const skyGrad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT * 0.72);
      if (useSunset) {
        skyGrad.addColorStop(0, '#5E4B73');
        skyGrad.addColorStop(0.5, '#E48B5B');
        skyGrad.addColorStop(1, '#FDE09B');
      } else {
        skyGrad.addColorStop(0, '#3AA0E8');
        skyGrad.addColorStop(0.6, '#8CD4FA');
        skyGrad.addColorStop(1, '#E6F7D8');
      }
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      // Rolling hills
      ctx.fillStyle = useSunset ? '#6A7B3B' : '#74B24B';
      ctx.beginPath();
      ctx.moveTo(0, 820);
      ctx.quadraticCurveTo(220, 690, 440, 790);
      ctx.quadraticCurveTo(600, 710, LOGICAL_WIDTH, 800);
      ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.lineTo(0, LOGICAL_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Sunlit ground lane
      ctx.fillStyle = '#C9A46B';
      ctx.fillRect(0, GROUND_Y - 18, LOGICAL_WIDTH, LOGICAL_HEIGHT - GROUND_Y + 18);

      // Barn wooden side posts & crossbeam
      ctx.fillStyle = '#5D3A22';
      ctx.fillRect(0, 0, 56, LOGICAL_HEIGHT);
      ctx.fillRect(LOGICAL_WIDTH - 56, 0, 56, LOGICAL_HEIGHT);
      ctx.fillRect(0, BEAM_HOOK_Y - 34, LOGICAL_WIDTH, 38);
    }

    // Subtle twilight glaze + warm fireflies for high evening levels
    if (theme === 'twilight') {
      ctx.fillStyle = 'rgba(26, 20, 54, 0.24)';
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

      for (let i = 0; i < 16; i++) {
        const fx = 90 + ((i * 157 + time * 16) % 540);
        const fy = 280 + Math.sin(time * 1.4 + i * 2.1) * 120 + (i % 5) * 145;
        const glow = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 3.1 + i * 1.7));
        ctx.fillStyle = `rgba(254, 240, 138, ${glow})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private drawGroundSplats(
    ctx: CanvasRenderingContext2D,
    splats: GroundSplat[]
  ): void {
    for (const splat of splats) {
      ctx.save();
      ctx.globalAlpha = splat.alpha;
      ctx.translate(splat.x, splat.y);
      ctx.scale(splat.scale * 1.38, splat.scale * 1.38);

      if (splat.kind === 'yolk') {
        // Egg white puddle
        ctx.fillStyle = '#FFFDF5';
        ctx.strokeStyle = 'rgba(120, 84, 42, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 2, 26, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Secondary droplet
        ctx.beginPath();
        ctx.ellipse(-22, 5, 8, 3.5, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Bright golden yolk dome
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.ellipse(2, 0, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Yolk shine
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath();
        ctx.ellipse(-1, -1.5, 4, 1.8, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Bomb scorch ring
        const grad = ctx.createRadialGradient(0, 2, 2, 0, 2, 30);
        grad.addColorStop(0, 'rgba(28, 25, 23, 0.72)');
        grad.addColorStop(0.65, 'rgba(68, 64, 60, 0.35)');
        grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 2, 32, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawOverheadRig(
    ctx: CanvasRenderingContext2D,
    baskets: OverheadBasket[],
    time: number
  ): void {
    // Draw each hanging wicker basket anchored straight onto the painted barn crossbeam
    for (const basket of baskets) {
      this.drawSingleOverheadBasket(ctx, basket, time);
    }
  }

  private drawSingleOverheadBasket(
    ctx: CanvasRenderingContext2D,
    basket: OverheadBasket,
    time: number
  ): void {
    const isTelegraphing = basket.telegraphTimer > 0;
    const telegraphProgress = isTelegraphing
      ? 1 - basket.telegraphTimer / Math.max(0.001, basket.telegraphDuration)
      : 0;

    // Gentle idle sway + energetic rattle when about to drop
    const idleTilt = Math.sin(time * 1.6 + basket.swayPhase) * 0.035;
    const shakeTilt = isTelegraphing
      ? Math.sin(time * 48) * 0.14 * (0.4 + telegraphProgress * 0.6)
      : 0;
    const recoilY = basket.recoil * -12;
    const basketScale = 1.32;

    ctx.save();
    ctx.translate(basket.x, BEAM_HOOK_Y);

    // Forged iron hook ring mounted into the painted crossbeam
    ctx.fillStyle = '#292524';
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 2, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(idleTilt + shakeTilt);
    ctx.translate(0, BASKET_ROW_Y - BEAM_HOOK_Y + recoilY);
    ctx.scale(basketScale, basketScale);

    // Twin braided hemp suspension ropes
    const ropeTopY = -(BASKET_ROW_Y - BEAM_HOOK_Y) / basketScale;
    ctx.strokeStyle = '#A8824B';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.lineTo(0, ropeTopY);
    ctx.lineTo(26, -12);
    ctx.stroke();

    ctx.strokeStyle = '#4A311B';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-26, -12);
    ctx.lineTo(0, ropeTopY);
    ctx.lineTo(26, -12);
    ctx.stroke();

    // Cozy straw peeking from basket top
    ctx.fillStyle = '#E8C468';
    ctx.strokeStyle = '#5C3C1D';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -11, 34, 10, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Straw tufts
    ctx.strokeStyle = '#C99636';
    ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 8, -11);
      ctx.lineTo(i * 10 + (i % 2 === 0 ? 3 : -3), -21 - Math.abs(i % 2) * 3);
      ctx.stroke();
    }

    // Subtle telegraph peek inside basket right before drop!
    if (isTelegraphing && telegraphProgress > 0.25) {
      const peekY = -12 + telegraphProgress * 4;
      if (basket.pendingType === 'bomb') {
        // Dark metallic curve + tiny orange spark glint
        ctx.fillStyle = '#27272A';
        ctx.beginPath();
        ctx.arc(0, peekY, 12, Math.PI, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FB923C';
        ctx.beginPath();
        ctx.arc(5, peekY - 12, 3.5 + Math.sin(time * 55) * 1.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (basket.pendingType === 'golden_egg') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.ellipse(0, peekY, 10, 12, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else if (basket.pendingType === 'heart_egg') {
        ctx.fillStyle = '#FDA4AF';
        ctx.beginPath();
        ctx.ellipse(0, peekY, 10, 12, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FFF7E8';
        ctx.beginPath();
        ctx.ellipse(0, peekY, 10, 12, 0, Math.PI, Math.PI * 2);
        ctx.fill();
      }
    }

    // Basket body (tapered rounded trapezoid)
    const bodyGrad = ctx.createLinearGradient(-38, 0, 38, 0);
    bodyGrad.addColorStop(0, '#9A632C');
    bodyGrad.addColorStop(0.35, '#D2944B');
    bodyGrad.addColorStop(0.7, '#BA7B36');
    bodyGrad.addColorStop(1, '#845020');

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = '#3A2110';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-39, -11);
    ctx.lineTo(39, -11);
    ctx.quadraticCurveTo(34, 24, 22, 26);
    ctx.lineTo(-22, 26);
    ctx.quadraticCurveTo(-34, 24, -39, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Woven wicker horizontal & vertical weave lines
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(66, 35, 14, 0.45)';
    ctx.lineWidth = 1.6;
    for (let y = -3; y <= 20; y += 7.5) {
      ctx.beginPath();
      ctx.moveTo(-40, y);
      ctx.lineTo(40, y);
      ctx.stroke();
    }
    for (let x = -28; x <= 28; x += 11) {
      ctx.beginPath();
      ctx.moveTo(x, -12);
      ctx.lineTo(x * 0.72, 28);
      ctx.stroke();
    }
    ctx.restore();

    // Thick braided upper rim
    ctx.fillStyle = '#DFA155';
    ctx.strokeStyle = '#3A2110';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-43, -15, 86, 10, 5);
    ctx.fill();
    ctx.stroke();

    // Rim highlight
    ctx.strokeStyle = 'rgba(255, 242, 212, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-36, -12);
    ctx.lineTo(36, -12);
    ctx.stroke();

    ctx.restore();
  }

  private drawFallingItem(
    ctx: CanvasRenderingContext2D,
    item: FallingItem,
    time: number
  ): void {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.scale(1.52, 1.52);

    if (item.type === 'bomb') {
      this.drawBomb(ctx, item, time);
    } else {
      ctx.rotate(item.rotation);
      this.drawEgg(ctx, item, time);
    }

    ctx.restore();
  }

  private drawEgg(
    ctx: CanvasRenderingContext2D,
    item: FallingItem,
    time: number
  ): void {
    const rx = 17;
    const ry = 22;

    // Golden or heart aura halo
    if (item.type === 'golden_egg') {
      const pulse = 0.75 + 0.25 * Math.sin(time * 9 + item.id);
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 34 * pulse);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.55)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 34 * pulse, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.type === 'heart_egg') {
      const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 30);
      glow.addColorStop(0, 'rgba(244, 63, 94, 0.42)');
      glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Authentic organic egg path (narrower apex, fuller base)
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.92, -ry * 0.85, rx * 1.12, ry * 0.25, rx * 0.82, ry * 0.78);
    ctx.bezierCurveTo(rx * 0.52, ry * 1.05, -rx * 0.52, ry * 1.05, -rx * 0.82, ry * 0.78);
    ctx.bezierCurveTo(-rx * 1.12, ry * 0.25, -rx * 0.92, -ry * 0.85, 0, -ry);
    ctx.closePath();

    const grad = ctx.createRadialGradient(-5, -8, 2, 2, 2, 26);
    if (item.type === 'golden_egg') {
      grad.addColorStop(0, '#FEF3C7');
      grad.addColorStop(0.35, '#FBBF24');
      grad.addColorStop(0.75, '#D97706');
      grad.addColorStop(1, '#92400E');
    } else if (item.type === 'speckled_egg') {
      grad.addColorStop(0, '#FFF5E6');
      grad.addColorStop(0.55, '#E9C59B');
      grad.addColorStop(1, '#C58E5B');
    } else if (item.type === 'heart_egg') {
      grad.addColorStop(0, '#FFF1F2');
      grad.addColorStop(0.6, '#FECDD3');
      grad.addColorStop(1, '#FDA4AF');
    } else {
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.55, '#FAF0DC');
      grad.addColorStop(1, '#DEC6A2');
    }

    ctx.fillStyle = grad;
    ctx.fill();

    ctx.strokeStyle = item.type === 'golden_egg' ? '#78350F' : '#4A311D';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Speckles for brown farm egg
    if (item.type === 'speckled_egg') {
      ctx.fillStyle = 'rgba(120, 66, 30, 0.55)';
      const dots = [
        [-6, -3, 2],
        [5, -6, 1.6],
        [7, 4, 2.2],
        [-4, 8, 1.8],
        [1, 1, 1.4],
        [-8, 5, 1.3],
      ];
      for (const [dx, dy, dr] of dots) {
        ctx.beginPath();
        ctx.arc(dx, dy, dr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Crisp painted heart icon on heart egg
    if (item.type === 'heart_egg') {
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-10, 1, -10, -8, -4.5, -8);
      ctx.bezierCurveTo(-1.5, -8, 0, -5, 0, -4);
      ctx.bezierCurveTo(0, -5, 1.5, -8, 4.5, -8);
      ctx.bezierCurveTo(10, -8, 10, 1, 0, 8);
      ctx.closePath();
      ctx.fill();
    }

    // Specular oval highlight
    ctx.fillStyle =
      item.type === 'golden_egg'
        ? 'rgba(255, 255, 255, 0.78)'
        : 'rgba(255, 255, 255, 0.62)';
    ctx.beginPath();
    ctx.ellipse(-6, -8, 3.6, 7.2, -0.32, 0, Math.PI * 2);
    ctx.fill();

    // Twinkling glint star for golden egg
    if (item.type === 'golden_egg') {
      const s = 5 + Math.sin(time * 12 + item.id) * 2;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(10, -14 - s);
      ctx.lineTo(10 + s * 0.28, -14 - s * 0.28);
      ctx.lineTo(10 + s, -14);
      ctx.lineTo(10 + s * 0.28, -14 + s * 0.28);
      ctx.lineTo(10, -14 + s);
      ctx.lineTo(10 - s * 0.28, -14 + s * 0.28);
      ctx.lineTo(10 - s, -14);
      ctx.lineTo(10 - s * 0.28, -14 - s * 0.28);
      ctx.closePath();
      ctx.fill();
    }
  }

  private drawBomb(
    ctx: CanvasRenderingContext2D,
    item: FallingItem,
    time: number
  ): void {
    const r = 21;

    // Subtle danger pulse ring so bombs stand out immediately against any background
    const pulse = 0.55 + 0.45 * Math.sin(time * 16 + item.id);
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.3 + pulse * 0.35})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 2, r + 5 + pulse * 2.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(item.rotation * 0.5);

    // Metallic brass fuse collar
    ctx.fillStyle = '#78716C';
    ctx.strokeStyle = '#18181B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-7, -r - 5, 14, 9, 3);
    ctx.fill();
    ctx.stroke();

    // Curving braided wick
    ctx.strokeStyle = '#D6B88D';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -r - 4);
    ctx.quadraticCurveTo(6, -r - 16, 15, -r - 14);
    ctx.stroke();

    // Iron bomb sphere
    const bombGrad = ctx.createRadialGradient(-7, -5, 2, 0, 2, r + 2);
    bombGrad.addColorStop(0, '#52525B');
    bombGrad.addColorStop(0.42, '#27272A');
    bombGrad.addColorStop(1, '#09090B');

    ctx.fillStyle = bombGrad;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic rim highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-7, -5, 4.5, 8, -0.5, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast danger warning exclamation mark (non-hue-only cue)
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(3, 5, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 3, 5.5);

    // Fizzing live sparkler at fuse tip
    const sx = 15;
    const sy = -r - 14;
    const sparkOuter = 9 + Math.sin(time * 42 + item.fusePhase) * 3;
    const sparkInner = 4.5;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 10);
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? sparkOuter : sparkInner;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlayer(
    ctx: CanvasRenderingContext2D,
    player: PlayerState,
    items: FallingItem[],
    time: number
  ): void {
    // Brief blink during post-hit invulnerability
    if (
      player.invulnerableTimer > 0 &&
      Math.floor(player.invulnerableTimer * 16) % 2 === 0
    ) {
      ctx.save();
      ctx.globalAlpha = 0.52;
    } else {
      ctx.save();
    }

    const speedRatio = Math.min(1, Math.abs(player.vx) / 560);
    const lean = (player.vx / 700) * 0.1;
    const bob = Math.abs(Math.sin(player.runCycle)) * 8 * speedRatio;
    const bounce = player.basketBounce;
    const heroScale = 1.52;

    // Ground contact shadow
    ctx.fillStyle = 'rgba(32, 20, 10, 0.34)';
    ctx.beginPath();
    ctx.ellipse(player.x, GROUND_Y + 10, 68, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(player.x, player.y - bob);
    ctx.scale(heroScale, heroScale);
    ctx.rotate(lean);

    // Find nearest overhead threat/egg so her eyes glance upward at it!
    let lookX = 0;
    let bombClose = false;
    let nearestDist = 9999;
    for (const item of items) {
      const dx = item.x - player.x;
      const dy = player.y - 110 - item.y;
      if (dy > -30 && dy < 560) {
        const dist = Math.hypot(dx, dy);
        if (dist < nearestDist) {
          nearestDist = dist;
          lookX = Math.max(-1, Math.min(1, dx / 180));
        }
        if (item.type === 'bomb' && dist < 240) {
          bombClose = true;
        }
      }
    }

    const ink = '#2A1810';

    // --- 1. Animated Feet, Cream Stockings & Country Shoes ---
    const stride = Math.sin(player.runCycle) * 12 * speedRatio;
    const drawFoot = (offsetX: number, swing: number) => {
      ctx.save();
      ctx.translate(offsetX, -20);
      ctx.rotate(swing * 0.032);

      // Warm wool stocking ankle
      ctx.fillStyle = '#F5EBDC';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(-6, 0, 12, 13, 4);
      ctx.fill();
      ctx.stroke();

      // Sturdy dark burgundy country shoe
      ctx.fillStyle = '#5B2C2E';
      ctx.beginPath();
      ctx.roundRect(-9, 10, 20, 11, 5.5);
      ctx.fill();
      ctx.stroke();

      // Little buckle detail
      ctx.fillStyle = '#EAB308';
      ctx.fillRect(-1, 12, 4, 3);
      ctx.restore();
    };

    drawFoot(-13, stride);
    drawFoot(13, -stride);

    // --- 2. Country Skirt, White Apron & Cozy Knit Cardigan ---
    // Full swaying skirt
    const skirtSway = Math.sin(player.runCycle) * 3.5 * speedRatio - lean * 22;
    ctx.fillStyle = '#6E3548';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-21, -54);
    ctx.lineTo(21, -54);
    ctx.quadraticCurveTo(33 + skirtSway * 0.5, -30, 34 + skirtSway, -13);
    ctx.quadraticCurveTo(0 + skirtSway * 0.4, -8, -34 + skirtSway, -13);
    ctx.quadraticCurveTo(-33 + skirtSway * 0.5, -30, -21, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle decorative hem stripe on skirt
    ctx.strokeStyle = '#E5B97B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-31 + skirtSway * 0.9, -18);
    ctx.quadraticCurveTo(0 + skirtSway * 0.4, -14, 31 + skirtSway * 0.9, -18);
    ctx.stroke();

    // Crisp cream country apron over the skirt
    ctx.fillStyle = '#FAF3E6';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-16, -54);
    ctx.lineTo(16, -54);
    ctx.quadraticCurveTo(22 + skirtSway * 0.35, -32, 20 + skirtSway * 0.65, -18);
    ctx.quadraticCurveTo(0 + skirtSway * 0.35, -14, -20 + skirtSway * 0.65, -18);
    ctx.quadraticCurveTo(-22 + skirtSway * 0.35, -32, -16, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Warm knitted cardigan & bodice
    ctx.fillStyle = '#B85D3B';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-24, -78, 48, 30, 13);
    ctx.fill();
    ctx.stroke();

    // Soft cream lace collar & front blouse panel
    ctx.fillStyle = '#FFF8EE';
    ctx.beginPath();
    ctx.moveTo(-11, -78);
    ctx.lineTo(11, -78);
    ctx.lineTo(7, -54);
    ctx.lineTo(-7, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rounded scalloped lace collar
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-7, -75, 7, 4, 0.25, 0, Math.PI * 2);
    ctx.ellipse(7, -75, 7, 4, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Little brooch clasp at collar
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(0, -73, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- 3. Expressive Old Lady Head, Silver Bun, Headscarf & Glasses ---
    ctx.save();
    ctx.translate(0, -96);

    // Classic silver hair bun (chignon) perched on top
    ctx.fillStyle = '#E5E7EB';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -25, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wooden hairpin through the bun
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-14, -29);
    ctx.lineTo(14, -22);
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(15, -21.5, 2.8, 0, Math.PI * 2);
    ctx.fill();

    // Rustic red country headscarf framing the back of her head
    ctx.fillStyle = '#C83737';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, -4, 24.5, Math.PI * 0.92, Math.PI * 2.08);
    ctx.lineTo(23, 10);
    ctx.quadraticCurveTo(0, 18, -23, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Small cream polka dots on headscarf
    ctx.fillStyle = 'rgba(255, 248, 232, 0.78)';
    ctx.beginPath();
    ctx.arc(-18, -9, 1.8, 0, Math.PI * 2);
    ctx.arc(18, -9, 1.8, 0, Math.PI * 2);
    ctx.arc(-12, -20, 1.7, 0, Math.PI * 2);
    ctx.arc(12, -20, 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Ears with tiny pearl earrings
    ctx.fillStyle = '#F3C3A3';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-20, 2, 4.8, 0, Math.PI * 2);
    ctx.arc(20, 2, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(-20, 6.5, 2.2, 0, Math.PI * 2);
    ctx.arc(20, 6.5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = '#F7CDB0';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(0, 1, 20.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soft parted silver-white hair waves on forehead
    ctx.fillStyle = '#E5E7EB';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -19);
    ctx.quadraticCurveTo(-13, -20, -20.5, -5);
    ctx.quadraticCurveTo(-11, -11, 0, -13);
    ctx.quadraticCurveTo(11, -11, 20.5, -5);
    ctx.quadraticCurveTo(13, -20, 0, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle silver hair shine
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-12, -14);
    ctx.quadraticCurveTo(-6, -16, -2, -15);
    ctx.moveTo(2, -15);
    ctx.quadraticCurveTo(6, -16, 12, -14);
    ctx.stroke();

    // Rosy cheeks (or soot smudge when hurt)
    if (player.hurtTimer > 0) {
      ctx.fillStyle = 'rgba(41, 37, 36, 0.36)';
      ctx.beginPath();
      ctx.ellipse(-11, 6, 6, 3.8, 0.2, 0, Math.PI * 2);
      ctx.ellipse(11, 5, 5.5, 3.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = 'rgba(244, 114, 102, 0.42)';
      ctx.beginPath();
      ctx.ellipse(-11.5, 6, 4.6, 2.8, 0, 0, Math.PI * 2);
      ctx.ellipse(11.5, 6, 4.6, 2.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Gentle laugh lines near eyes
    ctx.strokeStyle = 'rgba(120, 72, 48, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(-14, 2);
    ctx.moveTo(16, 1);
    ctx.lineTo(14, 2);
    ctx.stroke();

    // Eyes
    const eyeShiftX = lookX * 2.2;
    const eyeShiftY = -1.2;

    if (player.hurtTimer > 0) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-11, -3);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-11, 3);
      ctx.moveTo(11, -3);
      ctx.lineTo(6, 0);
      ctx.lineTo(11, 3);
      ctx.stroke();
    } else if (player.happyTimer > 0) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-8, 0, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(8, 0, 4, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(-8, -1, 4.2, 4.6, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -1, 4.2, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#23140C';
      ctx.beginPath();
      ctx.arc(-8 + eyeShiftX, -1 + eyeShiftY, 2.4, 0, Math.PI * 2);
      ctx.arc(8 + eyeShiftX, -1 + eyeShiftY, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-9 + eyeShiftX, -2.5 + eyeShiftY, 0.9, 0, Math.PI * 2);
      ctx.arc(7 + eyeShiftX, -2.5 + eyeShiftY, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Round Gold-Rimmed Granny Spectacles (Occhialini tondi)
    ctx.strokeStyle = '#B45309';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(-8, -0.5, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(8, -0.5, 6.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spectacles bridge & side arms
    ctx.beginPath();
    ctx.moveTo(-1.6, -0.5);
    ctx.quadraticCurveTo(0, -2.2, 1.6, -0.5);
    ctx.moveTo(-14.4, -1);
    ctx.lineTo(-19.5, -2.5);
    ctx.moveTo(14.4, -1);
    ctx.lineTo(19.5, -2.5);
    ctx.stroke();

    // Mouth
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    if (player.hurtTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 13, 5, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (bombClose) {
      ctx.fillStyle = '#88292F';
      ctx.beginPath();
      ctx.ellipse(0, 10.5, 4.2, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (player.happyTimer > 0) {
      ctx.fillStyle = '#B93838';
      ctx.beginPath();
      ctx.arc(0, 7.5, 6.8, 0, Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(0, 6.5, 5.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }

    // Orbiting dizzy stars when hit by a bomb
    if (player.hurtTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const ang = time * 6 + (i * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 26;
        const sy = -42 + Math.sin(ang) * 7;
        ctx.fillStyle = '#FACC15';
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore(); // end head

    // --- 4. Cardigan Sleeves & Wide Woven Catching Basket Held in Front ---
    ctx.save();
    const basketY = -58 + bounce * 10;
    const scaleX = 1 + bounce * 0.14;
    const scaleY = 1 - bounce * 0.12;
    ctx.translate(0, basketY);
    ctx.scale(scaleX, scaleY);

    // Knit cardigan sleeves holding basket sides
    ctx.fillStyle = '#B85D3B';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(-56, -8, 18, 13, 6);
    ctx.roundRect(38, -8, 18, 13, 6);
    ctx.fill();
    ctx.stroke();

    // Basket dark interior opening
    ctx.fillStyle = '#573317';
    ctx.beginPath();
    ctx.ellipse(0, -10, 52, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nestled collected eggs peeking inside the boy's basket!
    const eggOffsets = [
      [-24, -10, '#FFF8EB'],
      [-8, -12, '#F0CAA0'],
      [10, -12, '#FFF8EB'],
      [25, -10, '#FBBF24'],
      [0, -15, '#FFF8EB'],
    ];
    const visibleEggs = Math.min(5, player.eggsInBasketVisual);
    for (let i = 0; i < visibleEggs; i++) {
      const [ex, ey, ec] = eggOffsets[i];
      ctx.fillStyle = ec as string;
      ctx.strokeStyle = '#4A311D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(ex as number, ey as number, 9, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Basket front body
    const bGrad = ctx.createLinearGradient(-56, 0, 56, 0);
    bGrad.addColorStop(0, '#965F29');
    bGrad.addColorStop(0.3, '#DDA052');
    bGrad.addColorStop(0.68, '#C4823A');
    bGrad.addColorStop(1, '#844F1E');

    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#361E0D';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-55, -10);
    ctx.lineTo(55, -10);
    ctx.quadraticCurveTo(47, 29, 32, 32);
    ctx.lineTo(-32, 32);
    ctx.quadraticCurveTo(-47, 29, -55, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wicker cross-weave pattern
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(64, 34, 12, 0.48)';
    ctx.lineWidth = 1.7;
    for (let wy = -1; wy <= 26; wy += 8) {
      ctx.beginPath();
      ctx.moveTo(-58, wy);
      ctx.lineTo(58, wy);
      ctx.stroke();
    }
    for (let wx = -44; wx <= 44; wx += 14) {
      ctx.beginPath();
      ctx.moveTo(wx, -10);
      ctx.lineTo(wx * 0.72, 34);
      ctx.stroke();
    }
    ctx.restore();

    // Front thick braided rim
    ctx.fillStyle = '#E6AC5D';
    ctx.strokeStyle = '#361E0D';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-59, -15, 118, 11, 5.5);
    ctx.fill();
    ctx.stroke();

    // Rim specular highlight
    ctx.strokeStyle = 'rgba(255, 245, 218, 0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-50, -11.5);
    ctx.lineTo(50, -11.5);
    ctx.stroke();

    // Hands gripping basket rim
    ctx.fillStyle = '#F8CCA9';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-54, -9, 7, 0, Math.PI * 2);
    ctx.arc(54, -9, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore(); // end basket
    ctx.restore(); // end player
  }

  private drawParticles(
    ctx: CanvasRenderingContext2D,
    particles: Particle[]
  ): void {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.shape === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'shell') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#5C3D24';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-p.size, p.size * 0.6);
        ctx.lineTo(0, -p.size);
        ctx.lineTo(p.size, p.size * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.shape === 'spark') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.6, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const ang = (i * Math.PI) / 4;
          const r = i % 2 === 0 ? p.size : p.size * 0.4;
          const px = Math.cos(ang) * r;
          const py = Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  private drawFloatingTexts(
    ctx: CanvasRenderingContext2D,
    texts: FloatingText[]
  ): void {
    for (const ft of texts) {
      const progress = 1 - ft.life / ft.maxLife;
      const alpha = progress > 0.65 ? (1 - progress) / 0.35 : 1;

      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.translate(ft.x, ft.y);
      ctx.scale(ft.scale, ft.scale);
      ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6.5;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ft.strokeColor;
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }
  }
}

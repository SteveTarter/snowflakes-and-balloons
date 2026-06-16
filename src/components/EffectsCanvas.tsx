import React, { useEffect, useRef } from 'react';

export type EffectType = 'snowflakes' | 'balloons' | null;

export type VolumeType = 'low' | 'medium' | 'high';

export type BalloonPaletteType = 'classic' | 'pastel' | 'monochrome' | 'neon';

interface EffectsCanvasProps {
  effect: EffectType;
  durationMs?: number;
  volume?: VolumeType;
  speedMultiplier?: number;
  wobbleIntensity?: number;
  balloonPalette?: BalloonPaletteType;
  onComplete?: () => void;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  density: number;
  opacity: number;
  speedY: number;
  speedX: number;
  wobble: number;
  wobbleSpeed: number;
}

interface Balloon {
  x: number;
  y: number;
  width: number;
  height: number;
  speedY: number;
  speedX: number;
  colorIndex: number;
  wobble: number;
  wobbleSpeed: number;
  wobbleRange: number;
  stringLength: number;
  opacity: number;
  phase: number;
}

const PALETTES: Record<BalloonPaletteType, { main: string; light: string }[]> = {
  classic: [
    { main: '#2563eb', light: '#60a5fa' }, // Blue
    { main: '#059669', light: '#34d399' }, // Emerald Green
    { main: '#dc2626', light: '#f87171' }, // Ruby Red
    { main: '#d97706', light: '#fbbf24' }, // Amber Gold
    { main: '#7c3aed', light: '#a78bfa' }, // Indigo Violet
    { main: '#db2777', light: '#f472b6' }, // Premium Rose
  ],
  pastel: [
    { main: '#fca5a5', light: '#fee2e2' }, // Soft Red
    { main: '#fcd34d', light: '#fef3c7' }, // Soft Amber
    { main: '#86efac', light: '#dcfce7' }, // Soft Green
    { main: '#93c5fd', light: '#dbeafe' }, // Soft Blue
    { main: '#c084fc', light: '#f3e8ff' }, // Soft Purple
    { main: '#f472b6', light: '#fce7f3' }, // Soft Pink
  ],
  monochrome: [
    { main: '#475569', light: '#94a3b8' }, // Slate slate
    { main: '#1e293b', light: '#475569' }, // Slate Dark
    { main: '#64748b', light: '#cbd5e1' }, // Blue grey
    { main: '#0f172a', light: '#475569' }, // Ultra Dark slate
    { main: '#334155', light: '#cbd5e1' }, // Mid slate
    { main: '#111827', light: '#6b7280' }, // Charcoal grey
  ],
  neon: [
    { main: '#ff007f', light: '#ffb3d9' }, // Neon Pink
    { main: '#39ff14', light: '#d8ffd0' }, // Neon Green
    { main: '#00f0ff', light: '#ccfaff' }, // Neon Cyan
    { main: '#ff073a', light: '#ffccd4' }, // Neon Red
    { main: '#bf00ff', light: '#f2ccff' }, // Neon Purple
    { main: '#ffff00', light: '#ffffe0' }, // Neon Yellow
  ]
};

export const EffectsCanvas: React.FC<EffectsCanvasProps> = ({
  effect,
  durationMs = 5000,
  volume = 'medium',
  speedMultiplier = 1.0,
  wobbleIntensity = 1.0,
  balloonPalette = 'classic',
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const stateRef = useRef<{
    effect: EffectType;
    startTime: number;
    snowflakes: Snowflake[];
    balloons: Balloon[];
    isSpawning: boolean;
  }>({
    effect: null,
    startTime: 0,
    snowflakes: [],
    balloons: [],
    isSpawning: false,
  });

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  // Keep dynamic configuration parameters inside a mutable ref to prevent clearing particle state on change
  const propsRef = useRef({
    durationMs,
    volume,
    speedMultiplier,
    wobbleIntensity,
    balloonPalette,
  });

  useEffect(() => {
    propsRef.current = {
      durationMs,
      volume,
      speedMultiplier,
      wobbleIntensity,
      balloonPalette,
    };
  }, [durationMs, volume, speedMultiplier, wobbleIntensity, balloonPalette]);

  // Track changes to the current active effect
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset current state when the effect type itself changes (e.g. from null/snowflakes to balloons)
    stateRef.current.effect = effect;
    stateRef.current.startTime = Date.now();
    stateRef.current.snowflakes = [];
    stateRef.current.balloons = [];
    stateRef.current.isSpawning = effect !== null;

    if (!effect) {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Initialize resize handler to look at parent containment container
    const resizeCanvas = () => {
      const parent = canvas.parentElement;
      if (parent) {
        canvas.width = parent.clientWidth;
        canvas.height = parent.clientHeight;
      } else {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const width = canvas.width;
    const height = canvas.height;

    // PRE-POPULATE particles instantly
    if (effect === 'snowflakes') {
      const preCount = propsRef.current.volume === 'low' ? 12 : propsRef.current.volume === 'medium' ? 28 : 55;
      for (let i = 0; i < preCount; i++) {
        stateRef.current.snowflakes.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.85,
          radius: 4 + Math.random() * 4,
          density: 0.5 + Math.random() * 1.5,
          opacity: 0.5 + Math.random() * 0.5,
          speedY: 1.5 + Math.random() * 2, // base speed multiplier
          speedX: -0.5 + Math.random() * 1,
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.02 + Math.random() * 0.03, // base wobble speed
        });
      }
    } else if (effect === 'balloons') {
      const preCount = propsRef.current.volume === 'low' ? 4 : propsRef.current.volume === 'medium' ? 9 : 18;
      for (let i = 0; i < preCount; i++) {
        const sizeWidth = 26 + Math.random() * 8;
        stateRef.current.balloons.push({
          x: 50 + Math.random() * (width - 100),
          y: height * 0.35 + Math.random() * (height * 0.6),
          width: sizeWidth,
          height: sizeWidth * 1.25,
          speedY: -(2 + Math.random() * 2), // base up-float speed
          speedX: -0.3 + Math.random() * 0.6,
          colorIndex: Math.floor(Math.random() * 6),
          wobble: Math.random() * Math.PI * 2,
          wobbleSpeed: 0.01 + Math.random() * 0.02, // base wobble speed
          wobbleRange: 1 + Math.random() * 2.5,
          stringLength: 35 + Math.random() * 15,
          opacity: 0.9,
          phase: Math.random() * 100,
        });
      }
    }

    // Main animation loop
    const tick = () => {
      const currentProps = propsRef.current;
      const now = Date.now();
      const elapsed = now - stateRef.current.startTime;
      const isSpawning = elapsed < currentProps.durationMs;
      stateRef.current.isSpawning = isSpawning;

      // Complete effect callback at exactly durationMs
      if (elapsed >= currentProps.durationMs && stateRef.current.effect !== null) {
        if (onCompleteRef.current) {
          onCompleteRef.current();
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const currentEffect = stateRef.current.effect;
      const width = canvas.width;
      const height = canvas.height;

      // Handle custom particle logic
      if (currentEffect === 'snowflakes') {
        const state = stateRef.current;

        // Draw and update Snowflakes
        const maxSnowflakes = currentProps.volume === 'low' ? 35 : currentProps.volume === 'medium' ? 120 : 260;
        const spawnProbSnowflakes = currentProps.volume === 'low' ? 0.12 : currentProps.volume === 'medium' ? 0.25 : 0.45;
        if (state.isSpawning && Math.random() < spawnProbSnowflakes && state.snowflakes.length < maxSnowflakes) {
          state.snowflakes.push({
            x: Math.random() * width,
            y: -20,
            radius: 4 + Math.random() * 4,
            density: 0.5 + Math.random() * 1.5,
            opacity: 0.6 + Math.random() * 0.4,
            speedY: 1.5 + Math.random() * 2, // base vertical velocity
            speedX: -0.5 + Math.random() * 1,
            wobble: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.02 + Math.random() * 0.03, // base wobble velocity
          });
        }

        // Render and filter
        state.snowflakes = state.snowflakes.filter((flake) => {
          // Physics matching user dynamic parameters
          flake.y += flake.speedY * currentProps.speedMultiplier;
          flake.wobble += flake.wobbleSpeed * currentProps.wobbleIntensity;
          flake.x += flake.speedX + Math.sin(flake.wobble) * 0.5;

          // Draw Snowflake
          ctx.beginPath();
          
          // Render a stylized snowflake shape for premium look (circle with soft aura)
          const grad = ctx.createRadialGradient(
            flake.x, flake.y, 0,
            flake.x, flake.y, flake.radius
          );
          grad.addColorStop(0, `rgba(255, 255, 255, ${flake.opacity})`);
          grad.addColorStop(0.6, `rgba(224, 242, 254, ${flake.opacity * 0.8})`); // light sky blue hint
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          
          ctx.fillStyle = grad;
          ctx.arc(flake.x, flake.y, flake.radius * 1.2, 0, Math.PI * 2);
          ctx.fill();

          // Draw geometric core for crisp medium snowflake look
          ctx.beginPath();
          ctx.strokeStyle = `rgba(255, 255, 255, ${flake.opacity * 0.9})`;
          ctx.lineWidth = 1.5;
          const numRays = 6;
          for (let i = 0; i < numRays; i++) {
            const angle = (i * Math.PI * 2) / numRays + flake.wobble * 0.1;
            const targetX = flake.x + Math.cos(angle) * (flake.radius * 0.8);
            const targetY = flake.y + Math.sin(angle) * (flake.radius * 0.8);
            ctx.moveTo(flake.x, flake.y);
            ctx.lineTo(targetX, targetY);
          }
          ctx.stroke();

          // Keep snowflake if it is still within screen bounds plus bottom margin
          return flake.y < height + 20 && flake.x > -20 && flake.x < width + 20;
        });

      } else if (currentEffect === 'balloons') {
        const state = stateRef.current;

        // Draw and update Balloons
        const maxBalloons = currentProps.volume === 'low' ? 12 : currentProps.volume === 'medium' ? 35 : 75;
        const spawnProbBalloons = currentProps.volume === 'low' ? 0.08 : currentProps.volume === 'medium' ? 0.18 : 0.35;
        if (state.isSpawning && Math.random() < spawnProbBalloons && state.balloons.length < maxBalloons) {
          const sizeWidth = 26 + Math.random() * 8;
          state.balloons.push({
            x: 50 + Math.random() * (width - 100),
            y: height + 50,
            width: sizeWidth,
            height: sizeWidth * 1.25,
            speedY: -(2 + Math.random() * 2), // base vertical velocity
            speedX: -0.3 + Math.random() * 0.6,
            colorIndex: Math.floor(Math.random() * 6),
            wobble: Math.random() * Math.PI * 2,
            wobbleSpeed: 0.01 + Math.random() * 0.02, // base wobble velocity
            wobbleRange: 1 + Math.random() * 2.5,
            stringLength: 35 + Math.random() * 15,
            opacity: 0.9,
            phase: Math.random() * 100,
          });
        }

        // Render and filter
        state.balloons = state.balloons.filter((balloon) => {
          // Physics matching user dynamic parameters
          balloon.y += balloon.speedY * currentProps.speedMultiplier;
          balloon.wobble += balloon.wobbleSpeed * currentProps.wobbleIntensity;
          balloon.x += balloon.speedX + Math.sin(balloon.wobble) * balloon.wobbleRange * 0.15;

          const bx = balloon.x;
          const by = balloon.y;
          const bw = balloon.width;
          const bh = balloon.height;

          // Retrieve active palette dynamically
          const chosenPalette = PALETTES[currentProps.balloonPalette] || PALETTES.classic;
          const colorPair = chosenPalette[balloon.colorIndex % chosenPalette.length];
          const mainColor = colorPair.main;
          const highlightColor = colorPair.light;

          ctx.save();
          ctx.globalAlpha = balloon.opacity;

          // Draw dangling string (wavy string trailing below balloon)
          ctx.beginPath();
          ctx.strokeStyle = 'rgba(156, 163, 175, 0.6)'; // elegant grey string
          ctx.lineWidth = 1;
          ctx.moveTo(bx, by + bh / 2 + 3);
          
          // Bezier curve string
          const waveOffset = Math.sin(balloon.wobble * 2) * 5;
          ctx.bezierCurveTo(
            bx - waveOffset, by + bh / 2 + balloon.stringLength * 0.3,
            bx + waveOffset, by + bh / 2 + balloon.stringLength * 0.7,
            bx, by + bh / 2 + balloon.stringLength
          );
          ctx.stroke();

          // Draw the balloon knot (little triangle at bottom of the balloon)
          ctx.beginPath();
          ctx.fillStyle = mainColor;
          ctx.moveTo(bx, by + bh / 2);
          ctx.lineTo(bx - 5, by + bh / 2 + 6);
          ctx.lineTo(bx + 5, by + bh / 2 + 6);
          ctx.closePath();
          ctx.fill();

          // Draw Balloon main body (oval shape)
          ctx.beginPath();
          // Move to center top of the oval
          ctx.moveTo(bx, by - bh / 2);
          // Left side curve
          ctx.bezierCurveTo(bx - bw / 2, by - bh / 2, bx - bw / 2, by + bh / 2, bx, by + bh / 2);
          // Right side curve
          ctx.bezierCurveTo(bx + bw / 2, by + bh / 2, bx + bw / 2, by - bh / 2, bx, by - bh / 2);
          ctx.closePath();

          // Fill with glossy radial/linear gradient
          const grad = ctx.createRadialGradient(
            bx - bw * 0.15, by - bh * 0.15, bw * 0.05, // offset highlight point slightly up-left
            bx, by, bw * 0.6
          );
          grad.addColorStop(0, highlightColor);
          grad.addColorStop(0.3, mainColor);
          grad.addColorStop(1, darkenColor(mainColor, 35)); // shading

          ctx.fillStyle = grad;
          ctx.fill();

          // Add elegant outer glossy reflection streak (white soft glare)
          ctx.beginPath();
          ctx.ellipse(
            bx - bw * 0.18,
            by - bh * 0.22,
            bw * 0.1,
            bh * 0.15,
            Math.PI / 6,
            0,
            Math.PI * 2
          );
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.fill();

          ctx.restore();

          // Keep balloon if still on screen
          return by > -balloon.stringLength - 100;
        });
      }

      // If active animation ends or no particles remain when spawning stopped
      const hasParticles =
        stateRef.current.snowflakes.length > 0 || stateRef.current.balloons.length > 0;

      if (stateRef.current.effect !== null || hasParticles) {
        animationFrameRef.current = requestAnimationFrame(tick);
      } else {
        animationFrameRef.current = null;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animationFrameRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [effect]);

  return (
    <canvas
      id="ambient-effects-canvas"
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none w-full h-full z-10"
      style={{ mixBlendMode: 'screen' }}
    />
  );
};

// Helper function to darken a shade for professional lighting/gradient contrasts
function darkenColor(hex: string, percent: number): string {
  // Simple hex darken
  const num = parseInt(hex.replace('#', ''), 16);
  const amt = Math.round(2.55 * percent);
  const R = (num >> 16) - amt;
  const G = ((num >> 8) & 0x00FF) - amt;
  const B = (num & 0x0000FF) - amt;
  return `#${(
    0x1000000 +
    (R < 0 ? 0 : R > 255 ? 255 : R) * 0x10000 +
    (G < 0 ? 0 : G > 255 ? 255 : G) * 0x100 +
    (B < 0 ? 0 : B > 255 ? 255 : B)
  )
    .toString(16)
    .slice(1)}`;
}

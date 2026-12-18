import { Player } from '../../game/players/Player';
import { GameConfig } from '../../game/core/GameConfig';
import { getCreatureHeroPath, getPieceStyleMeta } from '../../game/board/PieceCatalog';
import { NavigationService } from '../../services/NavigationService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';

export interface ResultsScreenData {
  winner: Player;
  rankings: Player[];
  allPlayers: Player[];
  totalTurns: number;
  config?: GameConfig;
}

const CROWN_SVG = `
  <svg width="36" height="36" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm0 2h14v2H5v-2z"/>
  </svg>
`;

export function createResultsScreen(data: ResultsScreenData): HTMLElement {
  const container = document.createElement('div');
  container.className = 'screen-view results-screen active';
  container.id = 'screen-results';

  const isHumanWinner = data.winner.type === 'HUMAN';

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const nav = NavigationService.getInstance();

  const sortedPlayers = [...data.allPlayers].sort((a, b) => {
    if (a.rank && b.rank) return a.rank - b.rank;
    if (a.rank) return -1;
    if (b.rank) return 1;
    const progA = a.pieces.reduce((sum, p) => sum + p.progress, 0);
    const progB = b.pieces.reduce((sum, p) => sum + p.progress, 0);
    if (progB !== progA) return progB - progA;
    return b.stats.piecesCaptured - a.stats.piecesCaptured;
  });

  container.innerHTML = `
    <canvas class="results-confetti-canvas" id="results-confetti-canvas" aria-hidden="true"></canvas>
    <div class="results-inner">
      <header class="results-header">
        <div class="trophy-badge">
          ${CROWN_SVG}
        </div>
        <h1 class="results-headline">${isHumanWinner ? 'Vitória na Mesa' : 'Fim de Partida'}</h1>
        <p class="results-sub">${data.winner.name} conquistou o centro do tabuleiro.</p>
      </header>

      <main class="results-body">
        <div class="ranking-card">
          <h3 class="ranking-title">Classificação Final</h3>
          <div class="ranking-list" id="ranking-list">
            ${sortedPlayers
              .map((player, idx) => {
                const isWin = player.id === data.winner.id;
                const totalPieces = player.pieces.length || 4;
                const guardianMeta = getPieceStyleMeta(player.pieceStyle);
                return `
                  <div class="ranking-item ${isWin ? 'winner' : ''}">
                    <div class="ranking-pos tabular-nums">${idx + 1}º</div>
                    <div class="ranking-avatar" style="border-color: var(--${player.color.toLowerCase()}-player);">
                      <img src="${getCreatureHeroPath(player.pieceStyle)}" alt="${guardianMeta.name}" />
                    </div>
                    <div class="ranking-name-group">
                      <span class="ranking-player-name">${player.name}</span>
                      <span class="ranking-player-type">${player.type === 'HUMAN' ? 'Jogador Local' : 'CPU Bot'} · ${player.stats.piecesCaptured} capturas</span>
                    </div>
                    <div class="ranking-stats-mini tabular-nums">
                      <span>${player.stats.piecesFinished}/${totalPieces} peças</span>
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="match-stats-grid">
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${data.totalTurns}</span>
            <span class="stat-lbl">Turnos</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${data.winner.stats.piecesCaptured}</span>
            <span class="stat-lbl">Capturas</span>
          </div>
          <div class="stat-metric-card">
            <span class="stat-num tabular-nums">${data.winner.stats.sixesRolled}</span>
            <span class="stat-lbl">Dados 6</span>
          </div>
        </div>
      </main>

      <footer class="results-footer">
        <button class="btn-primary" id="btn-results-rematch">
          <span>Jogar Novamente</span>
        </button>
        <button class="btn-secondary" id="btn-results-menu" style="width: 100%;">
          <span>Menu Principal</span>
        </button>
      </footer>
    </div>
  `;

  // Continuous fluttering confetti ribbon celebration on the Results screen
  const canvas = container.querySelector('#results-confetti-canvas') as HTMLCanvasElement;
  let confettiRaf = 0;

  const stopConfetti = () => {
    if (confettiRaf) {
      cancelAnimationFrame(confettiRaf);
      confettiRaf = 0;
    }
  };

  if (canvas) {
    const ctx = canvas.getContext('2d');
    const resize = () => {
      canvas.width = container.clientWidth || window.innerWidth;
      canvas.height = container.clientHeight || window.innerHeight;
    };
    setTimeout(resize, 40);

    const palette = ['#f4da7e', '#d4af37', '#e63946', '#22c55e', '#3b82f6', '#fbf7ee'];
    const ribbons = Array.from({ length: 85 }, () => ({
      x: Math.random() * (window.innerWidth || 800),
      y: -Math.random() * 500,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 9,
      vy: 1.6 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 1.4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      flip: Math.random() * Math.PI * 2,
      vFlip: 0.08 + Math.random() * 0.1,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const loop = () => {
      if (!ctx || !document.body.contains(container)) {
        stopConfetti();
        return;
      }
      if (canvas.width !== container.clientWidth && container.clientWidth > 0) {
        resize();
      }
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ribbons.forEach((r) => {
        r.x += r.vx + Math.sin(r.flip) * 0.6;
        r.y += r.vy;
        r.rot += r.vRot;
        r.flip += r.vFlip;

        if (r.y > canvas.height + 24) {
          r.y = -20;
          r.x = Math.random() * canvas.width;
        }

        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(r.rot);
        ctx.scale(1, Math.cos(r.flip));
        ctx.fillStyle = r.color;
        ctx.fillRect(-r.w / 2, -r.h / 2, r.w, r.h);
        ctx.restore();
      });

      confettiRaf = requestAnimationFrame(loop);
    };
    confettiRaf = requestAnimationFrame(loop);
  }

  setTimeout(() => {
    audio.playSfx('confettiPop');
    haptic.success();
  }, 150);

  container.querySelector('#btn-results-rematch')?.addEventListener('click', () => {
    stopConfetti();
    audio.playSfx('button');
    haptic.medium();
    nav.navigate('PLAYER_SETUP', { mode: data.config?.mode || 'Classic' });
  });

  container.querySelector('#btn-results-menu')?.addEventListener('click', () => {
    stopConfetti();
    audio.playSfx('button');
    haptic.light();
    nav.navigate('MAIN_MENU');
  });

  return container;
}

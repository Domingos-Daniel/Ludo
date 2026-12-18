import { GameEngine } from '../../game/core/GameEngine';
import { PIECE_STYLES, PieceStyleId, getCreatureHeroPath, getPieceStyleMeta } from '../../game/board/PieceCatalog';
import { RandomService } from '../../services/RandomService';
import { AudioService } from '../../services/AudioService';
import { HapticService } from '../../services/HapticService';

export function createDebugPanel(engine: GameEngine): HTMLElement {
  const panel = document.createElement('div');
  panel.className = 'debug-panel';
  panel.id = 'debug-panel';

  panel.innerHTML = `
    <div class="debug-panel-header">
      <span class="debug-title">Debug Ludo · Exotic Realms</span>
      <button class="debug-close-btn" id="btn-close-debug" aria-label="Fechar Painel">✕</button>
    </div>
    <div class="debug-body">
      <div class="debug-section">
        <span class="debug-label">Forçar Próximo Dado</span>
        <div class="debug-dice-buttons">
          <button class="debug-btn" data-roll="1">1</button>
          <button class="debug-btn" data-roll="2">2</button>
          <button class="debug-btn" data-roll="3">3</button>
          <button class="debug-btn" data-roll="4">4</button>
          <button class="debug-btn" data-roll="5">5</button>
          <button class="debug-btn bold" data-roll="6">6</button>
        </div>
      </div>

      <div class="debug-section">
        <span class="debug-label">Testar Kill Forçada (Todas as 6 Criaturas)</span>
        <div class="debug-kill-grid">
          ${PIECE_STYLES.map(
            (st) => `
              <button type="button" class="debug-kill-btn" data-kill-style="${st.id}">
                <img src="${getCreatureHeroPath(st.id)}" alt="${st.name}" />
                <div class="debug-kill-meta">
                  <span class="debug-kill-name">${st.name}</span>
                  <span class="debug-kill-move">${st.killTitle}</span>
                </div>
              </button>
            `
          ).join('')}
        </div>
      </div>

      <div class="debug-row">
        <button class="debug-btn-action primary" id="btn-force-kill-active">Kill Forçada (Atual)</button>
        <button class="debug-btn-action" id="btn-force-sixes">3x Seis</button>
        <button class="debug-btn-action" id="btn-force-win">Testar Vitória</button>
      </div>

      <div class="debug-status" id="debug-status-text">
        Toque numa criatura acima para ver a animação de Kill na arena.
      </div>
    </div>
  `;

  const audio = AudioService.getInstance();
  const haptic = HapticService.getInstance();
  const randomService = RandomService.getInstance();
  const statusEl = panel.querySelector('#debug-status-text') as HTMLElement;

  panel.querySelectorAll('.debug-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = Number(btn.getAttribute('data-roll'));
      randomService.forceNextRoll(val);
      audio.playSfx('button');
      haptic.light();
      statusEl.textContent = `Próximo dado forçado para: ${val}`;
    });
  });

  const triggerDebugKill = (style?: PieceStyleId) => {
    haptic.medium();
    const res = engine.debugForceKill(style);
    if (!res) {
      statusEl.textContent = 'Não foi possível forçar Kill agora.';
      return;
    }
    const meta = getPieceStyleMeta(res.style);
    const mode = engine.getFatalityMode();
    statusEl.textContent =
      mode === 'OFF'
        ? `Kill forçada (${meta.name}) — Fatalities estão Desativadas em Ajustes.`
        : `Fatality forçada [${mode}]: ${meta.name} (${meta.killTitle})!`;
    // Minimize drawer immediately so the arena Special Kill explosion plays unobstructed
    panel.classList.remove('open');
  };

  panel.querySelectorAll('.debug-kill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const styleId = btn.getAttribute('data-kill-style') as PieceStyleId;
      triggerDebugKill(styleId);
    });
  });

  panel.querySelector('#btn-force-kill-active')?.addEventListener('click', () => {
    triggerDebugKill(undefined);
  });

  panel.querySelector('#btn-force-win')?.addEventListener('click', () => {
    audio.playSfx('victory');
    haptic.success();
    const human = engine.getState().players.find((p) => p.type === 'HUMAN') || engine.getActivePlayer();
    human.pieces.forEach((p) => {
      p.state = 'FINISHED' as any;
      p.homeProgress = 5;
    });
    engine.rollDice();
    statusEl.textContent = `Vitória atribuída para ${human.name}!`;
    panel.classList.remove('open');
  });

  panel.querySelector('#btn-force-sixes')?.addEventListener('click', () => {
    randomService.forceNextRoll(6, 6, 6);
    audio.playSfx('button');
    haptic.medium();
    statusEl.textContent = 'Próximos 3 dados forçados para [6, 6, 6]!';
  });

  panel.querySelector('#btn-close-debug')?.addEventListener('click', () => {
    panel.classList.remove('open');
  });

  return panel;
}

// ============================================================
// Crash Game - HopperRGS GDK Integration
//
// Architecture:
//   1. Server pre-determines the crash point when the round starts (PlaceBet action:'bet')
//   2. Client does NOT know the crash point during gameplay
//   3. Client animates the multiplier climbing smoothly (visual only)
//   4. Player clicks Cash Out: GDK records cashout at current multiplier
//   5. Server reveals actual crash point only after round resolves
//
// CRITICAL: The crash point MUST NOT be visible to the client before the round ends.
// ============================================================

// --- Asset Registry ---
var _registry = null;
if (typeof AssetRegistry !== 'undefined') {
  var _urlParams = new URLSearchParams(window.location.search);
  var _variation = _urlParams.get('variation') || 'the-reel-is-right';
  _registry = new AssetRegistry({ variation: _variation, basePath: '../assets' });
  _registry.applyThemeCSS(document.documentElement);
  window._assetRegistry = _registry;
  console.log('[CrashGame] AssetRegistry initialized for:', _variation);
}

// --- Configuration ---
const RGS_BASE_URL = 'http://localhost:5001';
const GAME_ID = 'crash-classic';

// --- DOM Elements ---
const playButton = document.getElementById('playButton');
const cashoutButton = document.getElementById('cashoutButton');
const betAmountInput = document.getElementById('betAmount');
const autoCashoutInput = document.getElementById('autoCashout');
const multiplierText = document.getElementById('multiplierText');
const gameResult = document.getElementById('gameResult');
const countdownText = document.getElementById('countdownText');
const countdownOverlay = document.getElementById('countdownOverlay');
const historyContainer = document.getElementById('historyContainer');
const connectionDot = document.getElementById('connectionDot');
const connectionLabel = document.getElementById('connectionLabel');
const balanceDisplay = document.getElementById('balanceDisplay');
const currencyDisplay = document.getElementById('currencyDisplay');
const gameStateMessage = document.getElementById('gameStateMessage');

// --- Game States ---
const GAME_STATE = {
  INACTIVE: 'inactive',
  COUNTDOWN: 'countdown',
  ACTIVE: 'active',
  CASHING_OUT: 'cashing_out',
  CRASHED: 'crashed',
  CONNECTING: 'connecting',
};

// --- Game Variables ---
let multiplier = 1.0;
let gameInterval = null;
let countdown = 3;
let gameState = GAME_STATE.INACTIVE;
let autoCashoutValue = null;
let cashoutTriggered = false;
let gameHistory = [];
let currentBetAmount = 0;
let serverCrashPoint = null; // Only known after round resolves
let roundStartTime = 0;

// --- GDK Client ---
let gdkClient = null;

// --- Enhanced Error Handling ---
const ErrorHandler = {
  log: (error, context = 'General') => {
    console.error(`[${context}] Error:`, error);
  },
  show: (message) => {
    gameResult.textContent = message;
    gameResult.style.color = '#f00';
  },
};

// --- Sound Management ---
class SoundManager {
  constructor() {
    this.sounds = {
      cashout: this._createAudio('sounds/cashout.mp3'),
      crash: this._createAudio('sounds/crash.mp3'),
    };
    this.enabled = true;
  }

  _createAudio(src) {
    const audio = new Audio(src);
    audio.onerror = () => {
      // Sound files are optional; fail silently
    };
    return audio;
  }

  play(soundName) {
    if (!this.enabled) return;
    try {
      const sound = this.sounds[soundName];
      if (sound) {
        sound.currentTime = 0;
        sound.play().catch(() => {});
      }
    } catch (error) {
      // Audio playback is non-critical
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }
}

// --- Settings Management ---
class GameSettingsManager {
  constructor() {
    this.defaultSettings = {
      soundEnabled: true,
      darkMode: false,
      autoCashoutDefault: 2.0,
    };
    this.settings = this._load();
  }

  _load() {
    try {
      const saved = localStorage.getItem('crashGameSettings');
      return saved ? JSON.parse(saved) : { ...this.defaultSettings };
    } catch (error) {
      return { ...this.defaultSettings };
    }
  }

  _save() {
    try {
      localStorage.setItem('crashGameSettings', JSON.stringify(this.settings));
    } catch (error) {
      // localStorage may be unavailable
    }
  }

  get(key) {
    return this.settings[key] ?? this.defaultSettings[key];
  }

  set(key, value) {
    this.settings[key] = value;
    this._save();
  }
}

// --- Analytics Management ---
class GameAnalyticsManager {
  constructor() {
    this.defaultAnalytics = {
      totalGames: 0,
      totalWinnings: 0,
      totalLosses: 0,
      highestMultiplier: 1.0,
      winStreak: 0,
      lossStreak: 0,
    };
    this.analytics = this._load();
  }

  _load() {
    try {
      const saved = localStorage.getItem('crashGameAnalytics');
      return saved ? JSON.parse(saved) : { ...this.defaultAnalytics };
    } catch (error) {
      return { ...this.defaultAnalytics };
    }
  }

  _save() {
    try {
      localStorage.setItem('crashGameAnalytics', JSON.stringify(this.analytics));
    } catch (error) {
      // localStorage may be unavailable
    }
  }

  update(won, multiplierVal) {
    this.analytics.totalGames++;
    if (won) {
      this.analytics.totalWinnings += multiplierVal;
      this.analytics.winStreak++;
      this.analytics.lossStreak = 0;
    } else {
      this.analytics.totalLosses++;
      this.analytics.lossStreak++;
      this.analytics.winStreak = 0;
    }
    this.analytics.highestMultiplier = Math.max(
      this.analytics.highestMultiplier,
      multiplierVal
    );
    this._save();
  }

  reset() {
    this.analytics = { ...this.defaultAnalytics };
    this._save();
  }
}

// --- Global Instances ---
const soundManager = new SoundManager();
const settingsManager = new GameSettingsManager();
const analyticsManager = new GameAnalyticsManager();

// ============================================================
// Connection & Initialization
// ============================================================

function setConnectionStatus(status, label) {
  connectionDot.className = 'inline-block w-3 h-3 rounded-full';
  if (status === 'connected') {
    connectionDot.classList.add('bg-green-500');
    connectionLabel.textContent = label || 'Connected';
  } else if (status === 'connecting') {
    connectionDot.classList.add('bg-yellow-500');
    connectionLabel.textContent = label || 'Connecting...';
  } else {
    connectionDot.classList.add('bg-red-500');
    connectionLabel.textContent = label || 'Disconnected';
  }
}

function updateBalanceDisplay() {
  if (!gdkClient) return;
  balanceDisplay.textContent = gdkClient.balance.toFixed(2);
  currencyDisplay.textContent = gdkClient.currency || 'EUR';
}

async function initializeGDK() {
  gameState = GAME_STATE.CONNECTING;
  setConnectionStatus('connecting', 'Connecting to RGS...');
  playButton.disabled = true;

  try {
    gdkClient = new GDKClient(RGS_BASE_URL, GAME_ID);

    // Set up event callbacks
    gdkClient.onBalanceUpdate = () => {
      updateBalanceDisplay();
    };

    gdkClient.onError = (error) => {
      ErrorHandler.log(error, 'GDK');
      ErrorHandler.show(`Server error: ${error.message}`);
    };

    // Authenticate
    const authResult = await gdkClient.authenticate({
      operatorToken: 'test-operator',
      playerId: 'crash-player-1',
      jurisdiction: 'MT',
      currency: 'EUR',
    });
    console.log('[Crash] Authenticated:', authResult.sessionId);

    // Initialize game session (LoadGame)
    const initResult = await gdkClient.init({
      demoMode: false,
      platform: 'Desktop',
    });
    console.log('[Crash] Game initialized, roundId:', initResult.roundId);

    // Apply bet limits if available
    if (initResult.betLimits) {
      if (initResult.betLimits.MinBet) {
        betAmountInput.min = initResult.betLimits.MinBet;
      }
      if (initResult.betLimits.MaxBet) {
        betAmountInput.max = initResult.betLimits.MaxBet;
      }
    }

    // Set default bet from stakes if available
    if (initResult.defaultStake) {
      betAmountInput.value = initResult.defaultStake;
    }

    setConnectionStatus('connected', 'Connected');
    updateBalanceDisplay();

    // Ready to play
    gameState = GAME_STATE.INACTIVE;
    playButton.disabled = false;

    return true;
  } catch (error) {
    ErrorHandler.log(error, 'GDK Init');
    setConnectionStatus('error', `Error: ${error.message}`);
    ErrorHandler.show('Failed to connect to game server. Click Play to retry.');
    gameState = GAME_STATE.INACTIVE;
    playButton.disabled = false;
    return false;
  }
}

// ============================================================
// Game Flow
// ============================================================

/**
 * Reset the game UI to the idle state.
 * Does NOT end the GDK round (that happens separately).
 */
function resetGameUI() {
  multiplier = 1.0;
  multiplierText.textContent = '1.00x';
  multiplierText.style.color = '#fff';
  cashoutButton.disabled = true;
  cashoutTriggered = false;
  serverCrashPoint = null;
  currentBetAmount = 0;
  clearInterval(gameInterval);
  gameInterval = null;
  countdownOverlay.classList.add('hidden');
  gameStateMessage.textContent = '';
  gameStateMessage.classList.remove('game-state-visible');
}

/**
 * Full reset: UI + state. Enables Play button.
 */
function resetGame() {
  resetGameUI();
  gameState = GAME_STATE.INACTIVE;
  gameResult.textContent = '';
  playButton.disabled = false;
}

/**
 * Start a new round: validate bet, call GDK PlaceBet with action:'bet',
 * then begin the countdown and multiplier animation.
 */
async function startRound() {
  const betAmount = parseFloat(betAmountInput.value);
  if (!betAmount || betAmount <= 0) {
    ErrorHandler.show('Please enter a valid bet amount!');
    return;
  }

  // Check against balance
  if (gdkClient && betAmount > gdkClient.balance) {
    ErrorHandler.show('Insufficient balance!');
    return;
  }

  // Disable play button, clear previous results
  playButton.disabled = true;
  gameResult.textContent = '';
  gameResult.style.color = '#fff';
  currentBetAmount = betAmount;

  try {
    // If there is no active round (previous round was ended), get a new one
    if (!gdkClient.roundId) {
      await gdkClient.newRound({ demoMode: false, platform: 'Desktop' });
      console.log('[Crash] New round started:', gdkClient.roundId);
    }

    // Call GDK PlaceBet with action:'bet'
    // The server determines the crash point at this moment (via CSRNG)
    // but does NOT reveal it to the client
    const betResult = await gdkClient.play(betAmount, {
      action: 'bet',
      parameters: {
        gameType: 'crash',
      },
    });

    console.log('[Crash] Bet placed. RoundId:', betResult.roundId);
    updateBalanceDisplay();

    // Parse auto cashout
    autoCashoutValue = parseFloat(autoCashoutInput.value) || null;
    if (autoCashoutValue !== null && autoCashoutValue <= 1.0) {
      autoCashoutValue = null;
    }

    // Start countdown, then animation
    startCountdown();
  } catch (error) {
    ErrorHandler.log(error, 'PlaceBet');

    if (error.isInsufficientFunds) {
      ErrorHandler.show('Insufficient funds!');
    } else if (error.isSessionError) {
      ErrorHandler.show('Session expired. Reconnecting...');
      await initializeGDK();
    } else {
      ErrorHandler.show(`Bet failed: ${error.message}`);
    }

    playButton.disabled = false;
  }
}

/**
 * Countdown before the multiplier starts climbing.
 */
function startCountdown() {
  gameState = GAME_STATE.COUNTDOWN;
  countdown = 3;
  countdownOverlay.classList.remove('hidden');
  countdownText.textContent = countdown;

  const countdownInterval = setInterval(() => {
    countdown -= 1;
    countdownText.textContent = countdown > 0 ? countdown : 'GO!';

    if (countdown <= 0) {
      clearInterval(countdownInterval);
      setTimeout(() => {
        countdownOverlay.classList.add('hidden');
        startMultiplierAnimation();
      }, 400);
    }
  }, 1000);
}

/**
 * Start the multiplier climbing animation.
 *
 * IMPORTANT: This is purely visual. The client does NOT know the crash point.
 * The growth uses a deterministic exponential curve based on elapsed time
 * so the animation is smooth and predictable visually, while the actual
 * crash point is only known by the server.
 *
 * Growth formula: multiplier = e^(0.06 * t) where t = seconds elapsed
 * This gives approximately: 1.00x at 0s, 1.50x at 7s, 2.00x at 12s,
 * 3.00x at 18s, 5.00x at 27s, 10.00x at 38s, 50.00x at 65s
 */
function startMultiplierAnimation() {
  gameState = GAME_STATE.ACTIVE;
  cashoutButton.disabled = false;
  multiplier = 1.0;
  roundStartTime = Date.now();

  // Growth rate constant (controls how fast the multiplier climbs)
  const GROWTH_RATE = 0.06; // ~6% per second, exponential
  const TICK_MS = 50; // Update every 50ms for smooth animation

  gameInterval = setInterval(() => {
    const elapsedSeconds = (Date.now() - roundStartTime) / 1000;

    // Exponential growth: e^(rate * time)
    multiplier = Math.exp(GROWTH_RATE * elapsedSeconds);

    // Update display
    multiplierText.textContent = `${multiplier.toFixed(2)}x`;
    multiplierText.style.color = '#0f0';

    // Update the curve visual
    const curveHeight = Math.min((elapsedSeconds / 60) * 100, 100);
    const curveEl = document.getElementById('multiplierCurve');
    if (curveEl) {
      curveEl.style.height = `${curveHeight}%`;
    }

    // Check auto cashout
    if (
      autoCashoutValue !== null &&
      multiplier >= autoCashoutValue &&
      !cashoutTriggered
    ) {
      handleCashout(true);
    }
  }, TICK_MS);
}

/**
 * Handle player cash out (manual or auto).
 * Calls GDK PlaceBet with action:'cashout' and the current multiplier.
 * The server validates the cashout against the hidden crash point.
 */
async function handleCashout(auto = false) {
  if (gameState !== GAME_STATE.ACTIVE || cashoutTriggered) return;

  cashoutTriggered = true;
  gameState = GAME_STATE.CASHING_OUT;
  cashoutButton.disabled = true;

  // Freeze the multiplier display at the cashout moment
  const cashoutMultiplier = multiplier;
  clearInterval(gameInterval);
  gameInterval = null;

  try {
    // Call GDK PlaceBet with action:'cashout'
    // Server checks if cashoutMultiplier < actual crash point
    // If yes: player wins (bet * cashoutMultiplier)
    // If no: player already crashed (should not happen in normal flow)
    const cashoutResult = await gdkClient.play(0, {
      action: 'cashout',
      parameters: {
        atMultiplier: cashoutMultiplier.toFixed(4),
        gameType: 'crash',
      },
    });

    console.log('[Crash] Cashout result:', cashoutResult);
    updateBalanceDisplay();

    const winAmount = cashoutResult.winAmount || (currentBetAmount * cashoutMultiplier);

    gameResult.textContent = auto
      ? `Auto Cashout at ${cashoutMultiplier.toFixed(2)}x! Won ${winAmount.toFixed(2)}`
      : `Cashed out at ${cashoutMultiplier.toFixed(2)}x! Won ${winAmount.toFixed(2)}`;
    gameResult.style.color = '#0f0';

    // Extract server crash point from the outcome if revealed
    if (cashoutResult.outcome && cashoutResult.outcome.crashPoint) {
      serverCrashPoint = cashoutResult.outcome.crashPoint;
    }

    updateHistory(cashoutMultiplier.toFixed(2), 'green');
    soundManager.play('cashout');
    analyticsManager.update(true, cashoutMultiplier);

    // End the round via GDK
    await endRound();
  } catch (error) {
    ErrorHandler.log(error, 'Cashout');
    ErrorHandler.show(`Cashout failed: ${error.message}`);

    // Attempt to end the round even on error
    await endRound();
  }
}

/**
 * Handle the round ending (crash). This is called when the server
 * reveals the crash point. In a server-push model this would be triggered
 * by a WebSocket event. Since we are using polling/request-response,
 * we simulate this by ending the round after cashout.
 *
 * If the player did NOT cash out, this is a loss (the multiplier crashed).
 */
async function handleCrash(revealedCrashPoint) {
  if (gameState !== GAME_STATE.ACTIVE) return;

  clearInterval(gameInterval);
  gameInterval = null;
  gameState = GAME_STATE.CRASHED;

  // Show the crash point the server revealed
  multiplier = revealedCrashPoint || multiplier;
  multiplierText.textContent = `${multiplier.toFixed(2)}x`;
  multiplierText.style.color = '#f00';
  cashoutButton.disabled = true;

  gameResult.textContent = `Crashed at ${multiplier.toFixed(2)}x!`;
  gameResult.style.color = '#f00';

  updateHistory(multiplier.toFixed(2), 'red');
  soundManager.play('crash');
  analyticsManager.update(false, multiplier);

  // End the round via GDK
  await endRound();
}

/**
 * End the current GDK round and prepare for the next one.
 */
async function endRound() {
  try {
    if (gdkClient && gdkClient.roundId) {
      const endResult = await gdkClient.end();
      console.log('[Crash] Round ended:', endResult.summary);
      updateBalanceDisplay();

      // If the summary reveals the crash point, log it
      if (endResult.summary && endResult.summary.crashPoint) {
        console.log('[Crash] Server crash point was:', endResult.summary.crashPoint);
      }
    }
  } catch (error) {
    ErrorHandler.log(error, 'EndRound');
    // Non-critical: if end fails, we can still start a new round via newRound()
  }

  // Allow the player to see the result, then reset
  setTimeout(() => {
    resetGame();
  }, 2500);
}

/**
 * For server-push crash detection, we poll for the crash event.
 * In a real production system, this would be done via WebSocket/SSE.
 * For the GDK protocol, we use the Notify endpoint.
 *
 * This runs during the ACTIVE state. If the server indicates the round
 * has ended (crashed), we stop the animation and reveal the crash point.
 */
let crashPollInterval = null;

function startCrashPolling() {
  // Poll every 2 seconds to check if the round has crashed
  crashPollInterval = setInterval(async () => {
    if (gameState !== GAME_STATE.ACTIVE) {
      clearInterval(crashPollInterval);
      crashPollInterval = null;
      return;
    }

    try {
      const notifyResult = await gdkClient.notify();

      // If there is a ticket with a crash event, the round is over
      if (notifyResult.ticket) {
        clearInterval(crashPollInterval);
        crashPollInterval = null;

        let crashPoint = multiplier;
        if (notifyResult.ticket.OutcomeJson) {
          try {
            const outcome =
              typeof notifyResult.ticket.OutcomeJson === 'string'
                ? JSON.parse(notifyResult.ticket.OutcomeJson)
                : notifyResult.ticket.OutcomeJson;
            if (outcome.crashPoint) {
              crashPoint = outcome.crashPoint;
            }
          } catch (e) {
            // Could not parse outcome
          }
        }

        // Server says the round crashed
        await handleCrash(crashPoint);
      }
    } catch (error) {
      // Polling errors are non-critical; continue polling
      ErrorHandler.log(error, 'CrashPoll');
    }
  }, 2000);
}

// ============================================================
// UI: History
// ============================================================

function updateHistory(value, color) {
  gameHistory.unshift({ value, color });
  if (gameHistory.length > 5) gameHistory.pop();

  const fragment = document.createDocumentFragment();
  gameHistory.forEach((entry) => {
    const historyItem = document.createElement('div');
    historyItem.className = 'p-2 rounded text-center';
    historyItem.style.backgroundColor =
      entry.color === 'green' ? '#0f0' : '#f00';
    historyItem.style.color = '#000';
    historyItem.textContent = `${entry.value}x`;
    fragment.appendChild(historyItem);
  });

  historyContainer.innerHTML = '';
  historyContainer.appendChild(fragment);
}

// ============================================================
// UI: Settings Toggle
// ============================================================

function createSettingsToggle() {
  const settingsContainer = document.createElement('div');
  settingsContainer.innerHTML = `
    <div class="settings-container">
      <button id="soundToggle">
        Sound: ${settingsManager.get('soundEnabled') ? 'ON' : 'OFF'}
      </button>
      <button id="darkModeToggle">
        Dark Mode: ${settingsManager.get('darkMode') ? 'ON' : 'OFF'}
      </button>
      <button id="resetAnalytics">
        Reset Stats
      </button>
    </div>
  `;
  document.body.appendChild(settingsContainer);

  const soundToggle = document.getElementById('soundToggle');
  const darkModeToggle = document.getElementById('darkModeToggle');
  const resetAnalyticsBtn = document.getElementById('resetAnalytics');

  soundToggle.addEventListener('click', () => {
    const newState = soundManager.toggle();
    settingsManager.set('soundEnabled', newState);
    soundToggle.textContent = `Sound: ${newState ? 'ON' : 'OFF'}`;
  });

  darkModeToggle.addEventListener('click', () => {
    const currentMode = settingsManager.get('darkMode');
    const newMode = !currentMode;
    settingsManager.set('darkMode', newMode);
    document.body.classList.toggle('dark-mode', newMode);
    darkModeToggle.textContent = `Dark Mode: ${newMode ? 'ON' : 'OFF'}`;
  });

  resetAnalyticsBtn.addEventListener('click', () => {
    analyticsManager.reset();
    gameResult.textContent = 'Analytics reset.';
    gameResult.style.color = '#fff';
    setTimeout(() => {
      if (gameState === GAME_STATE.INACTIVE) {
        gameResult.textContent = '';
      }
    }, 2000);
  });
}

// ============================================================
// Event Listeners
// ============================================================

playButton.addEventListener('click', async () => {
  if (!gdkClient || !gdkClient.isInitialized) {
    // Not connected yet - try to initialize
    const success = await initializeGDK();
    if (!success) return;
  }
  await startRound();
});

cashoutButton.addEventListener('click', () => handleCashout(false));

// ============================================================
// Initialization
// ============================================================

window.addEventListener('load', async () => {
  // Apply saved dark mode
  document.body.classList.toggle('dark-mode', settingsManager.get('darkMode'));

  createSettingsToggle();

  // Start disabled until GDK connects
  playButton.disabled = true;
  cashoutButton.disabled = true;
  countdownOverlay.classList.add('hidden');

  // Connect to HopperRGS
  await initializeGDK();
});

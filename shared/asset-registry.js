/**
 * SHLOTS — Centralized Asset Registry
 * 
 * All SHLOTS game clients resolve assets through this registry.
 * Assets are referenced by semantic keys (e.g., "branding.logo.main")
 * and resolved to actual file paths based on:
 *   1. Runtime overrides (liveops/seasonal)
 *   2. Style-specific manifest (retro style layer)
 *   3. Variation-specific manifest
 *   4. Shared manifest
 *   5. Placeholder fallback
 *
 * Usage:
 *   const registry = new AssetRegistry({ variation: 'the-reel-is-right', style: 'sega-snes-16bit' });
 *   const logoUrl = registry.resolve('branding.logo.main');
 *   const symbolUrl = registry.resolve('symbols.wild');
 *   const bgUrl = registry.resolve('variation.background.main');
 */

(function (root) {
  'use strict';

  // =========================================================================
  // Asset base path (relative to games/ root)
  // =========================================================================
  var ASSETS_BASE = '../assets';

  // =========================================================================
  // Variation IDs
  // =========================================================================
  var VARIATIONS = {
    THE_REEL_IS_RIGHT: 'the-reel-is-right',
    VEGAS_GOLD_RUSH: 'vegas-gold-rush',
    DEEP_SEA_PRESSURE: 'deep-sea-pressure',
    COSMIC_FORGE: 'cosmic-forge'
  };

  // =========================================================================
  // Theme tokens per variation
  // =========================================================================
  var THEME_TOKENS = {
    'the-reel-is-right': {
      id: 'the-reel-is-right',
      name: 'The Reel is Right',
      reelMode: 'clusters',
      riskEngine: 'gridMineTiles',
      colorPrimary: '#0077B6',
      colorSecondary: '#00B4D8',
      colorAccent: '#90E0EF',
      colorBackground: '#023E8A',
      colorSurface: '#0096C7',
      colorText: '#CAF0F8',
      colorDanger: '#FF6B6B',
      themeClass: 'theme-ocean'
    },
    'vegas-gold-rush': {
      id: 'vegas-gold-rush',
      name: 'Vegas Gold Rush',
      reelMode: 'lines',
      riskEngine: 'multiplierMeter',
      colorPrimary: '#D4A017',
      colorSecondary: '#B8860B',
      colorAccent: '#FFD700',
      colorBackground: '#1A0F00',
      colorSurface: '#2D1F00',
      colorText: '#FFF8DC',
      colorDanger: '#FF4444',
      themeClass: 'theme-goldRush'
    },
    'deep-sea-pressure': {
      id: 'deep-sea-pressure',
      name: 'Deep Sea Pressure',
      reelMode: 'accumulative',
      riskEngine: 'pressureGauge',
      colorPrimary: '#1B3A4B',
      colorSecondary: '#065A82',
      colorAccent: '#61E8E1',
      colorBackground: '#0A1628',
      colorSurface: '#132743',
      colorText: '#B8D4E3',
      colorDanger: '#E63946',
      themeClass: 'theme-abyss'
    },
    'cosmic-forge': {
      id: 'cosmic-forge',
      name: 'Cosmic Forge',
      reelMode: 'clusters',
      riskEngine: 'gridMineTiles',
      colorPrimary: '#7B2FBE',
      colorSecondary: '#9D4EDD',
      colorAccent: '#E0AAFF',
      colorBackground: '#10002B',
      colorSurface: '#240046',
      colorText: '#E0D1FF',
      colorDanger: '#FF6B6B',
      themeClass: 'theme-cosmic'
    }
  };

  // =========================================================================
  // Master Asset Manifest
  // Maps semantic keys → relative paths under assets/
  // =========================================================================
  var SHARED_MANIFEST = {
    // --- Branding ---
    'branding.logo.main': 'shared/branding/logo-main.svg',
    'branding.logo.icon': 'shared/branding/logo-icon.svg',
    'branding.logo.wordmark': 'shared/branding/logo-wordmark.svg',
    'branding.favicon': 'shared/branding/favicon.svg',
    'branding.splash': 'shared/branding/splash.svg',

    // --- UI Icons ---
    'ui.icon.balance': 'shared/ui/icons/balance.svg',
    'ui.icon.bet': 'shared/ui/icons/bet.svg',
    'ui.icon.cashout': 'shared/ui/icons/cashout.svg',
    'ui.icon.auto': 'shared/ui/icons/auto.svg',
    'ui.icon.repeat': 'shared/ui/icons/repeat.svg',
    'ui.icon.sideBets': 'shared/ui/icons/side-bets.svg',
    'ui.icon.leaderboard': 'shared/ui/icons/leaderboard.svg',
    'ui.icon.chat': 'shared/ui/icons/chat.svg',
    'ui.icon.ghost': 'shared/ui/icons/ghost.svg',
    'ui.icon.follow': 'shared/ui/icons/follow.svg',
    'ui.icon.settings': 'shared/ui/icons/settings.svg',
    'ui.icon.sound': 'shared/ui/icons/sound.svg',
    'ui.icon.soundOff': 'shared/ui/icons/sound-off.svg',
    'ui.icon.info': 'shared/ui/icons/info.svg',
    'ui.icon.warning': 'shared/ui/icons/warning.svg',
    'ui.icon.trust': 'shared/ui/icons/trust.svg',
    'ui.icon.replay': 'shared/ui/icons/replay.svg',
    'ui.icon.missions': 'shared/ui/icons/missions.svg',
    'ui.icon.prestige': 'shared/ui/icons/prestige.svg',
    'ui.icon.lock': 'shared/ui/icons/lock.svg',
    'ui.icon.unlock': 'shared/ui/icons/unlock.svg',
    'ui.icon.close': 'shared/ui/icons/close.svg',
    'ui.icon.menu': 'shared/ui/icons/menu.svg',
    'ui.icon.back': 'shared/ui/icons/back.svg',
    'ui.icon.expand': 'shared/ui/icons/expand.svg',
    'ui.icon.minimize': 'shared/ui/icons/minimize.svg',
    'ui.icon.fullscreen': 'shared/ui/icons/fullscreen.svg',
    'ui.icon.history': 'shared/ui/icons/history.svg',
    'ui.icon.stats': 'shared/ui/icons/stats.svg',
    'ui.icon.help': 'shared/ui/icons/help.svg',
    'ui.icon.deposit': 'shared/ui/icons/deposit.svg',

    // --- Buttons ---
    'ui.button.primary': 'shared/ui/buttons/btn-primary.svg',
    'ui.button.secondary': 'shared/ui/buttons/btn-secondary.svg',
    'ui.button.danger': 'shared/ui/buttons/btn-danger.svg',
    'ui.button.cashout.default': 'shared/ui/buttons/cashout-default.svg',
    'ui.button.cashout.hover': 'shared/ui/buttons/cashout-hover.svg',
    'ui.button.cashout.active': 'shared/ui/buttons/cashout-active.svg',
    'ui.button.cashout.disabled': 'shared/ui/buttons/cashout-disabled.svg',
    'ui.button.spin.default': 'shared/ui/buttons/spin-default.svg',
    'ui.button.spin.hover': 'shared/ui/buttons/spin-hover.svg',
    'ui.button.spin.active': 'shared/ui/buttons/spin-active.svg',
    'ui.button.spin.disabled': 'shared/ui/buttons/spin-disabled.svg',
    'ui.button.repeatBet': 'shared/ui/buttons/repeat-bet.svg',
    'ui.button.autoplay': 'shared/ui/buttons/autoplay.svg',
    'ui.button.stopAuto': 'shared/ui/buttons/stop-auto.svg',
    'ui.button.placeBet': 'shared/ui/buttons/place-bet.svg',

    // --- Panels ---
    'ui.panel.betSlot': 'shared/ui/panels/bet-slot.svg',
    'ui.panel.betSlot3': 'shared/ui/panels/bet-slot-3.svg',
    'ui.panel.sideBet': 'shared/ui/panels/side-bet-panel.svg',
    'ui.panel.autoplay': 'shared/ui/panels/autoplay-panel.svg',
    'ui.panel.settings': 'shared/ui/panels/settings-panel.svg',
    'ui.panel.history': 'shared/ui/panels/history-panel.svg',

    // --- Modals ---
    'ui.modal.frame': 'shared/ui/modals/modal-frame.svg',
    'ui.modal.confirm': 'shared/ui/modals/modal-confirm.svg',
    'ui.modal.overlay': 'shared/ui/modals/modal-overlay.svg',

    // --- HUD ---
    'ui.hud.balanceBar': 'shared/ui/hud/balance-bar.svg',
    'ui.hud.multiplierDisplay': 'shared/ui/hud/multiplier-display.svg',
    'ui.hud.timerRing': 'shared/ui/hud/timer-ring.svg',
    'ui.hud.betDisplay': 'shared/ui/hud/bet-display.svg',
    'ui.hud.winDisplay': 'shared/ui/hud/win-display.svg',
    'ui.hud.playerCount': 'shared/ui/hud/player-count.svg',
    'ui.hud.roundInfo': 'shared/ui/hud/round-info.svg',

    // --- State Badges ---
    'ui.state.live': 'shared/ui/states/state-live.svg',
    'ui.state.betting': 'shared/ui/states/state-betting.svg',
    'ui.state.crashed': 'shared/ui/states/state-crashed.svg',
    'ui.state.settling': 'shared/ui/states/state-settling.svg',
    'ui.state.spectating': 'shared/ui/states/state-spectating.svg',
    'ui.state.connecting': 'shared/ui/states/state-connecting.svg',
    'ui.state.error': 'shared/ui/states/state-error.svg',
    'ui.state.disabled': 'shared/ui/states/state-disabled.svg',
    'ui.state.loading': 'shared/ui/states/state-loading.svg',
    'ui.state.reconnecting': 'shared/ui/states/state-reconnecting.svg',
    'ui.state.practiceMode': 'shared/ui/states/state-practice.svg',

    // --- Badges ---
    'ui.badge.achievement': 'shared/ui/badges/achievement.svg',
    'ui.badge.level': 'shared/ui/badges/level.svg',
    'ui.badge.streak': 'shared/ui/badges/streak.svg',
    'ui.badge.vip': 'shared/ui/badges/vip.svg',
    'ui.badge.firstWin': 'shared/ui/badges/first-win.svg',

    // --- Announcers ---
    'ui.announcer.roundStart': 'shared/ui/announcers/round-start.svg',
    'ui.announcer.bigWin': 'shared/ui/announcers/big-win.svg',
    'ui.announcer.megaWin': 'shared/ui/announcers/mega-win.svg',
    'ui.announcer.jackpot': 'shared/ui/announcers/jackpot.svg',
    'ui.announcer.lastStand': 'shared/ui/announcers/last-stand.svg',

    // --- Inputs ---
    'ui.input.chip': 'shared/ui/inputs/chip.svg',
    'ui.input.toggle': 'shared/ui/inputs/toggle.svg',
    'ui.input.stepper': 'shared/ui/inputs/stepper.svg',
    'ui.input.slider': 'shared/ui/inputs/slider.svg',
    'ui.input.tab': 'shared/ui/inputs/tab.svg',

    // --- Tooltips ---
    'ui.tooltip.frame': 'shared/ui/tooltips/tooltip-frame.svg',

    // --- Social ---
    'social.feed.itemFrame': 'shared/social/feed/feed-item-frame.svg',
    'social.feed.statusWon': 'shared/social/feed/status-won.svg',
    'social.feed.statusLost': 'shared/social/feed/status-lost.svg',
    'social.feed.statusCashedOut': 'shared/social/feed/status-cashed-out.svg',
    'social.feed.statusPlaying': 'shared/social/feed/status-playing.svg',
    'social.leaderboard.rowFrame': 'shared/social/leaderboards/row-frame.svg',
    'social.leaderboard.crown': 'shared/social/leaderboards/crown.svg',
    'social.leaderboard.podium': 'shared/social/leaderboards/podium.svg',
    'social.ghost.trail': 'shared/social/ghost-runs/ghost-trail.svg',
    'social.ghost.overlay': 'shared/social/ghost-runs/ghost-overlay.svg',
    'social.ghost.icon': 'shared/social/ghost-runs/ghost-icon.svg',
    'social.betBehind.card': 'shared/social/bet-behind/leader-card.svg',
    'social.betBehind.followIcon': 'shared/social/bet-behind/follow-icon.svg',
    'social.avatar.placeholder': 'shared/social/avatars/avatar-placeholder.svg',
    'social.avatar.frame': 'shared/social/avatars/avatar-frame.svg',
    'social.emote.thumbsUp': 'shared/social/emotes/thumbs-up.svg',
    'social.emote.fire': 'shared/social/emotes/fire.svg',
    'social.emote.rocket': 'shared/social/emotes/rocket.svg',
    'social.emote.skull': 'shared/social/emotes/skull.svg',
    'social.emote.diamond': 'shared/social/emotes/diamond.svg',
    'social.emote.clap': 'shared/social/emotes/clap.svg',

    // --- Trust ---
    'trust.center.shield': 'shared/trust/trust-center/shield.svg',
    'trust.center.verified': 'shared/trust/trust-center/verified.svg',
    'trust.center.rng': 'shared/trust/trust-center/rng-badge.svg',
    'trust.center.audit': 'shared/trust/trust-center/audit-icon.svg',
    'trust.replay.playback': 'shared/trust/replay-verify/playback.svg',
    'trust.replay.hash': 'shared/trust/replay-verify/hash-icon.svg',
    'trust.replay.timeline': 'shared/trust/replay-verify/timeline.svg',
    'trust.responsibleGaming.clock': 'shared/trust/responsible-gaming/clock.svg',
    'trust.responsibleGaming.limit': 'shared/trust/responsible-gaming/limit.svg',
    'trust.responsibleGaming.selfExclude': 'shared/trust/responsible-gaming/self-exclude.svg',
    'trust.responsibleGaming.cooldown': 'shared/trust/responsible-gaming/cooldown.svg',

    // --- Progression ---
    'progression.xp.bar': 'shared/progression/xp/xp-bar.svg',
    'progression.xp.icon': 'shared/progression/xp/xp-icon.svg',
    'progression.level.badge': 'shared/progression/levels/level-badge.svg',
    'progression.level.upAnimation': 'shared/progression/levels/level-up.svg',
    'progression.prestige.frame.p1': 'shared/progression/prestige/frame-p1.svg',
    'progression.prestige.frame.p2': 'shared/progression/prestige/frame-p2.svg',
    'progression.prestige.frame.p3': 'shared/progression/prestige/frame-p3.svg',
    'progression.prestige.star': 'shared/progression/prestige/prestige-star.svg',
    'progression.missions.card': 'shared/progression/levels/mission-card.svg',
    'progression.titles.plate': 'shared/progression/titles/title-plate.svg',
    'progression.avatar.frame': 'shared/progression/frames/avatar-frame.svg',
    'progression.reelSkin.preview': 'shared/progression/reel-skins/skin-preview.svg',
    'progression.gridFx.preview': 'shared/progression/grid-fx/fx-preview.svg',
    'progression.winEffect.thumbnail': 'shared/progression/win-effects/effect-thumb.svg',

    // --- Placeholders ---
    'placeholder.image': 'shared/placeholders/placeholder-image.svg',
    'placeholder.symbol': 'shared/placeholders/placeholder-symbol.svg',
    'placeholder.avatar': 'shared/placeholders/placeholder-avatar.svg',
    'placeholder.thumbnail': 'shared/placeholders/placeholder-thumbnail.svg',
    'placeholder.background': 'shared/placeholders/placeholder-bg.svg'
  };

  // =========================================================================
  // Variation-specific asset manifests
  // =========================================================================
  var VARIATION_MANIFESTS = {
    'the-reel-is-right': {
      'variation.thumbnail': 'variations/the-reel-is-right/thumbnails/thumbnail.png',
      'variation.background.main': 'variations/the-reel-is-right/backgrounds/bg-main.png',
      'variation.background.reel': 'variations/the-reel-is-right/backgrounds/bg-reel-phase.png',
      'variation.background.risk': 'variations/the-reel-is-right/backgrounds/bg-risk-phase.png',
      // Theme
      'variation.theme.config': 'variations/the-reel-is-right/theme/theme.json',
      // Grid & Cluster
      'variation.reel.gridFrame': 'variations/the-reel-is-right/reel-mode/grid-frame.svg',
      'variation.reel.cellDefault': 'variations/the-reel-is-right/reel-mode/cell-default.svg',
      'variation.reel.cellHighlight': 'variations/the-reel-is-right/reel-mode/cell-highlight.svg',
      'variation.reel.cellDestroyed': 'variations/the-reel-is-right/reel-mode/cell-destroyed.svg',
      'variation.reel.clusterHighlight': 'variations/the-reel-is-right/reel-mode/cluster-highlight.svg',
      // Mine Tiles (Risk Engine)
      'variation.risk.mineStandard': 'variations/the-reel-is-right/risk-engine/mine-standard.svg',
      'variation.risk.mineColumn': 'variations/the-reel-is-right/risk-engine/mine-column.svg',
      'variation.risk.mineRow': 'variations/the-reel-is-right/risk-engine/mine-row.svg',
      'variation.risk.mineMega': 'variations/the-reel-is-right/risk-engine/mine-mega.svg',
      'variation.risk.mineChain': 'variations/the-reel-is-right/risk-engine/mine-chain.svg',
      // Catalysts
      'variation.risk.catalystWild': 'variations/the-reel-is-right/risk-engine/catalyst-wild.svg',
      'variation.risk.catalystMultiplier': 'variations/the-reel-is-right/risk-engine/catalyst-multiplier.svg',
      'variation.risk.catalystAnchor': 'variations/the-reel-is-right/risk-engine/catalyst-anchor.svg',
      // Corruption
      'variation.risk.corruptBlight': 'variations/the-reel-is-right/risk-engine/corrupt-blight.svg',
      'variation.risk.corruptVolatile': 'variations/the-reel-is-right/risk-engine/corrupt-volatile.svg',
      'variation.risk.corruptVortex': 'variations/the-reel-is-right/risk-engine/corrupt-vortex.svg',
      'variation.risk.corruptCore': 'variations/the-reel-is-right/risk-engine/corrupt-core.svg',
      // Symbols
      'symbols.shell': 'variations/the-reel-is-right/symbols/sym-shell.svg',
      'symbols.starfish': 'variations/the-reel-is-right/symbols/sym-starfish.svg',
      'symbols.seahorse': 'variations/the-reel-is-right/symbols/sym-seahorse.svg',
      'symbols.octopus': 'variations/the-reel-is-right/symbols/sym-octopus.svg',
      'symbols.turtle': 'variations/the-reel-is-right/symbols/sym-turtle.svg',
      'symbols.dolphin': 'variations/the-reel-is-right/symbols/sym-dolphin.svg',
      'symbols.whale': 'variations/the-reel-is-right/symbols/sym-whale.svg',
      'symbols.trident': 'variations/the-reel-is-right/symbols/sym-trident.svg',
      'symbols.pearl': 'variations/the-reel-is-right/symbols/sym-pearl.svg',
      'symbols.wild': 'variations/the-reel-is-right/symbols/sym-wild.svg',
      'symbols.scatter': 'variations/the-reel-is-right/symbols/sym-scatter.svg',
      'symbols.bonus': 'variations/the-reel-is-right/symbols/sym-bonus.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'variations/the-reel-is-right/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'variations/the-reel-is-right/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'variations/the-reel-is-right/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'variations/the-reel-is-right/side-bets/target-survival.svg'
    },

    'vegas-gold-rush': {
      'variation.thumbnail': 'variations/vegas-gold-rush/thumbnails/thumbnail.png',
      'variation.background.main': 'variations/vegas-gold-rush/backgrounds/bg-main.png',
      'variation.background.reel': 'variations/vegas-gold-rush/backgrounds/bg-reel-phase.png',
      'variation.background.risk': 'variations/vegas-gold-rush/backgrounds/bg-risk-phase.png',
      'variation.theme.config': 'variations/vegas-gold-rush/theme/theme.json',
      // Risk Engine
      'variation.risk.multiplierMeter': 'variations/vegas-gold-rush/risk-engine/multiplier-meter.svg',
      'variation.risk.meterFill': 'variations/vegas-gold-rush/risk-engine/meter-fill.svg',
      'variation.risk.dangerLevel': 'variations/vegas-gold-rush/risk-engine/danger-level.svg',
      'variation.risk.caveinWarning': 'variations/vegas-gold-rush/risk-engine/cavein-warning.svg',
      'variation.risk.veinExpansion': 'variations/vegas-gold-rush/risk-engine/vein-expansion.svg',
      'variation.risk.gemSurge': 'variations/vegas-gold-rush/risk-engine/gem-surge.svg',
      'variation.risk.shaftStability': 'variations/vegas-gold-rush/risk-engine/shaft-stability.svg',
      // Reel
      'variation.reel.frame5x3': 'variations/vegas-gold-rush/reel-mode/frame-5x3.svg',
      'variation.reel.paylineOverlay': 'variations/vegas-gold-rush/reel-mode/payline-overlay.svg',
      'variation.reel.reelSeparator': 'variations/vegas-gold-rush/reel-mode/reel-separator.svg',
      // Symbols
      'symbols.diamond': 'variations/vegas-gold-rush/symbols/sym-diamond.svg',
      'symbols.triple7': 'variations/vegas-gold-rush/symbols/sym-triple7.svg',
      'symbols.double7': 'variations/vegas-gold-rush/symbols/sym-double7.svg',
      'symbols.single7': 'variations/vegas-gold-rush/symbols/sym-single7.svg',
      'symbols.goldBar': 'variations/vegas-gold-rush/symbols/sym-gold-bar.svg',
      'symbols.bell': 'variations/vegas-gold-rush/symbols/sym-bell.svg',
      'symbols.cherry': 'variations/vegas-gold-rush/symbols/sym-cherry.svg',
      'symbols.aceHigh': 'variations/vegas-gold-rush/symbols/sym-ace.svg',
      'symbols.king': 'variations/vegas-gold-rush/symbols/sym-king.svg',
      'symbols.queen': 'variations/vegas-gold-rush/symbols/sym-queen.svg',
      'symbols.jack': 'variations/vegas-gold-rush/symbols/sym-jack.svg',
      'symbols.ten': 'variations/vegas-gold-rush/symbols/sym-ten.svg',
      'symbols.wild': 'variations/vegas-gold-rush/symbols/sym-wild-coin.svg',
      'symbols.scatter': 'variations/vegas-gold-rush/symbols/sym-bonus-chip.svg',
      'symbols.bonus': 'variations/vegas-gold-rush/symbols/sym-diamond-vault.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'variations/vegas-gold-rush/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'variations/vegas-gold-rush/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'variations/vegas-gold-rush/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'variations/vegas-gold-rush/side-bets/target-survival.svg'
    },

    'deep-sea-pressure': {
      'variation.thumbnail': 'variations/deep-sea-pressure/thumbnails/thumbnail.png',
      'variation.background.main': 'variations/deep-sea-pressure/backgrounds/bg-main.png',
      'variation.background.reel': 'variations/deep-sea-pressure/backgrounds/bg-reel-phase.png',
      'variation.background.risk': 'variations/deep-sea-pressure/backgrounds/bg-risk-phase.png',
      'variation.theme.config': 'variations/deep-sea-pressure/theme/theme.json',
      // Risk Engine
      'variation.risk.pressureGauge': 'variations/deep-sea-pressure/risk-engine/pressure-gauge.svg',
      'variation.risk.pressureFill': 'variations/deep-sea-pressure/risk-engine/pressure-fill.svg',
      'variation.risk.spikeWarning': 'variations/deep-sea-pressure/risk-engine/spike-warning.svg',
      'variation.risk.overloadAlert': 'variations/deep-sea-pressure/risk-engine/overload-alert.svg',
      'variation.risk.ruptureEffect': 'variations/deep-sea-pressure/risk-engine/rupture-effect.svg',
      // Reel
      'variation.reel.board5x6': 'variations/deep-sea-pressure/reel-mode/board-5x6.svg',
      'variation.reel.scatterZone': 'variations/deep-sea-pressure/reel-mode/scatter-zone.svg',
      // Symbols
      'symbols.anglerfish': 'variations/deep-sea-pressure/symbols/sym-anglerfish.svg',
      'symbols.jellyfish': 'variations/deep-sea-pressure/symbols/sym-jellyfish.svg',
      'symbols.squid': 'variations/deep-sea-pressure/symbols/sym-squid.svg',
      'symbols.nautilus': 'variations/deep-sea-pressure/symbols/sym-nautilus.svg',
      'symbols.vent': 'variations/deep-sea-pressure/symbols/sym-vent.svg',
      'symbols.abyss': 'variations/deep-sea-pressure/symbols/sym-abyss.svg',
      'symbols.submersible': 'variations/deep-sea-pressure/symbols/sym-submersible.svg',
      'symbols.trench': 'variations/deep-sea-pressure/symbols/sym-trench.svg',
      'symbols.wild': 'variations/deep-sea-pressure/symbols/sym-wild.svg',
      'symbols.scatter': 'variations/deep-sea-pressure/symbols/sym-scatter.svg',
      'symbols.bonus': 'variations/deep-sea-pressure/symbols/sym-bonus.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'variations/deep-sea-pressure/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'variations/deep-sea-pressure/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'variations/deep-sea-pressure/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'variations/deep-sea-pressure/side-bets/target-survival.svg'
    },

    'cosmic-forge': {
      'variation.thumbnail': 'variations/cosmic-forge/thumbnails/thumbnail.png',
      'variation.background.main': 'variations/cosmic-forge/backgrounds/bg-main.png',
      'variation.background.reel': 'variations/cosmic-forge/backgrounds/bg-reel-phase.png',
      'variation.background.risk': 'variations/cosmic-forge/backgrounds/bg-risk-phase.png',
      'variation.theme.config': 'variations/cosmic-forge/theme/theme.json',
      // Risk Engine
      'variation.risk.mineStandard': 'variations/cosmic-forge/risk-engine/mine-standard.svg',
      'variation.risk.mineColumn': 'variations/cosmic-forge/risk-engine/mine-column.svg',
      'variation.risk.mineRow': 'variations/cosmic-forge/risk-engine/mine-row.svg',
      'variation.risk.mineMega': 'variations/cosmic-forge/risk-engine/mine-mega.svg',
      'variation.risk.mineChain': 'variations/cosmic-forge/risk-engine/mine-chain.svg',
      'variation.risk.catalystWild': 'variations/cosmic-forge/risk-engine/catalyst-wild.svg',
      'variation.risk.catalystMultiplier': 'variations/cosmic-forge/risk-engine/catalyst-multiplier.svg',
      'variation.risk.catalystAnchor': 'variations/cosmic-forge/risk-engine/catalyst-anchor.svg',
      // Reel
      'variation.reel.gridFrame': 'variations/cosmic-forge/reel-mode/grid-frame.svg',
      'variation.reel.cellDefault': 'variations/cosmic-forge/reel-mode/cell-default.svg',
      'variation.reel.cellHighlight': 'variations/cosmic-forge/reel-mode/cell-highlight.svg',
      'variation.reel.cellDestroyed': 'variations/cosmic-forge/reel-mode/cell-destroyed.svg',
      // Symbols
      'symbols.star': 'variations/cosmic-forge/symbols/sym-star.svg',
      'symbols.nebula': 'variations/cosmic-forge/symbols/sym-nebula.svg',
      'symbols.blackHole': 'variations/cosmic-forge/symbols/sym-black-hole.svg',
      'symbols.plasma': 'variations/cosmic-forge/symbols/sym-plasma.svg',
      'symbols.ore': 'variations/cosmic-forge/symbols/sym-ore.svg',
      'symbols.comet': 'variations/cosmic-forge/symbols/sym-comet.svg',
      'symbols.supernova': 'variations/cosmic-forge/symbols/sym-supernova.svg',
      'symbols.asteroid': 'variations/cosmic-forge/symbols/sym-asteroid.svg',
      'symbols.crystal': 'variations/cosmic-forge/symbols/sym-crystal.svg',
      'symbols.wild': 'variations/cosmic-forge/symbols/sym-wild.svg',
      'symbols.scatter': 'variations/cosmic-forge/symbols/sym-scatter.svg',
      'symbols.bonus': 'variations/cosmic-forge/symbols/sym-bonus.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'variations/cosmic-forge/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'variations/cosmic-forge/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'variations/cosmic-forge/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'variations/cosmic-forge/side-bets/target-survival.svg'
    }
  };

  // =========================================================================
  // Style IDs
  // =========================================================================
  var STYLES = {
    ARCADE_80S: 'arcade-80s',
    NES_8BIT: 'nes-8bit',
    SEGA_SNES_16BIT: 'sega-snes-16bit'
  };

  // =========================================================================
  // Style-specific asset manifests (mapped from style manifest JSON keys
  // to the registry's semantic key namespace)
  // =========================================================================
  var STYLE_MANIFESTS = {
    'arcade-80s': {
      // Backgrounds
      'variation.background.main': 'styles/arcade-80s/backgrounds/bg-main.svg',
      'variation.background.reel': 'styles/arcade-80s/backgrounds/bg-reel-phase.svg',
      // Risk Engine — tiles
      'variation.risk.tileNormal': 'styles/arcade-80s/risk-engine/tile-normal.svg',
      'variation.risk.tileGlowing': 'styles/arcade-80s/risk-engine/tile-glowing.svg',
      'variation.risk.tileDanger': 'styles/arcade-80s/risk-engine/tile-danger.svg',
      'variation.risk.tileCracked': 'styles/arcade-80s/risk-engine/tile-cracked.svg',
      'variation.risk.tileDestroyed': 'styles/arcade-80s/risk-engine/tile-destroyed.svg',
      // Risk Engine — mines
      'variation.risk.mineStandard': 'styles/arcade-80s/risk-engine/mine-standard.svg',
      'variation.risk.mineColumn': 'styles/arcade-80s/risk-engine/mine-column.svg',
      'variation.risk.mineRow': 'styles/arcade-80s/risk-engine/mine-row.svg',
      'variation.risk.mineMega': 'styles/arcade-80s/risk-engine/mine-mega.svg',
      'variation.risk.mineChain': 'styles/arcade-80s/risk-engine/mine-chain.svg',
      // Risk Engine — catalysts
      'variation.risk.catalystWild': 'styles/arcade-80s/risk-engine/catalyst-wild.svg',
      'variation.risk.catalystMultiplier': 'styles/arcade-80s/risk-engine/catalyst-multiplier.svg',
      'variation.risk.catalystAnchor': 'styles/arcade-80s/risk-engine/catalyst-anchor.svg',
      // Risk Engine — corruption
      'variation.risk.corruptBlight': 'styles/arcade-80s/risk-engine/corrupt-blight.svg',
      'variation.risk.corruptVolatile': 'styles/arcade-80s/risk-engine/corrupt-volatile.svg',
      'variation.risk.corruptVortex': 'styles/arcade-80s/risk-engine/corrupt-vortex.svg',
      'variation.risk.corruptCore': 'styles/arcade-80s/risk-engine/corrupt-core.svg',
      // Reel mode
      'variation.reel.gridFrame': 'styles/arcade-80s/reel-mode/reel-frame.svg',
      'variation.reel.clusterHighlight': 'styles/arcade-80s/reel-mode/cluster-frame.svg',
      'variation.reel.winFlash': 'styles/arcade-80s/reel-mode/win-flash.svg',
      'variation.reel.multiplierBurst': 'styles/arcade-80s/reel-mode/multiplier-burst.svg',
      'variation.reel.jackpotFrame': 'styles/arcade-80s/reel-mode/jackpot-frame.svg',
      'variation.reel.lockState': 'styles/arcade-80s/reel-mode/lock-state.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'styles/arcade-80s/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'styles/arcade-80s/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'styles/arcade-80s/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'styles/arcade-80s/side-bets/target-survival.svg',
      // Thumbnails (style-specific)
      'style.thumbnail.launcher': 'styles/arcade-80s/thumbnails/thumb-launcher.svg',
      'style.thumbnail.selector': 'styles/arcade-80s/thumbnails/thumb-selector.svg',
      'style.thumbnail.marketing': 'styles/arcade-80s/thumbnails/thumb-marketing.svg',
      // Symbols (generic — not variation-themed)
      'symbols.cherries': 'styles/arcade-80s/symbols/sym-cherries.svg',
      'symbols.bell': 'styles/arcade-80s/symbols/sym-bell.svg',
      'symbols.diamond': 'styles/arcade-80s/symbols/sym-diamond.svg',
      'symbols.lucky7': 'styles/arcade-80s/symbols/sym-lucky7.svg',
      'symbols.goldBar': 'styles/arcade-80s/symbols/sym-gold-bar.svg',
      'symbols.coinStack': 'styles/arcade-80s/symbols/sym-coin-stack.svg',
      'symbols.treasureChest': 'styles/arcade-80s/symbols/sym-treasure-chest.svg',
      'symbols.luckyStar': 'styles/arcade-80s/symbols/sym-lucky-star.svg',
      'symbols.wild': 'styles/arcade-80s/symbols/sym-wild.svg',
      'symbols.scatter': 'styles/arcade-80s/symbols/sym-scatter.svg',
      'symbols.multiplier': 'styles/arcade-80s/symbols/sym-multiplier.svg',
      'symbols.jackpot': 'styles/arcade-80s/symbols/sym-jackpot.svg',
      'symbols.mystery': 'styles/arcade-80s/symbols/sym-mystery.svg',
      // UI overrides
      'ui.button.primary': 'styles/arcade-80s/ui/btn-primary.svg',
      'ui.button.cashout': 'styles/arcade-80s/ui/btn-cashout.svg',
      'ui.button.repeatBet': 'styles/arcade-80s/ui/btn-repeat-bet.svg',
      'ui.button.autoBet': 'styles/arcade-80s/ui/btn-auto-bet.svg',
      'ui.button.stopAuto': 'styles/arcade-80s/ui/btn-stop-auto.svg',
      'ui.panel.sideBet': 'styles/arcade-80s/ui/panel-side-bet.svg',
      'ui.panel.social': 'styles/arcade-80s/ui/panel-social.svg',
      'ui.panel.betDeck': 'styles/arcade-80s/ui/panel-bet-deck.svg',
      'ui.panel.modal': 'styles/arcade-80s/ui/panel-modal.svg',
      'ui.panel.hudMini': 'styles/arcade-80s/ui/panel-hud-mini.svg',
      'ui.feed.item': 'styles/arcade-80s/ui/feed-item.svg',
      'ui.leaderboard.row': 'styles/arcade-80s/ui/leaderboard-row.svg',
      'ui.icon.set': 'styles/arcade-80s/ui/icon-set.svg',
      'ui.display.led': 'styles/arcade-80s/ui/display-led.svg',
      'ui.meter.opportunity': 'styles/arcade-80s/ui/meter-opportunity.svg',
      'ui.meter.danger': 'styles/arcade-80s/ui/meter-danger.svg',
      // Effects
      'fx.explosion': 'styles/arcade-80s/effects/fx-explosion.svg',
      'fx.sparkBurst': 'styles/arcade-80s/effects/fx-spark-burst.svg',
      'fx.glitchBurst': 'styles/arcade-80s/effects/fx-glitch-burst.svg',
      'fx.coinShower': 'styles/arcade-80s/effects/fx-coin-shower.svg',
      'fx.jackpotBurst': 'styles/arcade-80s/effects/fx-jackpot-burst.svg',
      'fx.smoke': 'styles/arcade-80s/effects/fx-smoke.svg',
      'fx.corruptionSpread': 'styles/arcade-80s/effects/fx-corruption-spread.svg',
      'fx.catalystActivation': 'styles/arcade-80s/effects/fx-catalyst-activation.svg',
      'fx.tileDestruction': 'styles/arcade-80s/effects/fx-tile-destruction.svg'
    },

    'nes-8bit': {
      // Backgrounds
      'variation.background.main': 'styles/nes-8bit/backgrounds/bg-main.svg',
      'variation.background.reel': 'styles/nes-8bit/backgrounds/bg-reel-phase.svg',
      // Risk Engine — tiles
      'variation.risk.tileNormal': 'styles/nes-8bit/risk-engine/tile-normal.svg',
      'variation.risk.tileGlowing': 'styles/nes-8bit/risk-engine/tile-glowing.svg',
      'variation.risk.tileDanger': 'styles/nes-8bit/risk-engine/tile-danger.svg',
      'variation.risk.tileCracked': 'styles/nes-8bit/risk-engine/tile-cracked.svg',
      'variation.risk.tileDestroyed': 'styles/nes-8bit/risk-engine/tile-destroyed.svg',
      // Risk Engine — mines
      'variation.risk.mineStandard': 'styles/nes-8bit/risk-engine/mine-standard.svg',
      'variation.risk.mineColumn': 'styles/nes-8bit/risk-engine/mine-column.svg',
      'variation.risk.mineRow': 'styles/nes-8bit/risk-engine/mine-row.svg',
      'variation.risk.mineMega': 'styles/nes-8bit/risk-engine/mine-mega.svg',
      'variation.risk.mineChain': 'styles/nes-8bit/risk-engine/mine-chain.svg',
      // Risk Engine — catalysts
      'variation.risk.catalystWild': 'styles/nes-8bit/risk-engine/catalyst-wild.svg',
      'variation.risk.catalystMultiplier': 'styles/nes-8bit/risk-engine/catalyst-multiplier.svg',
      'variation.risk.catalystAnchor': 'styles/nes-8bit/risk-engine/catalyst-anchor.svg',
      // Risk Engine — corruption
      'variation.risk.corruptBlight': 'styles/nes-8bit/risk-engine/corrupt-blight.svg',
      'variation.risk.corruptVolatile': 'styles/nes-8bit/risk-engine/corrupt-volatile.svg',
      'variation.risk.corruptVortex': 'styles/nes-8bit/risk-engine/corrupt-vortex.svg',
      'variation.risk.corruptCore': 'styles/nes-8bit/risk-engine/corrupt-core.svg',
      // Reel mode
      'variation.reel.gridFrame': 'styles/nes-8bit/reel-mode/reel-frame.svg',
      'variation.reel.clusterHighlight': 'styles/nes-8bit/reel-mode/cluster-frame.svg',
      'variation.reel.winFlash': 'styles/nes-8bit/reel-mode/win-flash.svg',
      'variation.reel.multiplierBurst': 'styles/nes-8bit/reel-mode/multiplier-burst.svg',
      'variation.reel.jackpotFrame': 'styles/nes-8bit/reel-mode/jackpot-frame.svg',
      'variation.reel.lockState': 'styles/nes-8bit/reel-mode/lock-state.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'styles/nes-8bit/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'styles/nes-8bit/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'styles/nes-8bit/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'styles/nes-8bit/side-bets/target-survival.svg',
      // Thumbnails (style-specific)
      'style.thumbnail.launcher': 'styles/nes-8bit/thumbnails/thumb-launcher.svg',
      'style.thumbnail.selector': 'styles/nes-8bit/thumbnails/thumb-selector.svg',
      'style.thumbnail.marketing': 'styles/nes-8bit/thumbnails/thumb-marketing.svg',
      // Symbols (generic)
      'symbols.cherries': 'styles/nes-8bit/symbols/sym-cherries.svg',
      'symbols.bell': 'styles/nes-8bit/symbols/sym-bell.svg',
      'symbols.diamond': 'styles/nes-8bit/symbols/sym-diamond.svg',
      'symbols.lucky7': 'styles/nes-8bit/symbols/sym-lucky7.svg',
      'symbols.goldBar': 'styles/nes-8bit/symbols/sym-gold-bar.svg',
      'symbols.coinStack': 'styles/nes-8bit/symbols/sym-coin-stack.svg',
      'symbols.treasureChest': 'styles/nes-8bit/symbols/sym-treasure-chest.svg',
      'symbols.luckyStar': 'styles/nes-8bit/symbols/sym-lucky-star.svg',
      'symbols.wild': 'styles/nes-8bit/symbols/sym-wild.svg',
      'symbols.scatter': 'styles/nes-8bit/symbols/sym-scatter.svg',
      'symbols.multiplier': 'styles/nes-8bit/symbols/sym-multiplier.svg',
      'symbols.jackpot': 'styles/nes-8bit/symbols/sym-jackpot.svg',
      'symbols.mystery': 'styles/nes-8bit/symbols/sym-mystery.svg',
      // UI overrides
      'ui.button.primary': 'styles/nes-8bit/ui/btn-primary.svg',
      'ui.button.cashout': 'styles/nes-8bit/ui/btn-cashout.svg',
      'ui.button.repeatBet': 'styles/nes-8bit/ui/btn-repeat-bet.svg',
      'ui.button.autoBet': 'styles/nes-8bit/ui/btn-auto-bet.svg',
      'ui.button.stopAuto': 'styles/nes-8bit/ui/btn-stop-auto.svg',
      'ui.panel.sideBet': 'styles/nes-8bit/ui/panel-side-bet.svg',
      'ui.panel.social': 'styles/nes-8bit/ui/panel-social.svg',
      'ui.panel.betDeck': 'styles/nes-8bit/ui/panel-bet-deck.svg',
      'ui.panel.modal': 'styles/nes-8bit/ui/panel-modal.svg',
      'ui.panel.hudMini': 'styles/nes-8bit/ui/panel-hud-mini.svg',
      'ui.feed.item': 'styles/nes-8bit/ui/feed-item.svg',
      'ui.leaderboard.row': 'styles/nes-8bit/ui/leaderboard-row.svg',
      'ui.icon.set': 'styles/nes-8bit/ui/icon-set.svg',
      'ui.display.led': 'styles/nes-8bit/ui/display-led.svg',
      'ui.meter.opportunity': 'styles/nes-8bit/ui/meter-opportunity.svg',
      'ui.meter.danger': 'styles/nes-8bit/ui/meter-danger.svg',
      // Effects
      'fx.explosion': 'styles/nes-8bit/effects/fx-explosion.svg',
      'fx.sparkBurst': 'styles/nes-8bit/effects/fx-spark-burst.svg',
      'fx.glitchBurst': 'styles/nes-8bit/effects/fx-glitch-burst.svg',
      'fx.coinShower': 'styles/nes-8bit/effects/fx-coin-shower.svg',
      'fx.jackpotBurst': 'styles/nes-8bit/effects/fx-jackpot-burst.svg',
      'fx.smoke': 'styles/nes-8bit/effects/fx-smoke.svg',
      'fx.corruptionSpread': 'styles/nes-8bit/effects/fx-corruption-spread.svg',
      'fx.catalystActivation': 'styles/nes-8bit/effects/fx-catalyst-activation.svg',
      'fx.tileDestruction': 'styles/nes-8bit/effects/fx-tile-destruction.svg'
    },

    'sega-snes-16bit': {
      // Backgrounds
      'variation.background.main': 'styles/sega-snes-16bit/backgrounds/bg-main.svg',
      'variation.background.reel': 'styles/sega-snes-16bit/backgrounds/bg-reel-phase.svg',
      // Risk Engine — tiles
      'variation.risk.tileNormal': 'styles/sega-snes-16bit/risk-engine/tile-normal.svg',
      'variation.risk.tileGlowing': 'styles/sega-snes-16bit/risk-engine/tile-glowing.svg',
      'variation.risk.tileDanger': 'styles/sega-snes-16bit/risk-engine/tile-danger.svg',
      'variation.risk.tileCracked': 'styles/sega-snes-16bit/risk-engine/tile-cracked.svg',
      'variation.risk.tileDestroyed': 'styles/sega-snes-16bit/risk-engine/tile-destroyed.svg',
      // Risk Engine — mines
      'variation.risk.mineStandard': 'styles/sega-snes-16bit/risk-engine/mine-standard.svg',
      'variation.risk.mineColumn': 'styles/sega-snes-16bit/risk-engine/mine-column.svg',
      'variation.risk.mineRow': 'styles/sega-snes-16bit/risk-engine/mine-row.svg',
      'variation.risk.mineMega': 'styles/sega-snes-16bit/risk-engine/mine-mega.svg',
      'variation.risk.mineChain': 'styles/sega-snes-16bit/risk-engine/mine-chain.svg',
      // Risk Engine — catalysts
      'variation.risk.catalystWild': 'styles/sega-snes-16bit/risk-engine/catalyst-wild.svg',
      'variation.risk.catalystMultiplier': 'styles/sega-snes-16bit/risk-engine/catalyst-multiplier.svg',
      'variation.risk.catalystAnchor': 'styles/sega-snes-16bit/risk-engine/catalyst-anchor.svg',
      // Risk Engine — corruption
      'variation.risk.corruptBlight': 'styles/sega-snes-16bit/risk-engine/corrupt-blight.svg',
      'variation.risk.corruptVolatile': 'styles/sega-snes-16bit/risk-engine/corrupt-volatile.svg',
      'variation.risk.corruptVortex': 'styles/sega-snes-16bit/risk-engine/corrupt-vortex.svg',
      'variation.risk.corruptCore': 'styles/sega-snes-16bit/risk-engine/corrupt-core.svg',
      // Reel mode
      'variation.reel.gridFrame': 'styles/sega-snes-16bit/reel-mode/reel-frame.svg',
      'variation.reel.clusterHighlight': 'styles/sega-snes-16bit/reel-mode/cluster-frame.svg',
      'variation.reel.winFlash': 'styles/sega-snes-16bit/reel-mode/win-flash.svg',
      'variation.reel.multiplierBurst': 'styles/sega-snes-16bit/reel-mode/multiplier-burst.svg',
      'variation.reel.jackpotFrame': 'styles/sega-snes-16bit/reel-mode/jackpot-frame.svg',
      'variation.reel.lockState': 'styles/sega-snes-16bit/reel-mode/lock-state.svg',
      // Side bets
      'variation.sideBet.multiplierPrediction': 'styles/sega-snes-16bit/side-bets/multiplier-prediction.svg',
      'variation.sideBet.lastManStanding': 'styles/sega-snes-16bit/side-bets/last-man-standing.svg',
      'variation.sideBet.crashRange': 'styles/sega-snes-16bit/side-bets/crash-range.svg',
      'variation.sideBet.targetSurvival': 'styles/sega-snes-16bit/side-bets/target-survival.svg',
      // Thumbnails (style-specific)
      'style.thumbnail.launcher': 'styles/sega-snes-16bit/thumbnails/thumb-launcher.svg',
      'style.thumbnail.selector': 'styles/sega-snes-16bit/thumbnails/thumb-selector.svg',
      'style.thumbnail.marketing': 'styles/sega-snes-16bit/thumbnails/thumb-marketing.svg',
      // Symbols (generic)
      'symbols.cherries': 'styles/sega-snes-16bit/symbols/sym-cherries.svg',
      'symbols.bell': 'styles/sega-snes-16bit/symbols/sym-bell.svg',
      'symbols.diamond': 'styles/sega-snes-16bit/symbols/sym-diamond.svg',
      'symbols.lucky7': 'styles/sega-snes-16bit/symbols/sym-lucky7.svg',
      'symbols.goldBar': 'styles/sega-snes-16bit/symbols/sym-gold-bar.svg',
      'symbols.coinStack': 'styles/sega-snes-16bit/symbols/sym-coin-stack.svg',
      'symbols.treasureChest': 'styles/sega-snes-16bit/symbols/sym-treasure-chest.svg',
      'symbols.luckyStar': 'styles/sega-snes-16bit/symbols/sym-lucky-star.svg',
      'symbols.wild': 'styles/sega-snes-16bit/symbols/sym-wild.svg',
      'symbols.scatter': 'styles/sega-snes-16bit/symbols/sym-scatter.svg',
      'symbols.multiplier': 'styles/sega-snes-16bit/symbols/sym-multiplier.svg',
      'symbols.jackpot': 'styles/sega-snes-16bit/symbols/sym-jackpot.svg',
      'symbols.mystery': 'styles/sega-snes-16bit/symbols/sym-mystery.svg',
      // UI overrides
      'ui.button.primary': 'styles/sega-snes-16bit/ui/btn-primary.svg',
      'ui.button.cashout': 'styles/sega-snes-16bit/ui/btn-cashout.svg',
      'ui.button.repeatBet': 'styles/sega-snes-16bit/ui/btn-repeat-bet.svg',
      'ui.button.autoBet': 'styles/sega-snes-16bit/ui/btn-auto-bet.svg',
      'ui.button.stopAuto': 'styles/sega-snes-16bit/ui/btn-stop-auto.svg',
      'ui.panel.sideBet': 'styles/sega-snes-16bit/ui/panel-side-bet.svg',
      'ui.panel.social': 'styles/sega-snes-16bit/ui/panel-social.svg',
      'ui.panel.betDeck': 'styles/sega-snes-16bit/ui/panel-bet-deck.svg',
      'ui.panel.modal': 'styles/sega-snes-16bit/ui/panel-modal.svg',
      'ui.panel.hudMini': 'styles/sega-snes-16bit/ui/panel-hud-mini.svg',
      'ui.feed.item': 'styles/sega-snes-16bit/ui/feed-item.svg',
      'ui.leaderboard.row': 'styles/sega-snes-16bit/ui/leaderboard-row.svg',
      'ui.icon.set': 'styles/sega-snes-16bit/ui/icon-set.svg',
      'ui.display.led': 'styles/sega-snes-16bit/ui/display-led.svg',
      'ui.meter.opportunity': 'styles/sega-snes-16bit/ui/meter-opportunity.svg',
      'ui.meter.danger': 'styles/sega-snes-16bit/ui/meter-danger.svg',
      // Effects
      'fx.explosion': 'styles/sega-snes-16bit/effects/fx-explosion.svg',
      'fx.sparkBurst': 'styles/sega-snes-16bit/effects/fx-spark-burst.svg',
      'fx.glitchBurst': 'styles/sega-snes-16bit/effects/fx-glitch-burst.svg',
      'fx.coinShower': 'styles/sega-snes-16bit/effects/fx-coin-shower.svg',
      'fx.jackpotBurst': 'styles/sega-snes-16bit/effects/fx-jackpot-burst.svg',
      'fx.smoke': 'styles/sega-snes-16bit/effects/fx-smoke.svg',
      'fx.corruptionSpread': 'styles/sega-snes-16bit/effects/fx-corruption-spread.svg',
      'fx.catalystActivation': 'styles/sega-snes-16bit/effects/fx-catalyst-activation.svg',
      'fx.tileDestruction': 'styles/sega-snes-16bit/effects/fx-tile-destruction.svg'
    }
  };

  // =========================================================================
  // Style theme tokens (from theme.json per style)
  // =========================================================================
  var STYLE_THEMES = {
    'arcade-80s': {
      id: 'arcade-80s',
      displayName: 'Arcade 80s',
      tokens: {
        primary: '#00FFFF',
        secondary: '#FF00FF',
        accent: '#FFD700',
        danger: '#FF1744',
        success: '#39FF14',
        background: '#0A0A1A',
        panel: '#1A0A2E',
        glow: '#00FFFF',
        textPrimary: '#FFFFFF',
        textSecondary: '#B0E0E6',
        meterOpportunity: '#39FF14',
        meterDanger: '#FF1744',
        border: '#333366',
        highlight: '#FFD700',
        shadow: '#000000'
      },
      effects: { scanlines: true, crtGlow: true, neonBloom: true, pixelScale: 4 },
      typography: { family: 'monospace', scoreDisplay: 'led-segment', headingWeight: 900, letterSpacing: '2px' }
    },
    'nes-8bit': {
      id: 'nes-8bit',
      displayName: 'NES 8-Bit',
      tokens: {
        primary: '#5C94FC',
        secondary: '#FC5C5C',
        accent: '#FCFC5C',
        danger: '#D82800',
        success: '#00A800',
        background: '#000000',
        panel: '#202060',
        glow: '#FCFCFC',
        textPrimary: '#FCFCFC',
        textSecondary: '#B8B8B8',
        meterOpportunity: '#00A800',
        meterDanger: '#D82800',
        border: '#5C5C5C',
        highlight: '#FCFC5C',
        shadow: '#080808'
      },
      effects: { scanlines: false, crtGlow: false, neonBloom: false, pixelScale: 3 },
      typography: { family: 'monospace', scoreDisplay: 'bitmap-font', headingWeight: 700, letterSpacing: '1px' }
    },
    'sega-snes-16bit': {
      id: 'sega-snes-16bit',
      displayName: 'SEGA/SNES 16-Bit',
      tokens: {
        primary: '#3898FF',
        secondary: '#FF6830',
        accent: '#FFD060',
        danger: '#E83030',
        success: '#30C878',
        background: '#101830',
        panel: '#182848',
        glow: '#FFD060',
        textPrimary: '#F8F0E0',
        textSecondary: '#A8B0C0',
        meterOpportunity: '#30C878',
        meterDanger: '#E83030',
        border: '#384868',
        highlight: '#FFD060',
        shadow: '#080810'
      },
      effects: { scanlines: false, crtGlow: false, neonBloom: false, pixelScale: 2 },
      typography: { family: 'pixel-serif', scoreDisplay: 'pixel-numbers', headingWeight: 800, letterSpacing: '1px' }
    }
  };

  // =========================================================================
  // Style symbol position map — maps BE engine indices (S0–S9) to
  // generic style symbol keys used across all three retro styles
  // =========================================================================
  var STYLE_SYMBOL_POSITIONS = [
    'symbols.cherries',      // S0
    'symbols.bell',          // S1
    'symbols.diamond',       // S2
    'symbols.lucky7',        // S3
    'symbols.goldBar',       // S4
    'symbols.coinStack',     // S5
    'symbols.treasureChest', // S6
    'symbols.luckyStar',     // S7
    'symbols.wild',          // S8
    'symbols.scatter'        // S9
  ];

  // =========================================================================
  // AssetRegistry Class
  // =========================================================================
  function AssetRegistry(options) {
    options = options || {};
    this._variation = options.variation || null;
    this._styleId = options.style || null;
    this._basePath = options.basePath || ASSETS_BASE;
    this._cache = {};
    this._listeners = [];
    this._overrides = {};
  }

  AssetRegistry.VARIATIONS = VARIATIONS;
  AssetRegistry.STYLES = STYLES;
  AssetRegistry.THEME_TOKENS = THEME_TOKENS;
  AssetRegistry.STYLE_THEMES = STYLE_THEMES;
  AssetRegistry.STYLE_SYMBOL_POSITIONS = STYLE_SYMBOL_POSITIONS;

  AssetRegistry.prototype = {
    /**
     * Set the active variation. Clears resolution cache.
     */
    setVariation: function (variationId) {
      if (this._variation !== variationId) {
        this._variation = variationId;
        this._cache = {};
        this._notifyListeners('variationChange', variationId);
      }
    },

    getVariation: function () {
      return this._variation;
    },

    /**
     * Get theme tokens for current or specified variation.
     */
    getTheme: function (variationId) {
      var vid = variationId || this._variation;
      return vid ? THEME_TOKENS[vid] || null : null;
    },

    /**
     * Set the active style. Clears resolution cache and applies style theme.
     */
    setStyle: function (styleId) {
      if (this._styleId !== styleId) {
        this._styleId = styleId || null;
        this._cache = {};
        this._notifyListeners('styleChange', styleId);
      }
    },

    /**
     * Get the current style ID.
     */
    getStyle: function () {
      return this._styleId;
    },

    /**
     * Get style theme tokens for current or specified style.
     */
    getStyleTheme: function (styleId) {
      var sid = styleId || this._styleId;
      return sid ? STYLE_THEMES[sid] || null : null;
    },

    /**
     * Apply CSS custom properties from the active style theme.
     * Style tokens are applied with a --style- prefix to avoid
     * colliding with variation --theme- properties.
     */
    _applyStyleTheme: function (element) {
      var theme = this.getStyleTheme();
      if (!theme) return;
      var el = element || document.documentElement;
      var tokens = theme.tokens;
      for (var key in tokens) {
        if (tokens.hasOwnProperty(key)) {
          el.style.setProperty('--style-' + key, tokens[key]);
        }
      }
      var effects = theme.effects;
      if (effects) {
        el.style.setProperty('--style-scanlines', effects.scanlines ? '1' : '0');
        el.style.setProperty('--style-crtGlow', effects.crtGlow ? '1' : '0');
        el.style.setProperty('--style-neonBloom', effects.neonBloom ? '1' : '0');
        el.style.setProperty('--style-pixelScale', String(effects.pixelScale || 1));
      }
      var typo = theme.typography;
      if (typo) {
        el.style.setProperty('--style-fontFamily', typo.family);
        el.style.setProperty('--style-scoreDisplay', typo.scoreDisplay);
        el.style.setProperty('--style-headingWeight', String(typo.headingWeight));
        el.style.setProperty('--style-letterSpacing', typo.letterSpacing);
      }
    },

    /**
     * Resolve a BE engine symbol index (0–9) to the style's generic
     * symbol asset path. Falls back to variation symbol if no style active.
     */
    resolveSymbolForStyle: function (symbolIndex) {
      if (symbolIndex < 0 || symbolIndex >= STYLE_SYMBOL_POSITIONS.length) {
        return this.resolve('placeholder.symbol');
      }
      var key = STYLE_SYMBOL_POSITIONS[symbolIndex];
      return this.resolve(key);
    },

    /**
     * Resolve a semantic key to a file path.
     * Resolution order:
     *   1. Runtime override (for liveops/seasonal)
     *   2. Style-specific manifest (retro style layer)
     *   3. Variation-specific manifest
     *   4. Shared manifest
     *   5. Placeholder fallback
     */
    resolve: function (key) {
      if (this._cache[key]) {
        return this._cache[key];
      }

      var path = null;

      // 1. Check runtime overrides
      if (this._overrides[key]) {
        path = this._overrides[key];
      }

      // 2. Check style manifest
      if (!path && this._styleId) {
        var styleManifest = STYLE_MANIFESTS[this._styleId];
        if (styleManifest && styleManifest[key]) {
          path = this._basePath + '/' + styleManifest[key];
        }
      }

      // 3. Check variation manifest
      if (!path && this._variation) {
        var varManifest = VARIATION_MANIFESTS[this._variation];
        if (varManifest && varManifest[key]) {
          path = this._basePath + '/' + varManifest[key];
        }
      }

      // 4. Check shared manifest
      if (!path && SHARED_MANIFEST[key]) {
        path = this._basePath + '/' + SHARED_MANIFEST[key];
      }

      // 5. Placeholder fallback
      if (!path) {
        var placeholderKey = this._getPlaceholderKey(key);
        if (SHARED_MANIFEST[placeholderKey]) {
          path = this._basePath + '/' + SHARED_MANIFEST[placeholderKey];
        } else {
          path = this._basePath + '/shared/placeholders/placeholder-image.svg';
        }
      }

      this._cache[key] = path;
      return path;
    },

    /**
     * Resolve to an <img> element.
     */
    img: function (key, attrs) {
      var el = document.createElement('img');
      el.src = this.resolve(key);
      el.alt = key.split('.').pop();
      el.dataset.assetKey = key;
      if (attrs) {
        for (var k in attrs) {
          if (attrs.hasOwnProperty(k)) {
            el.setAttribute(k, attrs[k]);
          }
        }
      }
      return el;
    },

    /**
     * Get all symbol keys for the current variation.
     */
    getSymbolKeys: function () {
      if (!this._variation) return [];
      var varManifest = VARIATION_MANIFESTS[this._variation];
      if (!varManifest) return [];
      var keys = [];
      for (var k in varManifest) {
        if (k.indexOf('symbols.') === 0) {
          keys.push(k);
        }
      }
      return keys;
    },

    /**
     * Get symbol names (without the "symbols." prefix) for current variation.
     */
    getSymbolNames: function () {
      return this.getSymbolKeys().map(function (k) {
        return k.replace('symbols.', '');
      });
    },

    /**
     * Apply liveops/seasonal overrides.
     */
    applyOverrides: function (overrideMap) {
      for (var key in overrideMap) {
        if (overrideMap.hasOwnProperty(key)) {
          this._overrides[key] = overrideMap[key];
        }
      }
      this._cache = {};
      this._notifyListeners('overridesApplied', overrideMap);
    },

    /**
     * Clear all overrides.
     */
    clearOverrides: function () {
      this._overrides = {};
      this._cache = {};
      this._notifyListeners('overridesCleared', null);
    },

    /**
     * Listen for registry events.
     */
    on: function (event, callback) {
      this._listeners.push({ event: event, callback: callback });
    },

    /**
     * Get all registered keys (shared + style + current variation).
     */
    getAllKeys: function () {
      var keys = Object.keys(SHARED_MANIFEST);
      if (this._styleId && STYLE_MANIFESTS[this._styleId]) {
        keys = keys.concat(Object.keys(STYLE_MANIFESTS[this._styleId]));
      }
      if (this._variation && VARIATION_MANIFESTS[this._variation]) {
        keys = keys.concat(Object.keys(VARIATION_MANIFESTS[this._variation]));
      }
      return keys.filter(function (v, i, a) { return a.indexOf(v) === i; });
    },

    /**
     * Check if a key exists in any manifest (shared, style, or variation).
     */
    has: function (key) {
      if (SHARED_MANIFEST[key]) return true;
      if (this._styleId && STYLE_MANIFESTS[this._styleId]) {
        if (STYLE_MANIFESTS[this._styleId][key]) return true;
      }
      if (this._variation && VARIATION_MANIFESTS[this._variation]) {
        return !!VARIATION_MANIFESTS[this._variation][key];
      }
      return false;
    },

    /**
     * Apply CSS custom properties from the current theme.
     */
    applyThemeCSS: function (element) {
      var theme = this.getTheme();
      if (!theme) return;
      var el = element || document.documentElement;
      el.style.setProperty('--theme-primary', theme.colorPrimary);
      el.style.setProperty('--theme-secondary', theme.colorSecondary);
      el.style.setProperty('--theme-accent', theme.colorAccent);
      el.style.setProperty('--theme-background', theme.colorBackground);
      el.style.setProperty('--theme-surface', theme.colorSurface);
      el.style.setProperty('--theme-text', theme.colorText);
      el.style.setProperty('--theme-danger', theme.colorDanger);
      if (theme.themeClass) {
        el.className = el.className.replace(/\btheme-\w+/g, '') + ' ' + theme.themeClass;
      }
    },

    // --- Internal ---
    _getPlaceholderKey: function (key) {
      if (key.indexOf('symbols.') === 0) return 'placeholder.symbol';
      if (key.indexOf('variation.thumbnail') === 0) return 'placeholder.thumbnail';
      if (key.indexOf('variation.background') === 0) return 'placeholder.background';
      if (key.indexOf('social.avatar') === 0) return 'placeholder.avatar';
      return 'placeholder.image';
    },

    _notifyListeners: function (event, data) {
      for (var i = 0; i < this._listeners.length; i++) {
        var l = this._listeners[i];
        if (l.event === event || l.event === '*') {
          try { l.callback(data); } catch (e) { console.error('AssetRegistry listener error:', e); }
        }
      }
    }
  };

  // =========================================================================
  // Export
  // =========================================================================
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = AssetRegistry;
  } else {
    root.AssetRegistry = AssetRegistry;
  }

})(typeof window !== 'undefined' ? window : this);

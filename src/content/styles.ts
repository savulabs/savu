export const SHADOW_STYLES = `
  :host {
    all: initial;
    font-family: Inter, "PingFang SC", "Microsoft YaHei", system-ui, sans-serif;
  }
  * { box-sizing: border-box; }
  button { font: inherit; cursor: pointer; border: none; background: none; color: inherit; outline: none; }
  button:focus-visible { box-shadow: 0 0 0 2px rgba(23, 98, 73, 0.35); }
  input, select, textarea { font: inherit; color: inherit; box-sizing: border-box; }
  input[type="text"], input[type="search"] { appearance: none; -webkit-appearance: none; }

  /* Refined compact 24px White Pill Hover (matches sleek PicturePicker scale) */
  .savu-hover {
    position: fixed;
    z-index: 2147483640;
    display: none;
    user-select: none;
    padding-top: 4px;
    padding-left: 4px;
  }
  .savu-hover.visible { display: block; }

  .savu-corner-x {
    position: absolute;
    top: 0;
    left: 0;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: #ffffff;
    color: #374151;
    border: 1px solid rgba(23, 37, 31, 0.14);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.18);
    font-size: 10px;
    font-weight: 700;
    display: grid;
    place-items: center;
    z-index: 3;
    line-height: 1;
    padding: 0;
  }
  .savu-corner-x:hover { background: #fee2e2; color: #b91c1c; }

  .savu-pill {
    display: inline-flex;
    align-items: center;
    background: #ffffff;
    border-radius: 999px;
    border: 1px solid rgba(23, 37, 31, 0.08);
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
    height: 24px;
    padding: 0 3px;
  }
  .savu-s-wrap {
    position: relative;
    display: inline-flex;
    align-items: center;
  }
  .savu-s-dot {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: linear-gradient(135deg, #176249, #2ca077);
    color: #fff;
    font-weight: 800;
    font-size: 10px;
    display: grid;
    place-items: center;
    flex: none;
  }
  .savu-saved-dot {
    position: absolute;
    right: -2px;
    bottom: -2px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #16a34a;
    color: #fff;
    font-size: 6.5px;
    font-weight: 800;
    display: grid;
    place-items: center;
    border: 1px solid #fff;
  }

  .savu-pill-save {
    display: inline-flex;
    align-items: center;
    gap: 0;
    height: 22px;
    padding: 0;
    border-radius: 999px;
    color: #17251f;
  }
  .savu-hover.expanded .savu-pill-save {
    gap: 4px;
    padding-right: 7px;
  }
  .savu-hover.expanded .savu-pill-save:hover {
    background: #e8f1ec;
    color: #176249;
  }
  .savu-save-label {
    display: none;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.01em;
    white-space: nowrap;
  }
  .savu-hover.expanded .savu-save-label { display: inline; }

  .savu-pill-sep {
    display: none;
    width: 1px;
    height: 12px;
    background: #dce5df;
    margin: 0 1px;
  }
  .savu-hover.expanded .savu-pill-sep { display: block; }

  .savu-pill-as {
    display: none;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    color: #17251f;
  }
  .savu-hover.expanded .savu-pill-as { display: inline-flex; }
  .savu-pill-as:hover { background: #e8f1ec; color: #176249; }
  .savu-svg { width: 12.5px; height: 12.5px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

  /* Popover Menus (Disable 3-tier & Save-As) */
  .savu-menu {
    position: fixed;
    z-index: 2147483643;
    min-width: 210px;
    max-width: 280px;
    background: #ffffff;
    color: #17251f;
    border: 1px solid #cbd8d0;
    border-radius: 12px;
    box-shadow: 0 12px 32px rgba(16, 36, 28, 0.22), 0 0 0 1px rgba(255, 255, 255, 0.6) inset;
    padding: 6px;
    min-width: 248px;
    max-width: 296px;
    max-height: min(440px, 76vh);
    overflow-y: auto;
    overscroll-behavior: contain;
    display: none;
    flex-direction: column;
    gap: 2px;
  }
  .savu-menu.visible { display: flex; }
  .savu-menu-head {
    font-size: 11px;
    font-weight: 700;
    color: #5e7368;
    padding: 4px 8px 5px;
    letter-spacing: 0.01em;
  }
  .savu-menu-sep {
    height: 1px;
    background: #e6eee9;
    margin: 4px 6px;
    flex: none;
  }
  .savu-menu-item {
    width: 100%;
    text-align: left;
    padding: 6px 8px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    gap: 9px;
    font-size: 12px;
    transition: background 0.12s ease, color 0.12s ease;
  }
  .savu-menu-item:hover { background: #eef6f1; color: #176249; }
  .savu-menu-item-body {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .savu-menu-item-title {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 700;
    color: #17251f;
  }
  .savu-menu-item:hover .savu-menu-item-title { color: #176249; }
  .savu-menu-item-title span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-menu-item small {
    font-size: 10.5px;
    color: #5e7368;
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  .savu-menu-item.action-item small { font-family: inherit; }
  .savu-menu-badge {
    font-size: 9.5px;
    font-weight: 700;
    color: #176249;
    background: #e3eee8;
    padding: 1.5px 6px;
    border-radius: 999px;
    flex: none;
  }
  .savu-saved-pill { font-size: 10px; font-weight: 700; color: #16a34a; background: #dcfce7; padding: 1.5px 6px; border-radius: 999px; flex: none; }

  /* Non-intrusive Upload Zone Hover Chip */
  .savu-upload-chip {
    position: fixed;
    z-index: 2147483641;
    display: none;
    align-items: center;
    gap: 6px;
    background: #ffffff;
    border: 1.5px solid #176249;
    color: #176249;
    border-radius: 999px;
    padding: 4px 10px 4px 5px;
    font-size: 11.5px;
    font-weight: 700;
    box-shadow: 0 4px 14px rgba(23, 98, 73, 0.24);
  }
  .savu-upload-chip.visible { display: inline-flex; }
  .savu-upload-chip:hover { background: #176249; color: #ffffff; }
  .savu-upload-chip:hover .savu-s-dot { background: #ffffff; color: #176249; }

  /* Compact Centered Glassmorphic Drop Portal (with animated rim, radar pulse & shimmer) */
  @keyframes savu-backdrop-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes savu-dock-in {
    0% {
      opacity: 0;
      transform: scale(0.88) translateY(12px);
    }
    65% {
      opacity: 1;
      transform: scale(1.018) translateY(-1px);
    }
    100% {
      opacity: 1;
      transform: scale(1) translateY(0);
    }
  }
  @keyframes savu-dock-absorb {
    0% {
      opacity: 1;
      transform: scale(1);
    }
    40% {
      opacity: 1;
      transform: scale(1.04);
      box-shadow: 0 0 0 2px rgba(52, 211, 153, 0.85), 0 0 48px rgba(52, 211, 153, 0.5);
    }
    100% {
      opacity: 0;
      transform: scale(0.86);
    }
  }
  @keyframes savu-spin-aura {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes savu-radar-pulse {
    0% {
      opacity: 0.65;
      transform: scale(0.88);
    }
    100% {
      opacity: 0;
      transform: scale(1.9);
    }
  }
  @keyframes savu-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
  }
  @keyframes savu-shimmer {
    from { transform: translateX(-120%) skewX(-20deg); }
    to { transform: translateX(220%) skewX(-20deg); }
  }

  .savu-drag-dock {
    position: fixed;
    inset: 0;
    z-index: 2147483641;
    display: none;
    place-items: center;
    padding: 16px;
    background: radial-gradient(circle at center, rgba(10, 26, 20, 0.34) 0%, rgba(6, 12, 10, 0.18) 100%);
    backdrop-filter: blur(4px);
    color: #ecfdf5;
  }
  .savu-drag-dock.visible {
    display: grid;
    animation: savu-backdrop-in 0.16s ease-out;
  }

  .savu-drag-card {
    position: relative;
    width: min(432px, calc(100vw - 32px));
    background: rgba(11, 19, 16, 0.88);
    backdrop-filter: blur(24px) saturate(165%);
    border: 1px solid rgba(52, 211, 153, 0.24);
    border-radius: 22px;
    box-shadow:
      0 24px 64px rgba(0, 0, 0, 0.48),
      0 0 0 1px rgba(255, 255, 255, 0.05) inset,
      0 0 42px rgba(16, 185, 129, 0.16);
    padding: 14px;
    box-sizing: border-box;
    overflow: hidden;
    animation: savu-dock-in 0.24s cubic-bezier(0.22, 1, 0.36, 1);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }
  .savu-drag-card::before {
    content: '';
    position: absolute;
    inset: -120%;
    background: conic-gradient(
      from 0deg,
      transparent 0deg,
      rgba(52, 211, 153, 0.35) 50deg,
      rgba(110, 231, 183, 0.65) 80deg,
      transparent 130deg,
      transparent 360deg
    );
    animation: savu-spin-aura 4.8s linear infinite;
    pointer-events: none;
    opacity: 0.45;
    transition: opacity 0.2s ease;
  }
  .savu-drag-card::after {
    content: '';
    position: absolute;
    inset: 1.5px;
    border-radius: 20.5px;
    background: radial-gradient(circle at 50% 0%, rgba(16, 185, 129, 0.14), rgba(11, 19, 16, 0.96) 62%);
    pointer-events: none;
  }
  .savu-drag-card > * {
    position: relative;
    z-index: 1;
  }
  .savu-drag-card.hot {
    border-color: rgba(52, 211, 153, 0.65);
    box-shadow:
      0 26px 70px rgba(0, 0, 0, 0.55),
      0 0 56px rgba(52, 211, 153, 0.32);
  }
  .savu-drag-card.hot::before {
    opacity: 0.95;
    animation-duration: 2.2s;
  }
  .savu-drag-card.dropped {
    animation: savu-dock-absorb 0.2s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    pointer-events: none;
  }

  .savu-drop-primary {
    position: relative;
    width: 100%;
    min-height: 132px;
    border-radius: 16px;
    border: 1.5px dashed rgba(52, 211, 153, 0.42);
    background-color: rgba(16, 185, 129, 0.07);
    background-image:
      radial-gradient(circle at 50% 32%, rgba(52, 211, 153, 0.18), transparent 68%),
      radial-gradient(rgba(167, 243, 208, 0.12) 1px, transparent 1px);
    background-size: 100% 100%, 14px 14px;
    padding: 18px 16px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    text-align: center;
    box-sizing: border-box;
    overflow: hidden;
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.18s ease, background-color 0.18s ease, box-shadow 0.18s ease;
  }
  .savu-drop-primary::after {
    content: '';
    position: absolute;
    inset: 0;
    width: 55%;
    background: linear-gradient(90deg, transparent, rgba(167, 243, 208, 0.24), transparent);
    transform: translateX(-120%) skewX(-20deg);
    pointer-events: none;
  }
  .savu-drop-primary * { pointer-events: none; }
  .savu-drop-primary.over {
    border-style: solid;
    border-color: #34d399;
    background-color: rgba(16, 185, 129, 0.22);
    transform: scale(1.022);
    box-shadow:
      0 0 32px rgba(52, 211, 153, 0.3),
      inset 0 0 28px rgba(52, 211, 153, 0.22);
  }
  .savu-drop-primary.over::after {
    animation: savu-shimmer 0.72s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .savu-drop-beacon {
    position: relative;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    margin-bottom: 2px;
  }
  .savu-drop-ring {
    position: absolute;
    inset: 0;
    border-radius: 14px;
    border: 1.5px solid rgba(52, 211, 153, 0.55);
    animation: savu-radar-pulse 2s cubic-bezier(0.16, 1, 0.3, 1) infinite;
  }
  .savu-drop-ring.r2 {
    animation-delay: 1s;
  }
  .savu-drop-primary.over .savu-drop-ring {
    border-color: rgba(167, 243, 208, 0.85);
    animation-duration: 1.15s;
  }
  .savu-drop-primary.over .savu-drop-ring.r2 {
    animation-delay: 0.57s;
  }

  .savu-drop-brand {
    position: relative;
    z-index: 1;
    width: 42px;
    height: 42px;
    border-radius: 13px;
    overflow: hidden;
    box-shadow: 0 8px 22px rgba(16, 185, 129, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.18);
    animation: savu-float 2.6s ease-in-out infinite;
    transition: transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease;
  }
  .savu-drop-primary.over .savu-drop-brand {
    animation: none;
    transform: scale(1.1) translateY(-2px);
    box-shadow: 0 10px 28px rgba(52, 211, 153, 0.55), 0 0 0 1.5px rgba(255, 255, 255, 0.45);
  }

  .savu-drop-title {
    font-size: 14.5px;
    font-weight: 700;
    letter-spacing: -0.01em;
    color: #f0fdf7;
    text-shadow: 0 1px 10px rgba(16, 185, 129, 0.25);
  }
  .savu-drop-primary.over .savu-drop-title {
    color: #ffffff;
    text-shadow: 0 0 16px rgba(110, 231, 183, 0.7);
  }

  .savu-drop-target {
    max-width: 100%;
    font-size: 11.5px;
    font-weight: 600;
    color: #6ee7b7;
    background: rgba(16, 185, 129, 0.16);
    border: 1px solid rgba(52, 211, 153, 0.26);
    padding: 3px 11px;
    border-radius: 999px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: all 0.16s ease;
  }
  .savu-drop-primary.over .savu-drop-target {
    background: rgba(52, 211, 153, 0.28);
    border-color: rgba(167, 243, 208, 0.6);
    color: #ffffff;
  }

  .savu-drop-meta {
    font-size: 10.5px;
    color: rgba(196, 224, 212, 0.68);
    font-variant-numeric: tabular-nums;
  }
  .savu-drop-primary.over .savu-drop-meta {
    color: rgba(236, 253, 245, 0.9);
  }

  .savu-drop-pills {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));
    gap: 8px;
    margin-top: 10px;
  }
  .savu-drop-tile {
    height: 46px;
    padding: 6px 10px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.045);
    border: 1px dashed rgba(167, 243, 208, 0.22);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: 11.5px;
    font-weight: 600;
    color: #d9efe5;
    text-align: center;
    box-sizing: border-box;
    transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease;
  }
  .savu-drop-tile * { pointer-events: none; }
  .savu-drop-tile span {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-drop-tile-sub {
    font-size: 10px;
    font-weight: 500;
    color: rgba(182, 212, 199, 0.62);
  }
  .savu-drop-tile.over {
    border-style: solid;
    border-color: #34d399;
    background: linear-gradient(135deg, rgba(16, 185, 129, 0.36), rgba(52, 211, 153, 0.22));
    color: #ffffff;
    transform: translateY(-2px) scale(1.025);
    box-shadow: 0 8px 22px rgba(16, 185, 129, 0.32);
  }
  .savu-drop-tile.over .savu-drop-tile-sub {
    color: rgba(236, 253, 245, 0.88);
  }

  .savu-drop-hint {
    margin-top: 10px;
    text-align: center;
    font-size: 10.5px;
    color: rgba(167, 198, 184, 0.58);
    letter-spacing: 0.01em;
    pointer-events: none;
  }

  /* In-page Modals (Quick Collect, Custom Folder Picker & NAS File Picker) */
  .savu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    border-radius: 8px;
    border: 1px solid #cbd8d0;
    background: #ffffff;
    color: #17251f;
    padding: 6px 13px;
    font-size: 12px;
    font-weight: 600;
    line-height: 1.3;
    transition: background 0.14s, border-color 0.14s, color 0.14s;
    flex: none;
  }
  .savu-btn:hover { background: #eef6f1; border-color: #176249; color: #176249; }
  .savu-btn.primary {
    background: #176249;
    border-color: #176249;
    color: #ffffff;
  }
  .savu-btn.primary:hover { background: #124f3a; border-color: #124f3a; color: #ffffff; }
  .savu-btn.sm { padding: 4px 9px; font-size: 11px; border-radius: 6px; }
  .savu-btn.icon-only { width: 26px; height: 26px; padding: 0; border-radius: 6px; }
  .savu-btn:disabled { opacity: 0.55; cursor: not-allowed; }

  .savu-custom-split {
    display: grid;
    grid-template-columns: 206px minmax(0, 1fr);
    height: min(440px, 60vh);
    min-height: 0;
    overflow: hidden;
  }
  .savu-custom-side {
    border-right: 1px solid #d5e2db;
    background: #f4f8f5;
    padding: 10px;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .savu-custom-st-btn {
    width: 100%;
    text-align: left;
    padding: 8px 10px;
    border-radius: 10px;
    border: 1px solid transparent;
    background: transparent;
    display: flex;
    align-items: center;
    gap: 9px;
    transition: background 0.14s, border-color 0.14s;
  }
  .savu-custom-st-btn:hover {
    background: #e9f2ed;
  }
  .savu-custom-st-btn.active {
    background: #ffffff;
    border-color: #176249;
    box-shadow: 0 2px 8px rgba(23, 98, 73, 0.12), inset 0 0 0 1px rgba(23, 98, 73, 0.12);
  }
  .savu-st-badge {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    display: inline-grid;
    place-items: center;
    font-size: 10px;
    font-weight: 800;
    flex: none;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  }
  .savu-st-meta {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .savu-custom-st-btn strong {
    font-size: 12px;
    font-weight: 700;
    color: #17251f;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-custom-st-btn small {
    font-size: 10.5px;
    color: #5e7368;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-custom-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    background: #ffffff;
  }
  .savu-crumb-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 8px 12px;
    border-bottom: 1px solid #e6eee9;
    background: #f6faf8;
    flex-wrap: wrap;
    flex: none;
  }
  .savu-crumbs {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 3px;
    font-size: 11.5px;
    min-width: 0;
    flex: 1;
  }
  .savu-crumb-btn {
    padding: 2px 6px;
    border-radius: 5px;
    font-weight: 600;
    color: #4d5e56;
    max-width: 140px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-crumb-btn:hover { background: #e3eee8; color: #176249; }
  .savu-crumb-btn.last { background: #e3eee8; color: #176249; font-weight: 700; }
  .savu-tree-search-wrap {
    position: relative;
    padding: 6px 10px;
    border-bottom: 1px solid #eef3f0;
    background: #ffffff;
    flex: none;
  }
  .savu-tree-search-wrap input {
    width: 100%;
    border: 1px solid #e0eae4;
    background: #f8faf8;
    border-radius: 7px;
    padding: 5px 26px 5px 28px;
    font-size: 11.5px;
    color: #17251f;
    outline: none;
  }
  .savu-tree-search-wrap input:focus { border-color: #176249; background: #ffffff; }
  .savu-tree-search-ico {
    position: absolute;
    left: 18px;
    top: 50%;
    transform: translateY(-50%);
    color: #73877d;
    display: inline-flex;
    pointer-events: none;
  }
  .savu-inline-mkdir {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 8px 12px;
    background: #f0f8f4;
    border-bottom: 1px solid #b7d6c6;
    flex: none;
  }
  .savu-inline-mkdir-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .savu-inline-mkdir input {
    flex: 1;
    min-width: 0;
    border: 1px solid #176249;
    border-radius: 6px;
    padding: 5px 8px;
    font-size: 12px;
    background: #fff;
    color: #17251f;
    outline: none;
  }
  .savu-tree-scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    overscroll-behavior: contain;
    padding: 8px;
  }
  .savu-tree-row {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
    padding: 6px 8px;
    border-radius: 8px;
    font-size: 12px;
    color: #17251f;
    cursor: pointer;
    user-select: none;
    transition: background 0.12s;
  }
  .savu-tree-label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .savu-tree-row:hover { background: #f2f7f4; }
  .savu-tree-row.selected {
    background: #e3eee8;
    color: #176249;
    font-weight: 700;
    box-shadow: inset 0 0 0 1px rgba(23, 98, 73, 0.35);
  }
  .savu-tree-toggle {
    width: 20px;
    height: 20px;
    border-radius: 5px;
    display: inline-grid;
    place-items: center;
    color: #4d5e56;
    flex: none;
  }
  .savu-tree-toggle:hover { background: #d5e6dd; color: #176249; }
  .savu-custom-foot {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    border-top: 1px solid #d5e2db;
    background: #f8faf8;
    flex-wrap: wrap;
    flex: none;
  }
  .savu-custom-name-input {
    flex: 1;
    min-width: 180px;
    border: 1px solid #cbd8d0;
    border-radius: 8px;
    padding: 6px 10px;
    font-size: 12px;
    background: #fff;
    color: #17251f;
    outline: none;
  }
  .savu-custom-name-input:focus { border-color: #176249; }
  @media (max-width: 560px) {
    .savu-custom-split { grid-template-columns: 1fr; height: min(480px, 68vh); }
    .savu-custom-side { border-right: none; border-bottom: 1px solid #d5e2db; max-height: 120px; }
  }

  .savu-modal-mask {
    position: fixed;
    inset: 0;
    z-index: 2147483644;
    background: rgba(23, 37, 31, 0.5);
    overscroll-behavior: contain;
    display: none;
    place-items: center;
    padding: 20px;
  }
  .savu-modal-mask.visible { display: grid; }
  .savu-modal {
    width: 100%;
    max-width: 720px;
    max-height: 82vh;
    background: #f8faf8;
    color: #17251f;
    border-radius: 12px;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .savu-modal-head {
    background: #ffffff;
    border-bottom: 1px solid #cbd8d0;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-weight: 700;
    font-size: 14px;
  }
  .savu-modal-body {
    flex: 1;
    overflow-y: auto;
    padding: 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .savu-modal-foot {
    background: #ffffff;
    border-top: 1px solid #cbd8d0;
    padding: 10px 16px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
  }
  .savu-qc-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
    gap: 10px;
  }
  .savu-qc-card {
    background: #fff;
    border: 1.5px solid #cbd8d0;
    border-radius: 8px;
    overflow: hidden;
    cursor: pointer;
    position: relative;
  }
  .savu-qc-card.sel { border-color: #176249; box-shadow: 0 0 0 1px #176249; }
  .savu-qc-thumb { aspect-ratio: 16/10; background: #e3eee8; position: relative; display: grid; place-items: center; overflow: hidden; }
  .savu-qc-thumb img { width: 100%; height: 100%; object-fit: cover; }
  .savu-qc-meta { padding: 6px 8px; font-size: 11px; }
  .savu-qc-name { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .savu-qc-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
  }
  .savu-qc-tabs {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    align-items: center;
  }
  .savu-qc-tab {
    background: #ffffff;
    color: #4d5e56;
    border: 1px solid #cbd8d0;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    transition: all 0.14s ease;
  }
  .savu-qc-tab:hover { border-color: #176249; color: #176249; }
  .savu-qc-tab.active {
    background: #176249;
    border-color: #176249;
    color: #ffffff;
    box-shadow: 0 2px 8px rgba(23, 98, 73, 0.24);
  }
  .savu-qc-empty {
    grid-column: 1 / -1;
    border: 1.5px dashed #cbd8d0;
    border-radius: 10px;
    background: #ffffff;
    padding: 32px 16px;
    text-align: center;
    color: #5b6e65;
    font-size: 12.5px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .savu-btn-primary { background: #176249; color: #fff; padding: 6px 12px; border-radius: 7px; font-size: 12px; font-weight: 600; transition: opacity 0.14s ease; }
  .savu-btn-primary:disabled { opacity: 0.45; cursor: not-allowed; }
  .savu-btn-secondary { background: #fff; color: #17251f; border: 1px solid #cbd8d0; padding: 6px 11px; border-radius: 7px; font-size: 12px; font-weight: 600; }
  .savu-btn-secondary:hover { background: #eef4f1; }

  /* Universal Video Preview & Rename Confirm Modal */
  .savu-vc-modal { max-width: 560px; }
  .savu-vc-tip {
    background: #eaf5ef;
    border: 1px solid #b9decb;
    color: #14533e;
    border-radius: 8px;
    padding: 8px 11px;
    font-size: 11.5px;
    line-height: 1.45;
  }
  .savu-vc-stage {
    width: 100%;
    flex-shrink: 0;
    min-height: 200px;
    max-height: 280px;
    border-radius: 10px;
    overflow: hidden;
    background: #0d1612;
    border: 1px solid #cbd8d0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    position: relative;
  }
  .savu-vc-stage video,
  .savu-vc-stage img {
    width: 100%;
    max-height: 278px;
    object-fit: contain;
    background: #0d1612;
    display: block;
  }
  .savu-vc-meta-bar {
    display: none;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    color: #466156;
    background: #f4f8f5;
    border: 1px solid #dbe6df;
    border-radius: 8px;
    padding: 6px 10px;
    line-height: 1.4;
  }
  .savu-vc-meta-bar.visible {
    display: flex;
  }
  .savu-vc-meta-chip {
    background: #e6f3ec;
    color: #0e5a3f;
    font-weight: 600;
    padding: 1px 7px;
    border-radius: 999px;
  }
  .savu-vc-meta-path {
    color: #6b8077;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    max-width: 100%;
  }
  .savu-vc-stage-note {
    position: absolute;
    top: 10px;
    left: 10px;
    background: rgba(11, 19, 16, 0.86);
    color: #a7f3d0;
    border: 1px solid rgba(52, 211, 153, 0.35);
    border-radius: 999px;
    padding: 4px 11px;
    font-size: 11px;
    font-weight: 600;
    white-space: nowrap;
    pointer-events: none;
    z-index: 2;
  }
  .savu-vc-audio-card {
    width: 100%;
    padding: 26px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 12px;
    background: linear-gradient(180deg, #121f1a 0%, #0d1612 100%);
    color: #e6f4ed;
  }
  .savu-vc-audio-card audio {
    width: 100%;
    max-width: 440px;
  }
  .savu-vc-streams {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .savu-vc-stream-btn {
    background: #ffffff;
    color: #17251f;
    border: 1px solid #cbd8d0;
    border-radius: 8px;
    padding: 5px 9px;
    font-size: 11px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    transition: all 0.14s ease;
  }
  .savu-vc-stream-btn:hover { border-color: #176249; color: #176249; }
  .savu-vc-stream-btn.active {
    background: #176249;
    border-color: #176249;
    color: #ffffff;
  }
  .savu-vc-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .savu-vc-label {
    font-size: 11.5px;
    font-weight: 700;
    color: #17251f;
  }
  .savu-vc-name-row {
    display: flex;
    align-items: stretch;
    border: 1px solid #cbd8d0;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
  }
  .savu-vc-name-row:focus-within {
    border-color: #176249;
    box-shadow: 0 0 0 2px rgba(23, 98, 73, 0.16);
  }
  .savu-vc-input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    padding: 7px 10px;
    font: inherit;
    font-size: 12.5px;
    color: #17251f;
    background: transparent;
  }
  .savu-vc-ext {
    display: flex;
    align-items: center;
    padding: 0 10px;
    background: #eef4f1;
    border-left: 1px solid #cbd8d0;
    font-size: 11.5px;
    font-weight: 700;
    color: #176249;
  }
  .savu-vc-select {
    width: 100%;
    border: 1px solid #cbd8d0;
    border-radius: 8px;
    background: #ffffff;
    padding: 7px 10px;
    font: inherit;
    font-size: 12px;
    color: #17251f;
    outline: none;
  }
  .savu-vc-select:focus { border-color: #176249; }

  .savu-toast {
    position: fixed;
    right: 16px;
    bottom: 66px;
    z-index: 2147483645;
    background: #17251f;
    color: #fff;
    padding: 10px 14px;
    border-radius: 9px;
    font-size: 12px;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
    display: none;
    align-items: center;
    gap: 10px;
  }
  .savu-toast.visible { display: flex; }
  .savu-toast-undo { color: #8de3bd; text-decoration: underline; font-weight: 600; }

  /* Non-blocking Passive Upload-Intercept Suggestion Card */
  .savu-upload-prompt {
    position: fixed;
    right: 16px;
    bottom: 64px;
    z-index: 2147483645;
    width: min(328px, calc(100vw - 32px));
    background: #ffffff;
    color: #17251f;
    border: 1px solid #b7d6c6;
    border-radius: 12px;
    box-shadow: 0 12px 32px rgba(16, 36, 28, 0.22);
    padding: 12px 14px;
    display: none;
    flex-direction: column;
    gap: 8px;
    animation: savu-dock-in 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .savu-upload-prompt.visible { display: flex; }
  .savu-upload-prompt-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
  }
  .savu-upload-prompt-title {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12.5px;
    font-weight: 700;
    color: #17251f;
  }
  .savu-upload-prompt-close {
    width: 22px;
    height: 22px;
    border-radius: 6px;
    display: inline-grid;
    place-items: center;
    color: #5e7368;
    font-size: 14px;
  }
  .savu-upload-prompt-close:hover { background: #eef4f1; color: #17251f; }
  .savu-upload-prompt-desc {
    font-size: 11.5px;
    line-height: 1.5;
    color: #4d5e56;
  }
  .savu-upload-prompt-actions {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    margin-top: 2px;
  }
  .savu-upload-prompt-actions .savu-btn {
    padding: 5px 10px;
    font-size: 11.5px;
    border-radius: 7px;
  }
  .savu-upload-prompt-dismiss {
    margin-left: auto;
    font-size: 11px;
    color: #6b7f75;
    padding: 4px 6px;
    border-radius: 6px;
  }
  .savu-upload-prompt-dismiss:hover { background: #f2f7f4; color: #17251f; }

  /* Bottom-Right Floating Quick-Shot Pill (matches sleek white image-hover pill & menu) */
  .savu-float-shot {
    position: fixed;
    right: 16px;
    bottom: 20px;
    z-index: 2147483638;
    display: none;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    user-select: none;
  }
  .savu-float-shot.visible { display: flex; }

  .savu-float-shot-menu {
    display: none;
    flex-direction: column;
    gap: 2px;
    min-width: 172px;
    padding: 6px;
    border-radius: 10px;
    background: #ffffff;
    color: #17251f;
    border: 1px solid #cbd8d0;
    box-shadow: 0 10px 26px rgba(16, 36, 28, 0.22);
  }
  .savu-float-shot.open .savu-float-shot-menu { display: flex; }

  .savu-float-shot-item {
    border: none;
    background: transparent;
    color: #17251f;
    padding: 7px 9px;
    border-radius: 7px;
    font-size: 12px;
    font-weight: 500;
    text-align: left;
    display: flex;
    align-items: center;
    gap: 7px;
    white-space: nowrap;
    cursor: pointer;
  }
  .savu-float-shot-item:hover {
    background: #e3eee8;
    color: #176249;
  }
  .savu-float-shot-item.muted {
    color: #5b6e65;
    border-top: 1px solid #e6eee9;
    margin-top: 2px;
    padding-top: 8px;
    border-radius: 0 0 7px 7px;
  }

  .savu-float-shot-pill {
    display: inline-flex;
    align-items: center;
    height: 28px;
    padding: 0 4px;
    background: #ffffff;
    color: #17251f;
    border-radius: 999px;
    border: 1px solid rgba(23, 37, 31, 0.1);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    opacity: 0.72;
    transition: opacity 0.16s ease, box-shadow 0.16s ease;
  }
  .savu-float-shot:hover .savu-float-shot-pill,
  .savu-float-shot.open .savu-float-shot-pill {
    opacity: 1;
    box-shadow: 0 4px 14px rgba(16, 36, 28, 0.26);
  }

  .savu-float-shot-main {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    padding: 0;
    border-radius: 999px;
    color: #17251f;
    cursor: pointer;
    flex: none;
  }
  .savu-float-shot-main:hover {
    background: #e8f1ec;
  }
  .savu-float-shot-logo {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    overflow: hidden;
    display: block;
    flex: none;
  }

  .savu-float-shot-sep {
    display: none;
    width: 1px;
    height: 12px;
    background: #dce5df;
    margin: 0 2px;
    flex: none;
  }
  .savu-float-shot:hover .savu-float-shot-sep,
  .savu-float-shot.open .savu-float-shot-sep {
    display: block;
  }

  .savu-float-shot-more {
    display: none;
    align-items: center;
    justify-content: center;
    width: 22px;
    height: 22px;
    border-radius: 999px;
    color: #17251f;
    cursor: pointer;
    flex: none;
  }
  .savu-float-shot:hover .savu-float-shot-more,
  .savu-float-shot.open .savu-float-shot-more {
    display: inline-flex;
  }
  .savu-float-shot-more:hover,
  .savu-float-shot.open .savu-float-shot-more {
    background: #e8f1ec;
    color: #176249;
  }

  /* Interactive Region Screenshot Overlay */
  .savu-shot-overlay {
    position: fixed;
    inset: 0;
    z-index: 2147483646;
    display: none;
    cursor: crosshair;
    user-select: none;
    overflow: hidden;
    background: #080d0b;
  }
  .savu-shot-overlay.visible { display: block; }
  .savu-shot-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    pointer-events: none;
  }
  .savu-shot-scrim {
    position: absolute;
    inset: 0;
    background: rgba(6, 12, 10, 0.48);
    pointer-events: none;
  }
  .savu-shot-banner {
    position: fixed;
    top: 18px;
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
    padding: 7px 14px;
    border-radius: 999px;
    background: rgba(11, 19, 16, 0.9);
    backdrop-filter: blur(14px);
    border: 1px solid rgba(52, 211, 153, 0.34);
    color: #ecfdf5;
    font-size: 12px;
    font-weight: 600;
    box-shadow: 0 10px 28px rgba(0, 0, 0, 0.38);
    pointer-events: none;
    white-space: nowrap;
  }
  .savu-shot-box {
    position: fixed;
    z-index: 2;
    display: none;
    border: 1.5px solid #34d399;
    box-shadow: 0 0 0 9999px rgba(6, 12, 10, 0.52), 0 0 24px rgba(52, 211, 153, 0.25);
    pointer-events: none;
    box-sizing: border-box;
  }
  .savu-shot-box.visible { display: block; }
  .savu-shot-size {
    position: absolute;
    top: -28px;
    left: 0;
    padding: 3px 8px;
    border-radius: 6px;
    background: rgba(11, 19, 16, 0.92);
    border: 1px solid rgba(52, 211, 153, 0.35);
    color: #a7f3d0;
    font-size: 11px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .savu-shot-bar {
    position: fixed;
    z-index: 4;
    display: none;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border-radius: 12px;
    background: rgba(11, 19, 16, 0.94);
    backdrop-filter: blur(16px);
    border: 1px solid rgba(52, 211, 153, 0.32);
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45);
    cursor: default;
  }
  .savu-shot-bar.visible { display: flex; }
  .savu-shot-btn {
    border: none;
    border-radius: 8px;
    padding: 6px 11px;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    transition: background-color 0.14s ease, transform 0.12s ease;
    white-space: nowrap;
  }
  .savu-shot-btn-primary {
    background: linear-gradient(135deg, #10b981, #059669);
    color: #ffffff;
  }
  .savu-shot-btn-primary:hover { filter: brightness(1.08); }
  .savu-shot-btn-ghost {
    background: rgba(255, 255, 255, 0.08);
    color: #e6f4ed;
  }
  .savu-shot-btn-ghost:hover { background: rgba(255, 255, 255, 0.16); }
  .savu-shot-pop {
    position: fixed;
    z-index: 5;
    min-width: 210px;
    max-width: 280px;
    max-height: 240px;
    overflow-y: auto;
    padding: 6px;
    border-radius: 12px;
    background: rgba(11, 19, 16, 0.96);
    backdrop-filter: blur(18px);
    border: 1px solid rgba(52, 211, 153, 0.3);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
    display: none;
    flex-direction: column;
    gap: 2px;
    cursor: default;
  }
  .savu-shot-pop.visible { display: flex; }
  .savu-shot-pop-item {
    border: none;
    background: transparent;
    color: #e6f4ed;
    text-align: left;
    padding: 7px 10px;
    border-radius: 8px;
    font-size: 12px;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .savu-shot-pop-item:hover { background: rgba(16, 185, 129, 0.22); }
  .savu-shot-pop-sub { font-size: 10.5px; color: #8ab7a2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

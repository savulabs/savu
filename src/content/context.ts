import type {
  FavoriteFolder,
  MediaCandidate,
  ResolvedLocale,
  SaveRecord,
  SavuSettings,
  SaveTarget,
  StorageProfile,
} from '../lib/types';

export interface CachedState {
  storages: StorageProfile[];
  favorites: FavoriteFolder[];
  settings: SavuSettings;
  records: SaveRecord[];
}

export interface WritableTargetOption {
  label: string;
  sub: string;
  target: SaveTarget;
}

export interface ContentCtx {
  sig: AbortSignal;
  hostEl: HTMLDivElement;
  hoverEl: HTMLDivElement;
  menuEl: HTMLDivElement;
  dragDockEl: HTMLDivElement;
  modalMaskEl: HTMLDivElement;
  toastEl: HTMLDivElement;
  shotOverlayEl: HTMLDivElement;
  floatShotEl: HTMLDivElement;
  getCached: () => CachedState | null;
  refreshState: () => Promise<CachedState | null>;
  loc: () => ResolvedLocale;
  getDefaultTarget: () => SaveTarget | null;
  getAllWritableTargets: () => WritableTargetOption[];
  getSavedRecordsForUrl: (url: string) => SaveRecord[];
  saveCandidate: (
    candidate: MediaCandidate,
    target: SaveTarget,
    entryPoint: 'hover' | 'drag' | 'quick_modal',
  ) => Promise<void>;
  showToast: (text: string, undoAction?: () => void) => void;
  hideHover: () => void;
  closeDragDock: (force?: boolean) => void;
  getSniffedForSelf: () => Promise<MediaCandidate[]>;
  getBypassNextInputClick: () => HTMLInputElement | null;
  setBypassNextInputClick: (el: HTMLInputElement | null) => void;
}

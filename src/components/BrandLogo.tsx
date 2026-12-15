import React from 'react';
import { Cloud, HardDrive } from 'lucide-react';
import type { StorageBrand } from '../lib/types';

interface BrandLogoProps {
  brand: StorageBrand;
  size?: 'sm' | 'md';
}

const BRAND_STYLE: Record<
  StorageBrand,
  { bg: string; fg: string; text?: string }
> = {
  local: { bg: '#e3eee8', fg: '#176249' },
  ugreen: { bg: '#009c6b', fg: '#ffffff', text: 'UG' },
  fnos: { bg: '#ff5a36', fg: '#ffffff', text: 'fn' },
  synology: { bg: '#1c4b8f', fg: '#ffffff', text: 'SY' },
  zspace: { bg: '#0096d6', fg: '#ffffff', text: 'ZS' },
  custom: { bg: '#0082c9', fg: '#ffffff' },
  onedrive: { bg: '#0078d4', fg: '#ffffff', text: 'OD' },
  googledrive: { bg: '#f1f5f9', fg: '#0f172a' },
  dropbox: { bg: '#0061ff', fg: '#ffffff' },
  baidu: { bg: '#06a7ff', fg: '#ffffff', text: 'BD' },
  '115': { bg: '#2563eb', fg: '#ffffff', text: '115' },
};

export function BrandLogo({ brand, size = 'md' }: BrandLogoProps) {
  const cfg = BRAND_STYLE[brand] ?? BRAND_STYLE.custom;
  const dims = size === 'sm' ? 'h-5 w-5 rounded text-[9px]' : 'h-7 w-7 rounded-md text-[10.5px]';
  const iconCls = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';

  return (
    <span
      className={`inline-grid flex-none place-items-center font-extrabold tracking-tight ${dims}`}
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
      aria-hidden="true"
    >
      {brand === 'local' ? (
        <HardDrive className={iconCls} />
      ) : brand === 'custom' ? (
        <Cloud className={iconCls} />
      ) : brand === 'googledrive' ? (
        <svg className={iconCls} viewBox="0 0 24 24" fill="none">
          <path d="M8.5 3.5h7l6 10.4-3.5 6.1H6L2.5 13.9 8.5 3.5Z" fill="#0F9D58" fillOpacity="0.12" />
          <path d="M8.7 4h6.6l6.2 10.7h-6.6L8.7 4Z" fill="#FBBC04" />
          <path d="M2.5 14.7 8.7 4l3.3 5.7-6.2 10.7-3.3-5.7Z" fill="#0F9D58" />
          <path d="M5.8 20.4h12.4l3.3-5.7H9.1l-3.3 5.7Z" fill="#4285F4" />
        </svg>
      ) : brand === 'dropbox' ? (
        <svg className={iconCls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M7.5 3.5 2 7.1l5.5 3.6L13 7.1 7.5 3.5Zm9 0L11 7.1l5.5 3.6L22 7.1l-5.5-3.6ZM2 14.3l5.5 3.6 5.5-3.6-5.5-3.6L2 14.3Zm14.5-3.6L11 14.3l5.5 3.6 5.5-3.6-5.5-3.6Zm-9 8.3 5.5-3.6 5.5 3.6-5.5 3.5L7.5 19Z" />
        </svg>
      ) : (
        cfg.text
      )}
    </span>
  );
}

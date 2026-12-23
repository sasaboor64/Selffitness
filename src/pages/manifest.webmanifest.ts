import type { APIRoute } from 'astro';
import { brand } from '../config/brand';
import { url } from '../lib/url';

export const GET: APIRoute = () =>
  Response.json({
    id: url('/'),
    name: brand.name,
    short_name: brand.name,
    description: brand.description,
    start_url: url('/'),
    scope: url('/'),
    display: 'standalone',
    background_color: brand.backgroundColor,
    theme_color: brand.themeColor,
    icons: [
      { src: url('/icons/icon-192.png'), sizes: '192x192', type: 'image/png' },
      { src: url('/icons/icon-512.png'), sizes: '512x512', type: 'image/png' },
      { src: url('/icons/icon-512.png'), sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  });

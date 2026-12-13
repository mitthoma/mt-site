import { ImageResponse } from 'next/og';
import { getProject } from '@/content/work';

export const runtime = 'edge';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = getProject(slug);
  const accent = p?.accent ?? '#ffd166';

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '64px 72px', background: '#0a0a0b', color: '#fff', fontFamily: 'monospace' }}>
        <div style={{ display: 'flex', width: 96, height: 8, background: accent }} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 96, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>{p?.name}</div>
          <div style={{ display: 'flex', fontSize: 32, color: '#d1d5db', lineHeight: 1.35, maxWidth: 1000 }}>{p?.summary}</div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: '#9ca3af' }}>
          <span>mitchell-codes.com/work/{slug}</span>
          <span>Mitchell Thomas</span>
        </div>
      </div>
    ),
    { ...size }
  );
}

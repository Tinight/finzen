import type { Metadata, Viewport } from 'next'
import './globals.css'
import DemoInitializer from '@/components/DemoInitializer'


export const metadata: Metadata = {
  title: 'Finzen — Controle Financeiro',
  description: 'Saiba exatamente onde está cada real seu',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Finzen',
    startupImage: '/apple-touch-icon.png',
  },
  formatDetection: { telephone: false },
  applicationName: 'Finzen',
  keywords: ['finanças', 'controle financeiro', 'gastos', 'investimentos'],
  icons: {
    icon: [
      { url: '/favicon-16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon-32.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#00d4ff' },
    { media: '(prefers-color-scheme: light)', color: '#00d4ff' },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
        {/* PWA iOS */}
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <meta name="apple-mobile-web-app-title" content="Finzen" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* PWA Windows */}
        <meta name="msapplication-TileColor" content="#05080f" />
        <meta name="msapplication-TileImage" content="/icon-192.png" />
        {/* Previne zoom no iOS ao focar inputs */}
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
      </head>
      <body style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif" }}>
        <style>{`
          #splash {
            position: fixed; inset: 0; background: #05080f;
            display: flex; flex-direction: column;
            align-items: center; justify-content: center;
            z-index: 9999; transition: opacity 0.4s ease;
          }
          #splash.hide { opacity: 0; pointer-events: none; }
          @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.7;transform:scale(0.97)} }
          #splash-logo { animation: pulse 1.5s ease-in-out infinite; }
        `}</style>
        <div id="splash">
          <div id="splash-logo" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 56, fontWeight: 800, color: '#00d4ff', letterSpacing: -2, fontFamily: 'DM Sans, sans-serif' }}>Finzen</div>
            <div style={{ fontSize: 13, color: '#5a7aa8', marginTop: 8, letterSpacing: 2, textTransform: 'uppercase' }}>Controle Financeiro</div>
          </div>
        </div>
        <script dangerouslySetInnerHTML={{ __html: `
          function hideSplash() {
            var s = document.getElementById('splash');
            if (s) {
              s.classList.add('hide');
              setTimeout(function(){ if(s) s.remove(); }, 400);
            }
          }
          if (document.readyState === 'complete') {
            setTimeout(hideSplash, 100);
          } else {
            window.addEventListener('load', function() {
              setTimeout(hideSplash, 600);
            });
          }
        `}} />
        <DemoInitializer />
        {children}
      </body>
    </html>
  )
}


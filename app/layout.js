import './globals.css';

export const metadata = {
  title: 'GlassStudio CRM',
  description: 'Leads, follow-ups and GST quotations for GlassStudio'
};

export const viewport = { width: 'device-width', initialScale: 1, themeColor: '#0E1A26' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600&family=Sora:wght@500;600;700&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

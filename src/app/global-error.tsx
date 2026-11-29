'use client';

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>PrimeCare Health Solutions</title>
      </head>
      <body
        style={{
          minHeight: '100svh',
          margin: 0,
          display: 'grid',
          placeItems: 'center',
          padding: '1.5rem',
          background: '#f6f8f7',
          color: '#123d39',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <main
          role="alert"
          style={{
            width: '100%',
            maxWidth: '32rem',
            padding: '2rem',
            border: '1px solid #d5e3df',
            borderRadius: '1rem',
            background: '#fff',
            textAlign: 'center',
          }}
        >
          <h1 style={{ margin: 0, fontSize: '1.5rem', lineHeight: 1.4 }}>
            Something went wrong / কিছু সমস্যা হয়েছে
          </h1>
          <p style={{ margin: '1rem 0 1.5rem', lineHeight: 1.6 }}>
            The site could not finish loading. Please try again. / সাইটটি লোড হতে পারেনি। অনুগ্রহ
            করে আবার চেষ্টা করুন।
          </p>
          <button
            type="button"
            onClick={retry}
            style={{
              minHeight: '2.75rem',
              padding: '0.5rem 1.25rem',
              border: 0,
              borderRadius: '0.75rem',
              background: '#0f766e',
              color: '#fff',
              font: 'inherit',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Try again / আবার চেষ্টা করুন
          </button>
        </main>
      </body>
    </html>
  );
}

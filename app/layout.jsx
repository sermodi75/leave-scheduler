import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata = {
  title: 'WorkCalendar',
  description: 'Leave and work hours scheduling',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased" style={{ backgroundColor: '#080c12', fontFamily: "'DM Sans', sans-serif" }}>
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#0d1117',
              color: '#e2e8f0',
              border: '1px solid #1e293b',
              borderRadius: '8px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#10b981', secondary: '#0d1117' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#0d1117' } },
          }}
        />
      </body>
    </html>
  )
}

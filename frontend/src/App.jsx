import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import AppShell from './components/AppShell'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import PlannerPage from './pages/PlannerPage'

function ComingSoonPage({ title }) {
  return (
    <div className="glass-card rounded-2xl p-8 text-center space-y-2">
      <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
      <p className="text-sm text-slate-400">Module initializing in next tier...</p>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/app" element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="time-machine" element={<ComingSoonPage title="Time Machine" />} />
                <Route path="fleet" element={<ComingSoonPage title="Fleet Dispatch" />} />
                <Route path="heatmap" element={<ComingSoonPage title="Fog Risk Heatmap" />} />
                <Route path="history" element={<ComingSoonPage title="History & Alerts" />} />
                <Route path="assistant" element={<ComingSoonPage title="Ask Kohra Assistant" />} />
                <Route path="analytics" element={<ComingSoonPage title="Analytics" />} />
                <Route path="settings" element={<ComingSoonPage title="Settings" />} />
                <Route path="api" element={<ComingSoonPage title="API Docs" />} />
                <Route path="about" element={<ComingSoonPage title="About Kohra Run" />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

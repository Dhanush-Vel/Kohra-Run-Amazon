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
import TimeMachinePage from './pages/TimeMachinePage'
import FleetPage from './pages/FleetPage'
import HeatmapPage from './pages/HeatmapPage'
import AssistantPage from './pages/AssistantPage'
import HistoryPage from './pages/HistoryPage'
import SharePlanPage from './pages/SharePlanPage'
import TrackEtaPage from './pages/TrackEtaPage'

function ComingSoonPage({ title }) {
  return (
    <div className="glass-card rounded-2xl p-8 text-center space-y-2">
      <h1 className="font-display text-2xl font-bold text-white">{title}</h1>
      <p className="text-sm text-slate-400">Included in Tier 3...</p>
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
              <Route path="/share/:planId" element={<SharePlanPage />} />
              <Route path="/track/:planId/:stopId" element={<TrackEtaPage />} />
              <Route path="/app" element={<AppShell />}>
                <Route index element={<DashboardPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="time-machine" element={<TimeMachinePage />} />
                <Route path="fleet" element={<FleetPage />} />
                <Route path="heatmap" element={<HeatmapPage />} />
                <Route path="history" element={<HistoryPage />} />
                <Route path="assistant" element={<AssistantPage />} />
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

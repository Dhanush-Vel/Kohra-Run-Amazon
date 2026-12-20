import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { ThemeProvider } from './context/ThemeContext'
import AppShell from './components/AppShell'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import DashboardPage from './pages/DashboardPage'
import PlannerPage from './pages/PlannerPage'
import TimeMachinePage from './pages/TimeMachinePage'
import FleetPage from './pages/FleetPage'
import HeatmapPage from './pages/HeatmapPage'
import AssistantPage from './pages/AssistantPage'
import HistoryPage from './pages/HistoryPage'
import SharePlanPage from './pages/SharePlanPage'
import TrackEtaPage from './pages/TrackEtaPage'
import AnalyticsPage from './pages/AnalyticsPage'
import SettingsPage from './pages/SettingsPage'
import ApiDocsPage from './pages/ApiDocsPage'
import AboutPage from './pages/AboutPage'
import CorbelDemo from './components/ui/corbel-demo'

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
                <Route path="/corbel-demo" element={<CorbelDemo />} />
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
                  <Route path="analytics" element={<AnalyticsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="api" element={<ApiDocsPage />} />
                  <Route path="about" element={<AboutPage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

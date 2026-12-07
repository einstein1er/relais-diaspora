import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom'
import { AppLayout } from './AppLayout'
import { RequireAuth, RequireRole, GuestOnly } from './guards'
import { RootGate } from './RootGate'

import Onboarding from '@/pages/auth/Onboarding'
import LoginPage from '@/pages/auth/Login'
import RegisterPage from '@/pages/auth/Register'
import OtpPage from '@/pages/auth/Otp'
import ProfilePage from '@/pages/common/Profile'
import SettingsPage from '@/pages/common/Settings'
import NotificationsPage from '@/pages/common/NotificationsPage'
import NotFound from '@/pages/common/NotFound'

import HomePage from '@/features/home/HomePage'
import RequestsPage from '@/features/requests/RequestsPage'
import NewRequestPage from '@/features/requests/NewRequestPage'
import RequestDetailPage from '@/features/requests/RequestDetailPage'
import MissionsPage from '@/features/missions/MissionsPage'
import MissionDetailPage from '@/features/missions/MissionDetailPage'
import AvailableRequestsPage from '@/features/provider/AvailableRequestsPage'
import ProviderStatusPage from '@/features/provider/ProviderStatusPage'
import ModerationPage from '@/features/staff/ModerationPage'
import AdminSettingsPage from '@/features/staff/AdminSettingsPage'

const router = createBrowserRouter([
  // Entrée : onboarding (invité) ou app (connecté)
  { path: '/', element: <RootGate /> },
  { path: '/bienvenue', element: <Onboarding /> },

  // Pages réservées aux invités
  {
    element: <GuestOnly><Outlet /></GuestOnly>,
    children: [
      { path: '/connexion', element: <LoginPage /> },
      { path: '/inscription', element: <RegisterPage /> },
      { path: '/verification', element: <OtpPage /> },
    ],
  },

  // Application authentifiée — path 'app' OBLIGATOIRE : sans lui, la route
  // index matcherait '/' et(volerait) la place à l'onboarding.
  {
    element: <RequireAuth />,
    children: [
      {
        path: 'app',
        element: <AppLayout />,
        children: [
          { index: true, element: <HomePage /> },
          // Client — seul le client publie des demandes
          {
            element: <RequireRole roles={['client']} />,
            children: [
              { path: 'demandes', element: <RequestsPage /> },
              { path: 'demandes/nouvelle', element: <NewRequestPage /> },
              { path: 'demandes/:id', element: <RequestDetailPage /> },
            ],
          },
          { path: 'missions', element: <MissionsPage /> },
          { path: 'missions/:id', element: <MissionDetailPage /> },
          { path: 'profil', element: <ProfilePage /> },
          { path: 'parametres', element: <SettingsPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          // Intervenant
          {
            element: <RequireRole roles={['provider']} />,
            children: [
              { path: 'intervenant/demandes', element: <AvailableRequestsPage /> },
              { path: 'intervenant/statut', element: <ProviderStatusPage /> },
            ],
          },
          // Responsable / modération
          {
            element: <RequireRole roles={['manager', 'admin']} />,
            children: [
              { path: 'responsable', element: <ModerationPage initialTab="comptes" /> },
              { path: 'responsable/alertes', element: <ModerationPage initialTab="alertes" /> },
              { path: 'responsable/litiges', element: <ModerationPage initialTab="litiges" /> },
            ],
          },
          // Administrateur
          {
            element: <RequireRole roles={['admin']} />,
            children: [{ path: 'admin/parametres', element: <AdminSettingsPage /> }],
          },
        ],
      },
    ],
  },

  { path: '*', element: <NotFound /> },
])

export function AppRouter() {
  return <RouterProvider router={router} />
}

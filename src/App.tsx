import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, Link } from 'react-router-dom';
import { AppShell } from '@/layout/AppShell';
import { LoginPage } from '@/features/auth/LoginPage';
import { RegisterPage } from '@/features/auth/RegisterPage';
import { VerifyPage } from '@/features/auth/VerifyPage';
import { ForgotPage } from '@/features/auth/ForgotPage';
import { ChatsLayout, ChatsIndex } from '@/features/chats/ChatsLayout';
import { ChatRoom } from '@/features/chats/ChatRoom';
import { CallsPage } from '@/features/calls/CallsPage';
import { PeoplePage } from '@/features/people/PeoplePage';
import { ProfilePage } from '@/features/people/ProfilePage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { EditProfilePage } from '@/features/settings/EditProfilePage';
import { PasswordPage } from '@/features/settings/PasswordPage';
import { DevicesPage } from '@/features/settings/DevicesPage';
import { UpdatesPage } from '@/features/updates/UpdatesPage';
import { useAuth } from '@/store/auth';
import { useUi } from '@/store/ui';
import { useT } from '@/i18n';

function RequireAuth({ children }: { children: JSX.Element }) {
  const user = useAuth((a) => a.user);
  const loc = useLocation();
  return user ? children : <Navigate to="/login" replace state={{ from: loc.pathname }} />;
}

function GuestOnly({ children }: { children: JSX.Element }) {
  const user = useAuth((a) => a.user);
  return user ? <Navigate to="/chats" replace /> : children;
}

function NotFound() {
  const t = useT();
  return (
    <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', textAlign: 'center', gap: 12, padding: 24 }}>
      <div><p style={{ marginBottom: 12 }}>{t('not_found')}</p><Link className="btn" to="/chats">{t('go_home')}</Link></div>
    </div>
  );
}

/** Applies theme + language to <html>. */
function useAppearance() {
  const theme = useUi((u) => u.theme);
  const lang = useUi((u) => u.lang);
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', theme);
    root.lang = lang;
  }, [theme, lang]);
}

export default function App() {
  useAppearance();
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
        <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
        <Route path="/verify" element={<VerifyPage />} />
        <Route path="/forgot" element={<GuestOnly><ForgotPage /></GuestOnly>} />

        <Route element={<RequireAuth><AppShell /></RequireAuth>}>
          <Route path="/chats" element={<ChatsLayout />}>
            <Route index element={<ChatsIndex />} />
            <Route path=":chatId" element={<ChatRoom />} />
          </Route>
          <Route path="/calls" element={<CallsPage />} />
          <Route path="/people" element={<PeoplePage />} />
          <Route path="/people/:userId" element={<ProfilePage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/updates" element={<UpdatesPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/profile" element={<EditProfilePage />} />
          <Route path="/settings/password" element={<PasswordPage />} />
          <Route path="/settings/devices" element={<DevicesPage />} />
        </Route>

        <Route path="/" element={<Navigate to="/chats" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

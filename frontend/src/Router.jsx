import { createBrowserRouter } from 'react-router-dom';
import RootLayout from '@/components/RootLayout';
import PrivateRoute from '@/components/PrivateRoute';
import PublicRoute from '@/components/PublicRoute';
import HomePage from '@/pages/HomePage';
import LoginPage from '@/pages/LoginPage';
import SignupPage from '@/pages/SignupPage';
import MenuPage from '@/pages/MenuPage';
import LeaderboardPage from '@/pages/LeaderboardPage';
import MultiplayerGame1 from '@/pages/MultiplayerGame1';
import ProfilePage from '@/pages/ProfilePage';
import InviteFriendsPage from '@/pages/InviteFriendsPage';
import MatchmakingPage from '@/pages/MatchmakingPage';
import LobbyPage from '@/pages/LobbyPage';
import PlayAIPage from '@/pages/PlayAIPage';
import LocalPlayPage from '@/pages/LocalPlayPage';
import AdminPage from '@/pages/AdminPage';
import NotFoundPage from '@/pages/NotFoundPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'ai', element: <PlayAIPage /> },
      { path: 'game/ai', element: <PlayAIPage /> },
      { path: 'game/local', element: <LocalPlayPage /> },
      {
        element: <PublicRoute />,
        children: [
          { path: 'login', element: <LoginPage /> },
          { path: 'signup', element: <SignupPage /> },
        ],
      },
      {
        element: <PrivateRoute />,
        children: [
          { path: 'menu', element: <MenuPage /> },
          { path: 'leaderboard', element: <LeaderboardPage /> },
          { path: 'game/multiplayer', element: <MultiplayerGame1 /> },
          { path: 'profile', element: <ProfilePage /> },
          { path: 'friends/invite', element: <InviteFriendsPage /> },
          { path: 'game/matchmaking', element: <MatchmakingPage /> },
          { path: 'game/lobby', element: <LobbyPage /> },
          { path: 'admin', element: <AdminPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

import { createContext, useEffect } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { SOCKET_URL } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useOnlineStore, useSocketStore } from '@/store/socketStore';
import { useFriendStore, useNotificationStore } from '@/store/socialStore';
import { useGameMetaStore } from '@/store/gameMetaStore';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const authUser = useAuthStore((s) => s.authUser);
  const setSocket = useSocketStore((s) => s.setSocket);
  const setIsConnected = useSocketStore((s) => s.setIsConnected);
  const setOnlineUsers = useOnlineStore((s) => s.setOnlineUsers);
  const fetchFriends = useFriendStore((s) => s.fetchFriends);
  const fetchFriendRequests = useFriendStore((s) => s.fetchFriendRequests);
  const fetchUnread = useNotificationStore((s) => s.fetchUnread);
  const setMatchSession = useGameMetaStore((s) => s.setMatchSession);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authUser?._id) {
      const existing = useSocketStore.getState().socket;
      if (existing) {
        existing.disconnect();
        setSocket(null);
        setIsConnected(false);
        setOnlineUsers([]);
      }
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      query: { userId: authUser._id },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    setSocket(socket);

    socket.on('connect', () => {
      setIsConnected(true);
      fetchUnread();
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    socket.on('online_users', (users) => {
      setOnlineUsers(users || []);
    });

    socket.on('new-friend-request', (data) => {
      toast.success(`${data?.senderInfo?.username || 'A player'} sent you a friend request`);
      fetchFriendRequests();
      fetchUnread();
    });

    socket.on('hasAcceptRequest', (data) => {
      toast.success(`${data?.accepterInfo?.username || 'A player'} accepted your friend request`);
      fetchFriends();
      fetchUnread();
    });

    socket.on('decline-request', () => {
      fetchFriendRequests();
      fetchUnread();
    });

    socket.on('removedByfriend', () => {
      fetchFriends();
    });

    socket.on('hasGameRequest', (data) => {
      toast.success(`${data?.senderInfo?.username || 'A friend'} challenged you to a match!`);
      fetchUnread();
    });

    socket.on('has-new-challenge', (data) => {
      toast.success(`${data?.challenge?.hostInfo?.username || 'A player'} sent a game challenge!`);
      fetchUnread();
    });

    socket.on('hasAccepted', (data) => {
      toast.success(`${data?.accepterInfo?.username || 'Opponent'} accepted your challenge! Joining lobby...`);
      if (data?.roomId) {
        setMatchSession({
          roomId: data.roomId,
          playerColor: 'white',
          opponent: data.accepterInfo,
          mode: data.mode || 'rated',
        });
        navigate(`/game/lobby?roomId=${encodeURIComponent(data.roomId)}`);
      }
    });

    return () => {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [
    authUser?._id,
    fetchFriendRequests,
    fetchFriends,
    fetchUnread,
    navigate,
    setIsConnected,
    setMatchSession,
    setOnlineUsers,
    setSocket,
  ]);

  return <SocketContext.Provider value={useSocketStore.getState().socket}>{children}</SocketContext.Provider>;
}

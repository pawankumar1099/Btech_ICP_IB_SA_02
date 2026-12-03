import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Search,
  Swords,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useOnlineStore, useSocketStore } from '@/store/socketStore';
import { useFriendStore, useNotificationStore } from '@/store/socialStore';
import { useGameMetaStore } from '@/store/gameMetaStore';

export default function InviteFriendsPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const socket = useSocketStore((s) => s.socket);
  const onlineUsers = useOnlineStore((s) => s.onlineUsers);
  const { friends, friendRequests, fetchFriends, fetchFriendRequests } = useFriendStore();
  const { notifications, challenges, fetchUnread } = useNotificationStore();
  const setMatchSession = useGameMetaStore((s) => s.setMatchSession);

  const [query, setQuery] = useState('');
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [inboxOpen, setInboxOpen] = useState(false);

  useEffect(() => {
    fetchFriends();
    fetchFriendRequests();
    fetchUnread();
  }, [fetchFriendRequests, fetchFriends, fetchUnread]);

  useEffect(() => {
    let active = true;
    const loadUsers = async () => {
      setLoadingUsers(true);
      try {
        const endpoint = query.trim()
          ? `/users/search?query=${encodeURIComponent(query.trim())}`
          : '/users';
        const { data } = await api.get(endpoint);
        if (active) setUsersList(data || []);
      } catch {
        if (active) setUsersList([]);
      } finally {
        if (active) setLoadingUsers(false);
      }
    };
    const debounce = setTimeout(loadUsers, 250);
    return () => {
      active = false;
      clearTimeout(debounce);
    };
  }, [query]);

  const isFriend = (userId) => friends.some((f) => String(f._id) === String(userId));
  const isOnline = (userId) => onlineUsers.includes(String(userId));

  const handleAddFriend = async (user) => {
    try {
      await api.post(`/friends/request/${user._id}`);
      socket?.emit('send-friend-request', {
        to: user._id,
        from: authUser._id,
        senderInfo: { username: authUser.username, elo: authUser.elo },
      });
      toast.success(`Friend request sent to ${user.username}`);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not send request');
    }
  };

  const handleAcceptFriend = async (senderId) => {
    try {
      await api.post(`/friends/accept/${senderId}`);
      socket?.emit('accept-friend-request', {
        to: senderId,
        from: authUser._id,
        accepterInfo: { username: authUser.username, elo: authUser.elo },
      });
      toast.success('Friend added!');
      fetchFriends();
      fetchFriendRequests();
      fetchUnread();
    } catch {
      toast.error('Failed to accept request');
    }
  };

  const handleDeclineFriend = async (senderId) => {
    try {
      await api.post(`/friends/decline/${senderId}`);
      socket?.emit('decline-friend-request', { to: senderId, from: authUser._id });
      fetchFriendRequests();
      fetchUnread();
    } catch {
      toast.error('Failed to decline request');
    }
  };

  const handleRemoveFriend = async (friendId) => {
    try {
      await api.delete(`/friends/remove/${friendId}`);
      socket?.emit('remove-friend', { to: friendId, from: authUser._id });
      toast.success('Friend removed');
      fetchFriends();
    } catch {
      toast.error('Failed to remove friend');
    }
  };

  const handleChallengePlayer = async (targetUser) => {
    const roomId = `challenge_${authUser._id}_${targetUser._id}_${Date.now()}`;
    try {
      await api.post(`/notifications/game/send/${targetUser._id}`, { roomId, mode: 'rated' });
      socket?.emit('game-request', {
        to: targetUser._id,
        from: authUser._id,
        roomId,
        senderInfo: { username: authUser.username, elo: authUser.elo },
      });
      setMatchSession({
        roomId,
        playerColor: 'white',
        opponent: targetUser,
        mode: 'rated',
      });
      toast.success(`Challenge sent to ${targetUser.username}`);
      navigate(`/game/lobby?roomId=${encodeURIComponent(roomId)}`);
    } catch {
      toast.error('Failed to send challenge');
    }
  };

  const handleAcceptGame = async (challengeOrNotif) => {
    const hostId = challengeOrNotif.host?._id || challengeOrNotif.from?._id;
    const hostInfo = challengeOrNotif.host || challengeOrNotif.from;
    const roomId = challengeOrNotif.roomId || challengeOrNotif.gameId;
    if (!hostId || !roomId) return;

    try {
      await api.post(`/notifications/game/accept/${hostId}`, { roomId });
      socket?.emit('accept-game-request', {
        to: hostId,
        from: authUser._id,
        roomId,
        accepterInfo: { username: authUser.username, elo: authUser.elo },
      });
      setMatchSession({
        roomId,
        playerColor: 'black',
        opponent: hostInfo,
        mode: 'rated',
      });
      fetchUnread();
      navigate(`/game/lobby?roomId=${encodeURIComponent(roomId)}`);
    } catch {
      toast.error('Failed to accept game challenge');
    }
  };

  const handleDeclineGame = async (hostId) => {
    try {
      await api.post(`/notifications/game/decline/${hostId}`);
      fetchUnread();
    } catch {
      toast.error('Failed to decline challenge');
    }
  };

  const gameInvites = notifications.filter((n) => n.type === 'game-request');
  const totalInbox = friendRequests.length + gameInvites.length + challenges.length;

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 grid lg:grid-cols-[300px_1fr] gap-6">
        {/* Sidebar: Friends & Inbox */}
        <aside className="bg-[#211f1c] border border-[#312e2b] rounded-2xl p-4 flex flex-col gap-5 h-fit">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider flex items-center gap-2">
              <Users className="w-4 h-4 text-[#81b64c]" /> Friends ({friends.length})
            </h2>
            <button
              type="button"
              onClick={() => setInboxOpen(true)}
              className="relative px-2.5 py-1.5 rounded-lg bg-[#262421] border border-[#3d3a35] text-xs font-semibold flex items-center gap-1.5 hover:border-[#81b64c]"
            >
              <Bell className="w-3.5 h-3.5 text-[#81b64c]" /> Inbox
              {totalInbox > 0 && (
                <span className="px-1.5 rounded-full bg-[#81b64c] text-[#161512] text-[10px] font-extrabold">
                  {totalInbox}
                </span>
              )}
            </button>
          </div>

          {friends.length === 0 ? (
            <p className="text-xs text-[#bababa] py-4 text-center border border-dashed border-[#312e2b] rounded-xl">
              No friends yet. Search players to add them!
            </p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {friends.map((friend) => (
                <div
                  key={friend._id}
                  className="p-2.5 rounded-xl bg-[#262421] border border-[#312e2b] flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isOnline(friend._id) ? 'bg-[#81b64c]' : 'bg-[#555]'
                      }`}
                      title={isOnline(friend._id) ? 'Online' : 'Offline'}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{friend.username}</p>
                      <p className="text-[10px] text-[#bababa]">{friend.elo} Elo</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleChallengePlayer(friend)}
                      className="p-1.5 rounded-md bg-[#81b64c] text-[#161512] hover:bg-[#95c95e]"
                      title="Challenge to Match"
                    >
                      <Swords className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveFriend(friend._id)}
                      className="p-1.5 rounded-md bg-[#211f1c] text-[#bababa] hover:text-red-400"
                      title="Remove Friend"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Main Directory & Search */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-extrabold">Invite & Challenge Players</h1>
              <p className="text-xs text-[#bababa]">
                Search by username to add friends or start a live lobby match
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#bababa] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search players..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#262421] border border-[#3d3a35] text-sm text-white focus:outline-none focus:border-[#81b64c]"
              />
            </div>
          </div>

          {loadingUsers ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-28 rounded-xl bg-[#262421] animate-pulse border border-[#312e2b]" />
              ))}
            </div>
          ) : usersList.length === 0 ? (
            <div className="p-10 rounded-xl bg-[#262421] border border-[#312e2b] text-center text-sm text-[#bababa]">
              No matching players found.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {usersList.map((u) => {
                const friendFlag = isFriend(u._id);
                const online = isOnline(u._id);
                return (
                  <div
                    key={u._id}
                    className="p-4 rounded-xl bg-[#262421] border border-[#312e2b] hover:border-[#3d3a35] flex flex-col justify-between gap-3 transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-[#211f1c] border border-[#3d3a35] flex items-center justify-center font-bold text-xs relative">
                          {u.username.slice(0, 2).toUpperCase()}
                          <span
                            className={`w-2.5 h-2.5 rounded-full border-2 border-[#262421] absolute -bottom-0.5 -right-0.5 ${
                              online ? 'bg-[#81b64c]' : 'bg-[#555]'
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{u.username}</p>
                          <p className="text-xs text-[#81b64c] font-semibold">{u.elo} Elo</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      {!friendFlag && (
                        <button
                          type="button"
                          onClick={() => handleAddFriend(u)}
                          className="flex-1 py-1.5 px-3 rounded-lg bg-[#211f1c] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-[#81b64c]" /> Add Friend
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleChallengePlayer(u)}
                        className="flex-1 py-1.5 px-3 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Swords className="w-3.5 h-3.5" /> Challenge
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Inbox Modal */}
      {inboxOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">Requests & Challenges</h2>
              <button
                type="button"
                onClick={() => setInboxOpen(false)}
                className="p-1.5 rounded-md text-[#bababa] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 max-h-96 overflow-y-auto">
              {/* Friend Requests */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#bababa] mb-2">
                  Friend Requests ({friendRequests.length})
                </p>
                {friendRequests.length === 0 ? (
                  <p className="text-xs text-[#bababa]/70">No pending friend requests.</p>
                ) : (
                  <div className="space-y-2">
                    {friendRequests.map((req) => (
                      <div
                        key={req._id}
                        className="p-3 rounded-lg bg-[#211f1c] border border-[#312e2b] flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-bold">{req.from?.username}</p>
                          <p className="text-[10px] text-[#bababa]">{req.from?.elo} Elo</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAcceptFriend(req.from?._id)}
                            className="p-1.5 rounded bg-[#81b64c] text-[#161512]"
                            aria-label="Accept friend request"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineFriend(req.from?._id)}
                            className="p-1.5 rounded bg-[#312e2b] text-white"
                            aria-label="Decline friend request"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Game Challenges */}
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#bababa] mb-2">
                  Game Challenges ({gameInvites.length})
                </p>
                {gameInvites.length === 0 ? (
                  <p className="text-xs text-[#bababa]/70">No active game challenges.</p>
                ) : (
                  <div className="space-y-2">
                    {gameInvites.map((inv) => (
                      <div
                        key={inv._id}
                        className="p-3 rounded-lg bg-[#211f1c] border border-[#312e2b] flex items-center justify-between gap-2"
                      >
                        <div>
                          <p className="text-xs font-bold">{inv.from?.username} invites you</p>
                          <p className="text-[10px] text-[#81b64c]">{inv.from?.elo} Elo</p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAcceptGame(inv)}
                            className="px-2.5 py-1 rounded bg-[#81b64c] text-[#161512] text-xs font-bold"
                          >
                            Join
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeclineGame(inv.from?._id)}
                            className="px-2.5 py-1 rounded bg-[#312e2b] text-xs"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { User, Post, Notification } from "./types";
import UserSwitcher from "./components/UserSwitcher";
import CreatePostBox from "./components/CreatePostBox";
import PostCard from "./components/PostCard";
import {
  Globe,
  Users,
  Edit2,
  Camera,
  Image as ImageIcon,
  Check,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Heart,
  MessageSquare,
  Bookmark,
  Sun,
  Moon,
  Bell,
  Search,
  LogOut,
  LogIn,
  Trash2,
  X,
  Award,
  BookOpen
} from "lucide-react";

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const savedId = localStorage.getItem("active_user_id");
    return null; // Default to null for guest experience, can be populated after fetch
  });
  const [posts, setPosts] = useState<Post[]>([]);
  const [feedFilter, setFeedFilter] = useState<"all" | "following" | "explore" | "bookmarks">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(5);
  
  // Edit Profile States
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editFullName, setEditFullName] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editAvatar, setEditAvatar] = useState("");
  const [editCover, setEditCover] = useState("");
  const [updateError, setUpdateError] = useState("");

  const [loading, setLoading] = useState(true);

  // Advanced features state
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("theme") === "dark";
  });
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showLoginIntercept, setShowLoginIntercept] = useState(false);

  // Apply dark mode theme class to document element
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  // Fetch initial raw values from custom server
  const fetchAllData = async () => {
    try {
      const resUsers = await fetch("/api/users");
      if (resUsers.ok) {
        const dataUsers: User[] = await resUsers.json();
        setUsers(dataUsers);
        
        // Retrieve last active user ID or default to first registered user if none set
        const savedId = localStorage.getItem("active_user_id");
        if (savedId) {
          const matched = dataUsers.find(u => u.id === savedId);
          if (matched) {
            setCurrentUser(matched);
          } else if (!currentUser && dataUsers.length > 0) {
            setCurrentUser(dataUsers[0]);
            localStorage.setItem("active_user_id", dataUsers[0].id);
          }
        } else if (!currentUser && dataUsers.length > 0) {
          // Keep as Guest first unless they explicitly want automatic fallback
          // For awesome UX, let's login the first user automatically if they haven't explicitly logged out
          const explicitLogout = localStorage.getItem("explicit_logout") === "true";
          if (!explicitLogout) {
            setCurrentUser(dataUsers[0]);
            localStorage.setItem("active_user_id", dataUsers[0].id);
          }
        } else if (currentUser) {
          // Sync current active user representation in case stats updated
          const updatedSelf = dataUsers.find(u => u.id === currentUser.id);
          if (updatedSelf) setCurrentUser(updatedSelf);
        }
      }

      // Fetch active feed posts
      let postsUrl = "/api/posts";
      if (feedFilter === "following" && currentUser) {
        postsUrl = `/api/posts?followingOfUserId=${currentUser.id}`;
      }
      const resPosts = await fetch(postsUrl);
      if (resPosts.ok) {
        const dataPosts = await resPosts.json();
        setPosts(dataPosts);
      }
    } catch (err) {
      console.error("Failed to sync client data feed:", err);
    } finally {
      setLoading(false);
    }
  };

  // Trigger loading on active filters modification
  useEffect(() => {
    fetchAllData();
  }, [feedFilter, currentUser?.id]);

  // Infinite Scroll Listener - appends more posts as the user scrolls
  useEffect(() => {
    const handleScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 150) {
        setVisibleCount(prev => Math.min(prev + 4, posts.length));
      }
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [posts.length]);

  // Fetch real-time notifications for active logged-in user
  const fetchNotifications = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/users/${currentUser.id}/notifications`);
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.warn("Could not query notifications:", err);
    }
  };

  // Real-time notification poller (every 4 seconds)
  useEffect(() => {
    if (currentUser) {
      fetchNotifications();
      const interval = setInterval(() => {
        fetchNotifications();
      }, 4000);
      return () => clearInterval(interval);
    } else {
      setNotifications([]);
    }
  }, [currentUser?.id]);

  // Handle switching acting user (Login)
  const handleSelectUser = (userId: string) => {
    const selected = users.find(u => u.id === userId);
    if (selected) {
      setCurrentUser(selected);
      localStorage.setItem("active_user_id", userId);
      localStorage.removeItem("explicit_logout");
      setShowLoginIntercept(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem("active_user_id");
    localStorage.setItem("explicit_logout", "true");
    setFeedFilter("all");
    setShowNotifications(false);
  };

  // Handle registering a new custom profile via Swapper
  const handleRegisterUser = async (
    username: string,
    fullName: string,
    bio: string,
    avatarUrl: string,
    coverUrl: string
  ): Promise<boolean> => {
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, fullName, bio, avatarUrl, coverUrl }),
      });

      if (res.ok) {
        const newUser = await res.json();
        setUsers((prev) => [...prev, newUser]);
        setCurrentUser(newUser);
        localStorage.setItem("active_user_id", newUser.id);
        localStorage.removeItem("explicit_logout");
        setShowLoginIntercept(false);
        return true;
      }
      return false;
    } catch (err) {
      console.error("Could not complete registration request:", err);
      return false;
    }
  };

  // Intercept actions if current user is guest
  const requireAuth = (): boolean => {
    if (!currentUser) {
      setShowLoginIntercept(true);
      return false;
    }
    return true;
  };

  // Adding a new post
  const handleAddPost = async (content: string, imageUrl?: string): Promise<boolean> => {
    if (!requireAuth()) return false;
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUser?.id,
          content,
          imageUrl,
        }),
      });

      if (res.ok) {
        await fetchAllData();
        setVisibleCount(5); // Reset scroll offset to top
        return true;
      }
      return false;
    } catch (err) {
      console.error("Post insertion failed:", err);
      return false;
    }
  };

  // Toggling likes
  const handleToggleLike = async (postId: string) => {
    if (!requireAuth()) return;
    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser?.id }),
      });

      if (res.ok) {
        const { likes } = await res.json();
        setPosts((currentPosts) =>
          currentPosts.map((p) => (p.id === postId ? { ...p, likes } : p))
        );
        // Silently reload user metadata to reflect potential badges earned
        await fetchAllData();
      }
    } catch (err) {
      console.error("Failed toggling likes:", err);
    }
  };

  // Toggling Bookmarks
  const handleToggleBookmark = async (postId: string) => {
    if (!requireAuth()) return;
    try {
      const res = await fetch(`/api/users/${currentUser?.id}/bookmark`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });

      if (res.ok) {
        const { bookmarks } = await res.json();
        setCurrentUser(prev => prev ? { ...prev, bookmarks } : null);
        setUsers(prev => prev.map(u => u.id === currentUser?.id ? { ...u, bookmarks } : u));
      }
    } catch (err) {
      console.error("Failed toggling bookmark:", err);
    }
  };

  // Adding Comments
  const handleAddComment = async (postId: string, content: string) => {
    if (!requireAuth()) return;
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser?.id, content }),
      });

      if (res.ok) {
        // Comments are refetched dynamically within PostCard on success, reload user badges silently too
        await fetchAllData();
      }
    } catch (err) {
      console.error("Failed to save commentary input:", err);
    }
  };

  // Follow/Unfollow user trigger
  const handleToggleFollow = async (targetUserId: string) => {
    if (!requireAuth()) return;
    try {
      const res = await fetch(`/api/users/${targetUserId}/follow`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentUserId: currentUser?.id }),
      });

      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Follow toggling failed:", err);
    }
  };

  // Deleting a user post
  const handleDeletePost = async (postId: string) => {
    if (!requireAuth()) return;
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentUserId: currentUser?.id }),
      });

      if (res.ok) {
        await fetchAllData();
      }
    } catch (err) {
      console.error("Delete command failed:", err);
    }
  };

  // Mark all notifications as read
  const handleMarkNotificationsRead = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/users/${currentUser.id}/notifications/read`, {
        method: "POST"
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      }
    } catch (err) {
      console.warn("Could not mark read:", err);
    }
  };

  // Set up profile edit
  const handleOpenEditProfile = () => {
    if (!currentUser) return;
    setEditFullName(currentUser.fullName);
    setEditBio(currentUser.bio);
    setEditAvatar(currentUser.avatarUrl);
    setEditCover(currentUser.coverUrl);
    setIsEditingProfile(true);
    setUpdateError("");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      const res = await fetch(`/api/users/${currentUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editFullName,
          bio: editBio,
          avatarUrl: editAvatar,
          coverUrl: editCover,
        }),
      });

      if (res.ok) {
        setIsEditingProfile(false);
        await fetchAllData();
      } else {
        const errJson = await res.json();
        setUpdateError(errJson.error || "Failed to update profile info.");
      }
    } catch {
      setUpdateError("Server communication error.");
    }
  };

  // See if active profile is following other profile
  const isFollowingAuthor = (authorId: string) => {
    if (!currentUser) return false;
    return currentUser.following.includes(authorId);
  };

  // Calculate badges for the logged in user
  const getActiveUserBadges = () => {
    const badgesList: { label: string; icon: string; desc: string; color: string }[] = [];
    if (!currentUser) return badgesList;

    // Rising Star
    if (currentUser.followers.length >= 2) {
      badgesList.push({
        label: "Rising Star",
        icon: "🌟",
        desc: "Has 2 or more followers",
        color: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900"
      });
    }

    // Content Creator
    const selfPostsCount = posts.filter(p => p.userId === currentUser.id).length;
    if (selfPostsCount >= 2) {
      badgesList.push({
        label: "Creator",
        icon: "📝",
        desc: "Published 2 or more posts",
        color: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900"
      });
    }

    // Super Fan
    const selfLikesGivenCount = posts.filter(p => p.likes.includes(currentUser.id)).length;
    if (selfLikesGivenCount >= 2) {
      badgesList.push({
        label: "Super Fan",
        icon: "❤️",
        desc: "Liked 2 or more other posts",
        color: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-900"
      });
    }

    return badgesList;
  };

  // Filtering Logic
  const getFilteredPosts = () => {
    let list = [...posts];

    if (feedFilter === "following") {
      if (!currentUser) return [];
      list = list.filter(p => currentUser.following.includes(p.userId));
    } else if (feedFilter === "bookmarks") {
      if (!currentUser) return [];
      const savedIds = currentUser.bookmarks || [];
      list = list.filter(p => savedIds.includes(p.id));
    } else if (feedFilter === "explore") {
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        list = list.filter(p => 
          p.content.toLowerCase().includes(q) || 
          p.authorName.toLowerCase().includes(q) ||
          p.authorUsername.toLowerCase().includes(q)
        );
      }
    }

    return list;
  };

  const filteredPosts = getFilteredPosts();
  const visiblePosts = filteredPosts.slice(0, visibleCount);

  // Recommended list (excluding current)
  const recommendedUsers = users.filter((u) => u.id !== currentUser?.id);

  const unreadNotificationsCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#0F172A] text-neutral-800 dark:text-neutral-100 transition-colors duration-300 pb-20 selection:bg-[#8B5CF6] selection:text-white dark:selection:bg-[#06B6D4] dark:selection:text-black">
      
      {/* HEADER BAR */}
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-neutral-150 dark:border-slate-800/80 px-6 py-3.5 transition-colors">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#8B5CF6] to-[#06B6D4] flex items-center justify-center text-white font-extrabold text-sm tracking-tight shadow-md animate-pulse" style={{ animationDuration: '4s' }}>
              LU
            </span>
            <div>
              <h1 className="text-sm font-black tracking-tight uppercase bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] bg-clip-text text-transparent font-display">
                LinkUp
              </h1>
              <span className="text-[10px] text-[#8B5CF6] dark:text-[#06B6D4] font-mono font-bold">V2.0 Energetic</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Dark Mode Switcher */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all"
              title={darkMode ? "Switch to Light Theme" : "Switch to Dark Theme"}
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Notifications Button */}
            {currentUser && (
              <div className="relative">
                <button
                  onClick={() => {
                    setShowNotifications(!showNotifications);
                    if (!showNotifications) {
                      handleMarkNotificationsRead();
                    }
                  }}
                  className={`p-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700 transition-all relative ${
                    unreadNotificationsCount > 0 ? "animate-pulse" : ""
                  }`}
                  title="Notifications Log"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-600 text-white font-bold rounded-full flex items-center justify-center text-[8px] animate-bounce">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>

                {/* Notifications Panel Box */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#1E293B] border border-neutral-200 dark:border-slate-850 rounded-2xl shadow-xl p-4 z-50 text-xs animate-in fade-in slide-in-from-top-2 duration-200">
                    <div className="flex items-center justify-between border-b border-neutral-100 dark:border-slate-800 pb-2 mb-2">
                      <span className="font-bold text-neutral-800 dark:text-white flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5 text-[#8B5CF6]" /> Live Logs
                      </span>
                      <button
                        onClick={() => setShowNotifications(false)}
                        className="text-[10px] text-neutral-400 hover:text-[#8B5CF6] dark:hover:text-[#06B6D4] font-bold"
                      >
                        Dismiss
                      </button>
                    </div>

                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {notifications.length === 0 ? (
                        <p className="text-center text-neutral-400 dark:text-neutral-500 py-6">
                          No notifications yet. Be active to start earning interaction logs!
                        </p>
                      ) : (
                        notifications.map((notif) => {
                          let actionText = "";
                          if (notif.type === "like") actionText = "liked your publication";
                          if (notif.type === "comment") actionText = "shared a comment on your post";
                          if (notif.type === "follow") actionText = "began subscribing to you";
                          if (notif.type === "badge") actionText = `unlocked the "${notif.badgeName}" Badge! 🎉`;

                          return (
                            <div
                              key={notif.id}
                              className={`p-2 rounded-xl border flex items-start gap-2 transition-all ${
                                notif.read
                                  ? "bg-neutral-50/50 dark:bg-slate-800/30 border-transparent text-neutral-600 dark:text-neutral-400"
                                  : "bg-purple-50/45 dark:bg-purple-950/20 border-purple-100 dark:border-purple-950/50 text-neutral-850 dark:text-neutral-150 font-medium"
                              }`}
                            >
                              {notif.type === "badge" ? (
                                <span className="text-base shrink-0 p-1 bg-amber-100 dark:bg-amber-950/50 rounded-lg">🏅</span>
                              ) : (
                                <img
                                  src={notif.senderAvatar}
                                  alt="Sender"
                                  className="w-6 h-6 rounded-full object-cover shrink-0 border border-neutral-200/50"
                                />
                              )}
                              <div className="flex-1 min-w-0">
                                <p className="leading-tight text-[11px]">
                                  {notif.type !== "badge" && <span className="font-bold">{notif.senderName} </span>}
                                  <span>{actionText}</span>
                                </p>
                                <span className="text-[9px] text-neutral-400 dark:text-neutral-500 block mt-0.5">
                                  {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Guest vs Logged In Status Button */}
            {currentUser ? (
              <div className="flex items-center gap-2">
                <div className="hidden md:flex flex-col items-end text-right">
                  <span className="text-[11px] text-neutral-700 dark:text-neutral-300 font-bold leading-none">
                    {currentUser.fullName}
                  </span>
                  <span className="text-[9px] text-neutral-400 font-mono">@{currentUser.username}</span>
                </div>
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.fullName}
                  className="w-8 h-8 rounded-full object-cover border border-neutral-200 dark:border-slate-800"
                />
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-xl bg-neutral-100 dark:bg-slate-800 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all flex items-center justify-center shrink-0 cursor-pointer"
                  title="Log Out (Browse anonymously)"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowLoginIntercept(true)}
                className="flex items-center gap-1.5 text-xs font-black bg-[#8B5CF6] hover:bg-[#7C3AED] text-white px-3.5 py-2 rounded-xl transition-all shadow-md shadow-purple-500/10 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* MAIN GRID BODY */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 px-4 md:px-6 pt-6">
        
        {/* LEFT COLUMN: ACTIVE USER/GUEST PROFILE & SYSTEM USERS (4 Columns) */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Active Profile Status Display */}
          {currentUser ? (
            <div id="active-profile-banner-card" className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 overflow-hidden shadow-sm transition-colors">
              <div className="h-28 relative bg-neutral-100 dark:bg-slate-800">
                <img
                  src={currentUser.coverUrl}
                  alt="Profile Cover"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                
                {/* Instant edit buttons */}
                <button
                  id="btn-edit-profile-trigger"
                  onClick={handleOpenEditProfile}
                  className="absolute bottom-2.5 right-2.5 p-2 bg-white/95 dark:bg-[#1E293B]/95 hover:bg-white dark:hover:bg-slate-850 text-neutral-700 dark:text-neutral-200 rounded-xl transition-all shadow-sm border border-neutral-200/40 dark:border-slate-700 hover:scale-105 cursor-pointer"
                  title="Modify Profile Appearance"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="px-5 pb-5 relative">
                {/* Profile Portrait */}
                <div className="absolute -top-11 left-5">
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.fullName}
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-2xl bg-white dark:bg-[#1E293B] object-cover border-4 border-white dark:border-[#1E293B] shadow-md"
                  />
                </div>

                <div className="pt-11 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-base font-bold text-neutral-950 dark:text-white font-display">
                      {currentUser.fullName}
                    </h2>
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono font-medium">
                      @{currentUser.username}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed font-normal">
                    {currentUser.bio || "No profile bio description set."}
                  </p>
                </div>

                {/* Gamification Profile Badges */}
                <div className="mt-4 pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
                  <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider block flex items-center gap-1">
                    <Award className="w-3.5 h-3.5 text-amber-500" /> Earned Profile Badges
                  </span>
                  
                  {getActiveUserBadges().length === 0 ? (
                    <p className="text-[11px] text-neutral-400 dark:text-neutral-500 italic">
                      No badges earned yet. Complete platform tasks to unlock!
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {getActiveUserBadges().map((badge, idx) => (
                        <div
                          key={idx}
                          title={badge.desc}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-xl border flex items-center gap-1.5 transition-all hover:scale-105 select-none ${badge.color}`}
                        >
                          <span>{badge.icon}</span>
                          <span>{badge.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Badges Criteria Helper Mini Guide */}
                  <div className="bg-neutral-50 dark:bg-neutral-900/60 rounded-xl p-2.5 border border-neutral-100 dark:border-neutral-800 mt-2 text-[10px] text-neutral-400 dark:text-neutral-500 space-y-1">
                    <span className="font-bold text-[9px] uppercase tracking-wide block text-neutral-500 dark:text-neutral-400">Badge Checklist:</span>
                    <p>⭐ <strong>Rising Star:</strong> Earn 2+ followers</p>
                    <p>📝 <strong>Creator:</strong> Write 2+ shared posts</p>
                    <p>❤️ <strong>Super Fan:</strong> Give likes to 2+ posts</p>
                  </div>
                </div>

                {/* Profile Counters */}
                <div className="grid grid-cols-2 gap-3 mt-4 border-t border-neutral-50 dark:border-slate-800 pt-4 text-center">
                  <div className="p-2 bg-neutral-50/60 dark:bg-slate-800/40 rounded-xl border border-neutral-100/40 dark:border-slate-750">
                    <span className="block text-sm font-bold text-neutral-900 dark:text-white">
                      {currentUser.followers.length}
                    </span>
                    <span className="text-[9px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                      Followers
                    </span>
                  </div>
                  
                  <div className="p-2 bg-neutral-50/60 dark:bg-slate-800/40 rounded-xl border border-neutral-100/40 dark:border-slate-750">
                    <span className="block text-sm font-bold text-neutral-900 dark:text-white">
                      {currentUser.following.length}
                    </span>
                    <span className="text-[9px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider">
                      Following
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 p-6 shadow-sm space-y-4 text-center transition-colors">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-neutral-400">
                <BookOpen className="w-6 h-6 text-[#8B5CF6]" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-sm text-neutral-800 dark:text-white">Viewing as Anonymous Guest</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-normal">
                  You can freely read public logs, explore hashtags, and search feed contents. Log in or register an identity below to like, bookmark, comment, or share your own thoughts!
                </p>
              </div>
              <button
                onClick={() => setShowLoginIntercept(true)}
                className="w-full text-xs font-bold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white py-2.5 rounded-xl transition-all shadow-md shadow-purple-500/10 cursor-pointer"
              >
                Select active identity to login
              </button>
            </div>
          )}

          {/* Quick Customize Profile Form */}
          {isEditingProfile && currentUser && (
            <div id="modal-edit-profile" className="bg-white dark:bg-[#1E293B] text-neutral-800 dark:text-white rounded-2xl p-5 shadow-lg border border-neutral-200 dark:border-slate-800 space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-100 dark:border-slate-800 pb-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-300 flex items-center gap-1">
                  <Edit2 className="w-3.5 h-3.5" /> Customize Identity
                </h3>
                <button
                  type="button"
                  onClick={() => setIsEditingProfile(false)}
                  className="text-xs hover:text-[#8B5CF6] dark:hover:text-[#06B6D4] text-neutral-400 font-bold"
                >
                  Close
                </button>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-3.5 text-neutral-600 dark:text-neutral-300">
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Display Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0F172A] border border-neutral-200 dark:border-slate-700 text-neutral-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Bio Description
                  </label>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    className="w-full text-xs px-3 py-1.5 rounded-xl bg-neutral-50 dark:bg-[#0F172A] border border-neutral-200 dark:border-slate-700 text-neutral-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Avatar Graphic URL
                  </label>
                  <input
                    type="url"
                    value={editAvatar}
                    onChange={(e) => setEditAvatar(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0F172A] border border-neutral-200 dark:border-slate-700 text-neutral-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                </div>

                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                    Cover Wallpaper URL
                  </label>
                  <input
                    type="url"
                    value={editCover}
                    onChange={(e) => setEditCover(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl bg-neutral-50 dark:bg-[#0F172A] border border-neutral-200 dark:border-slate-700 text-neutral-850 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#8B5CF6]"
                  />
                </div>

                {updateError && (
                  <p className="text-[10px] text-red-500 font-medium leading-normal">
                    {updateError}
                  </p>
                )}

                <button
                  type="submit"
                  id="btn-save-profile-mod"
                  className="w-full text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white py-2.5 rounded-xl transition-colors cursor-pointer shadow-md shadow-purple-500/10"
                >
                  Save Profile Identity
                </button>
              </form>
            </div>
          )}

          {/* UserSwitcher Component (Active list tracker) */}
          <UserSwitcher
            users={users}
            currentUser={currentUser}
            onSelectUser={handleSelectUser}
            onRegisterUser={handleRegisterUser}
          />
        </div>

        {/* MIDDLE COLUMN: POST CREATOR & FEED TIMELINE (5 Columns) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Post box editor */}
          <CreatePostBox currentUser={currentUser} onAddPost={handleAddPost} />

          {/* Feed Filter Panel Tabs with added Explore and Bookmark filters */}
          <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 p-1.5 flex gap-1 shadow-sm flex-wrap transition-colors">
            <button
              id="feed-filter-all"
              onClick={() => { setFeedFilter("all"); setVisibleCount(5); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all min-w-[90px] cursor-pointer ${
                feedFilter === "all"
                  ? "bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-white shadow-md shadow-purple-500/10 scale-[1.01]"
                  : "bg-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-slate-800"
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Public Feed</span>
            </button>

            <button
              id="feed-filter-following"
              onClick={() => {
                if (requireAuth()) {
                  setFeedFilter("following");
                  setVisibleCount(5);
                }
              }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all min-w-[90px] cursor-pointer ${
                feedFilter === "following"
                  ? "bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-white shadow-md shadow-purple-500/10 scale-[1.01]"
                  : "bg-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-slate-800"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Subscriptions</span>
            </button>

            <button
              id="feed-filter-explore"
              onClick={() => { setFeedFilter("explore"); setVisibleCount(5); }}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all min-w-[90px] cursor-pointer ${
                feedFilter === "explore"
                  ? "bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-white shadow-md shadow-purple-500/10 scale-[1.01]"
                  : "bg-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-slate-800"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Explore</span>
            </button>

            {currentUser && (
              <button
                id="feed-filter-bookmarks"
                onClick={() => { setFeedFilter("bookmarks"); setVisibleCount(5); }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all min-w-[90px] cursor-pointer ${
                  feedFilter === "bookmarks"
                    ? "bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-white shadow-md shadow-purple-500/10 scale-[1.01]"
                    : "bg-transparent text-neutral-500 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-50 dark:hover:bg-slate-800"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>Saved</span>
              </button>
            )}
          </div>

          {/* EXPLORE FEED EXTENSIONS */}
          {feedFilter === "explore" && (
            <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 p-5 shadow-sm space-y-4 transition-colors">
              <div className="space-y-1">
                <h3 className="font-bold text-xs uppercase tracking-wider text-neutral-400 dark:text-neutral-500 flex items-center gap-1">
                  <Search className="w-3.5 h-3.5 text-[#8B5CF6]" /> Advanced Content Lookup
                </h3>
                <p className="text-[11px] text-neutral-500 dark:text-neutral-400">Search for posts, topics, or authors immediately.</p>
              </div>

              {/* Interactive Search Bar Input */}
              <div className="relative">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                <input
                  type="text"
                  placeholder="Type queries e.g. coding, coffee, John..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setVisibleCount(5); // reset slice
                  }}
                  className="w-full text-xs pl-10 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-slate-800 bg-neutral-50 dark:bg-[#0F172A] text-neutral-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] focus:border-transparent"
                />
                {searchQuery && (
                  <button
                    onClick={() => { setSearchQuery(""); setVisibleCount(5); }}
                    className="absolute right-3 top-3 text-[10px] bg-neutral-200 dark:bg-[#0F172A] px-1.5 py-0.5 rounded text-neutral-500 dark:text-neutral-400 hover:text-black dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Hashtags filter grid helper */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase">Popular Tags:</span>
                <div className="flex flex-wrap gap-1.5">
                  {["#coding", "#travel", "#coffee", "#productivity", "#art", "#tech"].map(tag => {
                    const isActive = searchQuery.toLowerCase().includes(tag);
                    return (
                      <button
                        key={tag}
                        onClick={() => {
                          setSearchQuery(tag);
                          setVisibleCount(5);
                        }}
                        className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#8B5CF6] border-[#8B5CF6] text-white font-bold"
                            : "bg-neutral-50 dark:bg-[#0F172A] border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-slate-850"
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* BOOKMARKS FEED INTRO HELPER */}
          {feedFilter === "bookmarks" && (
            <div className="bg-purple-50/40 dark:bg-purple-950/10 rounded-2xl border border-purple-100 dark:border-purple-950/40 p-4 flex gap-3 items-center text-xs text-neutral-600 dark:text-neutral-400">
              <span className="text-xl">🔖</span>
              <div>
                <p className="font-semibold text-neutral-800 dark:text-neutral-200">Your Private Bookmarked Archive</p>
                <p className="text-[11px]">These saved posts are stored dynamically inside your active profile database and synchronized across your test sessions.</p>
              </div>
            </div>
          )}

          {/* Posts Feed list */}
          <div className="space-y-4">
            {loading ? (
              <div className="py-20 text-center text-neutral-400 space-y-2">
                <div className="inline-block w-6 h-6 border-2 border-neutral-300 border-t-neutral-800 rounded-full animate-spin"></div>
                <p className="text-xs">Loading social feed...</p>
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 p-10 text-center text-neutral-500 dark:text-neutral-400 space-y-1.5 transition-colors">
                <p className="text-sm font-semibold text-neutral-700 dark:text-neutral-300">No posts matched this view.</p>
                <p className="text-xs text-neutral-400 dark:text-neutral-500">
                  {feedFilter === "following"
                    ? "Posts from profiles you follow will appear here. Start subscribing to people!"
                    : feedFilter === "bookmarks"
                    ? "Bookmark publications using the ribbon icon to archive them inside this tab!"
                    : feedFilter === "explore" && searchQuery
                    ? "No posts matched your current search query. Try typing something else!"
                    : "Be the first to publish a new thought today!"}
                </p>
                {feedFilter === "explore" && searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-xs font-semibold text-[#8B5CF6] dark:text-[#06B6D4] underline pt-2 cursor-pointer"
                  >
                    Reset Search Filter
                  </button>
                )}
              </div>
            ) : (
              visiblePosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUser={currentUser}
                  users={users}
                  allPosts={posts}
                  onToggleLike={handleToggleLike}
                  onToggleBookmark={handleToggleBookmark}
                  onAddComment={handleAddComment}
                  onToggleFollow={handleToggleFollow}
                  onDeletePost={handleDeletePost}
                  isFollowingAuthor={isFollowingAuthor(post.userId)}
                />
              ))
            )}

            {/* Infinite Scroll / load more footer indicator */}
            {!loading && filteredPosts.length > visibleCount && (
              <div className="py-4 text-center">
                <button
                  onClick={() => setVisibleCount(prev => Math.min(prev + 5, filteredPosts.length))}
                  className="px-5 py-2 rounded-xl bg-white dark:bg-[#1E293B] border border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-neutral-300 text-xs font-bold hover:bg-neutral-100 dark:hover:bg-slate-800 transition-all shadow-sm cursor-pointer"
                >
                  Load More Publications ({filteredPosts.length - visibleCount} remaining)
                </button>
                <p className="text-[10px] text-neutral-400 mt-2 font-mono">Scrolling near bottom will trigger automatic page extensions.</p>
              </div>
            )}

            {!loading && filteredPosts.length > 0 && filteredPosts.length <= visibleCount && (
              <p className="text-center text-[10px] text-neutral-400 dark:text-neutral-500 py-6 font-mono font-medium">
                ✨ Caught up! You have loaded all {filteredPosts.length} posts of this timeline stream.
              </p>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: RELEVANT DISCOVER PROFILES & METRICS (3 Columns) */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Suggested Connections */}
          <div id="suggested-connections-container" className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800/80 p-5 shadow-sm space-y-4 transition-colors">
            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-slate-800 pb-3">
              <h3 className="font-semibold text-neutral-800 dark:text-white tracking-tight font-display text-xs uppercase flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#06B6D4]" /> Discover Profiles
              </h3>
            </div>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {recommendedUsers.length === 0 ? (
                <p className="text-center text-[11px] text-neutral-400 dark:text-neutral-500 py-4">No other users registered yet.</p>
              ) : (
                recommendedUsers.map((recUser) => {
                  const followingStatus = isFollowingAuthor(recUser.id);
                  return (
                    <div
                      key={recUser.id}
                      className="flex items-center justify-between gap-1.5 p-2 bg-neutral-50/40 dark:bg-[#0F172A]/20 rounded-xl border border-neutral-100/50 dark:border-slate-800 hover:bg-neutral-50 dark:hover:bg-[#0F172A]/55 transition-all"
                    >
                      <div className="flex items-center gap-2 max-w-[65%]">
                        <img
                          src={recUser.avatarUrl}
                          alt={recUser.fullName}
                          referrerPolicy="no-referrer"
                          className="w-7 h-7 rounded-full object-cover shrink-0 border border-neutral-200/40 dark:border-slate-700"
                        />
                        <div className="truncate">
                          <h4 className="font-bold text-[11px] text-neutral-850 dark:text-neutral-200 hover:underline cursor-pointer truncate">
                            {recUser.fullName}
                          </h4>
                          <span className="text-[9px] text-neutral-400 block font-mono">
                            @{recUser.username}
                          </span>
                        </div>
                      </div>

                      <button
                        id={`btn-toggle-connection-${recUser.id}`}
                        onClick={() => handleToggleFollow(recUser.id)}
                        className={`text-[10px] font-bold py-1 px-2.5 rounded-lg transition-all cursor-pointer ${
                          followingStatus
                            ? "bg-neutral-100 dark:bg-[#0F172A] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-slate-800"
                            : "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white hover:opacity-90"
                        }`}
                      >
                        {followingStatus ? "Following" : "Follow"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Social Platform Statistics Panel */}
          <div id="platform-stats-card" className="bg-[#1E293B] border border-slate-800 rounded-2xl p-5 text-white shadow-sm space-y-3.5">
            <h3 className="font-semibold text-neutral-300 tracking-tight font-display text-xs uppercase flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#06B6D4] animate-pulse" /> Platform Insights
            </h3>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                <span className="text-neutral-400">Total Voices</span>
                <span className="font-mono bg-[#0F172A] px-2 py-0.5 rounded-lg font-bold text-[#8B5CF6]">
                  {users.length}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800">
                <span className="text-neutral-400">Total Shares</span>
                <span className="font-mono bg-[#0F172A] px-2 py-0.5 rounded-lg font-bold text-[#06B6D4]">
                  {posts.length}
                </span>
              </div>

              <div className="text-[10px] text-neutral-400 leading-normal bg-[#0F172A]/40 rounded-lg p-2.5 border border-slate-800/80">
                Switch or mock multiple active profiles dynamically to test fully-integrated follow networks, post deletions, automatic gamified badges, bookmarks, and realtime log logs.
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* LOGIN/REGISTRATION INTERCEPT MODAL OVERLAY */}
      {showLoginIntercept && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white dark:bg-[#1E293B] border border-neutral-200 dark:border-slate-800 rounded-3xl p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-[#8B5CF6]">
                <Sparkles className="w-5 h-5 animate-bounce-short" />
                <h3 className="font-bold text-sm uppercase tracking-wide text-neutral-850 dark:text-neutral-200">
                  Authenticated Identity Required
                </h3>
              </div>
              <button
                onClick={() => setShowLoginIntercept(false)}
                className="p-1 rounded-full hover:bg-neutral-100 dark:hover:bg-slate-800 transition-colors text-neutral-400 hover:text-black dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              To fully participate in our social connect workspace (like posts, comment on discussions, follow other authors, and save bookmarks), please choose one of the existing profile identities or register a new one below:
            </p>

            {/* Quick profiles list inside intercept modal */}
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold uppercase text-neutral-400 dark:text-neutral-500 tracking-wider block">
                Choose an Existing Profile to Login:
              </span>
              <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto pr-1">
                {users.map(u => (
                  <button
                    key={u.id}
                    onClick={() => handleSelectUser(u.id)}
                    className="flex items-center gap-3 p-2 bg-neutral-50 hover:bg-neutral-100 dark:bg-[#0F172A] dark:hover:bg-slate-800/80 border border-neutral-150 dark:border-slate-800 rounded-2xl text-left transition-all cursor-pointer"
                  >
                    <img src={u.avatarUrl} alt={u.fullName} className="w-8 h-8 rounded-full object-cover shrink-0 border dark:border-slate-700" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs text-neutral-800 dark:text-white truncate">{u.fullName}</h4>
                      <p className="text-[10px] text-neutral-400 dark:text-neutral-500 font-mono">@{u.username}</p>
                    </div>
                    <span className="text-[10px] font-bold text-[#8B5CF6] dark:text-[#06B6D4] bg-white dark:bg-[#0F172A] border border-[#8B5CF6]/30 px-2.5 py-1 rounded-xl">
                      Sign In
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="border-t border-neutral-100 dark:border-slate-800 pt-4 text-center">
              <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mb-2">
                Don't have an account or want a clean start?
              </p>
              <button
                onClick={() => {
                  setShowLoginIntercept(false);
                  // Scroll to the registration panel
                  const el = document.getElementById("user-switcher-container");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className="text-xs font-bold text-[#8B5CF6] dark:text-[#06B6D4] hover:underline cursor-pointer"
              >
                Create a brand new custom identity instead &rarr;
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

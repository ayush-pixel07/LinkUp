import React, { useState } from "react";
import { User } from "../types";
import { Users, Plus, Check, UserPlus, Image, Sparkles } from "lucide-react";

interface UserSwitcherProps {
  users: User[];
  currentUser: User | null;
  onSelectUser: (userId: string) => void;
  onRegisterUser: (
    username: string,
    fullName: string,
    bio: string,
    avatarUrl: string,
    coverUrl: string
  ) => Promise<boolean>;
}

export default function UserSwitcher({
  users,
  currentUser,
  onSelectUser,
  onRegisterUser,
}: UserSwitcherProps) {
  const [showRegister, setShowRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [coverUrl, setCoverUrl] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !fullName) {
      setError("Username and Full Name are required.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const success = await onRegisterUser(username, fullName, bio, avatarUrl, coverUrl);
      if (success) {
        setUsername("");
        setFullName("");
        setBio("");
        setAvatarUrl("");
        setCoverUrl("");
        setShowRegister(false);
      } else {
        setError("That username is already taken.");
      }
    } catch (err) {
      setError("An unexpected error occurred during registration.");
    } finally {
      setLoading(false);
    }
  };

  const loadDemoAvatar = (seed: string) => {
    setAvatarUrl(`https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(seed)}`);
  };

  return (
    <div id="user-switcher-container" className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-100 dark:border-slate-800/80 p-5 shadow-sm transition-colors">
      <div className="flex items-center justify-between mb-4 border-b border-neutral-100 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
          <h2 className="font-semibold text-neutral-800 dark:text-neutral-150 tracking-tight font-display text-sm uppercase">
            Viewing and Acting As
          </h2>
        </div>
        <button
          id="btn-toggle-register"
          onClick={() => setShowRegister(!showRegister)}
          className={`flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-all ${
            showRegister
              ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700"
              : "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white shadow-sm"
          }`}
        >
          {showRegister ? (
            "Cancel"
          ) : (
            <>
              <Plus className="w-3.5 h-3.5" />
              New User
            </>
          )}
        </button>
      </div>

      {!showRegister ? (
        <div className="space-y-2">
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-2 leading-normal">
            Switch between users dynamically to simulate dynamic feeds, comments, likes, and follows!
          </p>
          <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-1">
            {users.map((user) => {
              const isSelected = currentUser?.id === user.id;
              return (
                <button
                  key={user.id}
                  id={`user-select-${user.id}`}
                  onClick={() => onSelectUser(user.id)}
                  className={`flex items-center justify-between p-2 rounded-xl text-left border transition-all duration-200 group ${
                    isSelected
                      ? "bg-neutral-50 dark:bg-[#0F172A] border-neutral-200 dark:border-slate-800"
                      : "bg-transparent border-transparent hover:bg-neutral-50/60 dark:hover:bg-neutral-800/40"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 object-cover border border-neutral-200/50 dark:border-slate-700/50"
                    />
                    <div>
                      <h4 className="font-semibold text-xs text-neutral-800 dark:text-neutral-200 group-hover:text-black dark:group-hover:text-white transition-colors">
                        {user.fullName}
                      </h4>
                      <p className="text-[10px] text-neutral-400 dark:text-neutral-500">@{user.username}</p>
                    </div>
                  </div>
                  {isSelected ? (
                    <span className="bg-neutral-100 dark:bg-neutral-850 p-1 rounded-full text-neutral-650 dark:text-neutral-350 border dark:border-slate-800">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span className="text-[10px] text-neutral-400 dark:text-neutral-500 group-hover:block hidden pr-1">
                      Switch
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <form id="register-user-form" onSubmit={handleSubmit} className="space-y-3">
          <h3 className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-neutral-600 dark:text-neutral-400" /> Create Custom Profiles
          </h3>

          <div className="space-y-2.5">
            <div>
              <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase mb-1 flex items-center justify-between">
                <span>Username *</span>
                <span className="text-[9px] text-neutral-400 dark:text-neutral-500 font-normal normal-case">no spaces</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. johndoe"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  // Generate an auto avatar seed for them
                  if (avatarUrl === "") {
                    // Prepopulate on draft
                  }
                }}
                className="w-full text-xs px-3 py-2 rounded-xl border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase mb-1">
                Short Bio
              </label>
              <textarea
                placeholder="Tell us about yourself..."
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full text-xs px-3 py-1.5 rounded-xl border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100 resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">
                Avatar Image URL (Optional)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="flex-1 text-xs px-3 py-2 rounded-xl border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100"
                />
                <button
                  type="button"
                  id="btn-auto-avatar"
                  onClick={() => loadDemoAvatar(username || "user")}
                  className="px-2.5 py-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 text-[10px] font-semibold rounded-lg flex items-center gap-1 transition-colors shrink-0"
                  title="Generate a nice graphic avatar"
                >
                  <Sparkles className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-450" />
                  Auto
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase mb-1">
                Cover Image URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100"
              />
            </div>
          </div>

          {error && <p className="text-[11px] text-red-500 font-medium leading-tight">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            id="btn-submit-user"
            className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white py-2.5 rounded-xl transition-colors disabled:opacity-50 cursor-pointer shadow-md shadow-purple-500/10"
          >
            {loading ? "Registering..." : "Create and Switch Profile"}
          </button>
        </form>
      )}
    </div>
  );
}

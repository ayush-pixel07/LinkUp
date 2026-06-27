import React, { useState } from "react";
import { User } from "../types";
import { Send, Image, X, Sparkles, FileText } from "lucide-react";

interface CreatePostBoxProps {
  currentUser: User | null;
  onAddPost: (content: string, imageUrl?: string) => Promise<boolean>;
}

// Visual category stock options for rich mock experience
const IMAGE_PRESETS = [
  {
    name: "🏔️ Nature",
    url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800",
  },
  {
    name: "💻 Workspace",
    url: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800",
  },
  {
    name: "🎨 Abstract",
    url: "https://images.unsplash.com/photo-1541701494587-cb58502866ab?w=800",
  },
  {
    name: "☕ Coffee",
    url: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800",
  },
];

const SUGGESTED_HASHTAGS = [
  { tag: "#coding", keywords: ["code", "build", "dev", "program", "react", "vue", "html", "css", "vite", "javascript", "typescript", "stack", "software", "api", "server"] },
  { tag: "#travel", keywords: ["travel", "mount", "lake", "view", "nature", "scenic", "sky", "trip", "explore", "sunset", "sunrise", "outside", "world", "sun"] },
  { tag: "#coffee", keywords: ["coffee", "cup", "morning", "cafe", "espresso", "latte", "kitchen", "start", "brew", "mug", "breakfast"] },
  { tag: "#productivity", keywords: ["work", "focus", "learn", "organize", "system", "minimal", "schedule", "track", "habit", "goal", "today"] },
  { tag: "#art", keywords: ["art", "design", "sketch", "color", "canvas", "paint", "draw", "pastel", "illustration", "palette", "creative"] },
  { tag: "#tech", keywords: ["technology", "minimalist", "setup", "data", "cloud", "digital", "system", "pc"] }
];

export default function CreatePostBox({ currentUser, onAddPost }: CreatePostBoxProps) {
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showImageField, setShowImageField] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    if (!currentUser) {
      setError("Please select or create an active profile first.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const success = await onAddPost(content, imageUrl ? imageUrl : undefined);
      if (success) {
        setContent("");
        setImageUrl("");
        setShowImageField(false);
      } else {
        setError("Could not post. Check backend server.");
      }
    } catch (err) {
      setError("Failed to create post.");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPreset = (url: string) => {
    setImageUrl(url);
    setShowImageField(true);
  };

  if (!currentUser) {
    return (
      <div className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-150 dark:border-slate-800 p-6 text-center text-neutral-500 dark:text-neutral-400">
        <p className="text-sm font-medium">Please register or select an active user to begin posting.</p>
      </div>
    );
  }

  return (
    <div id="create-post-container" className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-100 dark:border-slate-800/80 p-5 shadow-sm space-y-4 transition-colors">
      <div className="flex gap-3.5">
        <img
          src={currentUser.avatarUrl}
          alt={currentUser.fullName}
          referrerPolicy="no-referrer"
          className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-850 object-cover border border-neutral-200/50 dark:border-slate-755/50"
        />
        <div className="flex-1">
          <textarea
            id="post-content-textarea"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={`What's on your mind, ${currentUser.fullName.split(" ")[0]}?`}
            className="w-full text-sm border-0 focus:outline-none focus:ring-0 placeholder-neutral-400 dark:placeholder-neutral-500 text-neutral-850 dark:text-neutral-100 bg-transparent resize-none py-1.5"
          />
        </div>
      </div>

      {showImageField && (
        <div className="bg-neutral-50 dark:bg-[#0F172A] border border-neutral-100 dark:border-slate-800 rounded-xl p-3 relative space-y-2">
          <button
            type="button"
            onClick={() => {
              setImageUrl("");
              setShowImageField(false);
            }}
            className="absolute top-2 right-2 p-1 rounded-full bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition-colors text-neutral-600 dark:text-neutral-400"
          >
            <X className="w-3.5 h-3.5" />
          </button>
          
          <div className="space-y-1.5 pt-1">
            <label className="block text-[10px] font-bold text-neutral-500 dark:text-neutral-400 uppercase">
              Post Image URL
            </label>
            <input
              type="url"
              placeholder="Paste an Unsplash image URL..."
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-lg border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-850 dark:text-neutral-100"
            />
          </div>

          {imageUrl && (
            <div className="relative rounded-lg overflow-hidden max-h-48 border border-neutral-200 bg-neutral-100 max-w-sm">
              <img
                src={imageUrl}
                alt="Post Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=800&text=Image+Load+Error";
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Preset helpers */}
      <div className="flex flex-wrap items-center gap-2 border-t border-neutral-50 dark:border-slate-800/50 pt-3">
        <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase">Preset Cards:</span>
        <div className="flex flex-wrap gap-1">
          {IMAGE_PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => handleSelectPreset(preset.url)}
              className={`text-[11px] font-medium px-2.5 py-1 rounded-lg border transition-all ${
                imageUrl === preset.url
                  ? "bg-[#8B5CF6] border-[#8B5CF6] text-white"
                  : "bg-neutral-50 dark:bg-[#0F172A] border-neutral-200 dark:border-slate-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Suggest Hashtags Tool */}
      <div className="bg-neutral-50/50 dark:bg-[#0F172A]/50 border border-neutral-100 dark:border-slate-800/80 rounded-xl p-3 space-y-2">
        <div className="flex items-center gap-1.5 justify-between">
          <span className="text-[10px] font-bold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Suggest Hashtags
          </span>
          <span className="text-[9px] text-neutral-400 dark:text-neutral-500">Click to add to post</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_HASHTAGS.map(({ tag, keywords }) => {
            const alreadyHas = content.toLowerCase().includes(tag);
            const matchesKeyword = keywords.some(kw => content.toLowerCase().includes(kw));
            return (
              <button
                key={tag}
                type="button"
                onClick={() => {
                  if (!alreadyHas) {
                    setContent(prev => {
                      const trimmed = prev.trim();
                      return trimmed ? `${trimmed} ${tag}` : tag;
                    });
                  }
                }}
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border transition-all flex items-center gap-1.5 ${
                  alreadyHas
                    ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/60 text-emerald-700 dark:text-emerald-400 font-semibold"
                    : matchesKeyword
                    ? "bg-amber-50 dark:bg-amber-950/20 border-amber-250 dark:border-amber-900/60 text-amber-800 dark:text-amber-350 font-bold scale-[1.02]"
                    : "bg-white dark:bg-[#1E293B] border-neutral-200 dark:border-slate-750 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-850"
                }`}
              >
                <span>{tag}</span>
                {matchesKeyword && !alreadyHas && (
                  <span className="text-[8px] bg-amber-200 text-amber-800 px-1 rounded font-sans uppercase font-extrabold tracking-wider animate-pulse">
                    Match
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-neutral-50 dark:border-slate-800/50 pt-3">
        <button
          type="button"
          onClick={() => {
            setShowImageField(true);
            if (!imageUrl) setImageUrl(IMAGE_PRESETS[1].url);
          }}
          className="flex items-center gap-1.5 text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white transition-colors py-1 px-2.5 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800"
        >
          <Image className="w-4 h-4 text-emerald-500" />
          <span>Add Photo</span>
        </button>

        <div className="flex items-center gap-2">
          {error && <span className="text-[11px] text-red-500 font-medium">{error}</span>}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading || !content.trim()}
            id="btn-submit-post"
            className="flex items-center gap-1.5 text-xs font-bold bg-[#8B5CF6] hover:bg-[#7C3AED] text-white px-4 py-2 rounded-xl disabled:opacity-40 disabled:hover:bg-[#8B5CF6] transition-all shadow-md shadow-purple-500/10 cursor-pointer"
          >
            <span>Share Post</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

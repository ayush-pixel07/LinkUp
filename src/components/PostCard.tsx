import React, { useState, useEffect } from "react";
import { Post, Comment, User } from "../types";
import { Heart, MessageSquare, Trash2, Send, Check, UserPlus, Bookmark, Sparkles, X } from "lucide-react";

interface PostCardProps {
  post: Post;
  currentUser: User | null;
  users?: User[];
  allPosts?: Post[];
  onToggleLike: (postId: string) => Promise<void>;
  onToggleBookmark?: (postId: string) => Promise<void>;
  onAddComment: (postId: string, content: string) => Promise<void>;
  onToggleFollow: (targetUserId: string) => Promise<void>;
  onDeletePost?: (postId: string) => Promise<void>;
  isFollowingAuthor: boolean;
}

export default function PostCard({
  post,
  currentUser,
  users = [],
  allPosts = [],
  onToggleLike,
  onToggleBookmark,
  onAddComment,
  onToggleFollow,
  onDeletePost,
  isFollowingAuthor,
}: PostCardProps) {
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentContent, setCommentContent] = useState("");
  const [isLiking, setIsLiking] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [isCommenting, setIsCommenting] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  // Load comments for this post if expanded
  const fetchComments = async () => {
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`);
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      console.error("Failed to load comments:", err);
    }
  };

  useEffect(() => {
    if (showComments) {
      fetchComments();
    }
  }, [showComments, post.id]);

  const handleLike = async () => {
    if (!currentUser) return;
    setIsLiking(true);
    await onToggleLike(post.id);
    setIsLiking(false);
  };

  const handleBookmark = async () => {
    if (!currentUser || !onToggleBookmark) return;
    setIsBookmarking(true);
    await onToggleBookmark(post.id);
    setIsBookmarking(false);
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentContent.trim() || !currentUser) return;

    setIsCommenting(true);
    await onAddComment(post.id, commentContent);
    setCommentContent("");
    // Reload comments
    await fetchComments();
    setIsCommenting(false);
  };

  const handleFollowClick = async () => {
    if (!currentUser) return;
    setIsFollowing(true);
    await onToggleFollow(post.userId);
    setIsFollowing(false);
  };

  const hasLiked = currentUser ? post.likes.includes(currentUser.id) : false;
  const isBookmarked = currentUser?.bookmarks?.includes(post.id) || false;
  const isPostAuthor = currentUser ? post.userId === currentUser.id : false;

  // Calculate dynamic gamified badges for the author of this post
  const authorUser = users.find(u => u.id === post.userId);
  const badges: { label: string; icon: string; title: string; color: string }[] = [];
  if (authorUser) {
    // 1. Rising Star (>= 2 followers)
    if (authorUser.followers.length >= 2) {
      badges.push({
        label: "Rising Star",
        icon: "🌟",
        title: "Rising Star: 2+ Followers earned",
        color: "bg-amber-50 dark:bg-amber-950/20 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60"
      });
    }
    // 2. Content Creator (>= 2 posts overall)
    const authorPostsCount = allPosts.filter(p => p.userId === post.userId).length;
    if (authorPostsCount >= 2) {
      badges.push({
        label: "Creator",
        icon: "📝",
        title: "Content Creator: Written 2+ Posts",
        color: "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60"
      });
    }
    // 3. Super Fan (>= 2 likes given)
    const authorLikesGivenCount = allPosts.filter(p => p.likes.includes(post.userId)).length;
    if (authorLikesGivenCount >= 2) {
      badges.push({
        label: "Super Fan",
        icon: "❤️",
        title: "Super Fan: Liked 2+ Posts overall",
        color: "bg-rose-50 dark:bg-rose-950/20 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-900/60"
      });
    }
  }

  const formatDate = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div
      id={`post-card-${post.id}`}
      className="bg-white dark:bg-[#1E293B] rounded-2xl border border-neutral-100 dark:border-slate-800/80 p-5 shadow-sm space-y-3.5 transition-all duration-300 hover:shadow-md relative text-neutral-800 dark:text-neutral-100"
    >
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src={post.authorAvatar}
            alt={post.authorName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full bg-neutral-100 dark:bg-neutral-800 object-cover border border-neutral-200/50 dark:border-slate-700/50"
          />
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="font-semibold text-sm text-neutral-800 dark:text-neutral-100 hover:underline cursor-pointer">
                {post.authorName}
              </span>
              <span className="text-[11px] text-neutral-400 dark:text-neutral-500">@{post.authorUsername}</span>
              
              {/* Render dynamic badges */}
              {badges.map((badge, idx) => (
                <span
                  key={idx}
                  title={badge.title}
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border flex items-center gap-0.5 select-none ${badge.color}`}
                >
                  <span>{badge.icon}</span>
                  <span>{badge.label}</span>
                </span>
              ))}
            </div>
            <span className="text-[10px] text-neutral-400 block">{formatDate(post.createdAt)}</span>
          </div>
        </div>

        {/* Action button: Follow/Delete */}
        <div className="flex items-center gap-2">
          {currentUser && (
            <>
              {isPostAuthor ? (
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded-full border border-neutral-200/30 dark:border-slate-700/30">
                    You
                  </span>
                  {onDeletePost && (
                    <div className="relative">
                      {showDeleteConfirm ? (
                        <div className="absolute right-0 top-0 bg-white dark:bg-[#1E293B] border border-red-200 dark:border-red-950/50 rounded-xl p-2 shadow-lg flex items-center gap-2 z-10 whitespace-nowrap animate-in fade-in slide-in-from-top-1 duration-200">
                          <span className="text-[10px] font-bold text-red-600 dark:text-red-400">Delete this post?</span>
                          <button
                            id={`btn-confirm-delete-${post.id}`}
                            onClick={async () => {
                              await onDeletePost(post.id);
                              setShowDeleteConfirm(false);
                            }}
                            className="text-[10px] font-bold bg-red-600 text-white px-2.5 py-1 rounded-lg hover:bg-red-700 transition-colors"
                          >
                            Delete
                          </button>
                          <button
                            id={`btn-cancel-delete-${post.id}`}
                            onClick={() => setShowDeleteConfirm(false)}
                            className="text-[10px] font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2.5 py-1 rounded-lg hover:bg-neutral-200 dark:hover:bg-neutral-750 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          id={`btn-delete-post-${post.id}`}
                          onClick={() => setShowDeleteConfirm(true)}
                          className="p-1.5 text-neutral-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-all"
                          title="Delete Post"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <button
                  id={`btn-follow-user-${post.userId}`}
                  onClick={handleFollowClick}
                  disabled={isFollowing}
                  className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full transition-all ${
                    isFollowingAuthor
                      ? "bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                      : "bg-[#8B5CF6] hover:bg-[#7C3AED] text-white shadow-sm"
                  }`}
                >
                  {isFollowingAuthor ? (
                    <>
                      <Check className="w-3 h-3 text-neutral-500" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3 h-3" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Main post text content */}
      <p id={`post-text-${post.id}`} className="text-sm text-neutral-750 dark:text-neutral-200 leading-relaxed font-normal whitespace-pre-wrap">
        {post.content}
      </p>

      {/* Optional image asset preview with click to Lightbox zoom */}
      {post.imageUrl && (
        <div 
          onClick={() => setShowLightbox(true)}
          className="rounded-xl overflow-hidden border border-neutral-100 dark:border-slate-800/80 bg-neutral-950/5 dark:bg-black/20 max-h-96 cursor-zoom-in relative group"
          title="Click to zoom image"
        >
          <img
            src={post.imageUrl}
            alt="Shared Visual"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover max-h-96 group-hover:scale-[1.015] transition-transform duration-500"
            onError={(e) => {
              (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1594322436404-5a0526db4d13?w=800&text=Image+Load+Error";
            }}
          />
          <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <span className="text-white text-xs bg-black/60 px-3 py-1.5 rounded-xl backdrop-blur-sm font-semibold flex items-center gap-1 border border-white/10 shadow-md">
              🔍 Click to Expand
            </span>
          </div>
        </div>
      )}

      {/* Footer Metrics Action Drawer */}
      <div className="flex items-center gap-6 border-t border-b border-neutral-50 dark:border-slate-800/50 py-2 text-neutral-500 dark:text-neutral-400 text-xs">
        <button
          id={`btn-like-${post.id}`}
          onClick={handleLike}
          disabled={!currentUser || isLiking}
          className={`flex items-center gap-1.5 font-semibold transition-all group ${
            hasLiked ? "text-rose-500" : "hover:text-[#8B5CF6] dark:hover:text-[#06B6D4]"
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform group-active:scale-125 ${
              hasLiked ? "fill-current text-rose-500" : ""
            }`}
          />
          <span>{post.likes.length} Likes</span>
        </button>

        <button
          id={`btn-comments-toggle-${post.id}`}
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 font-semibold hover:text-[#8B5CF6] dark:hover:text-[#06B6D4] transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Comments ({comments.length || comments.length === 0 ? comments.length : "?"})</span>
        </button>

        {currentUser && onToggleBookmark && (
          <button
            id={`btn-bookmark-${post.id}`}
            onClick={handleBookmark}
            disabled={isBookmarking}
            className={`flex items-center gap-1.5 font-semibold transition-all ml-auto group ${
              isBookmarked ? "text-emerald-600 dark:text-emerald-400 font-bold" : "hover:text-[#8B5CF6] dark:hover:text-[#06B6D4]"
            }`}
            title={isBookmarked ? "Saved in Bookmarks" : "Save/Bookmark Post"}
          >
            <Bookmark
              className={`w-4 h-4 transition-transform group-active:scale-125 ${
                isBookmarked ? "fill-current text-emerald-600 dark:text-emerald-400" : ""
              }`}
            />
            <span>{isBookmarked ? "Saved" : "Save"}</span>
          </button>
        )}
      </div>

      {/* Comments section */}
      {showComments && (
        <div id={`comments-drawer-${post.id}`} className="bg-neutral-50 dark:bg-[#0F172A] rounded-xl p-4.5 space-y-3 border border-neutral-100/50 dark:border-slate-800/80">
          {/* Active input field */}
          {currentUser ? (
            <form onSubmit={handleCommentSubmit} className="flex gap-2.5 items-center">
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.fullName}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full bg-neutral-100 dark:bg-neutral-800 object-cover border border-neutral-200/50 dark:border-slate-700/50"
              />
              <div className="flex-1 relative">
                <input
                  type="text"
                  required
                  placeholder="Share a thought..."
                  value={commentContent}
                  onChange={(e) => setCommentContent(e.target.value)}
                  className="w-full text-xs px-3.5 py-2 pr-10 rounded-full border border-neutral-200 dark:border-slate-700 focus:outline-none focus:ring-1 focus:ring-[#8B5CF6] bg-white dark:bg-[#1E293B] text-neutral-800 dark:text-neutral-100 placeholder-neutral-400 dark:placeholder-neutral-500"
                />
                <button
                  type="submit"
                  disabled={isCommenting || !commentContent.trim()}
                  className="absolute right-3 top-2 text-neutral-500 hover:text-[#8B5CF6] dark:hover:text-[#06B6D4] disabled:opacity-40 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          ) : (
            <p className="text-[11px] text-neutral-400 dark:text-neutral-500">Select an active profile to contribute to comment boards.</p>
          )}

          {/* Comment rows */}
          <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
            {comments.length === 0 ? (
              <p className="text-center text-[11px] text-neutral-400 dark:text-neutral-500 py-2">No comments yet. Start the conversation!</p>
            ) : (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-2.5 items-start p-2.5 bg-white dark:bg-[#1E293B] rounded-xl border border-neutral-100 dark:border-slate-800/80">
                  <img
                    src={comment.authorAvatar}
                    alt={comment.authorName}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full bg-neutral-100 dark:bg-neutral-850 object-cover border border-neutral-200/50 dark:border-slate-750/50"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-semibold text-[11px] text-neutral-800 dark:text-neutral-100">{comment.authorName}</span>
                      <span className="text-[9px] text-neutral-400 dark:text-neutral-500">{formatDate(comment.createdAt)}</span>
                    </div>
                    <p className="text-[11px] text-neutral-600 dark:text-neutral-300 leading-normal">{comment.content}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Image Lightbox Portal Backdrop */}
      {showLightbox && post.imageUrl && (
        <div 
          id={`lightbox-${post.id}`}
          onClick={() => setShowLightbox(false)}
          className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300 cursor-zoom-out"
        >
          <button 
            id={`btn-close-lightbox-${post.id}`}
            onClick={(e) => {
              e.stopPropagation();
              setShowLightbox(false);
            }}
            className="absolute top-6 right-6 text-white hover:text-neutral-300 font-bold bg-neutral-850/80 hover:bg-neutral-700/80 p-3 rounded-full transition-all border border-white/10 shadow-lg"
          >
            <X className="w-5 h-5" />
          </button>
          <img 
            src={post.imageUrl} 
            alt="Enlarged Visual" 
            className="max-w-full max-h-[90vh] rounded-xl object-contain shadow-2xl border border-white/5 animate-in zoom-in-95 duration-300" 
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}

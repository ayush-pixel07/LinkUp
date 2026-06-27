export interface User {
  id: string;
  username: string;
  fullName: string;
  bio: string;
  avatarUrl: string;
  coverUrl: string;
  followers: string[]; // List of user IDs following this user
  following: string[]; // List of user IDs this user is following
  bookmarks?: string[]; // List of post IDs saved by this user
  createdAt: string;
}

export interface Post {
  id: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  imageUrl?: string;
  likes: string[]; // List of user IDs who liked this post
  createdAt: string;
}

export interface Comment {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  recipientId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  type: "like" | "comment" | "follow" | "badge";
  postId?: string;
  badgeName?: string;
  createdAt: string;
  read: boolean;
}

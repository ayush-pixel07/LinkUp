import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

interface User {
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

interface Post {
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

interface Comment {
  id: string;
  postId: string;
  userId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

interface Notification {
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

interface DatabaseSchema {
  users: User[];
  posts: Post[];
  comments: Comment[];
  notifications?: Notification[];
}

const DB_FILE_PATH = path.join(process.cwd(), "db.json");

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substring(2, 11);

// Initial placeholder data if file doesn't exist to make the mini social platform feel alive instantly
const INITIAL_DATA: DatabaseSchema = {
  users: [
    {
      id: "user-1",
      username: "sarah_dev",
      fullName: "Sarah Connor",
      bio: "Lead System Architect & Creative Tech Dev ⚡. Designing fluid interfaces and exploring reactive design. LinkUp with me to collaborate!",
      avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      coverUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      followers: ["user-2", "user-3", "user-5", "user-6"],
      following: ["user-2", "user-5", "user-8"],
      bookmarks: ["post-4", "post-7"],
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-2",
      username: "alex_explorer",
      fullName: "Alex Mercer",
      bio: "Travel Photographer & Outdoor Storyteller 🏔️. Searching for high-contrast dawn light, alpine ridges, and wild perspectives.",
      avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      coverUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800",
      followers: ["user-1", "user-4", "user-7"],
      following: ["user-1", "user-3", "user-6"],
      bookmarks: [],
      createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-3",
      username: "elena_art",
      fullName: "Elena Rostova",
      bio: "Digital Painter & 2D Illustrator 🎨. Dreaming in neon pastel palettes and retro cozy pixels. Lover of matcha lattes and indie games.",
      avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      coverUrl: "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?w=800",
      followers: ["user-2", "user-7"],
      following: ["user-1", "user-2", "user-5"],
      bookmarks: ["post-9"],
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-4",
      username: "david_k",
      fullName: "David Kim",
      bio: "Artisan Coffee Roaster & Micro-Blogger ☕. Let's analyze where vectors meet roasted coffee profiles. Daily pour-over logs.",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      coverUrl: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800",
      followers: ["user-6"],
      following: ["user-2", "user-5"],
      bookmarks: [],
      createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-5",
      username: "zara_codes",
      fullName: "Zara Patel",
      bio: "Frontend Sorceress & UI Designer 💅. Crafting interactive WebGL shaders and CSS layouts with purple & cyan magic. Obsessed with mechanical keyboards.",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
      coverUrl: "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800",
      followers: ["user-1", "user-3", "user-4", "user-8"],
      following: ["user-1", "user-6", "user-7"],
      bookmarks: ["post-2", "post-5"],
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-6",
      username: "marcus_vibe",
      fullName: "Marcus Vance",
      bio: "Sound Designer & Modular Synth DJ 🎧. Crafting chill lo-fi frequencies and ambient electronic tracks to boost your focus sessions.",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800",
      followers: ["user-2", "user-5"],
      following: ["user-1", "user-4", "user-5"],
      bookmarks: [],
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-7",
      username: "chloe_pixels",
      fullName: "Chloe Tan",
      bio: "Spatial Concept Architect & 3D Artist 📐. Modeling minimalist concrete houses and green brutalist micro-environments.",
      avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150",
      coverUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=800",
      followers: ["user-5"],
      following: ["user-3", "user-5", "user-8"],
      bookmarks: [],
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "user-8",
      username: "rohan_lens",
      fullName: "Rohan Sen",
      bio: "Street Photographer & Skateboarding Enthusiast 🛹. Capturing neon-soaked night alleys, rain reflections, and fleeting moments.",
      avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150",
      coverUrl: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?w=800",
      followers: ["user-1", "user-7"],
      following: ["user-5", "user-7"],
      bookmarks: [],
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    }
  ],
  posts: [
    {
      id: "post-1",
      userId: "user-1",
      authorName: "Sarah Connor",
      authorUsername: "sarah_dev",
      authorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      content: "Designing the new branding guidelines for LinkUp! I'm completely in love with the combination of Electric Purple and Vivid Cyan accents on deep midnight blue grids. It feels incredibly youthful, vibrant, and alive! ⚡💜 #coding #design #tech",
      likes: ["user-2", "user-3", "user-5"],
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-2",
      userId: "user-2",
      authorName: "Alex Mercer",
      authorUsername: "alex_explorer",
      authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      content: "Woke up at 4:30 AM to catch the sunrise over the mountain ridges. Complete silence, crisp air, and then the sky just erupted into peach and golden hues. Captured this majestic view! 🏔️✨ #travel #explore #nature",
      imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800",
      likes: ["user-1", "user-3", "user-5", "user-8"],
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-3",
      userId: "user-3",
      authorName: "Elena Rostova",
      authorUsername: "elena_art",
      authorAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      content: "Spent the afternoon practicing visual sketches and experimenting with vibrant cyber-pastel overlays. This custom neon brush set feels amazing. What kind of vibe does this color spectrum give you guys? 🎨 #art #design #pastel",
      imageUrl: "https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800",
      likes: ["user-2", "user-5", "user-7"],
      createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-4",
      userId: "user-5",
      authorName: "Zara Patel",
      authorUsername: "zara_codes",
      authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
      content: "My brand new workspace setup is finally complete! 💜 Neon cyan lights paired with deep electric violet wall washes. It literally looks like a sci-fi cockpit and has boosted my creative coding output tenfold. Let's build! #tech #coding #productivity",
      imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=800",
      likes: ["user-1", "user-3", "user-6", "user-8"],
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-5",
      userId: "user-6",
      authorName: "Marcus Vance",
      authorUsername: "marcus_vibe",
      authorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      content: "Just dropped an ultra-focus modular synth session to loop in the background while you program. Perfect low-end frequencies to keep you in the zone. 🎧☕ #productivity #coding #coffee",
      imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800",
      likes: ["user-1", "user-4", "user-5"],
      createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-6",
      userId: "user-7",
      authorName: "Chloe Tan",
      authorUsername: "chloe_pixels",
      authorAvatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150",
      content: "Experimenting with geometric scale in my brutalist-inspired 3D environments today. Love the raw contrast between industrial concrete slabs and tropical green ferns. 📐🌴 #art #design #minimalist",
      imageUrl: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?w=800",
      likes: ["user-3", "user-5", "user-8"],
      createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-7",
      userId: "user-8",
      authorName: "Rohan Sen",
      authorUsername: "rohan_lens",
      authorAvatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150",
      content: "Rainy evenings in Shibuya produce the absolute best ambient lighting reflections on the street pavements. Every puddle becomes a neon canvas. 🌧️💜💙 #travel #photography #tech",
      imageUrl: "https://images.unsplash.com/photo-1540959733332-eab4deceeaf7?w=800",
      likes: ["user-1", "user-2", "user-5"],
      createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-8",
      userId: "user-4",
      authorName: "David Kim",
      authorUsername: "david_k",
      authorAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150",
      content: "Specialty espresso tasting session this morning. Tasted some amazing natural process anaerobic beans from Ethiopia with crazy notes of blueberry jam and lilac. Brewing is pure chemistry! ☕🍇 #coffee #morning",
      imageUrl: "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=800",
      likes: ["user-1", "user-6"],
      createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-9",
      userId: "user-1",
      authorName: "Sarah Connor",
      authorUsername: "sarah_dev",
      authorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      content: "Just read a fascinating research paper on micro-frontends and lazy-loaded reactive islands. The overhead is virtually non-existent when designed carefully. Let's build optimized systems! 💻 #coding #tech #productivity",
      likes: ["user-5"],
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-10",
      userId: "user-2",
      authorName: "Alex Mercer",
      authorUsername: "alex_explorer",
      authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      content: "Wandering through the quiet redwood forests. It's crazy how trees that are hundreds of years old make you feel so small, yet so connected to everything. Get outside today! 🌲🥾 #travel #nature #explore",
      imageUrl: "https://images.unsplash.com/photo-1502082553048-f009c37129b9?w=800",
      likes: ["user-1", "user-8"],
      createdAt: new Date(Date.now() - 12 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-11",
      userId: "user-5",
      authorName: "Zara Patel",
      authorUsername: "zara_codes",
      authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
      content: "Just pushed a brand new CSS animation library that works entirely on responsive keyframe variables. It lets you customize physics values in real-time. Super excited to share it! #coding #design",
      likes: ["user-1", "user-3", "user-6"],
      createdAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-12",
      userId: "user-3",
      authorName: "Elena Rostova",
      authorUsername: "elena_art",
      authorAvatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150",
      content: "Morning walk inspiration. The warm sunlight piercing through the foggy streets looked like a living cinematic canvas. Sketching this immediately! 🌅🎨 #art #sunset",
      imageUrl: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800",
      likes: ["user-2", "user-7"],
      createdAt: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-13",
      userId: "user-6",
      authorName: "Marcus Vance",
      authorUsername: "marcus_vibe",
      authorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      content: "Enjoying a quiet cup of espresso while reviewing some modular cables. Starting the weekend with positive vibrations! ☕🎹 #coffee #start #brew",
      imageUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800",
      likes: ["user-4", "user-5"],
      createdAt: new Date(Date.now() - 18 * 24 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "post-14",
      userId: "user-8",
      authorName: "Rohan Sen",
      authorUsername: "rohan_lens",
      authorAvatar: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150",
      content: "Skating along the beach pier during golden hour. The glare of the sun on the wooden planks is everything. 🛹🌅 #travel #explore #sunset",
      imageUrl: "https://images.unsplash.com/photo-1511556532299-8f662fc26c06?w=800",
      likes: ["user-1", "user-2", "user-5"],
      createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000).toISOString()
    }
  ],
  comments: [
    {
      id: "comment-1",
      postId: "post-1",
      userId: "user-2",
      authorName: "Alex Mercer",
      authorUsername: "alex_explorer",
      authorAvatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
      content: "Completely agree with this, Sarah! The contrast is extremely eye-catching.",
      createdAt: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-2",
      postId: "post-1",
      userId: "user-5",
      authorName: "Zara Patel",
      authorUsername: "zara_codes",
      authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
      content: "Electric Purple and Cyan are the absolute best color combos. Total neon cyber-grid vibes! 💻💜",
      createdAt: new Date(Date.now() - 17 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-3",
      postId: "post-4",
      userId: "user-1",
      authorName: "Sarah Connor",
      authorUsername: "sarah_dev",
      authorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      content: "Wow Zara, this workspace is absolute goals. Incredible ambient lighting!",
      createdAt: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-4",
      postId: "post-4",
      userId: "user-6",
      authorName: "Marcus Vance",
      authorUsername: "marcus_vibe",
      authorAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150",
      content: "This setup is perfect for loading some chill synthwave, Zara. Extremely creative space!",
      createdAt: new Date(Date.now() - 10 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-5",
      postId: "post-2",
      userId: "user-1",
      authorName: "Sarah Connor",
      authorUsername: "sarah_dev",
      authorAvatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150",
      content: "This is jaw-droppingly beautiful, Alex. Nature is the best artist.",
      createdAt: new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString()
    },
    {
      id: "comment-6",
      postId: "post-7",
      userId: "user-5",
      authorName: "Zara Patel",
      authorUsername: "zara_codes",
      authorAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150",
      content: "Tokyo rainy nights are the ultimate visual inspiration. Those puddle gradients are gorgeous!",
      createdAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString()
    }
  ],
  notifications: []
};

// Database read / write helpers
function getDatabase(): DatabaseSchema {
  try {
    if (!fs.existsSync(DB_FILE_PATH)) {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(INITIAL_DATA, null, 2), "utf8");
      return INITIAL_DATA;
    }
    const raw = fs.readFileSync(DB_FILE_PATH, "utf8");
    const db = JSON.parse(raw);
    
    // Safety migrations for retrofitting features to existing db.json
    if (!db.users) db.users = [];
    if (!db.posts) db.posts = [];
    if (!db.comments) db.comments = [];
    if (!db.notifications) db.notifications = [];

    db.users.forEach((user: any) => {
      if (!user.bookmarks) {
        user.bookmarks = [];
      }
    });

    return db;
  } catch (error) {
    console.error("Failed to read database file, returning memory state:", error);
    return INITIAL_DATA;
  }
}

function saveDatabase(db: DatabaseSchema) {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(db, null, 2), "utf8");
  } catch (error) {
    console.error("Failed to write to database file:", error);
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Helper to append a notification safely
  const sendNotification = (db: DatabaseSchema, recipientId: string, senderId: string, type: "like" | "comment" | "follow" | "badge", postId?: string, badgeName?: string) => {
    if (recipientId === senderId && type !== "badge") return; // No self notifications
    const sender = db.users.find(u => u.id === senderId);
    const newNotif: Notification = {
      id: `notif-${generateId()}`,
      recipientId,
      senderId: senderId || "system",
      senderName: sender ? sender.fullName : "System Notification",
      senderAvatar: sender ? sender.avatarUrl : `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(badgeName || 'system')}`,
      type,
      postId,
      badgeName,
      createdAt: new Date().toISOString(),
      read: false
    };
    if (!db.notifications) db.notifications = [];
    db.notifications.push(newNotif);
  };

  // ------------------ API Endpoints ------------------

  // Get all users
  app.get("/api/users", (req, res) => {
    const db = getDatabase();
    res.json(db.users);
  });

  // Get single user details
  app.get("/api/users/:id", (req, res) => {
    const db = getDatabase();
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    res.json(user);
  });

  // Create/Register user
  app.post("/api/users", (req, res) => {
    const { username, fullName, bio, avatarUrl, coverUrl } = req.body;
    if (!username || !fullName) {
      res.status(400).json({ error: "Username and Full Name are required" });
      return;
    }

    const db = getDatabase();
    // Check if username taken
    const trimmedUsername = username.trim().toLowerCase().replace(/\s+/g, "_");
    const exists = db.users.find(u => u.username === trimmedUsername);
    if (exists) {
      res.status(400).json({ error: `Username @${trimmedUsername} is already taken` });
      return;
    }

    const newUser: User = {
      id: `user-${generateId()}`,
      username: trimmedUsername,
      fullName: fullName.trim(),
      bio: (bio || "Hey there, I am on SocialConnect!").trim(),
      avatarUrl: avatarUrl || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(trimmedUsername)}`,
      coverUrl: coverUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800",
      followers: [],
      following: [],
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    saveDatabase(db);
    res.status(201).json(newUser);
  });

  // Edit/Update user profile
  app.put("/api/users/:id", (req, res) => {
    const { fullName, bio, avatarUrl, coverUrl } = req.body;
    const db = getDatabase();
    const userIndex = db.users.findIndex(u => u.id === req.params.id);

    if (userIndex === -1) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const updatedUser = {
      ...db.users[userIndex],
      fullName: fullName !== undefined ? fullName.trim() : db.users[userIndex].fullName,
      bio: bio !== undefined ? bio.trim() : db.users[userIndex].bio,
      avatarUrl: avatarUrl !== undefined ? avatarUrl : db.users[userIndex].avatarUrl,
      coverUrl: coverUrl !== undefined ? coverUrl : db.users[userIndex].coverUrl
    };

    db.users[userIndex] = updatedUser;

    // Update author data inside posts too if author avatar/name changes
    db.posts = db.posts.map(p => {
      if (p.userId === req.params.id) {
        return {
          ...p,
          authorName: updatedUser.fullName,
          authorAvatar: updatedUser.avatarUrl
        };
      }
      return p;
    });

    // Update author data inside comments too
    db.comments = db.comments.map(c => {
      if (c.userId === req.params.id) {
        return {
          ...c,
          authorName: updatedUser.fullName,
          authorAvatar: updatedUser.avatarUrl
        };
      }
      return c;
    });

    saveDatabase(db);
    res.json(updatedUser);
  });

  // Toggle follow user
  // req.body.currentUserId is the user triggering the action
  app.post("/api/users/:id/follow", (req, res) => {
    const targetUserId = req.params.id;
    const { currentUserId } = req.body;

    if (!currentUserId) {
      res.status(400).json({ error: "Current user ID is required" });
      return;
    }
    if (targetUserId === currentUserId) {
      res.status(400).json({ error: "You cannot follow yourself" });
      return;
    }

    const db = getDatabase();
    const currentUser = db.users.find(u => u.id === currentUserId);
    const targetUser = db.users.find(u => u.id === targetUserId);

    if (!currentUser || !targetUser) {
      res.status(404).json({ error: "One or both users do not exist" });
      return;
    }

    const followingIndex = currentUser.following.indexOf(targetUserId);
    const followersIndex = targetUser.followers.indexOf(currentUserId);
    let isFollowing = false;

    if (followingIndex > -1) {
      // Unfollow
      currentUser.following.splice(followingIndex, 1);
      if (followersIndex > -1) {
        targetUser.followers.splice(followersIndex, 1);
      }
      isFollowing = false;
    } else {
      // Follow
      currentUser.following.push(targetUserId);
      targetUser.followers.push(currentUserId);
      isFollowing = true;

      // Trigger follow notification!
      sendNotification(db, targetUserId, currentUserId, "follow");

      // Gamification check: Award "Rising Star" badge if recipient hits 2 followers!
      if (targetUser.followers.length === 2) {
        sendNotification(db, targetUserId, "system", "badge", undefined, "Rising Star 🌟");
      }
    }

    saveDatabase(db);
    res.json({
      currentUserFollowing: currentUser.following,
      targetUserFollowers: targetUser.followers,
      isFollowing
    });
  });

  // Get posts (with optional filtering: ?userId=xxx or ?followingOfUserId=xxx)
  app.get("/api/posts", (req, res) => {
    const { userId, followingOfUserId } = req.query;
    const db = getDatabase();
    let filteredPosts = [...db.posts];

    if (userId) {
      filteredPosts = filteredPosts.filter(p => p.userId === userId);
    } else if (followingOfUserId) {
      const user = db.users.find(u => u.id === followingOfUserId);
      if (user) {
        // Feed contains posts from following users + user's own posts for complete homepage visual
        const visibleAuthors = new Set([...user.following, user.id]);
        filteredPosts = filteredPosts.filter(p => visibleAuthors.has(p.userId));
      }
    }

    // Sort by latest first
    filteredPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(filteredPosts);
  });

  // Create a new post
  app.post("/api/posts", (req, res) => {
    const { userId, content, imageUrl } = req.body;
    if (!userId || !content) {
      res.status(400).json({ error: "User ID and content are required" });
      return;
    }

    const db = getDatabase();
    const user = db.users.find(u => u.id === userId);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const newPost: Post = {
      id: `post-${generateId()}`,
      userId: user.id,
      authorName: user.fullName,
      authorUsername: user.username,
      authorAvatar: user.avatarUrl,
      content: content.trim(),
      imageUrl: imageUrl ? imageUrl.trim() : undefined,
      likes: [],
      createdAt: new Date().toISOString()
    };

    db.posts.push(newPost);

    // Gamification check: Award "Content Creator" badge if this is the user's second post!
    const userPostsCount = db.posts.filter(p => p.userId === user.id).length;
    if (userPostsCount === 2) {
      sendNotification(db, user.id, "system", "badge", undefined, "Content Creator 📝");
    }

    saveDatabase(db);
    res.status(201).json(newPost);
  });

  // Toggle post like
  app.post("/api/posts/:id/like", (req, res) => {
    const postId = req.params.id;
    const { userId } = req.body;

    if (!userId) {
      res.status(400).json({ error: "User ID is required" });
      return;
    }

    const db = getDatabase();
    const post = db.posts.find(p => p.id === postId);
    if (!post) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const likeIndex = post.likes.indexOf(userId);
    let isLiked = false;

    if (likeIndex > -1) {
      // Unlike
      post.likes.splice(likeIndex, 1);
      isLiked = false;
    } else {
      // Like
      post.likes.push(userId);
      isLiked = true;

      // Send notification to the post author (if not liked by self)
      if (post.userId !== userId) {
        sendNotification(db, post.userId, userId, "like", postId);
      }

      // Gamification check: Award "Super Fan" badge if this user has liked at least 2 posts!
      const userLikesCount = db.posts.filter(p => p.likes.includes(userId)).length;
      if (userLikesCount === 2) {
        sendNotification(db, userId, "system", "badge", undefined, "Super Fan ❤️");
      }
    }

    saveDatabase(db);
    res.json({
      likes: post.likes,
      isLiked
    });
  });

  // Get comments for a post
  app.get("/api/posts/:id/comments", (req, res) => {
    const postId = req.params.id;
    const db = getDatabase();
    
    // Check if post exists
    const postExists = db.posts.some(p => p.id === postId);
    if (!postExists) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const postComments = db.comments.filter(c => c.postId === postId);
    // Sort oldest first for a standard commentary feed
    postComments.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    res.json(postComments);
  });

  // Add comment to post
  app.post("/api/posts/:id/comments", (req, res) => {
    const postId = req.params.id;
    const { userId, content } = req.body;

    if (!userId || !content) {
      res.status(400).json({ error: "User ID and content are required" });
      return;
    }

    const db = getDatabase();
    const user = db.users.find(u => u.id === userId);
    const postExists = db.posts.some(p => p.id === postId);

    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    if (!postExists) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const newComment: Comment = {
      id: `comment-${generateId()}`,
      postId,
      userId: user.id,
      authorName: user.fullName,
      authorUsername: user.username,
      authorAvatar: user.avatarUrl,
      content: content.trim(),
      createdAt: new Date().toISOString()
    };

    db.comments.push(newComment);

    // Send notification to the post author (if not commenting on own post)
    const post = db.posts.find(p => p.id === postId);
    if (post && post.userId !== user.id) {
      sendNotification(db, post.userId, user.id, "comment", postId);
    }

    saveDatabase(db);
    res.status(201).json(newComment);
  });

  // Delete post
  app.delete("/api/posts/:id", (req, res) => {
    const postId = req.params.id;
    const { currentUserId } = req.body;

    const db = getDatabase();
    const postIndex = db.posts.findIndex(p => p.id === postId);

    if (postIndex === -1) {
      res.status(404).json({ error: "Post not found" });
      return;
    }

    const post = db.posts[postIndex];

    // Ensure the user deleting is the author
    if (post.userId !== currentUserId) {
      res.status(403).json({ error: "Unauthorized: only the author can delete this post" });
      return;
    }

    // Delete post comments
    db.comments = db.comments.filter(c => c.postId !== postId);
    // Delete the post
    db.posts.splice(postIndex, 1);

    saveDatabase(db);
    res.json({ success: true, message: "Post and its comments deleted successfully" });
  });

  // Get bookmarks for a user
  app.get("/api/users/:id/bookmarks", (req, res) => {
    const db = getDatabase();
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }
    const userBookmarks = user.bookmarks || [];
    const bookmarkedPosts = db.posts.filter(p => userBookmarks.includes(p.id));
    // Sort latest first
    bookmarkedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(bookmarkedPosts);
  });

  // Toggle bookmark post
  app.post("/api/users/:id/bookmark", (req, res) => {
    const { postId } = req.body;
    if (!postId) {
      res.status(400).json({ error: "Post ID is required" });
      return;
    }

    const db = getDatabase();
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!user.bookmarks) {
      user.bookmarks = [];
    }

    const bookmarkIndex = user.bookmarks.indexOf(postId);
    let isBookmarked = false;

    if (bookmarkIndex > -1) {
      // Remove
      user.bookmarks.splice(bookmarkIndex, 1);
      isBookmarked = false;
    } else {
      // Add
      user.bookmarks.push(postId);
      isBookmarked = true;
    }

    saveDatabase(db);
    res.json({ bookmarks: user.bookmarks, isBookmarked });
  });

  // Get notifications for a user
  app.get("/api/users/:id/notifications", (req, res) => {
    const db = getDatabase();
    const notifications = (db.notifications || []).filter(n => n.recipientId === req.params.id);
    // Sort latest first
    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json(notifications);
  });

  // Mark notifications as read for a user
  app.post("/api/users/:id/notifications/read", (req, res) => {
    const db = getDatabase();
    if (db.notifications) {
      db.notifications = db.notifications.map(n => {
        if (n.recipientId === req.params.id) {
          return { ...n, read: true };
        }
        return n;
      });
    }
    saveDatabase(db);
    res.json({ success: true });
  });

  // Vite development mode middleware or Production static files serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express custom server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});

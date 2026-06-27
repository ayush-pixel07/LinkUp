# LinkUp - Energetic Social Connect Platform (V2.0)

A beautifully crafted, modern, full-stack micro social media platform built with React 19, TypeScript, Tailwind CSS v4, Express, and Node.js. 

This application features dynamic live feeds, custom identity switches, follow/unfollow capabilities, live notification logs, bookmarking archives, comments, and gamified automatic milestone badges!

---

## 🚀 Key Features

* **Energetic UI (Violet & Cyan Theme)**: Designed with premium gradients, deep slate canvas contrast, responsive animations, and responsive layout densities.
* **Dynamic Content Feeds**: Toggle between "All Voices" (Global), "Following", "Explore (Advanced search by topic tags/full-text)", and "Bookmarks (Private archive)".
* **Full-Stack Express Backend**: Fully unified local state management that persists users, posts, likes, comments, bookmarks, and notifications directly into a local lightweight file database.
* **Automatic Gamification Badges**: Earn milestones like *Rising Star 🌟*, *Content Creator 📝*, and *Super Fan ❤️* based on active network interactions.
* **Dynamic Identity Switching**: Instantly switch profiles or register new customized identities to simulate a real multi-user network environment.

---

## 🛠️ Technology Stack

* **Frontend**: React 19, Vite 6, Motion (Animations), Tailwind CSS v4, Lucide Icons.
* **Backend**: Node.js, Express, `tsx` (TypeScript Executor), `esbuild` (Production bundler).
* **Database**: JSON-based persistent file database (`db.json`) with auto-initialization and automatic schema retrofitting.

---

## 💻 Local Setup Instructions

Follow these simple steps to run this application on your local machine using **VS Code**:

### 1. Prerequisites

Make sure you have **Node.js** installed on your system.
* **Node.js Version**: v18.0.0 or higher (v20+ recommended).
* **NPM**: standard package manager bundled with Node.js.

You can verify your installation by running in your terminal:
```bash
node -v
npm -v
```

### 2. Open the Project in VS Code

1. Download the project ZIP or export it to your computer.
2. Unzip the archive.
3. Open **VS Code**.
4. Go to `File > Open Folder...` and select this project directory.

### 3. Install Dependencies

Open a new terminal inside VS Code (`Ctrl + ~` or `Cmd + ~`) and install all required dependencies:

```bash
npm install
```

### 4. Start the Application (Development Mode)

Start the unified full-stack server with automatic hot-reloading:

```bash
npm run dev
```

* The Express server will spin up and compile/serve both the API endpoints and the React frontend on **port 3000**.
* Open your browser and navigate to: **[http://localhost:3000](http://localhost:3000)**

---

## 📂 Project Structure

```
├── .env.example          # Template for environment variables (if any)
├── .gitignore            # Files ignored by Git (node_modules, dist, db.json, logs)
├── db.json               # Auto-generated JSON database (local persistence)
├── index.html            # Main SPA entry page
├── package.json          # Dependency and script manager
├── server.ts             # Unified Express API server & static fallback handler
├── tsconfig.json         # TypeScript configuration
├── vite.config.ts        # Vite build tool and dev middleware settings
└── src/
    ├── main.tsx          # React application bootstrapping
    ├── App.tsx           # Primary Layout, Feed State, and Identity views
    ├── index.css         # Global Tailwind CSS imports & custom font theme
    └── components/       # Extracted modular React components
        ├── CreatePostBox.tsx  # Dynamic interactive post publisher UI
        ├── PostCard.tsx       # Content rendering, Likes, Bookmarks, and Comments
        └── UserSwitcher.tsx   # Custom user identity registration & swap control
```

---

## 📜 Available Scripts

Run these scripts from your VS Code terminal:

| Script | Command | Purpose |
| :--- | :--- | :--- |
| **Development** | `npm run dev` | Runs the full-stack server using `tsx`. Hot-reload is enabled for both frontend and backend. |
| **Build** | `npm run build` | Compiles frontend assets (Vite) and bundles the backend server (esbuild) into production-ready files inside `dist/`. |
| **Production** | `npm start` | Runs the compiled production-ready server from the `dist/` bundle. |
| **Lint Check** | `npm run lint` | Runs TypeScript type checker to ensure zero code-level bugs. |
| **Clean** | `npm run clean` | Removes development build folders and generated files. |

---

## 💾 Local Persistence details

* The system stores all interactions in a local `db.json` file created at the root of the project.
* If `db.json` is deleted or doesn't exist, **the server will automatically generate a new one** pre-filled with 8 diverse mockup profiles, posts, comments, and relationships to keep the app feeling instantly alive.
* You can reset the database at any time by deleting the `db.json` file and restarting the dev server!

Enjoy using **LinkUp**! If you have any questions or feedback, feel free to collaborate. 🚀

# ChatApp

A real-time, one-to-one chat application with an iMessage-inspired interface, supporting text, image and video messages.

**Live demo:** https://chatapp-2cla.onrender.com

![ChatApp screenshot](frontend/public/screenshot-for-readme.png)

## Features

- Sign up and sign in with Clerk
- Real-time private messaging with Socket.IO
- Image and video sharing (up to 25 MB), stored and optimized by ImageKit
- Online status indicators
- Separate **Chats** (recent conversations) and **Users** tabs, with search by name
- Light/dark mode, accent color presets and chat wallpapers
- Keyboard typing sounds
- Responsive layout for mobile and desktop

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite, React Router, Zustand, Axios |
| UI | Tailwind CSS 4, HeroUI, Lucide icons, React Hot Toast |
| Backend | Node.js, Express 5, Multer |
| Real-time | Socket.IO |
| Database | MongoDB with Mongoose |
| Services | Clerk (authentication), ImageKit (media) |
| Deployment | Docker, Render |

## How It Works

1. **Authentication:** Clerk handles sign-in. A Clerk webhook copies created, updated and deleted users into MongoDB.
2. **API:** Express checks the Clerk session on protected routes and finds the matching user in the database.
3. **Messaging:** A sent message is saved to MongoDB. If the receiver is online, it is also pushed to them over Socket.IO.
4. **Media:** Multer holds the upload in memory, the server sends it to ImageKit, and the returned URL is saved with the message.
5. **Production:** Express serves both the API and the built React app. A cron job calls `/health` every 14 minutes to keep the Render instance awake.

## Database Schema

MongoDB collections are defined with Mongoose. Both models also get `createdAt` and `updatedAt`.

### User

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `clerkId` | String | Required, unique |
| `email` | String | Required, unique |
| `fullName` | String | Required |
| `profilePic` | String | Defaults to empty |

### Message

| Field | Type | Notes |
|---|---|---|
| `_id` | ObjectId | |
| `senderId` | ObjectId (User) | Required |
| `receiverId` | ObjectId (User) | Required |
| `text` | String | Optional |
| `image` | String | ImageKit URL |
| `video` | String | ImageKit URL |

## User Flows

### Sign in
1. A signed-out visitor is redirected to `/auth`.
2. **Continue** opens the Clerk sign-in window.
3. The app calls `GET /api/auth/check`, connects the socket and shows the chat page.

### Start or open a chat
1. Pick someone from the **Chats** or **Users** tab, or search by name.
2. The message history loads and the app listens for new messages from that person.
3. On smaller screens, the back button returns to the list.

### Send a message
1. Type and press **Enter** (**Shift+Enter** adds a new line), or pick an image or video.
2. The message is saved and appears in your chat.
3. If the other person is online and has your chat open, it appears for them instantly.

### Personalize
The chat header has controls for wallpaper, accent color, light/dark mode and sound. These choices are saved in the browser. The wallpaper and accent pickers are hidden on very narrow screens.

## Frontend Components

| Component | Purpose |
|---|---|
| `AuthPage` | Sign-in screen |
| `ChatPage` | Main layout; loads users, chats and messages |
| `ChatSidebar` | Tabs, search and account menu |
| `ConversationRow` | One person in the list |
| `ChatHeader` | Name, online status and settings |
| `MessageList` | Scrollable message history |
| `MessageBubble`, `MessageVideo` | Text, image and video display |
| `ChatComposer` | Message input and media upload |

State is held in two Zustand stores: `useAuthStore` (user, socket, online users) and `useChatStore` (conversations, messages, composer, sound).

## Architecture

```
Browser (React + Vite)
   |-- Clerk ................ sign in, session
   |-- REST /api ----------.
   |-- Socket.IO ----------|
                           v
                 Express + Socket.IO server
                   |-- MongoDB ..... users, messages
                   |-- ImageKit .... images, videos
                   ^
                 Clerk webhook ..... user sync
```

## Data Flow: Sending a Message

```
ChatComposer
  -> POST /api/messages/send/:id   (text, or a "media" file)
  -> protectRoute                  (check session, find user)
  -> Multer, then ImageKit         (media only)
  -> Message saved in MongoDB
       |-> 201 response            -> sender's chat updates
       '-> "newMessage" event      -> receiver's chat updates, if online
```

## Project Structure

```
ChatApp/
├── backend/src/
│   ├── controllers/   # Request handlers
│   ├── lib/           # Database, Socket.IO, ImageKit, cron
│   ├── middleware/    # Auth and file upload
│   ├── models/        # User and Message schemas
│   ├── routes/        # API routes
│   ├── webhooks/      # Clerk user sync
│   └── index.js       # Server entry point
├── frontend/src/
│   ├── components/    # Auth and chat UI
│   ├── context/       # Theme and wallpaper state
│   ├── hooks/         # Custom React hooks
│   ├── pages/         # Auth and chat pages
│   └── store/         # Zustand stores
└── Dockerfile
```

## Getting Started

### Prerequisites

- Node.js 22
- MongoDB (local or Atlas)
- Clerk and ImageKit accounts

### 1. Install

```bash
git clone https://github.com/MandarMuthal/ChatApp.git
cd ChatApp
cd backend && npm install
cd ../frontend && npm install --legacy-peer-deps
```

### 2. Configure

`backend/.env`

```env
PORT=3000
NODE_ENV=development
MONGO_URI=your_mongodb_uri
FRONTEND_URL=http://localhost:5173
CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key
CLERK_WEBHOOK_SIGNING_SECRET=your_webhook_signing_secret
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
```

`frontend/.env`

```env
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

### 3. Set up the Clerk webhook

In the Clerk dashboard, add an endpoint at `https://<your-domain>/api/webhooks/clerk` and subscribe to `user.created`, `user.updated` and `user.deleted`. For local development, expose port 3000 with a tunnel such as ngrok.

Users who signed up before the webhook was set up are not in the database until their profile is updated.

### 4. Run

```bash
cd backend && npm run dev     # http://localhost:3000
cd frontend && npm run dev    # http://localhost:5173
```

Run each command in its own terminal.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/auth/check` | Current user |
| GET | `/api/messages/users` | All other users |
| GET | `/api/messages/conversations` | Recent chat partners |
| GET | `/api/messages/:id` | Messages with a user |
| POST | `/api/messages/send/:id` | Send `text` or a `media` file |
| POST | `/api/webhooks/clerk` | Clerk user sync |

The auth and message routes require a signed-in user.

### Socket events

| Event | Purpose |
|---|---|
| `getOnlineUsers` | Sends the list of online user IDs |
| `newMessage` | Delivers a message to the receiver |

## Deployment

```bash
docker build --build-arg VITE_CLERK_PUBLISHABLE_KEY=your_key -t chatapp .
docker run -p 3001:3001 --env-file backend/.env -e NODE_ENV=production -e PORT=3001 -e FRONTEND_URL=https://your-domain chatapp
```

On Render, create a Web Service using the Docker runtime and add the backend variables plus `VITE_CLERK_PUBLISHABLE_KEY`.

## Author

[Mandar Muthal](https://github.com/MandarMuthal)

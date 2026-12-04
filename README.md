# Lost and Found Portal 🔎

A full-stack web application for college campuses and communities where users can report lost and found items, browse reports, search and filter, upload images, and mark reports as resolved.

## Tech Stack

- **Frontend:** React 18 + Vite
- **Backend:** Node.js + Express
- **Database:** MongoDB + Mongoose
- **Authentication:** JWT (JSON Web Tokens)
- **File Uploads:** Multer

## Project Structure

```
lost-and-found-portal/
├── server/          # Backend API (Express + MongoDB)
├── client/          # Frontend UI (React + Vite)
└── README.md
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or later)
- [MongoDB](https://www.mongodb.com/) (local) or a [MongoDB Atlas](https://www.mongodb.com/atlas) account

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd lost-and-found-portal
```

### 2. Set Up the Backend

```bash
cd server
npm install
```

Create a `.env` file in the `server/` folder:

```
MONGO_URI=mongodb://localhost:27017/lostAndFound
JWT_SECRET=your_random_secret_here
PORT=5000
```

Start the backend:

```bash
npm run dev
```

### 3. Set Up the Frontend

```bash
cd client
npm install
npm run dev
```

### 4. Open the App

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api/health

## Features

- User registration and login with JWT authentication
- Report lost or found items with image upload
- Browse, search, and filter all reports
- View detailed item pages
- Mark your own reports as resolved
- Personal dashboard to manage your reports

## License

MIT


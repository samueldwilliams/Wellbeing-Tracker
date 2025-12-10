# Wellbeing Tracker

A web application for logging, tracking, and analyzing wellness-related data including mood and perceived energy levels. Built with Svelte frontend, Node.js/Express backend, and SQLite database.

## Features

- **Data Input**: Log mood data (multiple selections) and energy levels for morning, midday, and evening
- **Mood Snapshot**: Visual circle graphs showing historical mood and energy data
- **Analysis Page**: Filtered views with average calculations for different time ranges
- **Settings Page**: Placeholder for future configuration options

## Tech Stack

- **Frontend**: Svelte 4, Vite
- **Backend**: Node.js, Express
- **Database**: SQLite

## Setup Instructions

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

**Note:** If Node.js is not in your system PATH (managed by nvm-windows), see [NODE_SETUP.md](NODE_SETUP.md) for helper scripts that make it easy to run the project.

### Backend Setup

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```
   Or use the helper script (if Node.js is not in PATH):
   ```powershell
   .\start-backend.ps1
   ```

For development with auto-reload:
```bash
npm run dev
```
   Or use the helper script:
   ```powershell
   .\start-backend-dev.ps1
   ```

The backend server will run on `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```
   Or use the helper script (if Node.js is not in PATH):
   ```powershell
   .\start-frontend.ps1
   ```

The frontend will run on `http://localhost:5174` and proxy API requests to the backend.

### Building for Production

To build the frontend for production:
```bash
cd frontend
npm run build
```

The built files will be in `frontend/dist/`

## Project Structure

```
WellbeingTracker/
├── backend/
│   ├── package.json
│   ├── server.js          # Express server
│   ├── database.js        # SQLite database setup
│   └── routes/
│       └── entries.js     # API routes for entries
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   └── src/
│       ├── main.js
│       ├── App.svelte
│       ├── lib/
│       │   ├── api.js     # API client functions
│       │   └── utils.js   # Utility functions
│       └── components/
│           ├── DataInput.svelte
│           ├── Snapshot.svelte
│           ├── Analysis.svelte
│           └── Settings.svelte
└── README.md
```

## API Endpoints

- `GET /api/entries` - Get all entries
- `GET /api/entries/filtered?range=<range>` - Get filtered entries (range: all, 30, 90, 365)
- `POST /api/entries` - Create a new entry
- `DELETE /api/entries/:id` - Delete a specific entry
- `DELETE /api/entries/last/entry` - Delete the last entry
- `DELETE /api/entries/all/clear` - Clear all entries
- `GET /api/health` - Health check endpoint

## Database Schema

The `entries` table stores:
- `id` - Primary key
- `date` - Date in YYYY-MM-DD format
- `time` - Time of day (morning, midday, evening)
- `moods` - JSON array of selected moods
- `values` - JSON array of mood values
- `averageValue` - Calculated average mood value
- `energyLevel` - Energy level (0-10)
- `timestamp` - ISO timestamp
- `displayDate` - Formatted date string

## Usage

1. Start both backend and frontend servers
2. Open `http://localhost:5174` in your browser
3. Navigate to "Data Input" to log your mood and energy
4. View "Mood Snapshot" to see visual representations
5. Use "Analysis" to view filtered data and averages

## Notes

- The application is designed for single-user, local server use
- No offline functionality is implemented
- Bar charts from the reference MoodTracker project are intentionally excluded
- Settings page is a placeholder for future features


# Node.js Setup Guide

This project uses Node.js managed by nvm-windows. Since Node.js may not be in your system PATH, we've created helper scripts to make it easy to run the project.

## Quick Start

### Option 1: Use the Startup Scripts (Recommended)

**Start Backend:**
```powershell
cd backend
.\start-backend.ps1
```

**Start Backend (Development mode with auto-reload):**
```powershell
cd backend
.\start-backend-dev.ps1
```

**Start Frontend:**
```powershell
cd frontend
.\start-frontend.ps1
```

### Option 2: Setup Environment First

If you want to use `npm` commands directly in your terminal:

1. Run the setup script:
   ```powershell
   . .\setup-node-env.ps1
   ```

2. Now you can use npm commands normally:
   ```powershell
   cd backend
   npm start
   # or
   npm run dev
   ```

   ```powershell
   cd frontend
   npm run dev
   ```

## Available Node.js Versions

The scripts are configured to use **Node.js v24.11.1** by default.

If you need to use a different version, edit the `$nodeVersion` variable in the script files:
- `setup-node-env.ps1`
- `backend/start-backend.ps1`
- `backend/start-backend-dev.ps1`
- `frontend/start-frontend.ps1`

Available versions on your system:
- v20.11.0
- v24.11.1 (default)

## How It Works

These scripts:
1. Add the Node.js path to your current PowerShell session's PATH
2. Verify Node.js is available
3. Run the npm commands

**Important:** The PATH changes only affect the current terminal session. This means:
- ✅ Your other projects won't be affected
- ✅ You need to run the setup script in each new terminal session
- ✅ Or use the startup scripts which handle this automatically

## Troubleshooting

If you get an error that Node.js is not found:
1. Check that the version exists in `%LOCALAPPDATA%\nvm\`
2. Update the `$nodeVersion` variable in the script to match an available version
3. Make sure nvm-windows is installed correctly


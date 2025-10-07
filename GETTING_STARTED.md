# Getting Started with Flow Template

Complete guide to run your dual-layer flow builder.

## 📋 Prerequisites

Ensure you have the following installed:
- **Node.js** 16+ ([Download](https://nodejs.org/))
- **MongoDB** ([Download](https://www.mongodb.com/try/download/community))
- **npm** or **yarn**

## 🚀 Quick Start (3 Steps)

### Step 1: Install Dependencies

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### Step 2: Start MongoDB

```bash
# Start MongoDB on default port 27017
mongod --port 27017

# Or if using Homebrew on Mac:
brew services start mongodb-community
```

### Step 3: Start the Application

Open **3 terminals**:

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
✅ Backend running on http://localhost:3004

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```
✅ Frontend running on http://localhost:3005

**Terminal 3 - MongoDB:**
```bash
# MongoDB should be running on port 27017
```

## 🎯 Using the Application

### Layer 1: Designer (Create Workflows)

1. Open http://localhost:3005
2. Click **"Designer"** tab
3. Drag nodes from left palette to canvas
4. Connect nodes by dragging from output (right) to input (left)
5. Double-click nodes to configure settings
6. Click **"Save"** to save your workflow

**Available Nodes:**
- 📥 **Input Node**: Data input/file upload
- ⚙️ **Process Node**: Transform/filter data
- 🤖 **LLM Node**: AI processing
- 🔀 **Aggregator Node**: Combine multiple data sources
- 📤 **Output Node**: Save/export results

### Layer 2: Executor (Run Workflows)

1. Switch to **"Executor"** tab
2. Select a workflow from the grid
3. Click **"▶️ Run Workflow"**
4. Watch real-time execution status
5. View logs in the sidebar

**Status Indicators:**
- 🟢 **SUCCESS**: Node completed successfully
- 🟡 **RUNNING**: Node is currently executing
- 🔴 **ERROR**: Node failed with error
- ⚪ **IDLE**: Node waiting to execute

## 📁 Project Structure

```
flow-template/
├── frontend/               # React + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── designer/  # Layer 1 UI
│   │   │   ├── executor/  # Layer 2 UI
│   │   │   ├── shared/    # Shared components
│   │   │   └── nodes/     # Node components
│   │   ├── contexts/      # State management
│   │   ├── services/      # API calls
│   │   ├── types/         # TypeScript types
│   │   └── styles/        # CSS files
│   └── PORT: 3005
│
└── backend/                # Express + MongoDB
    ├── src/
    │   ├── routes/        # API endpoints
    │   ├── services/      # Business logic
    │   ├── models/        # (Future)
    │   └── config/        # Database config
    └── PORT: 3004
```

## 🔧 Configuration

### Ports
- **Frontend**: 3005 (configurable in `frontend/package.json`)
- **Backend**: 3004 (configurable in `backend/.env`)
- **MongoDB**: 27017 (standard MongoDB port)

### Environment Variables

Create `backend/.env`:
```bash
PORT=3004
MONGODB_URI=mongodb://localhost:27017
DB_NAME=flow_builder_v1
NODE_ENV=development
```

## 💡 Example Workflow

Let's create a simple data processing workflow:

1. **Designer Tab:**
   - Drag **Input Node** → Configure input type as "manual"
   - Drag **Process Node** → Configure processing type as "transform"
   - Drag **LLM Node** → Set model to "gpt-4", add a prompt
   - Drag **Output Node** → Configure output type as "json"
   - Connect: Input → Process → LLM → Output
   - Click **Save**, name it "My First Workflow"

2. **Executor Tab:**
   - Select "My First Workflow"
   - Click **▶️ Run Workflow**
   - Watch nodes turn yellow (running) → green (success)
   - Check logs for execution details

## 🐛 Troubleshooting

### MongoDB Connection Error
```
❌ MongoDB connection failed
```
**Solution**: Ensure MongoDB is running on port 27017
```bash
mongod --port 27017
```

### Frontend Won't Start
```
Port 3005 is already in use
```
**Solution**: Kill the process or change port in `frontend/package.json`
```bash
lsof -ti:3005 | xargs kill -9
```

### Backend API Errors
```
Cannot connect to backend
```
**Solution**: Verify backend is running on port 3004
```bash
curl http://localhost:3004/health
```

## 📚 API Documentation

### Workflow Endpoints

- **GET** `/api/workflows` - Get all workflows
- **GET** `/api/workflows/:id` - Get single workflow
- **POST** `/api/workflows` - Create workflow
- **PUT** `/api/workflows/:id` - Update workflow
- **DELETE** `/api/workflows/:id` - Delete workflow

### Execution Endpoints

- **POST** `/api/execute/:workflowId` - Start execution
- **GET** `/api/execute/:executionId/status` - Get status
- **GET** `/api/execute/history/:workflowId` - Get history

## 🎨 Customization

### Adding New Node Types

1. **Define node in** `frontend/src/types/nodeRegistry.ts`
2. **Add execution handler in** `backend/src/services/nodeRegistry.js`
3. **Update node types** if custom rendering needed

### Changing Colors/Styles

- Node colors: `frontend/src/types/nodeRegistry.ts`
- Global styles: `frontend/src/styles/App.css`
- Component styles: Individual `.css` files

## 📖 Learn More

- **React Flow**: https://reactflow.dev/
- **MongoDB**: https://docs.mongodb.com/
- **Express**: https://expressjs.com/

## 🤝 Support

For issues or questions:
1. Check troubleshooting section above
2. Review console logs in browser (F12)
3. Check backend terminal for errors

## 📝 License

ISC License - Free to use and modify

# Flow Template: Dual-Layer Flow Builder

A modern, clean workflow builder with separate design and execution layers.

## 🏗️ Architecture

### Two-Layer System
- **Layer 1 (Designer)**: Visual workflow design with drag-drop nodes
- **Layer 2 (Executor)**: Runtime execution engine with real-time feedback

## 🚀 Quick Start

### Prerequisites
- Node.js 16+
- MongoDB running on localhost:27017

### Installation

```bash
# Install frontend dependencies
cd frontend
npm install

# Install backend dependencies
cd ../backend
npm install
```

### Running the Application

```bash
# Terminal 1: Start MongoDB (if not running)
mongod --port 27017

# Terminal 2: Start Backend (Port 3004)
cd backend
npm run dev

# Terminal 3: Start Frontend (Port 3005)
cd frontend
npm start
```

### Access
- Frontend: http://localhost:3005
- Backend API: http://localhost:3004

## 📁 Project Structure

```
flow-template/
├── frontend/                 # React + TypeScript + React Flow
│   ├── src/
│   │   ├── components/
│   │   │   ├── designer/    # Layer 1: Design components
│   │   │   ├── executor/    # Layer 2: Execution components
│   │   │   ├── shared/      # Shared components
│   │   │   └── nodes/       # Node type components
│   │   ├── contexts/        # React contexts
│   │   ├── services/        # API services
│   │   ├── types/           # TypeScript types
│   │   └── styles/          # CSS styles
│   └── package.json (PORT: 3005)
│
└── backend/                  # Express + MongoDB
    ├── src/
    │   ├── routes/          # API routes
    │   ├── services/        # Business logic
    │   ├── models/          # Database models
    │   └── config/          # Configuration
    └── package.json (PORT: 3004)
```

## 🎯 Features

### Layer 1: Flow Designer
- ✅ Drag-drop node palette
- ✅ Visual workflow canvas
- ✅ Node configuration modals
- ✅ Save/load workflow templates
- ✅ Pure design mode (no execution)

### Layer 2: Flow Executor
- ✅ Load workflows from Designer
- ✅ Sequential node execution
- ✅ Topological sort for dependencies
- ✅ Real-time status updates
- ✅ Data flow between nodes
- ✅ Execution history

## 🔧 Configuration

### Ports
- Frontend: 3005
- Backend: 3004
- MongoDB: 27017

### Database
- Database Name: `flow_builder_v1`
- Collections:
  - `workflows` - Workflow templates
  - `executions` - Execution instances

## 📚 Node Types

1. **Input Node**: Data input/file upload
2. **Process Node**: Data processing
3. **LLM Node**: AI processing
4. **Aggregator Node**: Combine data
5. **Output Node**: Save results

## 🛠️ Development

### Adding New Node Types

1. Create node component in `frontend/src/components/nodes/`
2. Register in node registry
3. Add execution handler in backend

### Technology Stack

**Frontend:**
- React 18
- TypeScript
- React Flow 11

**Backend:**
- Node.js + Express
- MongoDB 6
- Socket.IO

## 📖 Usage Guide

### Creating a Workflow

1. Open **Designer** tab
2. Drag nodes from palette to canvas
3. Connect nodes with edges
4. Double-click nodes to configure
5. Click "Save Workflow"

### Executing a Workflow

1. Switch to **Executor** tab
2. Select saved workflow
3. Click "▶️ Run Workflow"
4. Monitor real-time status
5. View results

## 🎨 Design Principles

- **Clean Code**: Modular, maintainable architecture
- **Separation of Concerns**: Design vs. Execution
- **Type Safety**: Full TypeScript support
- **Real-time Feedback**: Live execution updates

## 📝 License

ISC License

# Flow Template - Project Summary

**Dual-Layer Flow Builder** built with clean, maintainable architecture

## 🎯 Project Overview

A modern workflow builder with two distinct layers:
- **Layer 1 (Designer)**: Visual drag-drop workflow design
- **Layer 2 (Executor)**: Real-time workflow execution engine

## ✨ Key Features

### Layer 1: Designer
- ✅ Drag-and-drop node palette
- ✅ Visual workflow canvas (React Flow)
- ✅ Node configuration modals
- ✅ Save/load workflow templates
- ✅ 5 built-in node types
- ✅ Pure design mode (no execution)

### Layer 2: Executor
- ✅ Load workflows from Designer
- ✅ Sequential execution with topological sort
- ✅ Real-time status updates
- ✅ Execution logs
- ✅ Node state visualization
- ✅ Execution history

## 🏗️ Architecture

### Technology Stack
- **Frontend**: React 18 + TypeScript + React Flow 11
- **Backend**: Node.js + Express + MongoDB 6
- **Ports**: Frontend (3005), Backend (3004), MongoDB (27017)
- **Database**: MongoDB with `flow_builder_v1` database

### Project Structure
```
flow-template/
├── frontend/                    # React + TypeScript
│   ├── src/
│   │   ├── components/
│   │   │   ├── designer/       # Layer 1 components
│   │   │   │   ├── FlowDesigner.tsx
│   │   │   │   ├── NodePalette.tsx
│   │   │   │   ├── NodeConfigModal.tsx
│   │   │   │   └── WorkflowToolbar.tsx
│   │   │   ├── executor/       # Layer 2 components
│   │   │   │   ├── FlowExecutor.tsx
│   │   │   │   ├── ExecutionControls.tsx
│   │   │   │   └── ExecutionLogs.tsx
│   │   │   └── shared/         # Shared components
│   │   │       ├── DesignerNode.tsx
│   │   │       └── ExecutorNode.tsx
│   │   ├── contexts/
│   │   │   ├── DesignerContext.tsx   # Layer 1 state
│   │   │   └── ExecutorContext.tsx   # Layer 2 state
│   │   ├── services/
│   │   │   └── apiService.ts         # Backend API calls
│   │   ├── types/
│   │   │   ├── workflow.types.ts     # Core types
│   │   │   └── nodeRegistry.ts       # Node definitions
│   │   └── styles/                   # CSS modules
│   └── package.json (PORT: 3005)
│
└── backend/                     # Express + MongoDB
    ├── src/
    │   ├── routes/
    │   │   ├── workflow.routes.js    # Workflow CRUD
    │   │   └── execution.routes.js   # Execution APIs
    │   ├── services/
    │   │   ├── executionEngine.js    # Core execution logic
    │   │   └── nodeRegistry.js       # Node handlers
    │   ├── config/
    │   │   └── database.js           # MongoDB connection
    │   └── server.js                 # Main server
    └── package.json (PORT: 3004)
```

## 🔄 Data Flow

### Designer → Executor Flow
1. **Designer**: User creates workflow visually
2. **Save**: Workflow stored in MongoDB as JSON
3. **Executor**: Loads workflow from database
4. **Execute**: Backend processes nodes sequentially
5. **Real-time**: Status updates stream to frontend

### Execution Flow
1. Build dependency graph from edges
2. Topological sort to determine execution order
3. Execute nodes sequentially
4. Pass output from previous node as input to next
5. Update node states in database
6. Frontend polls for status updates

## 📊 Database Schema

### Collections

**workflows**
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  nodes: Array,
  edges: Array,
  version: Number,
  createdAt: Date,
  updatedAt: Date
}
```

**executions**
```javascript
{
  _id: ObjectId,
  workflowId: ObjectId,
  status: String,  // running | completed | failed
  startTime: Date,
  endTime: Date,
  currentNodeId: String,
  nodeStates: {
    [nodeId]: {
      status: String,
      startTime: Date,
      endTime: Date,
      input: Object,
      output: Object,
      error: String
    }
  }
}
```

## 🎨 Node Types

### Built-in Nodes

1. **Input Node** 📥
   - Purpose: Data input/file upload
   - Config: inputType, dataFormat
   - Color: Blue (#3B82F6)

2. **Process Node** ⚙️
   - Purpose: Generic data processing
   - Config: processingType, script
   - Color: Purple (#8B5CF6)

3. **LLM Node** 🤖
   - Purpose: AI processing
   - Config: model, prompt, temperature
   - Color: Green (#10B981)

4. **Aggregator Node** 🔀
   - Purpose: Combine data sources
   - Config: aggregationType, mergeStrategy
   - Color: Orange (#F59E0B)

5. **Output Node** 📤
   - Purpose: Save/export results
   - Config: outputType, outputPath
   - Color: Red (#EF4444)

## 🔧 API Endpoints

### Workflows
- `GET /api/workflows` - List all workflows
- `GET /api/workflows/:id` - Get workflow
- `POST /api/workflows` - Create workflow
- `PUT /api/workflows/:id` - Update workflow
- `DELETE /api/workflows/:id` - Delete workflow

### Execution
- `POST /api/execute/:workflowId` - Start execution
- `GET /api/execute/:executionId/status` - Get status
- `GET /api/execute/history/:workflowId` - Get history

## 📈 Execution Engine

### Topological Sort Algorithm (Kahn's)
```javascript
1. Calculate in-degrees for all nodes
2. Queue nodes with in-degree = 0
3. Process queue:
   - Dequeue node
   - Add to execution order
   - Decrease in-degree of dependent nodes
   - Queue nodes with new in-degree = 0
4. If order.length !== nodes.length → cycle detected
```

### Node Execution
```javascript
for each node in executionOrder:
  1. Set node status = "running"
  2. Get inputs from connected nodes
  3. Execute node handler
  4. Store output
  5. Set node status = "success" or "error"
  6. Update database
```

## 🎯 Design Principles

### Clean Code
- Modular component structure
- Separation of concerns
- Type safety with TypeScript
- Consistent naming conventions

### Maintainability
- Clear folder structure
- Documented code
- Reusable components
- Centralized state management

### Scalability
- Easy to add new node types
- Pluggable architecture
- Database-backed persistence
- Async execution support

## 🚀 Future Enhancements

### Potential Features
- [ ] Parallel node execution
- [ ] Conditional branching
- [ ] Loop nodes
- [ ] Sub-workflows
- [ ] Real-time collaboration
- [ ] Workflow versioning
- [ ] Workflow templates library
- [ ] Export to code
- [ ] WebSocket for real-time updates
- [ ] Workflow scheduling

### Node Types
- [ ] HTTP Request Node
- [ ] Database Query Node
- [ ] Email Node
- [ ] Webhook Node
- [ ] File Operation Node
- [ ] Conditional Logic Node
- [ ] Loop Node
- [ ] Delay/Timer Node

## 📝 Code Statistics

### Frontend
- **Components**: 15 files
- **Lines of Code**: ~2,500
- **TypeScript**: 100%
- **Frameworks**: React Flow, React Context

### Backend
- **Routes**: 2 files
- **Services**: 2 files
- **Lines of Code**: ~800
- **Architecture**: REST API + MongoDB

## 🎓 Learning Resources

### Concepts Used
- React Flow for node-based UI
- React Context for state management
- MongoDB for data persistence
- Express REST API
- Topological sorting algorithm
- Async/await patterns
- TypeScript interfaces

### Useful Links
- React Flow Docs: https://reactflow.dev/
- MongoDB Docs: https://docs.mongodb.com/
- Express Guide: https://expressjs.com/
- TypeScript Handbook: https://www.typescriptlang.org/docs/

## 🤝 Contributing

To extend this project:

1. **Add Node Type**: Update both `nodeRegistry.ts` (frontend) and `nodeRegistry.js` (backend)
2. **Modify UI**: Component files in `components/` folders
3. **Backend Logic**: Services in `backend/src/services/`
4. **Database**: Schema in MongoDB collections

## 📄 License

ISC License - Free to use and modify for any purpose

---

**Built with ❤️ for clean, maintainable workflow automation**

# Run Workflow from Designer ✅

## New Feature: Execute Workflows Directly in Designer

You can now run workflows directly from the Designer tab without switching to the Executor!

---

## How to Use

### **Step 1: Create Your Workflow**
1. Open the **Designer** tab
2. Drag nodes from the palette (Input, Excel Transform, Output, etc.)
3. Configure each node by double-clicking
4. Connect nodes by dragging from output (right) to input (left) handles

### **Step 2: Save the Workflow**
1. Enter a workflow name in the top-left input field
2. Click **💾 Save** button
3. Wait for "✅ Workflow saved successfully!" alert

**Important**: The workflow MUST be saved before you can run it!

### **Step 3: Run the Workflow**
1. Click the **▶️ Run** button in the toolbar (next to Save)
2. A modal will pop up showing live execution logs
3. Watch as each node executes in real-time
4. Wait for "🎉 Workflow execution completed successfully!"

---

## Example Workflow

### **Simple File Upload → Excel Transform**

1. **Create Input Node**:
   - Drag "Input" from palette
   - Double-click → Configure:
     - Input Type: "File Upload"
     - Click "Upload File" → Select your Excel file
     - Wait for "✅ Selected: filename.xlsx"
     - Click "Save Configuration"

2. **Create Excel Transform Node**:
   - Drag "Excel Transform" from palette
   - Double-click → Configure:
     - Transformation Prompt: "Add a column 'Status' with value 'Processed'"
     - LLM URL: `http://localhost:8000/v1/chat/completions`
     - Model: `mistral:7b-instruct-v0.3-q4_K_M`
     - API Key: (leave empty)
     - Click "Save Configuration"

3. **Connect Nodes**:
   - Drag from Input node's right handle → Excel Transform's left handle

4. **Save Workflow**:
   - Name: "Excel Processing Test"
   - Click **💾 Save**

5. **Run Workflow**:
   - Click **▶️ Run** button
   - Watch execution logs:
     ```
     [10:30:45] 🚀 Starting execution of "Excel Processing Test"...
     [10:30:45] ✅ Execution started (ID: 67890...)
     [10:30:46] ⚙️ Running: Input
     [10:30:46] ✅ Completed: Input
     [10:30:46] ⚙️ Running: Excel Transform
     [10:30:52] ✅ Completed: Excel Transform
     [10:30:52] 🎉 Workflow execution completed successfully!
     ```

---

## Execution Logs Explained

### **Log Symbols**
- 🚀 **Starting** - Workflow execution initiated
- ✅ **Completed** - Node finished successfully
- ⚙️ **Running** - Node currently executing
- ❌ **Failed** - Node encountered an error
- 🎉 **Success** - Entire workflow completed
- ⏱️ **Timeout** - Execution exceeded 5 minutes

### **Example Log Sequence**
```
[10:30:45] 🚀 Starting execution of "My Workflow"...
[10:30:45] ✅ Execution started (ID: abc123...)
[10:30:46] ⚙️ Running: Input Node
[10:30:47] ✅ Completed: Input Node
[10:30:47] ⚙️ Running: Excel Transform
[10:30:53] ✅ Completed: Excel Transform
[10:30:53] ⚙️ Running: Output Node
[10:30:54] ✅ Completed: Output Node
[10:30:54] 🎉 Workflow execution completed successfully!
```

---

## Features

### **✅ Auto-Save Integration**
- Workflow auto-saves every 2 seconds when you make changes
- Run button is disabled until workflow is saved
- Hover over disabled Run button to see "Save workflow first"

### **✅ Live Execution Logs**
- See real-time progress as nodes execute
- Each node's status is logged with timestamps
- Execution modal shows:
  - Node names (from labels)
  - Execution status (running/completed/failed)
  - Error messages if any node fails
  - Final success/failure message

### **✅ Execution Modal**
- Opens automatically when you click Run
- Cannot be closed while execution is in progress
- Auto-scrolls to show latest logs
- Dark theme for readability
- Close button appears when execution finishes

### **✅ Error Handling**
- Shows specific error messages per node
- Logs which node failed and why
- Execution stops on first error
- Modal remains open to review error logs

---

## Toolbar Buttons

### **📄 New**
- Create a new blank workflow
- Warns if you have unsaved changes

### **📂 Load**
- Load a previously saved workflow from database
- Shows list of all saved workflows with metadata

### **💾 Save**
- Save current workflow to MongoDB
- Creates new workflow if not saved before
- Updates existing workflow if already saved
- Auto-disabled while saving (shows "💾 Saving...")

### **▶️ Run** (NEW!)
- Execute the entire workflow
- Only enabled after workflow is saved
- Shows "⏳ Running..." while executing
- Opens execution log modal
- Polls backend every 500ms for status updates

### **Auto-save Toggle**
- Enable/disable automatic saving
- Default: ON
- Saves workflow 2 seconds after any change

---

## Keyboard Shortcuts

Currently none, but you can:
- Double-click node → Configure
- Click node + Delete key → Delete node (coming soon)
- Ctrl/Cmd + S → Save (browser default)

---

## Comparison: Designer vs Executor

| Feature | Designer Tab | Executor Tab |
|---------|-------------|--------------|
| **Purpose** | Design & test workflows | Production execution |
| **Create Nodes** | ✅ Yes | ❌ No |
| **Edit Nodes** | ✅ Yes | ❌ No |
| **Run Workflow** | ✅ Yes (NEW!) | ✅ Yes |
| **Live Logs** | ✅ Yes (modal) | ✅ Yes (sidebar) |
| **Node Visualization** | ✅ Yes (editable) | ✅ Yes (read-only) |
| **Save Workflow** | ✅ Yes | ❌ No |
| **Use Case** | Development | Production |

---

## Troubleshooting

### **Issue: Run button is disabled**
**Cause**: Workflow not saved yet
**Solution**:
1. Enter a workflow name
2. Click 💾 Save
3. Run button will become enabled

### **Issue: "Please save the workflow first before running"**
**Cause**: Clicking Run before saving
**Solution**: Click 💾 Save first, then ▶️ Run

### **Issue: "Workflow has no nodes to execute"**
**Cause**: Empty workflow (no nodes added)
**Solution**: Drag at least one node from the palette

### **Issue: Execution modal stuck on "Waiting for execution to start..."**
**Cause**: Backend not responding or workflow ID invalid
**Solution**:
1. Check backend is running: `http://localhost:3004/health`
2. Check browser console for errors
3. Check terminal for backend errors

### **Issue: "Execution timeout after 5 minutes"**
**Cause**: Workflow taking longer than 5 minutes
**Solution**:
- Check backend terminal for stuck nodes
- Check if LLM is responding (for Excel Transform)
- Simplify workflow or optimize operations

### **Issue: Node shows "❌ Failed" but no error message**
**Cause**: Backend error not properly logged
**Solution**:
1. Check backend terminal for detailed error
2. Check node configuration (missing required fields?)
3. Verify Input node has uploaded file (for Excel Transform)

---

## Behind the Scenes

### **What Happens When You Click Run**

1. **Frontend (Designer)**:
   - Validates workflow is saved
   - Validates workflow has nodes
   - Calls `POST /api/execute/:workflowId`
   - Opens execution modal
   - Starts polling `GET /api/execute/:executionId/status` every 500ms

2. **Backend (Execution Engine)**:
   - Loads workflow from MongoDB
   - Builds dependency graph from edges
   - Performs topological sort to determine execution order
   - Executes nodes sequentially:
     ```
     Input → Excel Transform → Output
     ```
   - Stores each node's output in execution state
   - Passes outputs as inputs to downstream nodes

3. **Frontend (Polling)**:
   - Receives node state updates
   - Displays logs in modal
   - Detects completion/failure
   - Stops polling when done

---

## Advanced Usage

### **Testing Individual Nodes**
Each node in Designer has a **▶️ button** on hover:
- Click to test that node in isolation
- Useful for debugging node configurations
- Doesn't require full workflow execution

### **Debugging Workflows**
Each node has a **🐛 button**:
- Shows node ID, type, configuration
- Useful for troubleshooting

### **Viewing Input/Output**
Each node has a **📊 button**:
- Shows input data received
- Shows output data generated
- Only populated after execution

---

## Best Practices

1. **Always Save Before Running**
   - Use auto-save (enabled by default)
   - Or manually click Save

2. **Name Your Workflows**
   - Use descriptive names: "Invoice Processing", "Data Cleanup"
   - Not "Untitled Workflow"

3. **Test Small First**
   - Start with 2-3 nodes
   - Verify execution works
   - Then add more complexity

4. **Check Logs for Errors**
   - Don't close execution modal immediately
   - Review all logs to ensure success
   - Check for warnings or errors

5. **Use Executor for Production**
   - Designer is for development/testing
   - Executor provides better visibility
   - Executor has dedicated log panel

---

## Status

**Feature**: ✅ Complete and Ready
**Integration**: ✅ Fully integrated with Designer
**Backend**: ✅ Uses same execution engine as Executor
**Logs**: ✅ Real-time polling with live updates
**Error Handling**: ✅ Comprehensive error messages

---

**Date**: 2025-01-15
**Feature**: Run Workflow from Designer
**Status**: ✅ Production Ready
**Files Modified**: `WorkflowToolbar.tsx`, `WorkflowToolbar.css`

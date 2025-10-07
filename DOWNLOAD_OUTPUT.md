# Download Output Files ✅

## New Feature: Download Transformed Excel Files

After executing a workflow with Excel Transform nodes, you can now download the transformed output files directly from the execution modal!

---

## How to Download Output Files

### **Step 1: Run Your Workflow**
1. In the **Designer** tab, create your workflow
2. Click **▶️ Run** (green button in toolbar)
3. Wait for execution to complete

### **Step 2: Download from Execution Modal**
When execution completes:
1. The execution modal shows: "🎉 Workflow execution completed successfully!"
2. **Download buttons appear** at the bottom of the modal
3. Each Excel Transform node that produced output will have a download button
4. Click **📥 Download from [Node Name]** to download the file

---

## Example

### **Workflow**:
```
Input Node (upload Excel)
   ↓
Excel Transform (add "Test" column)
   ↓
Output Node
```

### **Execution Modal After Completion**:
```
[10:30:45] 🚀 Starting execution...
[10:30:46] ✅ Completed: Input Node
[10:30:52] ✅ Completed: Excel Transform
[10:30:53] 🎉 Workflow execution completed successfully!

[📥 Download from Excel Transform]  [Close]
```

Click the **📥 Download** button → Your transformed Excel file downloads!

---

## Where are the Files Stored?

### **Before Download**:
- Files are stored in **MongoDB** as base64-encoded strings
- Stored in the execution's node states
- Each node's output includes:
  - `transformedFile`: Base64-encoded Excel content
  - `filename`: Generated filename (e.g., `transformed_1234567890.xlsx`)
  - `rowCount`: Number of rows in output
  - `columnCount`: Number of columns

### **After Download**:
- File downloads to your browser's default download location
- Filename: `transformed_[timestamp].xlsx`
- Format: Excel (.xlsx) or CSV (.csv) depending on node configuration

---

## API Endpoint

### **Download Endpoint**:
```
GET /api/execute/:executionId/download/:nodeId
```

### **Parameters**:
- `executionId`: The execution ID from running the workflow
- `nodeId`: The ID of the node whose output you want to download

### **Example**:
```bash
curl -o output.xlsx \
  http://localhost:3004/api/execute/68e53de3ccf32385576476c4/download/node_1759853859336_pjbhocgzr
```

### **Response**:
- Content-Type: `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- Content-Disposition: `attachment; filename="transformed_1234567890.xlsx"`
- Body: Binary Excel file

---

## Multiple Downloads

If your workflow has **multiple Excel Transform nodes**, you'll see multiple download buttons:

```
[📥 Download from Transform 1]  [📥 Download from Transform 2]  [Close]
```

Each button downloads the output from that specific node.

---

## Troubleshooting

### **Issue: No download button appears**
**Cause**: Node didn't produce a file output
**Solution**:
- Check execution logs for errors
- Ensure Excel Transform node completed successfully
- Verify node has `transformedFile` in its output

### **Issue: Download fails with 404**
**Cause**: Execution or node not found
**Solution**:
- Ensure execution completed successfully
- Check backend logs for errors
- Verify MongoDB has the execution data

### **Issue: Downloaded file is corrupted**
**Cause**: Base64 decoding error
**Solution**:
- Check backend logs for "Sending file" message
- Verify file size matches expectation
- Try running the workflow again

---

## Technical Details

### **Data Flow**:
1. **Execution**: Excel Transform node generates Excel file
2. **Storage**: File converted to base64 and stored in MongoDB
3. **Retrieval**: Download endpoint fetches execution from MongoDB
4. **Conversion**: Base64 decoded back to binary Excel
5. **Download**: Browser downloads the file

### **Storage Structure** (MongoDB):
```javascript
{
  _id: ObjectId("..."),
  workflowId: ObjectId("..."),
  nodeStates: {
    "node_1759853859336_pjbhocgzr": {
      status: "success",
      output: {
        type: "excel-transform",
        data: {
          message: "Excel transformed successfully",
          transformedFile: "UEsDBBQACAgIA...", // Base64
          filename: "transformed_1234567890.xlsx",
          rowCount: 28,
          columnCount: 26,
          transformationApplied: {...},
          executionTime: 5430,
          timestamp: "2025-10-07T16:15:30.000Z"
        }
      }
    }
  }
}
```

---

## Benefits

✅ **Instant Download**: Files available immediately after execution
✅ **No File System**: No need to manage temporary files on server
✅ **Multiple Outputs**: Download from any node that produces files
✅ **History**: Files stored in MongoDB with execution history
✅ **Clean**: Files stored as base64, no disk space used

---

## Future Enhancements

Possible improvements:
1. **Auto-download**: Option to automatically download on completion
2. **Bulk download**: Download all outputs as ZIP
3. **Preview**: Show Excel preview in modal before downloading
4. **File list**: Show list of all available downloads from past executions
5. **Expiry**: Auto-delete old execution files after X days

---

## Status

**Feature**: ✅ Complete and Working
**Backend Endpoint**: ✅ `/api/execute/:executionId/download/:nodeId`
**Frontend UI**: ✅ Download buttons in execution modal
**File Types**: ✅ Excel (.xlsx), CSV (.csv)

---

**Date**: 2025-10-07
**Feature**: Download Output Files
**Files Modified**:
- `backend/src/routes/execution.routes.js`
- `frontend/src/components/designer/WorkflowToolbar.tsx`
- `frontend/src/components/designer/WorkflowToolbar.css`
**Status**: ✅ Ready to Use

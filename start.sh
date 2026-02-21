#!/bin/bash
# Get the directory where this script lives
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "🚀 Starting LLM Explorer..."
echo "   Root: $ROOT"

# Start backend
echo "⚡ Starting FastAPI backend on :8000"
cd "$ROOT/backend" && uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!

# Wait a moment
sleep 2

# Start frontend
echo "🎨 Starting React frontend on :3000"
cd "$ROOT/frontend" && npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ LLM Explorer is running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for both
wait $BACKEND_PID $FRONTEND_PID

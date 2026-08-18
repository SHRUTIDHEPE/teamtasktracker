import { useState } from 'react';

export default function TaskCard({ task, onStatusChange }) {
  const [updating, setUpdating] = useState(false);

  const handleMove = async (newStatus) => {
    setUpdating(true);
    await onStatusChange(task.id, newStatus);
    setUpdating(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-sm">
      <p className="text-sm font-medium text-slate-900">{task.title}</p>
      {task.description && (
        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{task.description}</p>
      )}
      {task.assignee_name && (
        <span className="inline-block mt-2 text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
          {task.assignee_name}
        </span>
      )}

      <div className="flex gap-1 mt-3">
        {task.status !== 'todo' && (
          <button
            onClick={() => handleMove('todo')}
            disabled={updating}
            className="text-xs px-2 py-1 border border-slate-200 rounded hover:bg-slate-50"
          >
            ← To Do
          </button>
        )}
        {task.status !== 'in_progress' && (
          <button
            onClick={() => handleMove('in_progress')}
            disabled={updating}
            className="text-xs px-2 py-1 border border-slate-200 rounded hover:bg-slate-50"
          >
            {task.status === 'todo' ? 'Start →' : '← In Progress'}
          </button>
        )}
        {task.status !== 'done' && (
          <button
            onClick={() => handleMove('done')}
            disabled={updating}
            className="text-xs px-2 py-1 border border-slate-200 rounded hover:bg-slate-50"
          >
            Done →
          </button>
        )}
      </div>
    </div>
  );
}
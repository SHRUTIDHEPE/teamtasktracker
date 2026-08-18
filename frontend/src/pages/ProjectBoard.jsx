import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../api/axios';
import CreateTaskModal from '../components/CreateTaskModal';
import TaskDetailModal from '../components/TaskDetailModal';

const COLUMNS = [
  { key: 'todo', label: 'To Do' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'done', label: 'Done' },
];

export default function ProjectBoard() {
  const { id } = useParams();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  

  useEffect(() => {
    fetchTasks();
  }, [id]);


  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/projects/${id}/tasks`);
      setTasks(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskCreated = (newTask) => {
    setTasks((prev) => [...prev, newTask]);
  };

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    // Dropped outside any column, or dropped back in the same spot — do nothing
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const taskId = parseInt(draggableId);
    const newStatus = destination.droppableId;

    // Optimistic update — move it in the UI immediately
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      await api.patch(`/tasks/${taskId}`, { status: newStatus });
    } catch (err) {
      console.error(err);
      fetchTasks(); // roll back to real server state if it failed
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center">
        <Link to="/dashboard" className="text-sm text-slate-500 hover:text-slate-900">← Dashboard</Link>
        <button
          onClick={() => setShowModal(true)}
          className="bg-slate-900 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-slate-800 transition"
        >
          + New task
        </button>
      </nav>

      <div className="p-6">
        {loading ? (
          <p className="text-slate-500">Loading...</p>
        ) : (
          <DragDropContext onDragEnd={onDragEnd}>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {COLUMNS.map((col) => (
                <Droppable droppableId={col.key} key={col.key}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`rounded-xl p-3 min-h-[200px] transition ${
                        snapshot.isDraggingOver ? 'bg-slate-200' : 'bg-slate-100'
                      }`}
                    >
                      <h3 className="text-sm font-semibold text-slate-600 mb-3 px-1">
                        {col.label}
                        <span className="ml-2 text-slate-400">
                          {tasks.filter((t) => t.status === col.key).length}
                        </span>
                      </h3>
                      <div className="space-y-2">
                        {tasks
                          .filter((t) => t.status === col.key)
                          .map((task, index) => (
                            <Draggable
                              key={task.id}
                              draggableId={String(task.id)}
                              index={index}
                            >
                              {(provided, snapshot) => (
                                <div
                                  ref={provided.innerRef}
                                  {...provided.draggableProps}
                                  {...provided.dragHandleProps}
                                  className={`bg-white border border-slate-200 rounded-lg p-3 shadow-sm ${
                                    snapshot.isDragging ? 'shadow-lg ring-2 ring-slate-300' : ''
                                  }`}
                                >
                          <div
  ref={provided.innerRef}
  {...provided.draggableProps}
  {...provided.dragHandleProps}
  onClick={() => setSelectedTask(task)}
  className={`bg-white border border-slate-200 rounded-lg p-3 shadow-sm cursor-pointer ${
    snapshot.isDragging ? 'shadow-lg ring-2 ring-slate-300' : ''
  }`}
></div>
                                  <p className="text-sm font-medium text-slate-900">{task.title}</p>
                                  {task.description && (
                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                                      {task.description}
                                    </p>
                                  )}
                                  {task.assignee_name && (
                                    <span className="inline-block mt-2 text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full">
                                      {task.assignee_name}
                                    </span>
                                  )}
                                </div>
                              )}
                            </Draggable>
                          ))}
                        {provided.placeholder}
                      </div>
                    </div>
                  )}
                </Droppable>
              ))}
            </div>
          </DragDropContext>
        )}
      </div>
      {selectedTask && (
  <TaskDetailModal
    task={selectedTask}
    onClose={() => setSelectedTask(null)}
  />
)}

      {showModal && (
        <CreateTaskModal
          projectId={id}
          onClose={() => setShowModal(false)}
          onCreated={handleTaskCreated}
        />
      )}
    </div>
  );
}
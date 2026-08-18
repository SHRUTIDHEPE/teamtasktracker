import { useParams, Link } from 'react-router-dom';

export default function ProjectBoard() {
  const { id } = useParams();
  return (
    <div className="p-6">
      <Link to="/dashboard" className="text-sm text-slate-500 hover:text-slate-900">← Back to dashboard</Link>
      <h2 className="text-xl font-semibold mt-2">Project #{id}</h2>
      <p className="text-slate-500 mt-1">Task board coming next.</p>
    </div>
  );
}
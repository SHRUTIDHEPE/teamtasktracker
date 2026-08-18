import { Link } from 'react-router-dom';

export default function ProjectCard({ project }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block bg-white border border-slate-200 rounded-xl p-5 hover:shadow-md hover:border-slate-300 transition"
    >
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-semibold text-slate-900">{project.name}</h3>
        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize">
          {project.role}
        </span>
      </div>
      <p className="text-sm text-slate-500 line-clamp-2">
        {project.description || 'No description'}
      </p>
    </Link>
  );
}
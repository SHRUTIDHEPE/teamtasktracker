const pool = require('../config/db');

// Helper: check if user is a member of the project
async function isProjectMember(projectId, userId) {
  const [rows] = await pool.query(
    'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?',
    [projectId, userId]
  );
  return rows.length > 0 ? rows[0].role : null;
}

// Create a task within a project
exports.createTask = async (req, res) => {
  try {
    const { id: projectId } = req.params; // from /projects/:id/tasks
    const { title, description, assigned_to } = req.body;
    const userId = req.userId;

    if (!title) {
      return res.status(400).json({ error: 'Task title is required' });
    }

    const role = await isProjectMember(projectId, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const [result] = await pool.query(
      'INSERT INTO tasks (project_id, title, description, assigned_to, created_by) VALUES (?, ?, ?, ?, ?)',
      [projectId, title, description || null, assigned_to || null, userId]
    );

    res.status(201).json({
      id: result.insertId,
      project_id: projectId,
      title,
      description,
      status: 'todo',
      assigned_to,
      created_by: userId
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// List tasks in a project
exports.getTasksByProject = async (req, res) => {
  try {
    const { id: projectId } = req.params;
    const userId = req.userId;

    const role = await isProjectMember(projectId, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const [tasks] = await pool.query(
      `SELECT t.*, u.name AS assignee_name
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.project_id = ?
       ORDER BY t.created_at DESC`,
      [projectId]
    );

    res.json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Update a task (status, title, assignee, etc.)
exports.updateTask = async (req, res) => {
  try {
    const { id: taskId } = req.params;
    const userId = req.userId;
    const { title, description, status, assigned_to } = req.body;

    // Find the task's project so we can check membership
    const [taskRows] = await pool.query('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const projectId = taskRows[0].project_id;
    const role = await isProjectMember(projectId, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const validStatuses = ['todo', 'in_progress', 'done'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value' });
    }

    // Build the update dynamically — only change fields that were actually sent
    const fields = [];
    const values = [];
    if (title !== undefined) { fields.push('title = ?'); values.push(title); }
    if (description !== undefined) { fields.push('description = ?'); values.push(description); }
    if (status !== undefined) { fields.push('status = ?'); values.push(status); }
    if (assigned_to !== undefined) { fields.push('assigned_to = ?'); values.push(assigned_to); }

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(taskId);
    await pool.query(`UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`, values);

    res.json({ message: 'Task updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Delete a task
exports.deleteTask = async (req, res) => {
  try {
    const { id: taskId } = req.params;
    const userId = req.userId;

    const [taskRows] = await pool.query('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const role = await isProjectMember(taskRows[0].project_id, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    await pool.query('DELETE FROM tasks WHERE id = ?', [taskId]);
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
// Add a comment to a task
exports.addComment = async (req, res) => {
  try {
    const { id: taskId } = req.params;
    const { content } = req.body;
    const userId = req.userId;

    if (!content) {
      return res.status(400).json({ error: 'Comment content is required' });
    }

    const [taskRows] = await pool.query('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const role = await isProjectMember(taskRows[0].project_id, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const [result] = await pool.query(
      'INSERT INTO comments (task_id, user_id, content) VALUES (?, ?, ?)',
      [taskId, userId, content]
    );

    res.status(201).json({ id: result.insertId, task_id: taskId, user_id: userId, content });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get all comments for a task
exports.getComments = async (req, res) => {
  try {
    const { id: taskId } = req.params;
    const userId = req.userId;

    const [taskRows] = await pool.query('SELECT project_id FROM tasks WHERE id = ?', [taskId]);
    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const role = await isProjectMember(taskRows[0].project_id, userId);
    if (!role) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const [comments] = await pool.query(
      `SELECT c.*, u.name AS author_name
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.task_id = ?
       ORDER BY c.created_at ASC`,
      [taskId]
    );

    res.json(comments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
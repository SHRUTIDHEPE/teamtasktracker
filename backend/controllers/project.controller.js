const pool = require('../config/db');

// Create a project — creator becomes the owner
exports.createProject = async (req, res) => {
  try {
    const { name, description } = req.body;
    const userId = req.userId; // set by auth middleware

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const [result] = await pool.query(
      'INSERT INTO projects (name, description, owner_id) VALUES (?, ?, ?)',
      [name, description || null, userId]
    );

    const projectId = result.insertId;

    // Automatically add the creator as a project member with 'owner' role
    await pool.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [projectId, userId, 'owner']
    );

    res.status(201).json({ id: projectId, name, description, owner_id: userId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// List all projects the logged-in user is a member of
exports.getProjects = async (req, res) => {
  try {
    const userId = req.userId;

    const [projects] = await pool.query(
      `SELECT p.id, p.name, p.description, p.owner_id, pm.role
       FROM projects p
       JOIN project_members pm ON p.id = pm.project_id
       WHERE pm.user_id = ?`,
      [userId]
    );

    res.json(projects);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Get one project's details + its members
exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId;

    // Check the user is actually a member before returning anything
    const [membership] = await pool.query(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?',
      [id, userId]
    );

    if (membership.length === 0) {
      return res.status(403).json({ error: 'You are not a member of this project' });
    }

    const [projects] = await pool.query('SELECT * FROM projects WHERE id = ?', [id]);
    if (projects.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const [members] = await pool.query(
      `SELECT u.id, u.name, u.email, pm.role
       FROM project_members pm
       JOIN users u ON pm.user_id = u.id
       WHERE pm.project_id = ?`,
      [id]
    );

    res.json({ ...projects[0], members });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

// Add a member to a project — only the owner can do this
exports.addMember = async (req, res) => {
  try {
    const { id } = req.params; // project id
    const { email } = req.body;
    const userId = req.userId;

    // Confirm requester is the owner
    const [ownerCheck] = await pool.query(
      'SELECT role FROM project_members WHERE project_id = ? AND user_id = ?',
      [id, userId]
    );
    if (ownerCheck.length === 0 || ownerCheck[0].role !== 'owner') {
      return res.status(403).json({ error: 'Only the project owner can add members' });
    }

    const [users] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(404).json({ error: 'No user found with that email' });
    }

    const newMemberId = users[0].id;

    await pool.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
      [id, newMemberId, 'member']
    );

    res.status(201).json({ message: 'Member added successfully' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'User is already a member of this project' });
    }
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const {
  createProject,
  getProjects,
  getProjectById,
  addMember
} = require('../controllers/project.controller');
const { createTask, getTasksByProject } = require('../controllers/task.controller');

router.use(auth); // every route below requires a valid token

router.post('/', createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.post('/:id/members', addMember);
router.post('/:id/tasks', createTask);
router.get('/:id/tasks', getTasksByProject);
module.exports = router;
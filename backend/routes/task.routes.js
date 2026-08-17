const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth.middleware');
const { updateTask, deleteTask, addComment, getComments } = require('../controllers/task.controller');

router.use(auth);

router.patch('/:id', updateTask);
router.delete('/:id', deleteTask);
router.post('/:id/comments', addComment);
router.get('/:id/comments', getComments);

module.exports = router;
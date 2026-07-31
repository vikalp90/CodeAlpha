const express = require('express');
const router = express.Router();
const {
  createTask,
  getProjectTasks,
  updateTaskStatus,
  updateTask,
  deleteTask
} = require('../controllers/taskController');

router.post('/create', createTask);
router.get('/project/:projectId', getProjectTasks);
router.put('/:taskId/status', updateTaskStatus);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

module.exports = router;
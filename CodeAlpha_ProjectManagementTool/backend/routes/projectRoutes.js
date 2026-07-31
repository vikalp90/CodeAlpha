const express = require('express');
const router = express.Router();
const {
  createProject,
  getUserProjects,
  getProjectById,
  addMember,
  deleteProject
} = require('../controllers/projectController');

router.post('/create', createProject);
router.get('/user/:userId', getUserProjects);
router.get('/:projectId', getProjectById);
router.post('/:projectId/add-member', addMember);
router.delete('/:projectId', deleteProject);

module.exports = router;
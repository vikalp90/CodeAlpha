const express = require('express');
const router = express.Router();
const {
  addComment,
  getTaskComments,
  deleteComment
} = require('../controllers/commentController');

router.post('/add', addComment);
router.get('/task/:taskId', getTaskComments);
router.delete('/:commentId', deleteComment);

module.exports = router;
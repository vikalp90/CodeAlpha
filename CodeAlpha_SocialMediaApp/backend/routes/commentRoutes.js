const express = require('express');
const router = express.Router();
const {
  addComment,
  getPostComments,
  deleteComment
} = require('../controllers/commentController');

router.post('/add', addComment);
router.get('/post/:postId', getPostComments);
router.delete('/:commentId', deleteComment);

module.exports = router;
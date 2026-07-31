const express = require('express');
const router = express.Router();
const {
  createPost,
  getAllPosts,
  getUserPosts,
  toggleLike,
  updatePost,
  deletePost
} = require('../controllers/postController');

router.post('/create', createPost);
router.get('/', getAllPosts);
router.get('/user/:userId', getUserPosts);
router.post('/:postId/like', toggleLike);
router.put('/:postId', updatePost);
router.delete('/:postId', deletePost);

module.exports = router;
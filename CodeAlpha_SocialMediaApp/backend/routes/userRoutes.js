const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateProfile,
  toggleFollow,
  searchUsers
} = require('../controllers/userController');


router.get('/search/:query', searchUsers);
router.get('/:userId', getUserProfile);
router.get('/:userId', getUserProfile);
router.put('/:userId', updateProfile);
router.post('/:userId/follow', toggleFollow);

module.exports = router;
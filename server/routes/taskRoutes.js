const router = require('express').Router();
const auth = require('../middleware/auth');
const validateObjectId = require('../middleware/validateObjectId');
const c = require('../controllers/taskController');

router.use(auth); // every task route requires a logged-in user

router.get('/stats', c.getStats); // must come BEFORE '/:id' or "stats" would be read as an id
router.route('/').get(c.listTasks).post(c.createTask);
router.route('/:id').all(validateObjectId('id')).get(c.getTask).patch(c.updateTask).delete(c.deleteTask);

module.exports = router;

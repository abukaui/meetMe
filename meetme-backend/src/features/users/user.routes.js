import { Router } from 'express'
import userController from './user.controller.js'
import authenticate from '../../middleware/authenticate.js'
import optionalAuth from '../../middleware/optionalAuth.js'

const router = Router()

router.get('/me', authenticate, userController.getMyProfile)
router.patch('/me', authenticate, userController.updateMyProfile)
router.get('/me/saved', authenticate, userController.getSavedProjects)

router.get('/:id', optionalAuth, userController.getUserProfile)
router.get('/:id/followers', optionalAuth, userController.getFollowers)
router.get('/:id/following', optionalAuth, userController.getFollowing)

export default router

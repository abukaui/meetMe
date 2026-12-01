import { Router } from 'express'
import interactionController from
  './interaction.controller.js'
import authenticate from
  '../../middleware/authenticate.js'

const router = Router()

// LIKES
router.post(
  '/like/:projectId',
  authenticate,
  interactionController.likeProject
)
router.delete(
  '/like/:projectId',
  authenticate,
  interactionController.unlikeProject
)

// COMMENTS
router.post(
  '/comment/:projectId',
  authenticate,
  interactionController.addComment
)
router.delete(
  '/comment/:commentId',
  authenticate,
  interactionController.deleteComment
)
router.get(
  '/comment/:projectId',
  interactionController.getProjectComments
)

// FOLLOWS
router.post(
  '/follow/:userId',
  authenticate,
  interactionController.followUser
)
router.delete(
  '/follow/:userId',
  authenticate,
  interactionController.unfollowUser
)

// SAVED PROJECTS
router.post(
  '/save/:projectId',
  authenticate,
  interactionController.saveProject
)
router.delete(
  '/save/:projectId',
  authenticate,
  interactionController.unsaveProject
)

export default router

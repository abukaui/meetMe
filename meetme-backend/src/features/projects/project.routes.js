import { Router } from 'express'
import projectController from './project.controller.js'
import authenticate from '../../middleware/authenticate.js'
import optionalAuth from '../../middleware/optionalAuth.js'
import requireRole from '../../middleware/requireRole.js'

const router = Router()

router.post(
  '/',
  authenticate,
  requireRole('developer'),
  projectController.createProject
)

router.get(
  '/:id',
  optionalAuth,
  projectController.getProject
)

router.patch(
  '/:id',
  authenticate,
  requireRole('developer'),
  projectController.updateProject
)

router.delete(
  '/:id',
  authenticate,
  requireRole('developer'),
  projectController.deleteProject
)

router.get(
  '/developer/:userId',
  optionalAuth,
  projectController.getDeveloperProjects
)

export default router

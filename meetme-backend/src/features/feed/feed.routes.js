import { Router } from 'express'
import feedController from './feed.controller.js'
import optionalAuth from '../../middleware/optionalAuth.js'

const router = Router()

router.get('/', optionalAuth, feedController.getFeed)

export default router

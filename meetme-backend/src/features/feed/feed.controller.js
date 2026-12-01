import catchAsync from '../../utils/catchAsync.js'
import feedService from './feed.service.js'

const getFeed = catchAsync(async (req, res, next) => {
  const userId = req.user ? req.user.id : null

  let cursor = null
  if (req.query.cursor) {
    try {
      cursor = JSON.parse(
        Buffer.from(req.query.cursor, 'base64')
          .toString('utf8')
      )
    } catch {
      cursor = null
    }
  }

  const result = await feedService.getFeed(userId, cursor)

  res.status(200).json({ data: result })
})

export default { getFeed }

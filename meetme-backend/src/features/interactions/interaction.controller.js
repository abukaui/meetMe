import catchAsync from '../../utils/catchAsync.js'
import interactionService from './interaction.service.js'

const likeProject = catchAsync(async (req, res, next) => {
  const result = await interactionService.likeProject(
    req.user.id, req.params.projectId
  )
  res.status(201).json({ data: result })
})

const unlikeProject = catchAsync(
  async (req, res, next) => {
    await interactionService.unlikeProject(
      req.user.id, req.params.projectId
    )
    res.status(200).json({
      data: { message: 'Project unliked successfully' }
    })
  }
)

const addComment = catchAsync(async (req, res, next) => {
  const { content } = req.body
  const result = await interactionService.addComment(
    req.user.id, req.params.projectId, content
  )
  res.status(201).json({ data: result })
})

const deleteComment = catchAsync(
  async (req, res, next) => {
    await interactionService.deleteComment(
      req.user.id, req.params.commentId
    )
    res.status(200).json({
      data: { message: 'Comment deleted successfully' }
    })
  }
)

const getProjectComments = catchAsync(
  async (req, res, next) => {
    const comments = await
      interactionService.getProjectComments(
        req.params.projectId
      )
    res.status(200).json({ data: { comments } })
  }
)

const followUser = catchAsync(async (req, res, next) => {
  const result = await interactionService.followUser(
    req.user.id, req.params.userId
  )
  res.status(201).json({ data: result })
})

const unfollowUser = catchAsync(
  async (req, res, next) => {
    await interactionService.unfollowUser(
      req.user.id, req.params.userId
    )
    res.status(200).json({
      data: { message: 'Unfollowed successfully' }
    })
  }
)

const saveProject = catchAsync(async (req, res, next) => {
  const result = await interactionService.saveProject(
    req.user.id, req.params.projectId
  )
  res.status(201).json({ data: result })
})

const unsaveProject = catchAsync(
  async (req, res, next) => {
    await interactionService.unsaveProject(
      req.user.id, req.params.projectId
    )
    res.status(200).json({
      data: { message: 'Project removed from saved' }
    })
  }
)

export default {
  likeProject,
  unlikeProject,
  addComment,
  deleteComment,
  getProjectComments,
  followUser,
  unfollowUser,
  saveProject,
  unsaveProject
}

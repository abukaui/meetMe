import catchAsync from '../../utils/catchAsync.js'
import announcementService from './announcement.service.js'

const createAnnouncement = catchAsync(
  async (req, res, next) => {
    const { title, description, objectives,
            requirements, category } = req.body
    const announcement = await
      announcementService.createAnnouncement(
        req.user.id,
        { title, description, objectives,
          requirements, category }
      )
    res.status(201).json({ data: { announcement } })
  }
)

const getAnnouncement = catchAsync(
  async (req, res, next) => {
    const announcement = await
      announcementService.getAnnouncement(req.params.id)
    res.status(200).json({ data: { announcement } })
  }
)

const updateAnnouncement = catchAsync(
  async (req, res, next) => {
    const { title, description, objectives,
            requirements, category, status } = req.body
    const announcement = await
      announcementService.updateAnnouncement(
        req.user.id,
        req.params.id,
        { title, description, objectives,
          requirements, category, status }
      )
    res.status(200).json({ data: { announcement } })
  }
)

const deleteAnnouncement = catchAsync(
  async (req, res, next) => {
    await announcementService.deleteAnnouncement(
      req.user.id,
      req.params.id
    )
    res.status(200).json({
      data: { message: 'Announcement deleted successfully' }
    })
  }
)

const getInvestorAnnouncements = catchAsync(
  async (req, res, next) => {
    const announcements = await
      announcementService.getInvestorAnnouncements(
        req.params.userId
      )
    res.status(200).json({ data: { announcements } })
  }
)

const listAnnouncements = catchAsync(
  async (req, res, next) => {
    const announcements = await announcementService.listAnnouncements()
    res.status(200).json({ data: { announcements } })
  }
)

export default {
  createAnnouncement,
  getAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getInvestorAnnouncements,
  listAnnouncements
}

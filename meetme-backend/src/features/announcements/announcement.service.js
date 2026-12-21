import AppError from '../../utils/AppError.js'
import announcementRepo from './announcement.repo.js'

const VALID_STATUSES = ['open', 'paused', 'closed']
const VALID_CATEGORIES = [
  'fintech', 'edtech', 'healthtech', 'ecommerce',
  'social', 'productivity', 'ai', 'other'
]

const createAnnouncement = async (userId, data) => {
  const { title, description, objectives, requirements, category } = data

  if (!title || !description || !category) {
    throw new AppError('Title, description and category are required', 400)
  }

  if (!VALID_CATEGORIES.includes(category)) {
    throw new AppError('Invalid category', 400)
  }

  const announcement = await announcementRepo.createAnnouncement({
    investorId: userId,
    title,
    description,
    objectives: objectives || null,
    requirements: requirements || null,
    category
  })

  return announcement
}

const getAnnouncement = async (id) => {
  const announcement = await announcementRepo.findAnnouncementById(id)
  if (!announcement) {
    throw new AppError('Announcement not found', 404)
  }
  return announcement
}

const updateAnnouncement = async (userId, announcementId, data) => {
  const announcement = await announcementRepo.findAnnouncementById(announcementId)
  if (!announcement) {
    throw new AppError('Announcement not found', 404)
  }

  if (announcement.investor_id !== userId) {
    throw new AppError('You can only edit your own announcements', 403)
  }

  if (data.status !== undefined && !VALID_STATUSES.includes(data.status)) {
    throw new AppError('Invalid status', 400)
  }

  const updatedAnnouncement = await announcementRepo.updateAnnouncement(announcementId, data)
  return updatedAnnouncement
}

const deleteAnnouncement = async (userId, announcementId) => {
  const announcement = await announcementRepo.findAnnouncementById(announcementId)
  if (!announcement) {
    throw new AppError('Announcement not found', 404)
  }

  if (announcement.investor_id !== userId) {
    throw new AppError('You can only delete your own announcements', 403)
  }

  await announcementRepo.deleteAnnouncement(announcementId)
}

const getInvestorAnnouncements = async (investorId) => {
  const announcements = await announcementRepo.findAnnouncementsByInvestor(investorId)
  return announcements
}

const listAnnouncements = async () => {
  const announcements = await announcementRepo.findOpenAnnouncements(20)
  return announcements
}

export default {
  createAnnouncement,
  getAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
  getInvestorAnnouncements,
  listAnnouncements
}

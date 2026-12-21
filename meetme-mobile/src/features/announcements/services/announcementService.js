import { ENDPOINTS } from '../../../constants/api'
import apiClient from '../../../services/apiClient'

export const fetchAnnouncements = async () => {
  const response = await apiClient.get(ENDPOINTS.ANNOUNCEMENTS.BASE)
  const announcements = response?.data?.data?.announcements
  if (!Array.isArray(announcements)) {
    throw new Error('Unexpected server response while loading announcements.')
  }
  return announcements
}

export const createAnnouncement = async ({
  title,
  description,
  objectives,
  requirements,
  category,
}) => {
  const response = await apiClient.post(ENDPOINTS.ANNOUNCEMENTS.BASE, {
    title,
    description,
    objectives: objectives || undefined,
    requirements: requirements || undefined,
    category,
  })
  const announcement = response?.data?.data?.announcement
  if (!announcement?.id) {
    throw new Error('Unexpected server response while creating announcement.')
  }
  return announcement
}

export const fetchInvestorAnnouncements = async (userId) => {
  const response = await apiClient.get(ENDPOINTS.ANNOUNCEMENTS.BY_INVESTOR(userId))
  const announcements = response?.data?.data?.announcements
  if (!Array.isArray(announcements)) {
    throw new Error('Unexpected server response while loading announcements.')
  }
  return announcements
}

export default {
  fetchAnnouncements,
  createAnnouncement,
  fetchInvestorAnnouncements,
}

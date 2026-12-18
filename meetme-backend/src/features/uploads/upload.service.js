import { v2 as cloudinary } from 'cloudinary'
import config from '../../config/env.js'
import AppError from '../../utils/AppError.js'

const VALID_RESOURCE_TYPES = ['video', 'image']

const createUploadSignature = async (userId, resourceType) => {
  if (!VALID_RESOURCE_TYPES.includes(resourceType)) {
    throw new AppError('Invalid resource type', 400)
  }

  const timestamp = Math.round(Date.now() / 1000)
  const folder = `meetme/${resourceType}s/${userId}`
  const paramsToSign = { timestamp, folder }
  const signature = cloudinary.utils.api_sign_request(
    paramsToSign,
    config.cloudinary.apiSecret
  )

  return {
    signature,
    timestamp,
    folder,
    apiKey: config.cloudinary.apiKey,
    cloudName: config.cloudinary.cloudName,
    resourceType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${config.cloudinary.cloudName}/${resourceType}/upload`
  }
}

export default { createUploadSignature }

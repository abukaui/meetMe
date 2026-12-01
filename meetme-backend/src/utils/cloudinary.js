import { v2 as cloudinary } from 'cloudinary'
import config from '../config/env.js'

cloudinary.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret
})

const generateUploadSignature = (folder = 'meetme') => {
  const timestamp = Math.round(Date.now() / 1000)
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    config.cloudinary.apiSecret
  )

  return {
    timestamp,
    signature,
    folder,
    cloudName: config.cloudinary.cloudName,
    apiKey: config.cloudinary.apiKey
  }
}

const deleteAsset = async (publicId, resourceType = 'image') => {
  return cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType
  })
}

export { generateUploadSignature, deleteAsset }
export default cloudinary

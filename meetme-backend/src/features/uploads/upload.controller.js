import catchAsync from '../../utils/catchAsync.js'
import uploadService from './upload.service.js'

const getSignature = catchAsync(async (req, res) => {
  const { resourceType } = req.body
  const data = await uploadService.createUploadSignature(
    req.user.id,
    resourceType
  )
  res.status(200).json({ data })
})

export default { getSignature }

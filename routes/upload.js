let express = require("express")
let path = require("path")
let fs = require("fs")
let multer = require("multer")
let authMiddleWare = require("../middlewares/auth")
let error = require("../utils/errorHandler")

let app = express()

let uploadDir = path.join(__dirname, "../uploads/images")

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

function formatDateForFileName() {
  let now = new Date()

  let year = now.getFullYear()
  let month = String(now.getMonth() + 1).padStart(2, "0")
  let day = String(now.getDate()).padStart(2, "0")
  let hours = String(now.getHours()).padStart(2, "0")
  let minutes = String(now.getMinutes()).padStart(2, "0")
  let seconds = String(now.getSeconds()).padStart(2, "0")
  let milliseconds = String(now.getMilliseconds()).padStart(3, "0")

  return `${year}${month}${day}-${hours}${minutes}${seconds}-${milliseconds}`
}

function generateRandomNumber(length = 10) {
  let result = ""
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10)
  }
  return result
}

let storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    let ext = path.extname(file.originalname).toLowerCase()
    let datePart = formatDateForFileName()
    let randomPart = generateRandomNumber(10)
    let uniqueName = `img-${datePart}-${randomPart}${ext}`

    cb(null, uniqueName)
  }
})

function fileFilter(req, file, cb) {
  let allowedMimeTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif"
  ]

  let allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".gif"]

  let ext = path.extname(file.originalname).toLowerCase()
  let mimeType = file.mimetype.toLowerCase()

  if (!allowedExtensions.includes(ext)) {
    return cb(new Error("only image extensions are allowed"))
  }

  if (!allowedMimeTypes.includes(mimeType)) {
    return cb(new Error("only image mime types are allowed"))
  }

  cb(null, true)
}

let upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024
  }
})

// upload image
app.post("/upload", authMiddleWare, (req, res) => {
  upload.single("image")(req, res, function (err) {
    try {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return error("image size must be less than 5mb", 400, res, err.message)
        }

        return error("multer error", 400, res, err.message)
      }

      if (err) {
        return error("upload error", 400, res, err.message)
      }

      if (!req.file) {
        return error("no image uploaded", 400, res, null)
      }

      return res.status(201).json({
        message: "image uploaded successfully",
        data: {
          filename: req.file.filename,
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
          path: `/api/images/${req.file.filename}`
        }
      })
    } catch (err) {
      return error("cannot upload image", 500, res, err)
    }
  })
})

// get image with auth
app.get("/images/:filename", authMiddleWare, (req, res) => {
  try {
    let filename = path.basename(req.params.filename)
    let filePath = path.join(uploadDir, filename)

    if (!fs.existsSync(filePath)) {
      return error("image not found", 404, res, null)
    }

    return res.sendFile(filePath)
  } catch (err) {
    return error("cannot get image", 500, res, err)
  }
})

module.exports = app
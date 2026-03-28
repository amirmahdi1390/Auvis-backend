let jwt = require("jsonwebtoken")

function authMiddleware(req, res, next) {
  try {
    let authHeader = req.headers.authorization

    if (!authHeader) {
      return res.status(401).json({
        message: "no token provided"
      })
    }

    let token = authHeader.split(" ")[1]

    if (!token) {
      return res.status(401).json({
        message: "invalid token format"
      })
    }

    let verify = jwt.verify(token, process.env.JWT_SECRET)

    req.user = verify
    next()
  } catch (err) {
    return res.status(401).json({
      message: "couldnt authorize you",
      error: err.message
    })
  }
}

module.exports = authMiddleware
let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let jwt = require("jsonwebtoken")
let bcrypt = require("bcrypt")
let {signupSchema,loginSchema} = require("../utils/models/authModels")
//? signup
app.post("/signup", async (req, res) => {
  try {
    let validation = signupSchema.safeParse(req.body)

    if (validation.success == false) {
      return error("validation error", 400, res, validation.error.flatten())
    }

    let { fullname, username, password } = validation.data

    let hashedPassword = await bcrypt.hash(password, 10)

    let user = await db.query(
      `
      INSERT INTO users (fullname, username, password)
      VALUES ($1, $2, $3)
      RETURNING *
      `,
      [fullname, username, hashedPassword]
    )

    user = user.rows[0]

    let token = jwt.sign(
      {
        userId: user.id,
        username: user.username
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )

    return res.status(201).json({
      message: "signup successful",
      token: token,
      data: {
        id: user.id,
        fullname: user.fullname,
        username: user.username,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    })
  } catch (err) {
    if (err.code == "23505") {
      return error("this username already exists", 400, res, null)
    }

    return error("db error cannot signup user", 500, res, err)
  }
})

//? login
app.post("/login", async (req, res) => {
  try {
    let validation = loginSchema.safeParse(req.body)

    if (validation.success == false) {
      return error("validation error", 400, res, validation.error.flatten())
    }

    let { username, password } = validation.data

    let user = await db.query(
      `SELECT * FROM users WHERE username = $1`,
      [username]
    )

    user = user.rows[0]

    if (!user) {
      return error("invalid username or password", 401, res, null)
    }

    let verify = await bcrypt.compare(password, user.password)

    if (!verify) {
      return error("invalid username or password", 401, res, null)
    }

    let token = jwt.sign(
      {
        userId: user.id,
        username: user.username
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    )

    return res.json({
      message: "login successful",
      token: token,
      data: {
        id: user.id,
        fullname: user.fullname,
        username: user.username,
        created_at: user.created_at,
        updated_at: user.updated_at
      }
    })
  } catch (err) {
    return error("db error cannot login user", 500, res, err)
  }
})

module.exports = app
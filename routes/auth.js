let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let jwt = require("jsonwebtoken")
let bcrypt = require("bcryptjs")
let { z } = require("zod")

let signupSchema = z.object({
  fullname: z.string().min(1, "fullname is required"),
  username: z.string().min(3, "username must be at least 3 characters"),
  password: z.string().min(6, "password must be at least 6 characters")
})

let loginSchema = z.object({
  username: z.string().min(1, "username is required"),
  password: z.string().min(1, "password is required")
})

//? signup
app.post("/auth/signup", async (req, res) => {
  try {
    let validation = signupSchema.safeParse(req.body)

    if (validation.success == false) {
      return error("validation error", 400, res, validation.error.flatten())
    }

    let { fullname, username, password } = validation.data

    let existingUser = await db.query(
      `SELECT * FROM users WHERE username = $1`,
      [username]
    )

    if (existingUser.rows[0]) {
      return error("this username already exists", 400, res, null)
    }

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

    res.status(201).json({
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
    error("db error cannot signup user", 500, res, err)
  }
})

//? login
app.post("/auth/login", async (req, res) => {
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

    let isMatch = await bcrypt.compare(password, user.password)

    if (!isMatch) {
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

    res.json({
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
    error("db error cannot login user", 500, res, err)
  }
})

module.exports = app
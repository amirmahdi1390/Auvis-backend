let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let { z } = require("zod")
let authMiddleware = require("../middlewares/authMiddleware")
let checkManagerOrAdmin = require("../middlewares/checkManagerOrAdmin")

let assignUserToEmployeeSchema = z.object({
  user_id: z.coerce.number().int()
})

let permissionSchema = z.object({
  name: z.string().min(1, "name is required"),
  delete: z.boolean(),
  edit: z.boolean(),
  add: z.boolean(),
  purchase: z.boolean(),
  sale: z.boolean(),
  pay: z.boolean(),
  trade: z.boolean()
})

//? current user info
app.get("/auth/me", authMiddleware, async (req, res) => {
  try {
    let user = await db.query(
      `SELECT * FROM users WHERE id = $1`,
      [req.user.userId]
    )

    user = user.rows[0]

    if (!user) {
      return error("user not found", 404, res, null)
    }

    let employee = await db.query(
      `
      SELECT e.*, p.name as position_name
      FROM employees e
      LEFT JOIN positions p ON e.position_id = p.id
      WHERE e.user_id = $1
      `,
      [user.id]
    )

    employee = employee.rows[0] || null

    let permissions = null

    if (employee) {
      permissions = await db.query(
        `SELECT * FROM peremissions WHERE employee_id = $1`,
        [employee.id]
      )

      permissions = permissions.rows[0] || null
    }

    res.json({
      message: "current user fetched successfully",
      data: {
        user: user,
        employee: employee,
        permissions: permissions
      }
    })
  } catch (err) {
    error("db error cannot get current user", 500, res, err)
  }
})

//? assign a user to employee
app.put(
  "/employees/:id/assign-user",
  authMiddleware,
  checkManagerOrAdmin,
  async (req, res) => {
    try {
      let validation = assignUserToEmployeeSchema.safeParse(req.body)

      if (validation.success == false) {
        return error("validation error", 400, res, validation.error.flatten())
      }

      let employeeId = req.params.id
      let { user_id } = validation.data

      let employee = await db.query(
        `SELECT * FROM employees WHERE id = $1`,
        [employeeId]
      )

      employee = employee.rows[0]

      if (!employee) {
        return error("employee not found", 404, res, null)
      }

      let user = await db.query(
        `SELECT * FROM users WHERE id = $1`,
        [user_id]
      )

      user = user.rows[0]

      if (!user) {
        return error("user not found", 404, res, null)
      }

      let existingEmployeeForUser = await db.query(
        `SELECT * FROM employees WHERE user_id = $1 AND id <> $2`,
        [user_id, employeeId]
      )

      if (existingEmployeeForUser.rows[0]) {
        return error("this user is already connected to another employee", 400, res, null)
      }

      let updatedEmployee = await db.query(
        `
        UPDATE employees SET
          user_id = $1
        WHERE id = $2
        RETURNING *
        `,
        [user_id, employeeId]
      )

      res.json({
        message: "user assigned to employee successfully",
        data: updatedEmployee.rows[0]
      })
    } catch (err) {
      error("db error cannot assign user to employee", 500, res, err)
    }
  }
)

//? get permissions of a user by user id
app.get(
  "/users/:id/permissions",
  authMiddleware,
  checkManagerOrAdmin,
  async (req, res) => {
    try {
      let userId = req.params.id

      let employee = await db.query(
        `SELECT * FROM employees WHERE user_id = $1`,
        [userId]
      )

      employee = employee.rows[0]

      if (!employee) {
        return error("this user is not connected to any employee", 404, res, null)
      }

      let permissions = await db.query(
        `SELECT * FROM peremissions WHERE employee_id = $1`,
        [employee.id]
      )

      res.json({
        message: "permissions fetched successfully",
        data: permissions.rows[0] || null
      })
    } catch (err) {
      error("db error cannot get permissions", 500, res, err)
    }
  }
)

//? create or update permissions of a user by user id
app.put(
  "/users/:id/permissions",
  authMiddleware,
  checkManagerOrAdmin,
  async (req, res) => {
    try {
      let validation = permissionSchema.safeParse(req.body)

      if (validation.success == false) {
        return error("validation error", 400, res, validation.error.flatten())
      }

      let userId = req.params.id
      let { name, delete: del, edit, add, purchase, sale, pay, trade } = validation.data

      let employee = await db.query(
        `SELECT * FROM employees WHERE user_id = $1`,
        [userId]
      )

      employee = employee.rows[0]

      if (!employee) {
        return error("this user is not connected to any employee", 404, res, null)
      }

      let existingPermission = await db.query(
        `SELECT * FROM peremissions WHERE employee_id = $1`,
        [employee.id]
      )

      let savedPermission

      if (existingPermission.rows[0]) {
        savedPermission = await db.query(
          `
          UPDATE peremissions SET
            name = $1,
            delete = $2,
            edit = $3,
            add = $4,
            purchase = $5,
            sale = $6,
            pay = $7,
            trade = $8
          WHERE employee_id = $9
          RETURNING *
          `,
          [name, del, edit, add, purchase, sale, pay, trade, employee.id]
        )
      } else {
        savedPermission = await db.query(
          `
          INSERT INTO peremissions
          (name, delete, edit, add, purchase, sale, employee_id, pay, trade)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
          RETURNING *
          `,
          [name, del, edit, add, purchase, sale, employee.id, pay, trade]
        )
      }

      res.json({
        message: "user permissions updated successfully",
        data: savedPermission.rows[0]
      })
    } catch (err) {
      error("db error cannot update permissions", 500, res, err)
    }
  }
)

module.exports = app
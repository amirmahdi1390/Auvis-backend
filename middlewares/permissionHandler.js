let db = require("../configs/dbConfig")

function checkPermission(permissionName) {
  return async function (req, res, next) {
    try {
      let userId = req.user.userId

      let employee = await db.query(
        `SELECT * FROM employees WHERE user_id = $1`,
        [userId]
      )

      employee = employee.rows[0]

      if (!employee) {
        return res.status(403).json({
          message: "this user is not connected to any employee"
        })
      }

      let permission = await db.query(
        `SELECT * FROM peremissions WHERE employee_id = $1`,
        [employee.id]
      )

      permission = permission.rows[0]

      if (!permission) {
        return res.status(403).json({
          message: "no permissions found for this employee"
        })
      }

      if (!permission[permissionName]) {
        return res.status(403).json({
          message: `you do not have permission for ${permissionName}`
        })
      }

      req.employee = employee
      req.permission = permission

      next()
    } catch (err) {
      return res.status(500).json({
        message: "cannot check permission",
        error: err.message
      })
    }
  }
}

module.exports = checkPermission
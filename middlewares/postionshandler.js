let db = require("../configs/dbConfig")

async function checkManagerOrAdmin(req, res, next) {
  try {
    let userId = req.user.userId

    let employee = await db.query(
      `
      SELECT e.*, p.name as position_name
      FROM employees e
      LEFT JOIN positions p ON e.position_id = p.id
      WHERE e.user_id = $1
      `,
      [userId]
    )

    employee = employee.rows[0]

    if (!employee) {
      return res.status(403).json({
        message: "this user is not connected to any employee"
      })
    }

    if (
      employee.position_name !== "admin" &&
      employee.position_name !== "manager"
    ) {
      return res.status(403).json({
        message: "only admin or manager can do this action"
      })
    }

    req.employee = employee
    next()
  } catch (err) {
    return res.status(500).json({
      message: "cannot check manager/admin role",
      error: err.message
    })
  }
}

module.exports = checkManagerOrAdmin
let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")

app.get("/inventory", async (req, res) => {
  try {
    let limit = req.query.limit
    let queryLimit = ""

    if (limit && !isNaN(Number(limit)) && Number(limit) > 0) {
      queryLimit = ` ORDER BY id DESC LIMIT ${Number(limit)}`
    }

    let [
      weight_units,
      transaction_types,
      sales,
      purities,
      positions,
      persons,
      person_types,
      person_accounts,
      permissions,
      payments,
      payment_categories,
      jewelry_categories,
      gold_categories,
      financial_transactions,
      employees,
      companies,
      commodity_categories,
      coin_categories,
      cash,
      accounts
    ] = await Promise.all([
      db.query(`SELECT * FROM weight_units${queryLimit}`),
      db.query(`SELECT * FROM transactions_type${queryLimit}`),
      db.query(`SELECT * FROM sales${queryLimit}`),
      db.query(`SELECT * FROM purities${queryLimit}`),
      db.query(`SELECT * FROM positions${queryLimit}`),
      db.query(`SELECT * FROM persons${queryLimit}`),
      db.query(`SELECT * FROM person_type${queryLimit}`),
      db.query(`SELECT * FROM person_accounts${queryLimit}`),
      db.query(`SELECT * FROM peremissions${queryLimit}`),
      db.query(`SELECT * FROM payments${queryLimit}`),
      db.query(`SELECT * FROM payment_category${queryLimit}`),
      db.query(`SELECT * FROM jewelry_categories${queryLimit}`),
      db.query(`SELECT * FROM gold_categories${queryLimit}`),
      db.query(`SELECT * FROM financial_transections${queryLimit}`),
      db.query(`SELECT * FROM employees${queryLimit}`),
      db.query(`SELECT * FROM companies${queryLimit}`),
      db.query(`SELECT * FROM commodity_categories${queryLimit}`),
      db.query(`SELECT * FROM coin_categories${queryLimit}`),
      db.query(`SELECT * FROM cash${queryLimit}`),
      db.query(`SELECT * FROM accounts${queryLimit}`)
    ])

    res.json({
      message: "master data fetched successfully",
      data: {
        weight_units: weight_units.rows,
        transaction_types: transaction_types.rows,
        sales: sales.rows,
        purities: purities.rows,
        positions: positions.rows,
        persons: persons.rows,
        person_types: person_types.rows,
        person_accounts: person_accounts.rows,
        permissions: permissions.rows,
        payments: payments.rows,
        payment_categories: payment_categories.rows,
        jewelry_categories: jewelry_categories.rows,
        gold_categories: gold_categories.rows,
        financial_transactions: financial_transactions.rows,
        employees: employees.rows,
        companies: companies.rows,
        commodity_categories: commodity_categories.rows,
        coin_categories: coin_categories.rows,
        cash: cash.rows,
        accounts: accounts.rows
      }
    })
  } catch (err) {
    error("db error cannot get master data", 500, res, err)
  }
})

module.exports = app
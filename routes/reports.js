let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let cron = require("node-cron")
let { z } = require("zod")
let {
  format,
  subMonths,
  subYears,
  startOfMonth,
  endOfMonth,
  startOfYear,
  endOfYear
} = require("date-fns")

let cronJob = null

let reportTimeSchema = z.object({
  hour: z.coerce.number().int().min(0).max(23),
  minute: z.coerce.number().int().min(0).max(59)
})

let generateReportSchema = z.object({
  date: z.string().optional(),
  description: z.string().nullable().optional()
})

function getTodayDate() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kabul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date())

  const year = parts.find((p) => p.type === "year").value
  const month = parts.find((p) => p.type === "month").value
  const day = parts.find((p) => p.type === "day").value

  return `${year}-${month}-${day}`
}

function formatDateOnly(value) {
  if (!value) return null

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kabul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date(value))

  const year = parts.find((p) => p.type === "year").value
  const month = parts.find((p) => p.type === "month").value
  const day = parts.find((p) => p.type === "day").value

  return `${year}-${month}-${day}`
}

async function generateDailyReport(date, description = null) {
  let totalSales = await db.query(
    `
    SELECT 
      COUNT(*)::int AS total_sales_count,
      COALESCE(SUM(total), 0)::numeric AS total_sales_amount
    FROM sales
    WHERE DATE(timestamp AT TIME ZONE 'Asia/Kabul') = $1
    `,
    [date]
  )

  let totalPurchases = await db.query(
    `
    SELECT 
      COUNT(*)::int AS total_purchase_count,
      COALESCE(SUM(total), 0)::numeric AS total_purchase_amount
    FROM purchases
    WHERE DATE(timestamp AT TIME ZONE 'Asia/Kabul') = $1
    `,
    [date]
  )

  let salesByType = await db.query(
    `
    SELECT
      p.type,
      COUNT(si.id)::int AS item_count,
      COALESCE(SUM(si.price * si.quantity), 0)::numeric AS total_amount,
      COALESCE(SUM(si.total_weight), 0)::numeric AS total_weight,
      COALESCE(SUM(si.quantity), 0)::numeric AS total_quantity
    FROM sales_items si
    JOIN sales s ON s.id = si.sale_id
    JOIN products p ON p.id = si.item_id
    WHERE DATE(s.timestamp AT TIME ZONE 'Asia/Kabul') = $1
    GROUP BY p.type
    `,
    [date]
  )

  let purchasesByType = await db.query(
    `
    SELECT
      p.type,
      COUNT(pi.id)::int AS item_count,
      COALESCE(SUM(pi.price * pi.quantity), 0)::numeric AS total_amount,
      COALESCE(SUM(pi.total_weight), 0)::numeric AS total_weight,
      COALESCE(SUM(pi.quantity), 0)::numeric AS total_quantity
    FROM purchase_items pi
    JOIN purchases pu ON pu.id = pi.purchase_id
    JOIN products p ON p.id = pi.item_id
    WHERE DATE(pu.timestamp AT TIME ZONE 'Asia/Kabul') = $1
    GROUP BY p.type
    `,
    [date]
  )

  let totalCash = await db.query(`
    SELECT COALESCE(SUM(balance), 0)::numeric AS total_cash
    FROM cash
  `)

  let reportData = {
    date: date,

    total_sales_count: totalSales.rows[0].total_sales_count || 0,
    total_sales_amount: totalSales.rows[0].total_sales_amount || 0,

    total_gold_sales_amount: 0,
    total_gold_sales_count: 0,
    total_gold_sales_weight: 0,

    total_jewelry_sales_count: 0,
    total_jewelry_sales_amount: 0,

    total_coin_sales_count: 0,
    total_coin_sales_amount: 0,

    total_commodity_sales_count: 0,
    total_commodity_sales_amount: 0,

    total_purchase_count: totalPurchases.rows[0].total_purchase_count || 0,
    total_purchase_amount: totalPurchases.rows[0].total_purchase_amount || 0,

    total_gold_purchase_count: 0,
    total_gold_purchase_amount: 0,
    total_gold_purchase_weight: 0,

    total_coin_purchase_count: 0,
    total_coin_purchase_amount: 0,

    total_jewelry_purchase_count: 0,
    total_jewelry_purchase_amount: 0,

    total_commodity_purchase_count: 0,
    total_commodity_purchase_amount: 0,

    total_cash_amount: totalCash.rows[0].total_cash || 0,

    total_gold_weight: 0,
    total_coin_quantity: 0,
    description: description ?? null
  }

  for (let row of salesByType.rows) {
    if (row.type === "gold") {
      reportData.total_gold_sales_count = row.item_count || 0
      reportData.total_gold_sales_amount = row.total_amount || 0
      reportData.total_gold_sales_weight = row.total_weight || 0
    }

    if (row.type === "jewelry") {
      reportData.total_jewelry_sales_count = row.item_count || 0
      reportData.total_jewelry_sales_amount = row.total_amount || 0
    }

    if (row.type === "coin") {
      reportData.total_coin_sales_count = row.item_count || 0
      reportData.total_coin_sales_amount = row.total_amount || 0
      reportData.total_coin_quantity = row.total_quantity || 0
    }

    if (row.type === "commodity") {
      reportData.total_commodity_sales_count = row.item_count || 0
      reportData.total_commodity_sales_amount = row.total_amount || 0
    }
  }

  for (let row of purchasesByType.rows) {
    if (row.type === "gold") {
      reportData.total_gold_purchase_count = row.item_count || 0
      reportData.total_gold_purchase_amount = row.total_amount || 0
      reportData.total_gold_purchase_weight = row.total_weight || 0
    }

    if (row.type === "jewelry") {
      reportData.total_jewelry_purchase_count = row.item_count || 0
      reportData.total_jewelry_purchase_amount = row.total_amount || 0
    }

    if (row.type === "coin") {
      reportData.total_coin_purchase_count = row.item_count || 0
      reportData.total_coin_purchase_amount = row.total_amount || 0
    }

    if (row.type === "commodity") {
      reportData.total_commodity_purchase_count = row.item_count || 0
      reportData.total_commodity_purchase_amount = row.total_amount || 0
    }
  }

  reportData.total_gold_weight =
    Number(reportData.total_gold_sales_weight || 0) +
    Number(reportData.total_gold_purchase_weight || 0)

  let existingReport = await db.query(
    `SELECT * FROM daily_reports WHERE date = $1`,
    [date]
  )

  let savedReport

  if (existingReport.rows[0]) {
    savedReport = await db.query(
      `
      UPDATE daily_reports SET
        total_sales_count = $1,
        total_sales_amount = $2,
        total_gold_sales_amount = $3,
        total_gold_sales_count = $4,
        total_gold_sales_weight = $5,
        total_jewelry_sales_count = $6,
        total_jewelry_sales_amount = $7,
        total_coin_sales_count = $8,
        total_coin_sales_amount = $9,
        total_commodity_sales_count = $10,
        total_commodity_sales_amount = $11,
        total_purchase_count = $12,
        total_purchase_amount = $13,
        total_gold_purchase_count = $14,
        total_gold_purchase_amount = $15,
        total_gold_purchase_weight = $16,
        total_coin_purchase_count = $17,
        total_coin_purchase_amount = $18,
        total_jewelry_purchase_count = $19,
        total_jewelry_purchase_amount = $20,
        total_commodity_purchase_count = $21,
        total_commodity_purchase_amount = $22,
        total_cash_amount = $23,
        total_gold_weight = $24,
        total_coin_quantity = $25,
        description = $26
      WHERE date = $27
      RETURNING *
      `,
      [
        reportData.total_sales_count,
        reportData.total_sales_amount,
        reportData.total_gold_sales_amount,
        reportData.total_gold_sales_count,
        reportData.total_gold_sales_weight,
        reportData.total_jewelry_sales_count,
        reportData.total_jewelry_sales_amount,
        reportData.total_coin_sales_count,
        reportData.total_coin_sales_amount,
        reportData.total_commodity_sales_count,
        reportData.total_commodity_sales_amount,
        reportData.total_purchase_count,
        reportData.total_purchase_amount,
        reportData.total_gold_purchase_count,
        reportData.total_gold_purchase_amount,
        reportData.total_gold_purchase_weight,
        reportData.total_coin_purchase_count,
        reportData.total_coin_purchase_amount,
        reportData.total_jewelry_purchase_count,
        reportData.total_jewelry_purchase_amount,
        reportData.total_commodity_purchase_count,
        reportData.total_commodity_purchase_amount,
        reportData.total_cash_amount,
        reportData.total_gold_weight,
        reportData.total_coin_quantity,
        reportData.description,
        date
      ]
    )
  } else {
    savedReport = await db.query(
      `
      INSERT INTO daily_reports (
        date,
        total_sales_count,
        total_sales_amount,
        total_gold_sales_amount,
        total_gold_sales_count,
        total_gold_sales_weight,
        total_jewelry_sales_count,
        total_jewelry_sales_amount,
        total_coin_sales_count,
        total_coin_sales_amount,
        total_commodity_sales_count,
        total_commodity_sales_amount,
        total_purchase_count,
        total_purchase_amount,
        total_gold_purchase_count,
        total_gold_purchase_amount,
        total_gold_purchase_weight,
        total_coin_purchase_count,
        total_coin_purchase_amount,
        total_jewelry_purchase_count,
        total_jewelry_purchase_amount,
        total_commodity_purchase_count,
        total_commodity_purchase_amount,
        total_cash_amount,
        total_gold_weight,
        total_coin_quantity,
        description,
        created_at
      )
      VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,
        $13,$14,$15,$16,$17,$18,$19,$20,$21,$22,
        $23,$24,$25,$26,$27,NOW()
      )
      RETURNING *
      `,
      [
        reportData.date,
        reportData.total_sales_count,
        reportData.total_sales_amount,
        reportData.total_gold_sales_amount,
        reportData.total_gold_sales_count,
        reportData.total_gold_sales_weight,
        reportData.total_jewelry_sales_count,
        reportData.total_jewelry_sales_amount,
        reportData.total_coin_sales_count,
        reportData.total_coin_sales_amount,
        reportData.total_commodity_sales_count,
        reportData.total_commodity_sales_amount,
        reportData.total_purchase_count,
        reportData.total_purchase_amount,
        reportData.total_gold_purchase_count,
        reportData.total_gold_purchase_amount,
        reportData.total_gold_purchase_weight,
        reportData.total_coin_purchase_count,
        reportData.total_coin_purchase_amount,
        reportData.total_jewelry_purchase_count,
        reportData.total_jewelry_purchase_amount,
        reportData.total_commodity_purchase_count,
        reportData.total_commodity_purchase_amount,
        reportData.total_cash_amount,
        reportData.total_gold_weight,
        reportData.total_coin_quantity,
        reportData.description
      ]
    )
  }

  let report = savedReport.rows[0]
  report.date = formatDateOnly(report.date)
  return report
}

async function startReportCron() {
  try {
    let timeData = await db.query(
      `SELECT * FROM report_time_settings ORDER BY id ASC LIMIT 1`
    )

    let reportTime = timeData.rows[0]

    if (!reportTime) return

    if (cronJob) {
      cronJob.stop()
    }

    cronJob = cron.schedule(`${reportTime.minute} ${reportTime.hour} * * *`, async () => {
      try {
        let today = getTodayDate()
        console.log(today);
        
        await generateDailyReport(today, "auto generated report")
        console.log(`daily report auto generated for ${today}`)
      } catch (err) {
        console.log("auto report error:", err.message)
      }
    })

    console.log(`report cron started at ${reportTime.hour}:${reportTime.minute}`)
  } catch (err) {
    console.log("cannot start cron:", err.message)
  }
}

// get all / filtered reports
app.get("/reports", async (req, res) => {
  try {
    let { kind, preset, from, to } = req.query
    let data

    if (!kind && !preset && !from && !to) {
      data = await db.query(`SELECT * FROM daily_reports ORDER BY date DESC`)
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "all reports fetched", data: data.rows })
    }

    if (kind === "daily" && !preset && !from && !to) {
      data = await db.query(`SELECT * FROM daily_reports ORDER BY date DESC`)
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "daily reports fetched", data: data.rows })
    }

    if (preset === "today") {
      data = await db.query(
        `SELECT * FROM daily_reports WHERE date = $1 ORDER BY date DESC`,
        [getTodayDate()]
      )
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "today report fetched", data: data.rows })
    }

    if (preset === "lastMonth") {
      let start = format(startOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd")
      let end = format(endOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd")

      data = await db.query(
        `SELECT * FROM daily_reports WHERE date BETWEEN $1 AND $2 ORDER BY date DESC`,
        [start, end]
      )
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "last month reports fetched", data: data.rows })
    }

    if (preset === "lastYear") {
      let start = format(startOfYear(subYears(new Date(), 1)), "yyyy-MM-dd")
      let end = format(endOfYear(subYears(new Date(), 1)), "yyyy-MM-dd")

      data = await db.query(
        `SELECT * FROM daily_reports WHERE date BETWEEN $1 AND $2 ORDER BY date DESC`,
        [start, end]
      )
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "last year reports fetched", data: data.rows })
    }

    if (from && to) {
      data = await db.query(
        `SELECT * FROM daily_reports WHERE date BETWEEN $1 AND $2 ORDER BY date DESC`,
        [from, to]
      )
      data.rows = data.rows.map((row) => {
        row.date = formatDateOnly(row.date)
        return row
      })
      return res.json({ message: "reports between dates fetched", data: data.rows })
    }

    data = await db.query(`SELECT * FROM daily_reports ORDER BY date DESC`)
    data.rows = data.rows.map((row) => {
      row.date = formatDateOnly(row.date)
      return row
    })
    return res.json({ message: "reports fetched", data: data.rows })
  } catch (err) {
    error("db error cannot get reports", 500, res, err)
  }
})

// manual generate
app.post("/reports/daily/generate", async (req, res) => {
  try {
    let validation = generateReportSchema.safeParse(req.body)

    if (!validation.success) {
      return error("validation error", 400, res, validation.error.flatten())
    }

    let date = validation.data.date || getTodayDate()
    let description = validation.data.description ?? null

    let report = await generateDailyReport(date, description)

    res.json({
      message: "daily report generated successfully",
      data: report
    })
  } catch (err) {
    error("db error cannot generate daily report", 500, res, err)
  }
})

// set report auto time
app.post("/report-time", async (req, res) => {
  try {
    let validation = reportTimeSchema.safeParse(req.body)

    if (!validation.success) {
      return error("validation error", 400, res, validation.error.flatten())
    }

    let { hour, minute } = validation.data

    let existing = await db.query(
      `SELECT * FROM report_time_settings ORDER BY id ASC LIMIT 1`
    )

    let savedTime

    if (existing.rows[0]) {
      savedTime = await db.query(
        `
        UPDATE report_time_settings SET
        hour = $1,
        minute = $2,
        updated_at = NOW()
        WHERE id = $3
        RETURNING *
        `,
        [hour, minute, existing.rows[0].id]
      )
    } else {
      savedTime = await db.query(
        `
        INSERT INTO report_time_settings (hour, minute)
        VALUES ($1, $2)
        RETURNING *
        `,
        [hour, minute]
      )
    }

    await startReportCron()

    res.json({
      message: "report time updated successfully",
      data: savedTime.rows[0]
    })
  } catch (err) {
    error("db error cannot update report time", 500, res, err)
  }
})

// get report auto time
app.get("/report-time", async (req, res) => {
  try {
    let data = await db.query(
      `SELECT * FROM report_time_settings ORDER BY id ASC LIMIT 1`
    )

    res.json({
      message: "report time fetched successfully",
      data: data.rows[0] || null
    })
  } catch (err) {
    error("db error cannot get report time", 500, res, err)
  }
})

startReportCron()

module.exports = app
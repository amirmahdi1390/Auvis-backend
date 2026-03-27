require("dotenv").config()
let express = require("express")
let app = express()
let port = process.env.PORT
let swaggerUi = require("swagger-ui-express")
let fs = require("fs")
let cors = require("cors")
const { default: helmet } = require("helmet")
const morgan = require("morgan")
const pino = require("pino")
const { default: chalk } = require("chalk")
let logger = pino({
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    },
  });
let healthRoute = require("./routes/health")
let dbHealthRoute = require("./routes/dbHealth")
let crudRoutes = require("./routes/crud")
let transectionRoutes = require("./routes/transection")
let reportHealth = require("./routes/reports")
let inventoryRoute = require("./routes/inventory")
let authRoutes = require("./routes/auth")
let employeesRoutes = require("./routes/emplyees")
let moneyRoutes = require("./routes/money")
app.use(cors())
app.use(express.json())
app.use(helmet())
app.use(morgan("dev"))
app.use(healthRoute)
app.use(dbHealthRoute)
app.use("/api",crudRoutes)
app.use("/api",transectionRoutes)
app.use("/api",reportHealth)
app.use("/api",inventoryRoute)
app.use("/auth",authRoutes)
app.use("/auth",employeesRoutes)
app.use("/api",moneyRoutes)

const swaggerDocument = JSON.parse(
    fs.readFileSync("./swagger.json", "utf-8")
  );
  
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  


app.listen(port||8000 ,()=>{
    logger.info(chalk.blue(`server is running on ${chalk.green( `port ${port||8000}`)}`))
})

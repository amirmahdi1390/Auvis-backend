require("dotenv").config()
let express = require("express")
let app = express()
let path = require("path")
let port = process.env.PORT
let swaggerUi = require("swagger-ui-express")
let fs = require("fs")
let cors = require("cors")
let { default: helmet } = require("helmet")
let morgan = require("morgan")
let pino = require("pino")
let { default: chalk } = require("chalk")
let swaggerDocument = JSON.parse(
    fs.readFileSync("./swagger.json", "utf-8")
  ); 
let logger = pino({
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    },
  });
//!===========================================
//? routes imports
//!===========================================
let healthRoute = require("./routes/health")
let dbHealthRoute = require("./routes/dbHealth")
let crudRoutes = require("./routes/crud")
let transectionRoutes = require("./routes/transection")
let reportHealth = require("./routes/reports")
let inventoryRoute = require("./routes/inventory")
let authRoutes = require("./routes/auth")
let employeesRoutes = require("./routes/emplyees")
let moneyRoutes = require("./routes/money")
let uploadRoute = require("./routes/upload")
//!==============================================
//? routes and middleWares configs
//!===============================================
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
app.use("/api",uploadRoute)
app.use("/images", express.static(path.join(__dirname, "/images")))
app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  


//*listener
app.listen(port||5000 ,()=>{
    logger.info(chalk.blue(`server is running on ${chalk.green( `port ${port||5000}`)}`))
})

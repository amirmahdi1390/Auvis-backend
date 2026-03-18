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
let logger = pino()
app.use(cors())
app.use(express.json())
app.use(helmet())
app.use(morgan("dev"))

const swaggerDocument = JSON.parse(
    fs.readFileSync("./swagger.json", "utf-8")
  );
  
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));
  


app.get("/health",(req,res)=>{
    res.json({message:"server is working well"})
})

app.listen(port||8000 ,()=>{
    logger.info(chalk.blue(`server is running on port ${port||8000}`))
})

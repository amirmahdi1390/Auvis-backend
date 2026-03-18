let pino = require("pino")
let logger = pino({
    transport: {
      target: 'pino-pretty',
      options: {
        colorize: true,
      },
    },
  });;


function errorHandler(message,statusCode,res,error) {
    logger.error(`${error},message:${message}`)
    res.status(statusCode).json({message:message,error:error})
}

module.exports = errorHandler
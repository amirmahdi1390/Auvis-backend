let express = require("express")
let app = express()

app.get("/health",(req,res)=>{
    res.json({message:"server is working well"})
})

module.exports = app
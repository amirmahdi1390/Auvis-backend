let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
app.get("/dbHealth",async(req,res)=>{
    try{
         await db.query("SELECT 1")
         res.json({message:"db is working well"})
    }catch(err){
        error("db error",401,res,err)
    }

})


module.exports = app
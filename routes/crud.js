let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let authMiddleWare = require("../middlewares/auth")
let permissionHandler = require("../middlewares/permissionHandler")
let filterHandler = require("../utils/queryFillterHandler")
let CRUD_MODELS = require("../utils/models/crudModels")

CRUD_MODELS.forEach((m)=>{
    //? gets
    app.get(`/${m.route}`,authMiddleWare,async(req,res)=>{
        try{
            let filterData = filterHandler(req.query,m)

            let data = await db.query(`
                SELECT * FROM ${m.table}
                ${filterData.whereClause}
                ${filterData.limitClause}
                `,filterData.values)

            res.json({message:"data collected successfully",data:data.rows})
        }catch(err){
            error("db error cannot get data",401,res,err)
        }
    })
    //? gets by id
    app.get(`/${m.route}/:id`,authMiddleWare,async(req,res)=>{
        let id = req.params.id
        try{
            let data = await db.query(`SELECT * FROM ${m.table} WHERE id = $1`,[id])
            res.json({message:"data collected successfully",data:data.rows})
        }catch(err){
            error("db error cannot get data",401,res,err)
        }
    })
    //? posts
    app.post(`/${m.route}`,authMiddleWare,permissionHandler("add"),async(req,res)=>{
       try{
        let validation = m.schema.safeParse(req?.body) 

        let newData = validation.success == false ? error("validation error",400,res,validation.error.flatten()): validation.data
        let values = m?.fields.map((f)=>{
            return newData[f] ?? null   
        })
       
        let parameters = m.fields.map((p,i)=>(`$${i+1}`)).join(",")
     
         let data = await db.query(`INSERT INTO ${m.table} (${m.fields})
            VALUES(${parameters})
            RETURNING *
            `,values)
            res.json({message:"added successfully",data:data.rows})
       }catch(err){
        error("db error cannot post data",401,res,err)
       }
        
    })
    //?puts 
    app.put(`/${m.route}/:id`,authMiddleWare,permissionHandler("edit"),async(req,res)=>{
       try{
        let validation = m.schema.partial().safeParse(req.body)
        let id = req.params.id
        let newData = validation.success == false ? error("validation error",400,res,validation.error.flatten()):validation.data
        let values = m?.fields.map((f)=>{
            return newData[f] ?? null   
        })
       
        let parameters = m.fields.map((p,i)=>(`${p}=$${i+1}`)).join(",")
        console.log(parameters);
        
        let data = await db.query(`UPDATE ${m.table} SET 
            ${parameters}
            WHERE id = ${id}
            RETURNING *
            `,values)
            res.json({message:"updated successfully",data:data.rows})
       }catch(err){
        error("db error cannot put data",401,res,err)
       }
    })
    //? deletes
    app.delete(`/${m.route}/:id`,authMiddleWare,permissionHandler("delete"),async(req,res)=>{
      try{
        let id = req.params.id
       let data = await db.query(`DELETE FROM ${m.table} WHERE id = $1 RETURNING *`, [id])
        res.json({message:"deleted successfully",data:data.rows})
      }catch(err){
        error("db error cannot delete data",401,res,err)
      }
    })
})

module.exports = app
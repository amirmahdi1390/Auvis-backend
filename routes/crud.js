let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let authMiddleWare = require("../middlewares/auth")
let permissionHandler = require("../middlewares/permissionHandler")
const { z } = require("zod");

const CRUD_MODELS = [
  {
    route: 'products',
    table: 'products',
    fields: ['name', 'type', 'description'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      type: z.string().min(1, "type is required"),
      description: z.string().nullable().optional()
    })
  },
  {
    route: 'purities',
    table: 'purities',
    fields: ['purity', 'manuafacturing_country'],
    schema: z.object({
      purity: z.string().min(1, "purity is required"),
      manuafacturing_country: z.string().nullable().optional()
    })
  },
  {
    route: 'weight-units',
    table: 'weight_units',
    fields: ['name', 'conversion_to_gram'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      conversion_to_gram: z.number({
        invalid_type_error: "conversion_to_gram must be a number"
      })
    })
  },
  {
    route: 'persons',
    table: 'persons',
    fields: ['name', 'photo', 'description', 'type_id', 'address', 'company_id', 'phone', 'phone_2'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      photo: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      type_id: z.number().int().nullable().optional(),
      address: z.string().nullable().optional(),
      company_id: z.number().int().nullable().optional(),
      phone: z.string().nullable().optional(),
      phone_2: z.string().nullable().optional()
    })
  },
  {
    route: 'companies',
    table: 'companies',
    fields: ['name', 'addresss', 'phone', 'phone_2'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      addresss: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      phone_2: z.string().nullable().optional()
    })
  },
  {
    route: 'employees',
    table: 'employees',
    fields: ['name', 'photo', 'phone', 'address', 'position_id', 'phone_2', 'age'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      photo: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      address: z.string().nullable().optional(),
      position_id: z.number().int().nullable().optional(),
      phone_2: z.string().nullable().optional(),
      age: z.number().int().nullable().optional()
    })
  },
  {
    route: 'positions',
    table: 'positions',
    fields: ['name'],
    schema: z.object({
      name: z.string().min(1, "name is required")
    })
  },
  {
    route: 'permissions',
    table: 'peremissions',
    fields: ['name', 'delete', 'edit', 'add', 'purchase', 'sale', 'employee_id', 'pay', 'trade'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      delete: z.boolean().nullable().optional(),
      edit: z.boolean().nullable().optional(),
      add: z.boolean().nullable().optional(),
      purchase: z.boolean().nullable().optional(),
      sale: z.boolean().nullable().optional(),
      employee_id: z.number().int().nullable().optional(),
      pay: z.boolean().nullable().optional(),
      trade: z.boolean().nullable().optional()
    })
  },
  {
    route: 'payment-categories',
    table: 'payment_category',
    fields: ['name', 'description'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      description: z.string().nullable().optional()
    })
  },
  {
    route: 'person-types',
    table: 'person_type',
    fields: ['type'],
    schema: z.object({
      type: z.string().min(1, "type is required")
    })
  },
  {
    route: 'person-accounts',
    table: 'person_accounts',
    fields: ['person_id', 'account_type_id', 'amount', 'description'],
    schema: z.object({
      person_id: z.number().int(),
      account_type_id: z.number().int(),
      amount: z.number(),
      description: z.string().nullable().optional()
    })
  },
  {
    route: 'accounts',
    table: 'accounts',
    fields: ['type'],
    schema: z.object({
      type: z.string().min(1, "type is required")
    })
  },
  {
    route: 'transaction-types',
    table: 'transactions_type',
    fields: ['type'],
    schema: z.object({
      type: z.string().min(1, "type is required")
    })
  },
  {
    route: 'cash',
    table: 'cash',
    fields: ['name', 'balance', 'date'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      balance: z.number(),
      date: z.string().min(1, "date is required")
    })
  },
  {
    route: 'jewelry-categories',
    table: 'jewelry_categories',
    fields: ['weight', 'price', 'total_quantity', 'photo'],
    schema: z.object({
      weight: z.number(),
      price: z.number(),
      total_quantity: z.number().int(),
      photo: z.string().nullable().optional()
    })
  },
  {
    route: 'gold-categories',
    table: 'gold_categories',
    fields: ['total_quantity', 'total_weight', 'manufacturing_cost', 'price'],
    schema: z.object({
      total_quantity: z.number().int(),
      total_weight: z.number(),
      manufacturing_cost: z.number(),
      price: z.number()
    })
  },
  {
    route: 'commodity-categories',
    table: 'commodity_categories',
    fields: ['total_quantity', 'price', 'photo'],
    schema: z.object({
      total_quantity: z.number().int(),
      price: z.number(),
      photo: z.string().nullable().optional()
    })
  },
  {
    route: 'coin-categories',
    table: 'coin_categories',
    fields: ['total_quantity', 'weight', 'price', 'purity_id', 'photo'],
    schema: z.object({
      total_quantity: z.number().int(),
      weight: z.number(),
      price: z.number(),
      purity_id: z.number().int(),
      photo: z.string().nullable().optional()
    })
  },
  {
    route: 'payments',
    table: 'payments',
    fields: ['name', 'category_id', 'employee_id', 'description', 'timestamp', 'amount', 'cash_id'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      category_id: z.number().int(),
      employee_id: z.number().int(),
      description: z.string().nullable().optional(),
      timestamp: z.string().min(1, "timestamp is required"),
      amount: z.number(),
      cash_id: z.number().int()
    })
  },
  {
    route: 'financial-transactions',
    table: 'financial_transections',
    fields: ['name', 'description', 'person_id', 'amount', 'type', 'timestamp', 'employee_id'],
    schema: z.object({
      name: z.string().min(1, "name is required"),
      description: z.string().nullable().optional(),
      person_id: z.number().int(),
      amount: z.number(),
      type: z.string().min(1, "type is required"),
      timestamp: z.string().min(1, "timestamp is required"),
      employee_id: z.number().int()
    })
  }
];



CRUD_MODELS.forEach((m)=>{
    //? gets
    app.get(`/${m.route}`,authMiddleWare,async(req,res)=>{
        try{
            let data = await db.query(`SELECT * FROM ${m.table} ORDER BY id DESC`)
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
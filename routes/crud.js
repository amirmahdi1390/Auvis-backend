let express = require("express")
let app = express()
let db = require("../configs/dbConfig")
let error = require("../utils/errorHandler")
let CRUD_MODELS = [
    {
      route: 'products',
      table: 'products',
      fields: ['name', 'type', 'description']
    },
    {
      route: 'purities',
      table: 'purities',
      fields: ['purity', 'manuafacturing_country']
    },
    {
      route: 'weight-units',
      table: 'weight_units',
      fields: ['name', 'conversion_to_gram']
    },
    {
      route: 'persons',
      table: 'persons',
      fields: ['name', 'photo', 'description', 'type_id', 'address', 'company_id', 'phone', 'phone_2']
    },
    {
      route: 'companies',
      table: 'companies',
      fields: ['name', 'addresss', 'phone', 'phone_2']
    },
    {
      route: 'employees',
      table: 'employees',
      fields: ['name', 'photo', 'phone', 'address', 'position_id', 'phone_2', 'age']
    },
    {
      route: 'positions',
      table: 'positions',
      fields: ['name']
    },
    {
      route: 'permissions',
      table: 'peremissions',
      fields: ['name', 'delete', 'edit', 'add', 'purchase', 'sale', 'employee_id', 'pay', 'trade']
    },
    {
      route: 'payment-categories',
      table: 'payment_category',
      fields: ['name', 'description']
    },
    {
      route: 'person-types',
      table: 'person_type',
      fields: ['type']
    },
    {
      route: 'person-accounts',
      table: 'person_accounts',
      fields: ['person_id', 'account_type_id', 'amount', 'description']
    },
    {
      route: 'accounts',
      table: 'accounts',
      fields: ['type']
    },
    {
      route: 'transaction-types',
      table: 'transactions_type',
      fields: ['type']
    },
    {
      route: 'cash',
      table: 'cash',
      fields: ['name', 'balance', 'date']
    },

    {
      route: 'jewelry-categories',
      table: 'jewelry_categories',
      fields: ['weight', 'price', 'total_quantity', 'photo']
    },
    {
      route: 'gold-categories',
      table: 'gold_categories',
      fields: ['total_quantity', 'total_weight', 'manufacturing_cost', 'price']
    },
    {
      route: 'commodity-categories',
      table: 'commodity_categories',
      fields: ['total_quantity', 'price', 'photo']
    },
    {
      route: 'coin-categories',
      table: 'coin_categories',
      fields: ['total_quantity', 'weight', 'price', 'purity_id', 'photo']
    },
    {
      route: 'payments',
      table: 'payments',
      fields: ['name', 'category_id', 'employee_id', 'description', 'timestamp', 'amount', 'cash_id']
    },
    {
      route: 'financial-transactions',
      table: 'financial_transections',
      fields: ['name', 'description', 'person_id', 'amount', 'type', 'timestamp', 'employee_id']
    }
  ];

CRUD_MODELS.forEach((m)=>{
    //? gets
    app.get(`/${m.route}`,async(req,res)=>{
        try{
            let data = await db.query(`SELECT * FROM ${m.table} ORDER BY id DESC`)
            res.json({message:"data collected successfully",data:data.rows})
        }catch(err){
            error("db error cannot get data",401,res,err)
        }
    })
    //? gets by id
    app.get(`/${m.route}/:id`,async(req,res)=>{
        let id = req.params.id
        try{
            let data = await db.query(`SELECT * FROM ${m.table} WHERE id = $1`,[id])
            res.json({message:"data collected successfully",data:data.rows})
        }catch(err){
            error("db error cannot get data",401,res,err)
        }
    })
    //? posts
    app.post(`/${m.route}`,async(req,res)=>{
       try{
        let newData = req.body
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
    app.put(`/${m.route}/:id`,async(req,res)=>{
       try{
        let id = req.params.id
        let newData = req.body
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
    app.delete(`/${m.route}/:id`,async(req,res)=>{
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
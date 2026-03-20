 let express = require("express")
 let app = express()
 let error = require("../utils/errorHandler")
 let db = require("../configs/dbConfig")
 let {z} = require("zod")

 
const saleItemSchema = z.object({
    item_id: z.number().int(),
    price: z.number(),
    quantity: z.number().int().positive(),
    purity: z.number().nullable().optional(),
    total_weight: z.number().nullable().optional()
  });
  
  const saleSchema = z.object({
    person_id: z.number().int(),
    employee_id: z.number().int(),
    timestamp: z.string().min(1, "timestamp is required"),
    description: z.string().nullable().optional(),
    total: z.number(),
    items: z.array(saleItemSchema).min(1, "at least one item is required")
    
  });
  

const purchaseItemSchema = z.object({
    item_id: z.number().int(),
    price: z.number(),
    quantity: z.number().int().positive(),
    purity: z.number().nullable().optional(),
    total_weight: z.number().nullable().optional()
  });
  
  const purchaseSchema = z.object({
    person_id: z.number().int(),
    employee_id: z.number().int(),
    timestamp: z.string().min(1, "timestamp is required"),
    description: z.string().nullable().optional(),
    total: z.number(),
    items: z.array(purchaseItemSchema).min(1, "at least one item is required")
  });

//? sale gets
app.get("/sales",async(req,res)=>{
   try{
    let data = await db.query("SELECT * FROM sales")
    res.json({message:"get was successful",data:data.rows})
   }catch(err){
    error("db error cannot get sales",401,res,err)
   }
    
})
//? sale get by id
app.get("/sales/:id",async(req,res)=>{
    try{
        let id = req.params.id
     let data = await db.query("SELECT * FROM sales WHERE ID = $1",[id])
     res.json({message:"get was successful",data:data.rows})
    }catch(err){
     error("db error cannot get sale",401,res,err)
    }
     
 })
 //? purchase gets
 app.get("/purchases",async(req,res)=>{
    try{
     let data = await db.query("SELECT * FROM purchases")
     res.json({message:"get was successful",data:data.rows})
    }catch(err){
     error("db error cannot get purchases",401,res,err)
    }
     
 })
 //? purchase get by id
 app.get("/purchases/:id",async(req,res)=>{
     try{
         let id = req.params.id
      let data = await db.query("SELECT * FROM purchases WHERE ID = $1",[id])
      res.json({message:"get was successful",data:data.rows})
     }catch(err){
      error("db error cannot get purchase",401,res,err)
     }
      
  })
//? sale creation
 app.post("/sales",async(req,res)=>{
    try{
        let validation = saleSchema.safeParse(req.body)
        let newData = validation.success == false ? error("validation error",401,res,validation.error.flatten()):validation.data
      
        let {person_id, employee_id, timestamp, description, total,items} = newData
        let sale = await db.query(`
            INSERT INTO sales(person_id, employee_id, timestamp, description, total)
            VALUES($1,$2,$3,$4,$5)
            RETURNING *
            `,[person_id, employee_id, timestamp, description, total])
            sale = sale.rows[0]
                for (let item of items) {
                  
                    
                
                let product  = await db.query(`
                    SELECT * FROM products WHERE id = $1
                    `,[item?.item_id])
                    product = product.rows[0]
                    !product ? error(`there is no product with this ${item.item_id}`) : null
                    product.quantity == 0 ? error("the product ain't have quantity",401,res,"ain't enough quantity") : null
                    product.quantity < item.quantity ? error(`we just have ${product.quantity},not much enough`,401,res,"not enough quantity"):null

                    let sale_item = await db.query(`
                        INSERT INTO sales_items  (price, quantity, total_weight, sale_id, item_id, purity)
                        VALUES ($1,$2,$3,$4,$5,$6)
                        RETURNING *
                        `,[item.price,item.quantity,item.total_weight,sale.id,item.item_id,item.purity])

                      let updatedProduct =  await db.query(`
                            UPDATE products SET 
                            quantity = quantity - $1
                            WHERE id = $2
                            RETURNING *
                            `,[item.quantity,item.item_id])
                        res.json({mesagee:"success",updated:updatedProduct.rows[0],sale_item:sale_item.rows[0]})

                    }
             
    }catch(err){
        error("db error cannot add a sale",401,res,err)
    }
 })
 //? purchase creation 
 app.post("/purchases",async(req,res)=>{
    try{
        let validation = purchaseSchema.safeParse(req.body)
        let newData = validation.success == false ? error("validation error",401,res,validation.error.flatten()):validation.data
      
        let {person_id, employee_id, timestamp, description, total,items} = newData
        let purchase = await db.query(`
            INSERT INTO purchases(person_id, employee_id, timestamp, description, total)
            VALUES($1,$2,$3,$4,$5)
            RETURNING *
            `,[person_id, employee_id, timestamp, description, total])
            purchase = purchase.rows[0]
                for (let item of items) {
                  
                    
                
                let product  = await db.query(`
                    SELECT * FROM products WHERE id = $1
                    `,[item?.item_id])
                    product = product.rows[0]
                    !product ? error(`there is no product with this ${item.item_id}`) : null
                  

                    let purchase_item = await db.query(`
                        INSERT INTO purchase_items  (price, quantity, total_weight, purchase_id, item_id, purity)
                        VALUES ($1,$2,$3,$4,$5,$6)
                        RETURNING *
                        `,[item.price,item.quantity,item.total_weight,purchase.id,item.item_id,item.purity])

                      let updatedProduct =  await db.query(`
                            UPDATE products SET 
                            quantity = quantity + $1
                            WHERE id = $2
                            RETURNING *
                            `,[item.quantity,item.item_id])
                        res.json({mesagee:"success",updated:updatedProduct.rows[0],purchase_item:purchase_item.rows[0]})

                    }
             
    }catch(err){
        error("db error cannot add a purchase",401,res,err)
    }
 })

 //! delete sale
 app.delete("/sales/:id",async(req,res)=>{
   try{
    let id = req.params.id
    let sale = await db.query(`SELECT * FROM sales WHERE id = $1`,[id])
    let sale_items = await db.query(`SELECT * FROM sales_items WHERE sale_id = $1`,[id])
    sale.rows[0]  ? error("there is no sale with this id",401,res,"no sale"):null

    for(item of sale_items.rows){
     await db.query(`
            UPDATE products SET
            quantity = quantity + $1
            WHERE id = $2
            `,[item.quantity,item.item_id])

    }
   sale_items =  await db.query(`DELETE FROM sales_items WHERE sale_id = $1 RETURNING *`,[id])
   sale = await db.query(`DELETE FROM sales WHERE id =$1 RETURNING *`,[id])


res.json({message:"deleted successfully",sale:sale.rows[0],sale_items:sale_items.rows})

   }catch(err){
    error("db error, ain't able to delete the sale",401,res,err)
   }


 })

 
 //! delete purchase
 app.delete("/purchases/:id",async(req,res)=>{
    try{
     let id = req.params.id
     let purchase = await db.query(`SELECT * FROM purchases WHERE id = $1`,[id])
     let purchase_items = await db.query(`SELECT * FROM purchase_items WHERE purchase_id = $1`,[id])
     purchase.rows[0]  ? error("there is no purchase with this id",401,res,"no purchase"):null
 
     for(item of purchase_items.rows){
      await db.query(`
             UPDATE products SET
             quantity = quantity - $1
             WHERE id = $2
             `,[item.quantity,item.item_id])
 
     }
    purchase_items =  await db.query(`DELETE FROM purchase_items WHERE purchase_id = $1 RETURNING *`,[id])
    purchase = await db.query(`DELETE FROM purchases WHERE id =$1 RETURNING *`,[id])
 
 
 res.json({message:"deleted successfully",purchase:purchase.rows[0],purchase_items:purchase_items.rows})
 
    }catch(err){
     error("db error, ain't able to delete the purchase",401,res,err)
    }
 
 
  })


 module.exports = app
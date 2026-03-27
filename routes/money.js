let express = require("express")
let app = express()
let error = require("../utils/errorHandler")
let db = require("../configs/dbConfig")
let {z} = require("zod")
let authMiddleWare = require("../middlewares/auth")
let permissionHandlerMiddleWare = require("../middlewares/permissionHandler")

const paymentSchema = z.object({
  name: z.string().min(1, "name is required"),
  category_id: z.coerce.number().int(),
  employee_id: z.coerce.number().int(),
  description: z.string().nullable().optional(),
  timestamp: z.string().min(1, "timestamp is required"),
  amount: z.coerce.number().positive(),
  cash_id: z.coerce.number().int()
})

const financialTransactionSchema = z.object({
  name: z.string().min(1, "name is required"),
  description: z.string().nullable().optional(),
  person_id: z.coerce.number().int(),
  amount: z.coerce.number(),
  type: z.coerce.number().int(),
  timestamp: z.string().min(1, "timestamp is required"),
  employee_id: z.coerce.number().int(),
  cash_id: z.coerce.number().int()
})

// =====================================================
// payments
// =====================================================

//? payment gets
app.get("/payments",authMiddleWare,permissionHandlerMiddleWare("pay"),async(req,res)=>{
   try{
    let data = await db.query("SELECT * FROM payments ORDER BY id DESC")
    res.json({message:"get was successful",data:data.rows})
   }catch(err){
    error("db error cannot get payments",401,res,err)
   }
})

//? payment get by id
app.get("/payments/:id",authMiddleWare,permissionHandlerMiddleWare("pay"),async(req,res)=>{
    try{
        let id = req.params.id
        let data = await db.query("SELECT * FROM payments WHERE id = $1",[id])
        res.json({message:"get was successful",data:data.rows})
    }catch(err){
        error("db error cannot get payment",401,res,err)
    }
})

//? payment creation
app.post("/payments",authMiddleWare,permissionHandlerMiddleWare("pay"),async(req,res)=>{
    try{
        let validation = paymentSchema.safeParse(req.body)

        if(validation.success == false){
            return error("validation error",400,res,validation.error.flatten())
        }

        let {name,category_id,employee_id,description,timestamp,amount,cash_id} = validation.data

        let category = await db.query(`SELECT * FROM payment_category WHERE id = $1`,[category_id])
        category = category.rows[0]

        if(!category){
            return error("there is no payment category with this id",404,res,"payment category not found")
        }

        let employee = await db.query(`SELECT * FROM employees WHERE id = $1`,[employee_id])
        employee = employee.rows[0]

        if(!employee){
            return error("there is no employee with this id",404,res,"employee not found")
        }

        let cash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        cash = cash.rows[0]

        if(!cash){
            return error("there is no cash with this id",404,res,"cash not found")
        }

        if(Number(cash.balance) < Number(amount)){
            return error("cash balance is not enough",400,res,"not enough balance")
        }

        let payment = await db.query(`
            INSERT INTO payments(name, category_id, employee_id, description, timestamp, amount, cash_id)
            VALUES($1,$2,$3,$4,$5,$6,$7)
            RETURNING *
            `,[name,category_id,employee_id,description ?? null,timestamp,amount,cash_id])

        payment = payment.rows[0]

        let updatedCash = await db.query(`
            UPDATE cash SET
            balance = balance - $1
            WHERE id = $2
            RETURNING *
            `,[amount,cash_id])

        res.json({
            message:"payment added successfully",
            payment:payment,
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot add payment",401,res,err)
    }
})

//? payment update
app.put("/payments/:id",authMiddleWare,permissionHandlerMiddleWare("pay"),async(req,res)=>{
    try{
        let id = req.params.id
        let validation = paymentSchema.safeParse(req.body)

        if(validation.success == false){
            return error("validation error",400,res,validation.error.flatten())
        }

        let {name,category_id,employee_id,description,timestamp,amount,cash_id} = validation.data

        let oldPayment = await db.query(`SELECT * FROM payments WHERE id = $1`,[id])
        oldPayment = oldPayment.rows[0]

        if(!oldPayment){
            return error("there is no payment with this id",404,res,"payment not found")
        }

        let category = await db.query(`SELECT * FROM payment_category WHERE id = $1`,[category_id])
        category = category.rows[0]

        if(!category){
            return error("there is no payment category with this id",404,res,"payment category not found")
        }

        let employee = await db.query(`SELECT * FROM employees WHERE id = $1`,[employee_id])
        employee = employee.rows[0]

        if(!employee){
            return error("there is no employee with this id",404,res,"employee not found")
        }

        let oldCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[oldPayment.cash_id])
        oldCash = oldCash.rows[0]

        if(!oldCash){
            return error("there is no old cash with this id",404,res,"old cash not found")
        }

        await db.query(`
            UPDATE cash SET
            balance = balance + $1
            WHERE id = $2
            `,[oldPayment.amount,oldPayment.cash_id])

        let newCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        newCash = newCash.rows[0]

        if(!newCash){
            return error("there is no cash with this id",404,res,"cash not found")
        }

        if(Number(newCash.balance) < Number(amount)){
            return error("cash balance is not enough",400,res,"not enough balance")
        }

        let payment = await db.query(`
            UPDATE payments SET
            name = $1,
            category_id = $2,
            employee_id = $3,
            description = $4,
            timestamp = $5,
            amount = $6,
            cash_id = $7
            WHERE id = $8
            RETURNING *
            `,[name,category_id,employee_id,description ?? null,timestamp,amount,cash_id,id])

        let updatedCash = await db.query(`
            UPDATE cash SET
            balance = balance - $1
            WHERE id = $2
            RETURNING *
            `,[amount,cash_id])

        res.json({
            message:"payment updated successfully",
            payment:payment.rows[0],
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot update payment",401,res,err)
    }
})

//? payment delete
app.delete("/payments/:id",authMiddleWare,permissionHandlerMiddleWare("pay"),async(req,res)=>{
    try{
        let id = req.params.id

        let payment = await db.query(`SELECT * FROM payments WHERE id = $1`,[id])
        payment = payment.rows[0]

        if(!payment){
            return error("there is no payment with this id",404,res,"payment not found")
        }

        let updatedCash = await db.query(`
            UPDATE cash SET
            balance = balance + $1
            WHERE id = $2
            RETURNING *
            `,[payment.amount,payment.cash_id])

        let deletedPayment = await db.query(`
            DELETE FROM payments WHERE id = $1
            RETURNING *
            `,[id])

        res.json({
            message:"payment deleted successfully",
            payment:deletedPayment.rows[0],
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot delete payment",401,res,err)
    }
})

// =====================================================
// financial transactions
// =====================================================

//? financial transactions gets
app.get("/financial-transactions",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
   try{
    let data = await db.query("SELECT * FROM financial_transections ORDER BY id DESC")
    res.json({message:"get was successful",data:data.rows})
   }catch(err){
    error("db error cannot get financial transactions",401,res,err)
   }
})

//? financial transaction get by id
app.get("/financial-transactions/:id",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
    try{
        let id = req.params.id
        let data = await db.query("SELECT * FROM financial_transections WHERE id = $1",[id])
        res.json({message:"get was successful",data:data.rows})
    }catch(err){
        error("db error cannot get financial transaction",401,res,err)
    }
})

//? financial transaction creation
app.post("/financial-transactions",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
    try{
        let validation = financialTransactionSchema.safeParse(req.body)

        if(validation.success == false){
            return error("validation error",400,res,validation.error.flatten())
        }

        let {name,description,person_id,amount,type,timestamp,employee_id,cash_id} = validation.data

        let person = await db.query(`SELECT * FROM persons WHERE id = $1`,[person_id])
        person = person.rows[0]

        if(!person){
            return error("there is no person with this id",404,res,"person not found")
        }

        let employee = await db.query(`SELECT * FROM employees WHERE id = $1`,[employee_id])
        employee = employee.rows[0]

        if(!employee){
            return error("there is no employee with this id",404,res,"employee not found")
        }

        let transactionType = await db.query(`SELECT * FROM transactions_type WHERE id = $1`,[type])
        transactionType = transactionType.rows[0]

        if(!transactionType){
            return error("there is no transaction type with this id",404,res,"transaction type not found")
        }

        let cash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        cash = cash.rows[0]

        if(!cash){
            return error("there is no cash with this id",404,res,"cash not found")
        }

        if(Number(amount) < 0 && Number(cash.balance) < Math.abs(Number(amount))){
            return error("cash balance is not enough",400,res,"not enough balance")
        }

        let financialTransaction = await db.query(`
            INSERT INTO financial_transections(name, description, person_id, amount, type, timestamp, employee_id)
            VALUES($1,$2,$3,$4,$5,$6,$7)
            RETURNING *
            `,[name,description ?? null,person_id,amount,type,timestamp,employee_id])

        financialTransaction = financialTransaction.rows[0]

        let updatedCash

        if(Number(amount) > 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance + $1
                WHERE id = $2
                RETURNING *
                `,[Number(amount),cash_id])
        }

        if(Number(amount) < 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance - $1
                WHERE id = $2
                RETURNING *
                `,[Math.abs(Number(amount)),cash_id])
        }

        if(Number(amount) == 0){
            updatedCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        }

        res.json({
            message:"financial transaction added successfully",
            financial_transaction:financialTransaction,
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot add financial transaction",401,res,err)
    }
})

//? financial transaction update
app.put("/financial-transactions/:id",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
    try{
        let id = req.params.id
        let validation = financialTransactionSchema.safeParse(req.body)

        if(validation.success == false){
            return error("validation error",400,res,validation.error.flatten())
        }

        let {name,description,person_id,amount,type,timestamp,employee_id,cash_id} = validation.data

        let oldTransaction = await db.query(`SELECT * FROM financial_transections WHERE id = $1`,[id])
        oldTransaction = oldTransaction.rows[0]

        if(!oldTransaction){
            return error("there is no financial transaction with this id",404,res,"financial transaction not found")
        }

        let person = await db.query(`SELECT * FROM persons WHERE id = $1`,[person_id])
        person = person.rows[0]

        if(!person){
            return error("there is no person with this id",404,res,"person not found")
        }

        let employee = await db.query(`SELECT * FROM employees WHERE id = $1`,[employee_id])
        employee = employee.rows[0]

        if(!employee){
            return error("there is no employee with this id",404,res,"employee not found")
        }

        let transactionType = await db.query(`SELECT * FROM transactions_type WHERE id = $1`,[type])
        transactionType = transactionType.rows[0]

        if(!transactionType){
            return error("there is no transaction type with this id",404,res,"transaction type not found")
        }

        let cash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        cash = cash.rows[0]

        if(!cash){
            return error("there is no cash with this id",404,res,"cash not found")
        }

        // برگرداندن اثر قبلی
        if(Number(oldTransaction.amount) > 0){
            await db.query(`
                UPDATE cash SET
                balance = balance - $1
                WHERE id = $2
                `,[Number(oldTransaction.amount),cash_id])
        }

        if(Number(oldTransaction.amount) < 0){
            await db.query(`
                UPDATE cash SET
                balance = balance + $1
                WHERE id = $2
                `,[Math.abs(Number(oldTransaction.amount)),cash_id])
        }

        let currentCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        currentCash = currentCash.rows[0]

        if(Number(amount) < 0 && Number(currentCash.balance) < Math.abs(Number(amount))){
            return error("cash balance is not enough",400,res,"not enough balance")
        }

        let updatedTransaction = await db.query(`
            UPDATE financial_transections SET
            name = $1,
            description = $2,
            person_id = $3,
            amount = $4,
            type = $5,
            timestamp = $6,
            employee_id = $7
            WHERE id = $8
            RETURNING *
            `,[name,description ?? null,person_id,amount,type,timestamp,employee_id,id])

        let updatedCash

        if(Number(amount) > 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance + $1
                WHERE id = $2
                RETURNING *
                `,[Number(amount),cash_id])
        }

        if(Number(amount) < 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance - $1
                WHERE id = $2
                RETURNING *
                `,[Math.abs(Number(amount)),cash_id])
        }

        if(Number(amount) == 0){
            updatedCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        }

        res.json({
            message:"financial transaction updated successfully",
            financial_transaction:updatedTransaction.rows[0],
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot update financial transaction",401,res,err)
    }
})

//? financial transaction delete
app.delete("/financial-transactions/:id",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
    try{
        let id = req.params.id
        let cash_id = req.body.cash_id

        if(!cash_id){
            return error("cash_id is required",400,res,"cash_id required")
        }

        let financialTransaction = await db.query(`SELECT * FROM financial_transections WHERE id = $1`,[id])
        financialTransaction = financialTransaction.rows[0]

        if(!financialTransaction){
            return error("there is no financial transaction with this id",404,res,"financial transaction not found")
        }

        let cash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        cash = cash.rows[0]

        if(!cash){
            return error("there is no cash with this id",404,res,"cash not found")
        }

        let updatedCash

        if(Number(financialTransaction.amount) > 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance - $1
                WHERE id = $2
                RETURNING *
                `,[Number(financialTransaction.amount),cash_id])
        }

        if(Number(financialTransaction.amount) < 0){
            updatedCash = await db.query(`
                UPDATE cash SET
                balance = balance + $1
                WHERE id = $2
                RETURNING *
                `,[Math.abs(Number(financialTransaction.amount)),cash_id])
        }

        if(Number(financialTransaction.amount) == 0){
            updatedCash = await db.query(`SELECT * FROM cash WHERE id = $1`,[cash_id])
        }

        let deletedTransaction = await db.query(`
            DELETE FROM financial_transections WHERE id = $1
            RETURNING *
            `,[id])

        res.json({
            message:"financial transaction deleted successfully",
            financial_transaction:deletedTransaction.rows[0],
            cash:updatedCash.rows[0]
        })

    }catch(err){
        error("db error cannot delete financial transaction",401,res,err)
    }
})

//? person balance from financial transactions
app.get("/financial-transactions/person/:id/",authMiddleWare,permissionHandlerMiddleWare("trade"),async(req,res)=>{
    try{
        let id = req.params.id

        let person = await db.query(`SELECT * FROM persons WHERE id = $1`,[id])
        person = person.rows[0]

        if(!person){
            return error("there is no person with this id",404,res,"person not found")
        }

        let data = await db.query(`
            SELECT
            COALESCE(SUM(amount),0) AS balance
            FROM financial_transections
            WHERE person_id = $1
            `,[id])

        res.json({
            message:"person balance fetched successfully",
            person_id:id,
            balance:data.rows[0].balance
        })
    }catch(err){
        error("db error cannot get person balance",401,res,err)
    }
})

module.exports = app
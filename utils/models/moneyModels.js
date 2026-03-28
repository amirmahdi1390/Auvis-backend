let {z} = require("zod")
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

  module.exports = {financialTransactionSchema,paymentSchema}
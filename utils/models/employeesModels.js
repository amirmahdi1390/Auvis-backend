let {z} = require("zod")

let assignUserToEmployeeSchema = z.object({
    user_id: z.coerce.number().int()
  })
  
  let permissionSchema = z.object({
    name: z.string().min(1, "name is required"),
    delete: z.boolean(),
    edit: z.boolean(),
    add: z.boolean(),
    purchase: z.boolean(),
    sale: z.boolean(),
    pay: z.boolean(),
    trade: z.boolean()
  })

  module.exports = {assignUserToEmployeeSchema,permissionSchema}
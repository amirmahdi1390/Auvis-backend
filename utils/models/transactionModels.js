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
module.exports = {saleItemSchema,saleSchema,purchaseItemSchema,purchaseSchema}